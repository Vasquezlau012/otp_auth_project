"""
database.py — Configuración de la base de datos SQLite con SQLAlchemy.

Este módulo establece el motor de base de datos, la sesión y la base
declarativa que comparten todos los modelos del proyecto.
"""

from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

# URL de conexión a SQLite (archivo local en la raíz del proyecto)
DATABASE_URL = "sqlite:///./otp_app.db"

# Motor de base de datos; check_same_thread=False es necesario para SQLite + FastAPI
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},
)

# Fábrica de sesiones: cada petición HTTP abrirá y cerrará su propia sesión
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Base declarativa compartida por todos los modelos ORM
Base = declarative_base()


def get_db():
    """
    Dependencia de FastAPI que provee una sesión de base de datos
    por petición y la cierra automáticamente al finalizar.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
