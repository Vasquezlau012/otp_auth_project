"""
auth.py — Controlador de autenticación OTP.

Expone dos endpoints principales:
  POST /auth/send-otp    — Genera y envía el OTP al correo indicado.
  POST /auth/verify-otp  — Valida el OTP y emite un token de sesión.

El token de sesión es un UUID almacenado en un diccionario en memoria
(suficiente para demostración; en producción usar Redis o JWT).
"""

import os
import re
import uuid
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, field_validator
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.models.user import Usuario
from app.services.email_service import send_otp_email
from app.services.otp_service import crear_otp, verificar_otp

router = APIRouter(prefix="/auth", tags=["Autenticación OTP"])

# ─── Almacén de sesiones en memoria ────────────────────────────────────────────
# Estructura: { token: { "email": str, "expira_en": datetime } }
sesiones_activas: dict[str, dict] = {}
SESSION_DURATION_MINUTES = 30

EMAIL_REGEX = re.compile(r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$")

# Modo de demostración: mostrar el OTP en la respuesta
DEMO_MODE = os.getenv("DEMO_MODE", "false").lower() == "true"


# ─── Schemas Pydantic ───────────────────────────────────────────────────────────

class SolicitudOTP(BaseModel):
    email: str

    @field_validator("email")
    @classmethod
    def validar_email(cls, v: str) -> str:
        v = v.strip().lower()
        if not EMAIL_REGEX.match(v):
            raise ValueError("Formato de correo electrónico inválido.")
        return v


class VerificacionOTP(BaseModel):
    email: str
    otp: str

    @field_validator("email")
    @classmethod
    def validar_email(cls, v: str) -> str:
        return v.strip().lower()

    @field_validator("otp")
    @classmethod
    def validar_otp(cls, v: str) -> str:
        v = v.strip()
        if not v.isdigit() or len(v) != 6:
            raise ValueError("El OTP debe ser un código numérico de 6 dígitos.")
        return v


# ─── Endpoints ─────────────────────────────────────────────────────────────────

@router.post("/send-otp", summary="Generar y enviar OTP por correo")
async def send_otp(solicitud: SolicitudOTP, db: Session = Depends(get_db)):
    """
    Genera un OTP de 6 dígitos, lo guarda en la BD con ID único y
    lo envía al correo indicado mediante SendGrid.
    
    En modo DEMO, también retorna el código en la respuesta.
    """
    # Crear el OTP en la base de datos (invalida OTPs previos del mismo email)
    otp_obj = crear_otp(db, solicitud.email)

    # Enviar el correo
    enviado = send_otp_email(solicitud.email, otp_obj.codigo)

    if not enviado:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="No se pudo enviar el correo. Verifica las credenciales SMTP.",
        )

    respuesta = {
        "mensaje": f"OTP enviado a {solicitud.email}. Válido por 5 minutos.",
        "otp_id": otp_obj.id,  # ID único del OTP en la BD
    }
    
    # En modo demostración, incluir el código en la respuesta
    if DEMO_MODE:
        respuesta["otp_codigo"] = otp_obj.codigo
        respuesta["nota"] = "⚠️ MODO DEMOSTRACIÓN: El código está visible aquí solo para pruebas"

    return respuesta


@router.post("/verify-otp", summary="Verificar OTP e iniciar sesión")
async def verify_otp(datos: VerificacionOTP, db: Session = Depends(get_db)):
    """
    Valida el OTP recibido. Si es correcto y no ha expirado, crea o
    actualiza el usuario como verificado y devuelve un token de sesión.
    """
    resultado = verificar_otp(db, datos.email, datos.otp)

    if not resultado["valido"]:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=resultado["mensaje"],
        )

    # Crear o actualizar el usuario en la BD
    usuario = db.query(Usuario).filter(Usuario.email == datos.email).first()
    if usuario is None:
        usuario = Usuario(email=datos.email, nombre=datos.email.split("@")[0], verificado=True)
        db.add(usuario)
    else:
        usuario.verificado = True
    db.commit()
    db.refresh(usuario)

    # Emitir token de sesión único
    token = str(uuid.uuid4())
    sesiones_activas[token] = {
        "email": datos.email,
        "usuario_id": usuario.id,
        "expira_en": datetime.utcnow() + timedelta(minutes=SESSION_DURATION_MINUTES),
    }

    return {
        "mensaje": resultado["mensaje"],
        "token": token,
        "usuario": usuario.to_dict(),
    }


@router.post("/logout", summary="Cerrar sesión")
async def logout(token: str):
    """Invalida el token de sesión activo."""
    if token in sesiones_activas:
        del sesiones_activas[token]
        return {"mensaje": "Sesión cerrada correctamente."}
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Token no encontrado.")
