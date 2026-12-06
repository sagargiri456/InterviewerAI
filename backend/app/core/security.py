import os
from datetime import datetime, timedelta, timezone
import bcrypt
import jwt
from dotenv import load_dotenv

load_dotenv()

JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "dev-secret-key-change-me")
JWT_ALGORITHM = "HS256"
JWT_EXPIRE_MINUTES = int(os.getenv("JWT_EXPIRE_MINUTES", "1440"))


def hash_password(plain_password: str) -> str:
    """Plain password ko bcrypt salt ke saath hash karta hai."""
    password_bytes = plain_password.encode("utf-8")
    '''
    plain_password string hai and bcrypt bytes accept karta hai
    to isiliye we will first convert our plain_pass into bytes
    using encode(utf-8)
    '''
    salt = bcrypt.gensalt()
    '''
    salt yahan pe random value hoti hai jo bcrypt generate karti hai
    taki agar do users jinhone same pass v rakha hai to unka same
    bcrypt hashed_password generate na kare salt ko plain_password
    ke sath add karke two different hashed_password bana den.
    '''
    hashed = bcrypt.hashpw(password_bytes, salt)
    ''' 
    yahan par ham hashed pass ko
    bytes me wapas decode kar rhe hain
    '''
    return hashed.decode("utf-8") 
    


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Login ke waqt plain password ko stored bcrypt hash se match karta hai."""
    return bcrypt.checkpw(
        plain_password.encode("utf-8"),
        hashed_password.encode("utf-8"),
    )


def create_access_token(user_id: int) -> str:
    """User ID aur expiry ke saath JWT token banata hai."""
    expire = datetime.now(timezone.utc) + timedelta(minutes=JWT_EXPIRE_MINUTES)
    payload = {
        "sub": str(user_id),
        "exp": expire,
    }
    return jwt.encode(payload, JWT_SECRET_KEY, algorithm=JWT_ALGORITHM)


def decode_access_token(token: str) -> dict:
    """JWT token decode aur verify karta hai (expired/invalid hone par jwt.PyJWTError raise hoga)."""
    return jwt.decode(token, JWT_SECRET_KEY, algorithms=[JWT_ALGORITHM])