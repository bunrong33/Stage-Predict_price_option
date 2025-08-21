from fastapi import APIRouter, Depends, HTTPException, status, Form, Request
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from app.models.user import User
from app.dependencies import get_current_user
from fastapi.responses import JSONResponse
from app.auth import create_access_token
import pyotp
import qrcode
from pydantic import BaseModel,EmailStr
from fastapi.responses import StreamingResponse 
from app.auth import create_access_token, bcrypt
from app.dependencies import get_db
from io import BytesIO
from typing import Optional
from urllib.parse import quote
from itsdangerous import URLSafeTimedSerializer, SignatureExpired, BadSignature
from fastapi.responses import HTMLResponse
from app.mail import conf, SECRET_KEY
from app.mail import FastMail, MessageSchema

router = APIRouter()


serializer = URLSafeTimedSerializer(SECRET_KEY)
class LoginRequest(BaseModel):
    username: str
    password: str
    otp: str
class AdminCreateRequest(BaseModel):
    email: EmailStr
    password: str

# Create a route to get an access token without 2FA
@router.post("/token")
def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == form_data.username).first()
    if not user or not bcrypt.verify(form_data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    token = create_access_token({"sub": user.email})
    return {"access_token": token, "token_type": "bearer"}

# Crete a Login route for users/admins with optional 2FA
@router.post("/login")
def login(
    username: str = Form(...),
    password: str = Form(...),
    otp: Optional[str] = Form(...),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.email == username).first()

    # Check if user exists and password is correct
    if not user or not bcrypt.verify(password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Check if user has 2FA enabled
    if user.role == "admin" and user.otp_secret:
        if not otp:
            raise HTTPException(status_code=401, detail="OTP required")
        totp = pyotp.TOTP(user.otp_secret)
        if not totp.verify(otp):
            raise HTTPException(status_code=401, detail="Invalid or missing OTP")
    # Check other roles with 2FA 
    elif user.is_2fa_enabled and user.otp_secret:
        if not otp:
            raise HTTPException(status_code=401, detail="OTP required")
        totp = pyotp.TOTP(user.otp_secret)
        if not totp.verify(otp):
            raise HTTPException(status_code=401, detail="Invalid or missing OTP")
    token = create_access_token({"sub": user.email})
    return {"access_token": token, "token_type": "bearer"}

# Create a route to generate QR code for 2FA
@router.get("/2fa")
def generate_qr(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not user.otp_secret:
        # Generate and save otp_secret
        user.otp_secret = pyotp.random_base32()
        db.add(user)
        db.commit()
        db.refresh(user)
    safe_email = quote(user.email)
    otp_uri = pyotp.TOTP(user.otp_secret).provisioning_uri(name=safe_email, issuer_name="MyApp")

    img = qrcode.make(otp_uri)
    buf = BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)
    return StreamingResponse(buf, media_type="image/png")

@router.post("/verify-otp")
def verify_otp(otp: str = Form(...), current_user: User = Depends(get_current_user)):
    # if not current_user.totp_enabled:
    #     raise HTTPException(status_code=400, detail="2FA not enabled.")

    if not current_user.otp_secret:
        raise HTTPException(status_code=401, detail="Invalid OTP")

    return {"message": "OTP valid"}

# Create a route as admin to list all users
@router.get("/admin/users")
def list_users(db: Session = Depends(get_db), CurrentUser :User =  Depends(get_current_user)):
    if CurrentUser.role != 'admin': 
        raise HTTPException(status_code= 403,detail="You are not authorized to access this resource as admin")
    users = db.query(User).all()
    return {"users": [{"users_id":user.id,"email":user.email,"role": user.role} for user in users]}

# Create a route as admin to create a new client
@router.post("/admin/clients")
async def create_client(
    email: str = Form(...),
    db: Session = Depends(get_db),
    CurrentUser: User = Depends(get_current_user)
):
    if CurrentUser.role != "admin":
        raise HTTPException(status_code=403, detail="You are not authorized")

    # Check existing client
    existing_user = db.query(User).filter(User.email == email).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Client already exists")
    # Create new client with 2FA enabled
    otp_secret = pyotp.random_base32()
    new_user = User(
        email=email,
        role="client",
        hashed_password=bcrypt.hash(SECRET_KEY),  
        otp_secret=otp_secret,
        is_2fa_enabled=True,
        status="active" , 
        password_set = False   
    )
    db.add(new_user)
    db.commit()
    # Generate password setup token
    token = serializer.dumps(email)
    link = f"http://localhost:8000/api/set-password?token={token}"

    # Send email
    message = MessageSchema(
        subject="Set Your Password",
        recipients=[email],
        body=f"Hello {email},\n\nPlease set your password using the link below:\n{link}",
        subtype="plain"
    )
    fm = FastMail(conf)
    await fm.send_message(message)

    return JSONResponse(
        status_code=status.HTTP_201_CREATED,
        content={"message": "Client created. Email sent with password setup link."}
    )

# Create a route as admin to create a new users
@router.post("/admin/users")
async def create_user(user_data: AdminCreateRequest, db: Session = Depends(get_db), CurrentUser: User = Depends(get_current_user)):
    if CurrentUser.role != "admin":
        raise HTTPException(status_code=403, detail="You are not authorized to access this resource as admin")
    existing_user = db.query(User).filter(User.email == user_data.email).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="User already exists")
    new_user = User(email = user_data.email,
                    hashed_password = bcrypt.hash(user_data.password),
                    role = "admin",
                    status = "active",
                
                    is_2fa_enabled = True,  
                    password_set = True)
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return {
        "message": "User created successfully",
        "user_id": new_user.id,
        "email": new_user.email,
        "role": new_user.role,
    }

# Create route to see own information
@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    return {
        "email": current_user.email,
        "role": current_user.role
    }
# Create a route as admin to read client details
@router.get("/admin/users/{email}")   
def read_user(email:str, db: Session = Depends(get_db), CurrentUser: User = Depends(get_current_user)):
    if CurrentUser.role != 'admin': 
        raise HTTPException(status_code=403, detail="You are not authorized to access this resource as admin")
    user =db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return {
        "user_id": user.id,
        "email": user.email,
        "role": user.role,
        "status": user.status,
        "is_2fa_enabled": user.is_2fa_enabled,
        "created_at": user.created_at}

""" Create a route as admin to update user  
    user's role cannot change from client to admin """

@router.put("/admin/users/{user_id}")
def update_user(user_id: int, email: str = Form(...), role: str = Form(...), db: Session = Depends(get_db), CurrentUser: User = Depends(get_current_user)):
    if CurrentUser.role != 'admin': 
        raise HTTPException(status_code=403, detail="You are not authorized to access this resource as admin")
    
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if role ==  'admin' and user.role != 'admin':
        raise HTTPException(status_code=400, detail="Cannot change user role to admin")
    
    user.email = email
    user.role = role
    db.commit()
    db.refresh(user)
    
    return {
        "message": "User updated successfully",
        "user_id": user.id,
        "email": user.email,
        "role": user.role
    }

# Create a route as admin to delete a user
@router.delete("/admin/users/{user_id}")
def delete_user(user_id: int, db: Session = Depends(get_db), CurrentUser: User = Depends(get_current_user)):
    if CurrentUser.role != 'admin': 
        raise HTTPException(status_code=403, detail="You are not authorized to access this resource as admin")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    db.delete(user)
    db.commit()
    return JSONResponse(status_code=status.HTTP_204_NO_CONTENT, content={"message": "User deleted successfully"})

# Define GET route (to display form or validate token)
@router.get("/set-password", response_class=HTMLResponse)
async def get_set_password_form(token: str):
    try:
        email = serializer.loads(token, max_age=600)  # 10min validity
    except SignatureExpired:
        return HTMLResponse(content="Token expired", status_code=400)
    except BadSignature:
        return HTMLResponse(content="Invalid token", status_code=400)
    return f"""
<html>
    <head>
        <title>Set Your Password</title>
        <style>
            body {{ font-family: Arial, sans-serif; margin: 40px; }}
            input {{ display: block; margin: 10px 0; padding: 8px; width: 300px; }}
            button {{ padding: 8px 16px; }}
            .error {{ color: red; }}
        </style>
    </head>
    <body>
        <h2>Set Your Password</h2>
          <form action="/api/set-password" method="post">
            <input type="hidden" name="token" value="{token}" />
            <label>Enter Password:</label><br>
            <input type="password" name="password" required /><br><br>
            <label>Confirm Password:</label><br>
            <input type="password" name="confirm_password" required /><br><br>
            <button type="submit">Submit</button>
        </form>

    <script>
        document.getElementById("passwordForm").addEventListener("submit", async function(e) {{
            e.preventDefault();
            const token = document.getElementById("token").value;
            const password = document.getElementById("password").value;
            const confirm = document.getElementById("confirmPassword").value;
            const message = document.getElementById("message");

            if (password !== confirm) {{
                message.textContent = "Passwords do not match.";
                return;
            }}

            const response = await fetch("/api/set-password", {{
                method: "POST",
                headers: {{
                    "Content-Type": "application/x-www-form-urlencoded",
                }},
                body: new URLSearchParams({{
                    token: token,
                    password: password
                }})
            }});

            if (response.ok) {{
                alert("Your password has been updated.");
                window.location.href = "/docs";  // Redirect to login/docs page
            }} else {{
                message.textContent =  (result.detail || "Failed to update password.");
            }}
        }});
    </script>
    </body>
</html>
"""

# Define POST route (to update password)
@router.post("/set-password", response_class=HTMLResponse)
async def set_password(token: str = Form(...), password: str = Form(...), confirm_password : str  = Form(), db: Session = Depends(get_db)):
    if password != confirm_password: 
         return HTMLResponse(content="Passwords do not match", status_code=400)
    try:
        email = serializer.loads(token, max_age=3600)  
    except SignatureExpired:
        return HTMLResponse(content="Token expired", status_code=400)
    except BadSignature:
        return HTMLResponse(content="Invalid token", status_code=400)
    
    user = db.query(User).filter(User.email == email).first()
    if not user:
        return HTMLResponse(content="User not found", status_code=404)
    user.hashed_password = bcrypt.hash(password)
    if user.password_set:
        return HTMLResponse(content="Password already set", status_code=400)
    user.password_set = True  
    db.commit()
    return HTMLResponse(content="Password updated successfully", status_code=200)

# Forgot password request: send reset link via email (for both client and admin)
@router.post("/forgot-password-request", response_class=HTMLResponse)
async def forgot_password_request(email: str = Form(...), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == email).first()
    if not user:
        return HTMLResponse(content="If the email exists, a reset link has been sent.", status_code=200)
    token = serializer.dumps(email)
    link = f"http://localhost:8000/api/forgot-password?token={token}"
    message = MessageSchema(
        subject="Password Reset Request",
        recipients=[email],
        body=f"Hello,\n\nPlease reset your password using the link below (valid for 1 hour):\n{link}",
        subtype="plain"
    )
    fm = FastMail(conf)
    await fm.send_message(message)
    return HTMLResponse(content="If the email exists, a reset link has been sent.", status_code=200)

# Forgot password form (GET): show form to enter new password
@router.get("/forgot-password", response_class=HTMLResponse)
async def get_forgot_password_form(token: str):
    try:
        email = serializer.loads(token, max_age=3600)
    except SignatureExpired:
        return HTMLResponse(content="Token expired", status_code=400)
    except BadSignature:
        return HTMLResponse(content="Invalid token", status_code=400)
    return f"""
<html>
    <head>
        <title>Reset Your Password</title>
        <style>
            body {{ font-family: Arial, sans-serif; margin: 40px; }}
            input {{ display: block; margin: 10px 0; padding: 8px; width: 300px; }}
            button {{ padding: 8px 16px; }}
            .error {{ color: red; }}
        </style>
    </head>
    <body>
        <h2>Reset Your Password</h2>
        <form action="/api/forgot-password" method="post">
            <input type="hidden" name="token" value="{token}" />
            <label>New Password:</label><br>
            <input type="password" name="new_password" required /><br><br>
            <label>Confirm Password:</label><br>
            <input type="password" name="confirm_password" required /><br><br>
            <button type="submit">Submit</button>
        </form>
        <div id="message" class="error"></div>
    </body>
</html>
"""

# Forgot password (POST): update password using token
@router.post("/forgot-password", response_class=HTMLResponse)
async def forgot_password(token: str = Form(...), new_password: str = Form(...), confirm_password: str = Form(...), db: Session = Depends(get_db)):
    if new_password != confirm_password:
        return HTMLResponse(content="Passwords do not match", status_code=400)
    try:
        email = serializer.loads(token, max_age=3600)
    except SignatureExpired:
        return HTMLResponse(content="Token expired", status_code=400)
    except BadSignature:
        return HTMLResponse(content="Invalid token", status_code=400)
    user = db.query(User).filter(User.email == email).first()
    if not user:
        return HTMLResponse(content="User not found", status_code=404)
    user.hashed_password = bcrypt.hash(new_password)
    user.password_set = True
    db.commit()
    return HTMLResponse(content="Password updated successfully", status_code=200)
