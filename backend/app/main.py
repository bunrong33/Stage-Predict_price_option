from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .api.routes import router as api_router
from .database import Base, engine
from .models.user import User
from .admin import seed_admin  
from app.api import stocks
from app.api import ml
from app.api import exchange
from dotenv import load_dotenv

load_dotenv()


Base.metadata.create_all(bind=engine)

app = FastAPI()
# app.include_router(api_router)
# app.add_middleware(
#     CORSMiddleware,
#     allow_origins=["*"], 
#     allow_credentials=True,
#     allow_methods=["*"],
#     allow_headers=["*"],
# )
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# app.include_router(auth.router)
# Seed admin user on startup
seed_admin()

app.include_router(api_router, prefix="/api")
# app.include_router(api_router)

# Include routers
# app.include_router(auth.router)
# app.include_router(users.router)
app.include_router(stocks.router, prefix="/api")
app.include_router(ml.router, prefix="/api")
app.include_router(exchange.router, prefix="/api/exchange")