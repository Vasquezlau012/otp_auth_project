"""
user.py — Modelo ORM para la tabla 'usuarios'.

Cada usuario posee un ID autoincremental (primary key), un correo
electrónico único, un nombre completo, una marca de tiempo de creación
y un indicador de si su identidad fue verificada mediante OTP.
"""

from datetime import datetime

from sqlalchemy import Boolean, Column, DateTime, Integer, String

from app.database.database import Base


class Usuario(Base):
    """
    Tabla: usuarios

    Columnas
    --------
    id          : int  — Identificador único autoincremental (PK).
    email       : str  — Correo electrónico único del usuario.
    nombre      : str  — Nombre completo del usuario.
    verificado  : bool — True si el usuario completó la verificación OTP.
    creado_en   : datetime — Fecha y hora de registro.
    """

    __tablename__ = "usuarios"

    # --- Identificador único (PK) ---
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)

    # --- Datos del usuario ---
    email = Column(String(255), unique=True, index=True, nullable=False)
    nombre = Column(String(150), nullable=False)

    # --- Estado de verificación ---
    verificado = Column(Boolean, default=False, nullable=False)

    # --- Auditoría ---
    creado_en = Column(DateTime, default=datetime.utcnow, nullable=False)

    def __repr__(self) -> str:
        return (
            f"<Usuario id={self.id} email={self.email!r} "
            f"verificado={self.verificado}>"
        )

    def to_dict(self) -> dict:
        """Serializa el modelo a diccionario para respuestas JSON."""
        return {
            "id": self.id,
            "email": self.email,
            "nombre": self.nombre,
            "verificado": self.verificado,
            "creado_en": self.creado_en.isoformat() if self.creado_en else None,
        }
