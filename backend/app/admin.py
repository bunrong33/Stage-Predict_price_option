from sqlalchemy.orm import Session
from app.database import SessionLocal
from .models.user import User
from passlib.context import CryptContext
from dotenv import load_dotenv
from .models.user import User
import os
import pyotp
# Load environment variables
load_dotenv()


ADMIN_EMAIL = os.getenv("ADMIN_EMAIL")
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD")

# Setup password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

def seed_admin():
    db: Session = SessionLocal()
    user = db.query(User).filter(User.email == ADMIN_EMAIL).first()
    if not user: 

    # Create new admin user
        admin_user = User(
            email=ADMIN_EMAIL,
            hashed_password=get_password_hash(ADMIN_PASSWORD),
            role="admin",
            otp_secret = pyotp.random_base32(),  # Generate a new OTP secret
            is_2fa_enabled=True
        )

        db.add(admin_user)
        db.commit()
        print(f"Admin created: {admin_user.email}")

if __name__ == "__main__":
    seed_admin()
