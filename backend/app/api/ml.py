from fastapi import APIRouter, HTTPException, Depends, File, UploadFile
from app.dependencies import get_current_user
from app.models.user import User
from typing import Optional
import json
import pandas as pd
import numpy as np
import joblib
from pydantic import BaseModel
from datetime import datetime
from sqlalchemy.orm import Session
from app.models.prediction_history import PredictionHistory
from app.dependencies import get_db

router = APIRouter()

class PredictionInput(BaseModel):
    option_type: str = "call"  # 'call' or 'put'
    symbol: Optional[str] = None
    spot_price: float
    strike: float
    bid: float
    ask: float

#load the scaler 

scaler_call = joblib.load("app/api/ML/scaler.pkl")
model_call = joblib.load("app/api/ML/best_model_call.pkl")
scaler_put = joblib.load("app/api/ML/scaler_put.pkl")
model_put = joblib.load("app/api/ML/best_model_put.pkl")

# router post for prediction option call or put
@router.post("/predict")
async def predict(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    option_type: str = "call"):
    df = pd.read_csv(file.file)
    
    required_cols = {"spotPrice", "strike", "ask", "bid"}
    if not required_cols.issubset(df.columns):
        raise HTTPException(
            status_code=400,
            detail=f"CSV must contain the following columns: {', '.join(required_cols)}"
        )

    df["moneyness"] = df["spotPrice"] / df["strike"]
    # feature
    features = ["bid", "ask", "spotPrice", "strike", "moneyness"]
    X = df[features]  

    # Select model and scaler
    scaler = scaler_call if option_type == "call" else scaler_put
    model = model_call if option_type == "call" else model_put
    # Scale input
    X_scaled = scaler.transform(X)
    # Predict
    predictions = model.predict(X_scaled)
    df["predictions"] = predictions

    return {
        "predictions": df["predictions"].tolist(),
        "preview": df[features + ["predictions"]].head(10).to_dict(orient="records")
    }

# Prediction from inputting data directly

@router.post("/predict/form")
async def predict_form(input: PredictionInput, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    moneyness = input.spot_price / input.strike
    features = [[input.bid, input.ask, input.spot_price, input.strike, moneyness]]
    # Select correct model and scaler
    scaler = scaler_call if input.option_type == "call" else scaler_put 
    model = model_call if input.option_type == "call" else model_put

    # Scale and predict 
    features_scaled = scaler.transform(features)
    prediction = model.predict(features_scaled)[0]
    Symbol = input.symbol if input.symbol else "Unknown"
    if Symbol :
        Symbol = Symbol.upper()

    # Save to DB 
    prediction_history = PredictionHistory(
        user_id=current_user.id,
        symbol=Symbol,  # Assuming input has a symbol field
        option_type=input.option_type,
        spot_price=input.spot_price,
        strike=input.strike,
        bid=input.bid,
        ask=input.ask,
        moneyness=moneyness,
        predictions_price=prediction
    ) 
    db.add(prediction_history)
    db.commit()
    db.refresh(prediction_history)
    return {
        "symbol": Symbol,
        "option_type": prediction_history.option_type,
        "prediction": prediction,
        "timestamp": datetime.utcnow().isoformat(),
        "user_id": current_user.id
    }

# Retrieve as JSON
@router.get("/predict/history")
def get_prediction_history(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role not in  ("admin", "client"):
        raise HTTPException(status_code=403, detail="You do not have permission to access this resource")
    
    predictions = db.query(PredictionHistory).filter(PredictionHistory.user_id == current_user.id).all()
    return [{
        "id": p.id,
        "symbol": p.symbol,
        "option_type": p.option_type,
        "spot_price": p.spot_price,
        "strike": p.strike,
        "bid": p.bid,
        "ask": p.ask,
        "moneyness": p.moneyness,
        "predictions_price": p.predictions_price,
        "timestamp": p.timestamp.isoformat()
    } for p in predictions]
    

# Display the model score 
@router.get("/admin/model_score")
def model_score_put(current_user: User = Depends(get_current_user)):
    if current_user.role not in  ("admin","client"):
        raise HTTPException(status_code=403, detail="You do not have permission to access this resource")
    
    with open("app/api/ML/model_score_put.json", "r") as f:
        model_score = json.load(f)
    return model_score

# Display the model score for call options
@router.get("/admin/model_score_call")
def model_score_call(current_user: User = Depends(get_current_user)):
    if current_user.role not in ("admin","client"):
        raise HTTPException(status_code=403, detail="You do not have permission to access this resource")
    
    with open("app/api/ML/model_score_call.json", "r") as f:
        model_score_call = json.load(f)
    return model_score_call