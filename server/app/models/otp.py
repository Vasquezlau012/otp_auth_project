"""
otp.py — Modelo ORM para la tabla 'otps'.

Almacena cada código OTP generado junto con su correo destino,
la marca de expiración (5 minutos desde la creación) y si ya
fue utilizado, para evitar reutilización.
"""

from datetime import datetime, timedelta

from sqlalchemy import Boolean, Column, DateTime, Integer, String

from app.database.database import Base

# Tiempo de vida del OTP en minutos
OTP_EXPIRY_MINUTES = 5


class OTP(Base):
    """
    Tabla: otps

    Columnas
    --------
    id          : int      — Identificador único autoincremental (PK).
    email       : str      — Correo al que fue enviado el OTP.
    codigo      : str(6)   — Código numérico de 6 dígitos.
    creado_en   : datetime — Momento de generación.
    expira_en   : datetime — Momento de expiración (creado_en + 5 min).
    usado       : bool     — True si el OTP ya fue validado exitosamente.
    """

    __tablename__ = "otps"

    # --- Identificador único (PK) ---
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)

    # --- Datos del OTP ---
    email = Column(String(255), index=True, nullable=False)
    codigo = Column(String(6), nullable=False)

    # --- Temporalidad ---
    creado_en = Column(DateTime, default=datetime.utcnow, nullable=False)
    expira_en = Column(
        DateTime,
        default=lambda: datetime.utcnow() + timedelta(minutes=OTP_EXPIRY_MINUTES),
        nullable=False,
    )

    # --- Control de uso ---
    usado = Column(Boolean, default=False, nullable=False)

    def __repr__(self) -> str:
        return (
            f"<OTP id={self.id} email={self.email!r} "
            f"expira_en={self.expira_en} usado={self.usado}>"
        )

    def is_valid(self) -> bool:
        """
        Retorna True si el OTP no ha expirado y no ha sido utilizado.
        La comparación se realiza en UTC para consistencia.
        """
        return not self.usado and datetime.utcnow() <= self.expira_en

    def to_dict(self) -> dict:
        """Serializa el modelo a diccionario para respuestas JSON."""
        return {
            "id": self.id,
            "email": self.email,
            "creado_en": self.creado_en.isoformat() if self.creado_en else None,
            "expira_en": self.expira_en.isoformat() if self.expira_en else None,
            "usado": self.usado,
        }
