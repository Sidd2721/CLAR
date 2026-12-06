from backend.core.security import create_jwt
from datetime import datetime

token = create_jwt({
    "sub": "dev-user-123",
    "email": "dev@test.com",
    "issued_at": datetime.utcnow().isoformat()  # 👈 forces uniqueness
})

print(token)
