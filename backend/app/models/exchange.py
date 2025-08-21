from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, UniqueConstraint
from app.database import Base 

class ExchangePair(Base):
    __tablename__ = "exchange_pairs"

    id = Column(Integer, primary_key=True, index=True)
    base = Column(String(10), nullable=False)   # e.g., USD
    quote = Column(String(10), nullable=False)  # e.g., KHR
    last_rate = Column(Float, nullable=True)
    as_of_utc = Column(DateTime, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    __table_args__ = (
        UniqueConstraint("base", "quote", name="uq_exchange_pairs_base_quote"),
    )
