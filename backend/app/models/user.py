from sqlalchemy import Column, Integer, String, Boolean, DateTime
from datetime import datetime
from ..database import Base
from sqlalchemy.orm import relationship
import pyotp



class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    # name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(String, default="Client")
    status = Column(String, default="active")
    is_2fa_enabled = Column(Boolean, default=True)
    otp_secret = Column(String, default=pyotp.random_base32()) 
    created_at = Column(DateTime, default=datetime.utcnow)
    password_set = Column(Boolean, default=False)  
    
    predictions = relationship("PredictionHistory", back_populates="user")
