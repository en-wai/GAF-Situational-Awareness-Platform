from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime config, loaded from environment variables (see docker-compose.yml
    for how DATABASE_URL and SECRET_KEY are assembled from .env at compose time).
    """

    database_url: str
    secret_key: str
    backend_port: int = 8000

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @property
    def async_database_url(self) -> str:
        # docker-compose assembles a plain postgresql:// URL; SQLAlchemy's
        # async engine needs the asyncpg dialect prefix.
        if self.database_url.startswith("postgresql://"):
            return self.database_url.replace("postgresql://", "postgresql+asyncpg://", 1)
        return self.database_url


settings = Settings()
