"""
main.py — Punto de entrada de la aplicación FastAPI.

Responsabilidades:
  1. Crear las tablas en la base de datos SQLite al arrancar.
  2. Registrar el middleware de autenticación OTP.
  3. Configurar CORS para permitir comunicación frontend-backend.
  4. Montar los archivos estáticos.
  5. Registrar los routers de autenticación y CRUD.
  6. Servir las vistas HTML desde /templates.
"""

import os

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

from app.database.database import Base, engine
from app.middleware.auth_middleware import OTPAuthMiddleware
from app.routes.auth import router as auth_router
from app.routes.usuarios import router as usuarios_router

# ─── Crear tablas en la BD al iniciar ──────────────────────────────────────────
# Importar modelos para que SQLAlchemy los registre en Base.metadata
import app.models  # noqa: F401 — registro de modelos

Base.metadata.create_all(bind=engine)

# ─── Instancia principal de FastAPI ────────────────────────────────────────────
app = FastAPI(
    title="OTP Auth API",
    description=(
        "Sistema de autenticación por OTP con arquitectura MVC. "
        "Backend: FastAPI + SQLAlchemy + SQLite. "
        "Frontend: HTML/CSS/JS puro con manipulación del DOM."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# ─── Middleware CORS ────────────────────────────────────────────────────────────
# Permite que el frontend (servido en cualquier origen durante desarrollo)
# se comunique con el backend sin errores de política de mismo origen.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],          # En producción: especificar dominios concretos
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Middleware de autenticación OTP ───────────────────────────────────────────
# Se registra DESPUÉS de CORS para que las peticiones preflight (OPTIONS)
# pasen sin requerir token de sesión.
app.add_middleware(OTPAuthMiddleware)

# ─── Archivos estáticos ─────────────────────────────────────────────────────────
app.mount("/static", StaticFiles(directory="static"), name="static")

# ─── Motor de plantillas Jinja2 ────────────────────────────────────────────────
templates = Jinja2Templates(directory="templates")

# ─── Routers ───────────────────────────────────────────────────────────────────
app.include_router(auth_router)
app.include_router(usuarios_router)


# ─── Vistas HTML ───────────────────────────────────────────────────────────────

@app.get("/", response_class=HTMLResponse, include_in_schema=False)
async def vista_login(request: Request):
    """Sirve la página de inicio de sesión con el formulario OTP."""
    return templates.TemplateResponse("index.html", {"request": request})


@app.get("/dashboard", response_class=HTMLResponse, include_in_schema=False)
async def vista_dashboard(request: Request):
    """Sirve el panel de administración CRUD (requiere sesión activa)."""
    return templates.TemplateResponse("dashboard.html", {"request": request})


# ─── Health check ──────────────────────────────────────────────────────────────

@app.get("/health", tags=["Sistema"])
async def health_check():
    """Verifica que el servidor esté operativo."""
    return {"estado": "OK", "version": "1.0.0"}
