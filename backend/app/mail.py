from fastapi_mail import FastMail, MessageSchema, ConnectionConfig
from pydantic import EmailStr
import os
from dotenv import load_dotenv

load_dotenv()

SECRET_KEY = os.getenv("SECRET_KEY")
conf = ConnectionConfig(
    MAIL_USERNAME = os.getenv("MAIL_USERNAME"),
    MAIL_PASSWORD = os.getenv("MAIL_PASSWORD"),
    MAIL_FROM = os.getenv("MAIL_FROM"),
    MAIL_PORT = 587,
    MAIL_SERVER = "smtp.gmail.com",  
    MAIL_FROM_NAME = "QuantOptAI Admin",
    MAIL_STARTTLS = True,
    MAIL_SSL_TLS = False,
    USE_CREDENTIALS = True,
    VALIDATE_CERTS = True,
)
async def send_password_setup_email(to: EmailStr, token: str):
    link = f"http://localhost:8000/set-password?token={token}"
    message = MessageSchema(
        subject="Set Your Password",
        recipients=[to],
        body=f"Click the link to set your password: {link}",
        subtype="plain"
    )
    fm = FastMail(conf)
    await fm.send_message(message)
