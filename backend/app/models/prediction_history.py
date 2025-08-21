from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base
from datetime import datetime

class PredictionHistory(Base):
    __tablename__ = "prediction_history"

    id = Column(Integer, primary_key=True, index=True)
    symbol = Column(String, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    option_type = Column(String, nullable=False)  # 'call' or 'put'
    spot_price = Column(Float, nullable=False)
    strike = Column(Float, nullable=False)
    bid = Column(Float, nullable=False) 
    ask = Column(Float, nullable=False)
    moneyness = Column(Float, nullable=False)
    predictions_price = Column(Float, nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow)
    user = relationship("User", back_populates="predictions")