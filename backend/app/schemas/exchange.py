from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field

class PairCreate(BaseModel):
    base: str = Field(..., min_length=3, max_length=10, description="Base currency code (e.x USD)")
    quote: str = Field(..., min_length=3, max_length=10, description="Quote currency code (e.x KHR)")

class PairUpdate(BaseModel):
    base: Optional[str] = Field(None, min_length=3, max_length=10)
    quote: Optional[str] = Field(None, min_length=3, max_length=10)
    last_rate: Optional[float] = None
    as_of_utc: Optional[datetime] = None

class PairOut(BaseModel):
    id: int
    base: str
    quote: str
    last_rate: Optional[float] = None
    as_of_utc: Optional[datetime] = None

    class Config:
        from_attributes = True

class FxQuoteOut(BaseModel):
    base: str
    quote: str
    pair: str
    symbol: str
    rate: float
    as_of_utc: datetime
    source: str
    cached: bool
    cache_ttl_seconds: int
    amount: Optional[float] = None
    converted: Optional[float] = None
