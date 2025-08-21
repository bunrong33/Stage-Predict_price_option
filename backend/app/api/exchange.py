from datetime import datetime, timezone, timedelta
from typing import Dict, Tuple, Optional, List

import pandas as pd
import yfinance as yf
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.dependencies import get_db
from app.models.exchange import ExchangePair
from app.schemas.exchange import PairCreate, PairUpdate, PairOut, FxQuoteOut


def admin_guard():
    # Placeholder admin check – replace with your real dependency
    return True

router = APIRouter()

# ---- Simple 60s in-memory cache ----
CACHE: Dict[Tuple[str, str], Tuple[float, datetime]] = {}
CACHE_TTL = timedelta(seconds=60)

def _pair_symbol(base: str, quote: str) -> str:
    return f"{base.upper()}{quote.upper()}=X"

def _now_utc() -> datetime:
    return datetime.now(timezone.utc)

def _from_cache(base: str, quote: str) -> Optional[Tuple[float, datetime]]:
    key = (base.upper(), quote.upper())
    if key in CACHE:
        rate, asof = CACHE[key]
        if _now_utc() - asof < CACHE_TTL:
            return rate, asof
    return None

def _to_cache(base: str, quote: str, rate: float, asof: datetime) -> None:
    CACHE[(base.upper(), quote.upper())] = (rate, asof)

def fetch_yahoo_rate(base: str, quote: str) -> Tuple[float, datetime]:
    """
    Fetch latest FX close from Yahoo Finance. Tries recent daily history first,
    falls back to 1h intraday if needed.
    """
    symbol = _pair_symbol(base, quote)
    tkr = yf.Ticker(symbol)

    # Try up to 5 trading days of daily data
    hist = tkr.history(period="5d", interval="1d", auto_adjust=False)
    if not hist.empty:
        last_row = hist.tail(1).iloc[0]
        rate = float(last_row["Close"])
        asof = pd.to_datetime(last_row.name).to_pydatetime().replace(tzinfo=timezone.utc)
        return rate, asof

    # Fallback: last 24h hourly bars
    hist = tkr.history(period="1d", interval="1h", auto_adjust=False)
    if not hist.empty:
        last_row = hist.tail(1).iloc[0]
        rate = float(last_row["Close"])
        asof = pd.to_datetime(last_row.name).to_pydatetime().replace(tzinfo=timezone.utc)
        return rate, asof

    raise HTTPException(status_code=404, detail=f"No data for pair {symbol}")

# ---------------- Public quote endpoint ----------------
@router.get("/api/forex/{base}/{quote}", response_model=FxQuoteOut)
def get_fx_rate(
    base: str,
    quote: str,
    amount: Optional[float] = Query(None, gt=0, description="Optional amount to convert"),
):
    base = base.upper()
    quote = quote.upper()

    cached = _from_cache(base, quote)
    if cached:
        rate, asof = cached
    else:
        rate, asof = fetch_yahoo_rate(base, quote)
        _to_cache(base, quote, rate, asof)

    result = {
        "base": base,
        "quote": quote,
        "pair": f"{base}/{quote}",
        "symbol": _pair_symbol(base, quote),
        "rate": rate,   
        "as_of_utc": asof,
        "source": "Yahoo Finance via yfinance",
        "cached": cached is not None,
        "cache_ttl_seconds": int(CACHE_TTL.total_seconds()),
    }
    if amount is not None:
        result["amount"] = amount
        result["converted"] = amount * rate
    return result

# ---------------- Admin: manage pairs ----------------
@router.get("/api/admin/exchange/pairs", response_model=List[PairOut], dependencies=[Depends(admin_guard)])
def list_pairs(db: Session = Depends(get_db)):
    return db.query(ExchangePair).order_by(ExchangePair.base, ExchangePair.quote).all()

@router.post("/api/admin/exchange/pairs", response_model=PairOut, status_code=status.HTTP_201_CREATED, dependencies=[Depends(admin_guard)])
def create_pair(payload: PairCreate, db: Session = Depends(get_db)):
    base = payload.base.upper()
    quote = payload.quote.upper()

    exists = db.query(ExchangePair).filter(ExchangePair.base == base, ExchangePair.quote == quote).first()
    if exists:
        raise HTTPException(status_code=400, detail="Pair already exists")

    pair = ExchangePair(base=base, quote=quote)
    db.add(pair)
    db.commit()
    db.refresh(pair)
    return pair

@router.put("/api/admin/exchange/pairs/{pair_id}", response_model=PairOut, dependencies=[Depends(admin_guard)])
def update_pair(pair_id: int, payload: PairUpdate, db: Session = Depends(get_db)):
    pair = db.query(ExchangePair).get(pair_id)
    if not pair:
        raise HTTPException(status_code=404, detail="Pair not found")

    if payload.base:
        pair.base = payload.base.upper()
    if payload.quote:
        pair.quote = payload.quote.upper()
    if payload.last_rate is not None:
        pair.last_rate = payload.last_rate
    if payload.as_of_utc is not None:
        pair.as_of_utc = payload.as_of_utc

    db.commit()
    db.refresh(pair)
    return pair

@router.delete("/api/admin/exchange/pairs/{pair_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=[Depends(admin_guard)])
def delete_pair(pair_id: int, db: Session = Depends(get_db)):
    pair = db.query(ExchangePair).get(pair_id)
    if not pair:
        raise HTTPException(status_code=404, detail="Pair not found")
    db.delete(pair)
    db.commit()
    return

# ---------------- Admin: refresh rates ----------------
@router.post("/api/admin/exchange/fetch", response_model=List[PairOut], dependencies=[Depends(admin_guard)])
def refresh_all_pairs(db: Session = Depends(get_db)):
    pairs = db.query(ExchangePair).all()
    for p in pairs:
        try:
            rate, asof = fetch_yahoo_rate(p.base, p.quote)
            p.last_rate = rate
            p.as_of_utc = asof
        except HTTPException:
            # keep going if Yahoo has no data for a pair
            continue
    db.commit()
    # re-read to show fresh values
    return db.query(ExchangePair).order_by(ExchangePair.base, ExchangePair.quote).all()

@router.post("/api/admin/exchange/fetch/{pair_id}", response_model=PairOut, dependencies=[Depends(admin_guard)])
def refresh_one_pair(pair_id: int, db: Session = Depends(get_db)):
    p = db.query(ExchangePair).get(pair_id)
    if not p:
        raise HTTPException(status_code=404, detail="Pair not found")
    rate, asof = fetch_yahoo_rate(p.base, p.quote)
    p.last_rate = rate
    p.as_of_utc = asof
    db.commit()
    db.refresh(p)
    return p
