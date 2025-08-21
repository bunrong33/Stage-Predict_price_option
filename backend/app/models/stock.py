from sqlalchemy import Column, Integer, String, Float, Date
from app.database import Base

class Stock(Base):
    __tablename__ = "stocks"

    id = Column(Integer, primary_key=True, index=True)
    symbol = Column(String, unique=True, index=True)
    price = Column(Float)
    volume = Column(Integer)
    ask = Column(Float)
    bid = Column(Float)
    strike = Column(Float)
    spot_price = Column(Float)
    expiration_date = Column(Date)
