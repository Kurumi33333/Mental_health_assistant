import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.core.config import get_settings

settings = get_settings()
print(f"CORS_ORIGINS: {settings.CORS_ORIGINS}")
