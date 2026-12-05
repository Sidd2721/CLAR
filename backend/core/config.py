from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # 🔐 Auth
    GOOGLE_CLIENT_ID: str = "dummy"
    JWT_SECRET_KEY: str
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 30

    # 🗄️ Database
    DATABASE_URL: str

    class Config:
        env_file = ".env"
        extra = "forbid"  # 🚫 crash if unknown env vars


settings = Settings()

print("✅ SETTINGS LOADED")
print("JWT_SECRET_KEY:", settings.JWT_SECRET_KEY)
print("DATABASE_URL:", settings.DATABASE_URL)
