import os

os.environ.setdefault("DATABASE_URL", "sqlite:///./test.db")
os.environ.setdefault("AUTH_TOKEN_SECRET", "test-only-secret-key-with-at-least-32-bytes")
os.environ.setdefault("GOOGLE_CLIENT_ID", "")
os.environ.setdefault("TUTOR_BASE_URL", "")
os.environ.setdefault("TUTOR_API_KEY", "")
os.environ.setdefault("TUTOR_MODEL", "")
os.environ.setdefault("ENVIRONMENT", "test")
