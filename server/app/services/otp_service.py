"""
otp_service.py — Lógica de negocio para generación y validación de OTP.

Centraliza la creación de códigos aleatorios, su persistencia en la
base de datos y la verificación posterior, manteniendo los controladores
limpios y enfocados en el manejo HTTP.
"""

import random
import string
from datetime import datetime, timedelta

from sqlalchemy.orm import Session

from app.models.otp import OTP, OTP_EXPIRY_MINUTES


def generar_codigo_otp(longitud: int = 6) -> str:
    """
    Genera un código OTP numérico aleatorio.

    Parámetros
    ----------
    longitud : int — Número de dígitos del código (por defecto 6).

    Retorna
    -------
    str — Código OTP como cadena de texto.
    """
    return "".join(random.choices(string.digits, k=longitud))


def crear_otp(db: Session, email: str) -> OTP:
    """
    Invalida OTPs anteriores del mismo correo, genera uno nuevo y lo
    persiste en la base de datos.

    Parámetros
    ----------
    db    : Session — Sesión activa de SQLAlchemy.
    email : str     — Correo electrónico del solicitante.

    Retorna
    -------
    OTP — Instancia del nuevo OTP creado.
    """
    # Marcar como usados todos los OTPs activos previos del mismo email
    otps_previos = (
        db.query(OTP)
        .filter(OTP.email == email, OTP.usado == False)  # noqa: E712
        .all()
    )
    for otp_previo in otps_previos:
        otp_previo.usado = True
    db.flush()

    # Crear el nuevo OTP con expiración automática
    ahora = datetime.utcnow()
    nuevo_otp = OTP(
        email=email,
        codigo=generar_codigo_otp(),
        creado_en=ahora,
        expira_en=ahora + timedelta(minutes=OTP_EXPIRY_MINUTES),
        usado=False,
    )
    db.add(nuevo_otp)
    db.commit()
    db.refresh(nuevo_otp)
    return nuevo_otp


def verificar_otp(db: Session, email: str, codigo: str) -> dict:
    """
    Busca el OTP más reciente para el email dado y valida el código.

    Parámetros
    ----------
    db     : Session — Sesión activa de SQLAlchemy.
    email  : str     — Correo electrónico del solicitante.
    codigo : str     — Código OTP ingresado por el usuario.

    Retorna
    -------
    dict — {"valido": bool, "mensaje": str, "otp_id": int | None}
    """
    # Buscar el OTP más reciente no usado para este email
    otp = (
        db.query(OTP)
        .filter(OTP.email == email, OTP.usado == False)  # noqa: E712
        .order_by(OTP.creado_en.desc())
        .first()
    )

    if otp is None:
        return {"valido": False, "mensaje": "No existe un OTP activo para este correo.", "otp_id": None}

    if datetime.utcnow() > otp.expira_en:
        otp.usado = True
        db.commit()
        return {"valido": False, "mensaje": "El código OTP ha expirado. Solicita uno nuevo.", "otp_id": otp.id}

    if otp.codigo != codigo.strip():
        return {"valido": False, "mensaje": "Código OTP incorrecto.", "otp_id": otp.id}

    # OTP válido: marcarlo como usado para evitar reutilización
    otp.usado = True
    db.commit()
    return {"valido": True, "mensaje": "OTP verificado correctamente.", "otp_id": otp.id}
