from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.models.stock import Stock
from pydantic import BaseModel
from datetime import date
import yfinance as yf
from app.dependencies import get_db
import pandas as pd
import numpy as np
from typing import Optional, Tuple, List
from app.models.user import User
from app.dependencies import get_current_user
router = APIRouter()

# ----------------------------- Schemas -----------------------------
class StockBase(BaseModel):
    symbol: str
    price: float
    volume: int
    ask: float | None = None
    bid: float | None = None
    strike: float | None = None
    spot_price: float | None = None
    expiration_date: date | None = None

class StockCreate(BaseModel):
    tickers: List[str]


# Routes

def _spot_price(tkr: yf.Ticker) -> float:
    """Robust spot: prefer last close, fallback to info.currentPrice."""
    hist = tkr.history(period="1d", auto_adjust=False)
    if not hist.empty:
        return float(hist["Close"].iloc[-1])
    return float(tkr.info.get("currentPrice", 0.0) or 0.0)


def _nearest_expiry_and_strike(tkr: "yf.Ticker", spot: float):
    """
    Return (expiry_datetime_utc, atm_strike_float) for a ticker.
    - Picks the earliest expiry that is not in the past (UTC). If all are past,
      falls back to the last available expiry.
    - Picks the strike (from calls and puts combined) closest to spot (ATM).
    """
    # 1) get available option expiries from Yahoo
    try:
        raw_dates = tkr.options                 
        if not raw_dates:
            return None, None
        dates = pd.to_datetime(raw_dates, utc=True)
    except Exception:
        return None, None

    now_utc = pd.Timestamp.utcnow()
    future = dates[dates >= now_utc]

    expiry = (future.min() if not future.empty else dates.max())
    expiry_str = expiry.strftime("%Y-%m-%d")
    
    try:
        chain = tkr.option_chain(expiry_str)
    except Exception:
        return expiry.to_pydatetime(), None

    strikes = pd.concat(
        [chain.calls.get("strike", pd.Series(dtype=float)),
         chain.puts.get("strike", pd.Series(dtype=float))],
        ignore_index=True,
    ).dropna()

    if strikes.empty:
        return expiry.to_pydatetime(), None

    strikes = pd.to_numeric(strikes, errors="coerce").dropna().reset_index(drop=True)

    idx = (np.abs(strikes - float(spot))).values.argmin()
    atm_strike = float(strikes.iloc[idx])     

    return expiry.to_pydatetime(), atm_strike

@router.get("/stocks", response_model=List[StockBase])
def get_all_stocks(db: Session = Depends(get_db)):
    stocks = db.query(Stock).all()
    return stocks

# Fetch the lastest stock data for a specific symbol with strike and spot price
@router.post("/admin/stocks/fetch")
def fetch_stock_data(payload: StockCreate, db: Session = Depends(get_db)):
    tickers = payload.tickers
    if not tickers:
        raise HTTPException(status_code=400, detail="Ticker list cannot be empty")

    for symbol in tickers:
        tkr = yf.Ticker(symbol)

        try:
            hist = tkr.history(period="5d", interval="1d")
            spot = float(hist["Close"].dropna().iloc[-1])
        except Exception:
            spot = None

       
        expiry, atm_strike = (None, None)
        if spot is not None:
            expiry, atm_strike = _nearest_expiry_and_strike(tkr, spot)

        info = tkr.info or {}

        existing = db.query(Stock).filter(Stock.symbol == symbol).first()
        if existing:
            existing.price      = float(info.get("currentPrice", 0) or 0)
            existing.volume     = int(info.get("volume", 0) or 0)
            existing.ask        = float(info.get("ask", 0) or 0)
            existing.bid        = float(info.get("bid", 0) or 0)
            existing.strike     = float(atm_strike or 0)     
            existing.spot_price = float(spot or 0)
            existing.expiration_date = expiry                   
        else:
            stock = Stock(
                symbol=symbol,
                price=float(info.get("currentPrice", 0) or 0),
                volume=int(info.get("volume", 0) or 0),
                ask=float(info.get("ask", 0) or 0),
                bid=float(info.get("bid", 0) or 0),
                strike=float(atm_strike or 0),                  
                spot_price=float(spot or 0),
                expiration_date=expiry,
            )
            db.add(stock)

    db.commit()
    return {"message": "Stock data fetched successfully."}


# Read-only endpoint for clients
@router.get("/stocks")
def get_all_stocks(db: Session = Depends(get_db)):
    stocks = db.query(Stock).all()
    return stocks

# Admin refresh all existing stock data to get current data
@router.post("/admin/stocks/refresh")
def refresh_stock_data(db: Session = Depends(get_db)
                       ,current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="You do not have permission to access this resource")   
    stocks = db.query(Stock).all()
    if not stocks:  
        raise HTTPException(status_code=404, detail="No stocks found in the database")
    for stock in stocks:
        tkr = yf.Ticker(stock.symbol)
        try:
            hist = tkr.history(period="5d", interval="1d")
            stock.spot_price = float(hist["Close"].dropna().iloc[-1])
        except Exception:
            stock.spot_price = None

        expiry, atm_strike = _nearest_expiry_and_strike(tkr, stock.spot_price)

        stock.expiration_date = expiry
        stock.strike = atm_strike
        stock.price = float(tkr.info.get("currentPrice", 0) or 0)
        stock.volume = int(tkr.info.get("volume", 0) or 0)
        stock.ask = float(tkr.info.get("ask", 0) or 0)
        stock.bid = float(tkr.info.get("bid", 0) or 0)
    db.commit()
    return {"message": "Stock data refreshed successfully."}

@router.put("/admin/stocks/{symbol}")
def update_stock(symbol: str, payload: StockBase, db: Session = Depends(get_db)):
    stock = db.query(Stock).filter(Stock.symbol == symbol).first()
    if not stock:
        raise HTTPException(status_code=404, detail="Stock not found")

    for field, value in payload.dict().items():
        setattr(stock, field, value)

    db.commit()
    return {"message": "Stock updated successfully."}


@router.delete("/admin/stocks/{symbol}")
def delete_stock(symbol: str, db: Session = Depends(get_db)):
    stock = db.query(Stock).filter(Stock.symbol == symbol).first()
    if not stock:
        raise HTTPException(status_code=404, detail="Stock not found")

    db.delete(stock)
    db.commit()
    return {"message": f"Stock '{symbol}' deleted successfully."}
