from slowapi import Limiter
from slowapi.util import get_remote_address

# Client IP address ke basis par requests track karta hai
limiter = Limiter(key_func=get_remote_address)