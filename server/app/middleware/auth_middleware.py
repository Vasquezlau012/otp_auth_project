"""
auth_middleware.py — Middleware de validación de sesión OTP.

Intercepta TODAS las peticiones entrantes y verifica que aquellas
dirigidas a rutas protegidas incluyan un token de sesión válido en el
header HTTP 'X-Session-Token'.

Rutas públicas (no requieren token):
  - /auth/*        — Endpoints de autenticación OTP.
  - /static/*      — Archivos estáticos (JS, CSS).
  - /              — Página principal (formulario de login).
  - /dashboard     — Página del panel (el JS valida la sesión).
  - /docs          — Documentación Swagger UI.
  - /openapi.json  — Esquema OpenAPI.

Rutas protegidas (requieren header X-Session-Token):
  - /usuarios/*    — CRUD de usuarios.
  - /api/*         — Cualquier otra ruta de API.
"""

from datetime import datetime

from fastapi import Request, status
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

# Prefijos de rutas que NO requieren autenticación (excluye "/" para evitar
# que coincida con "/usuarios", "/auth", etc.)
RUTAS_PUBLICAS_PREFIJOS: tuple[str, ...] = (
    "/auth/",
    "/static/",
    "/dashboard",
    "/docs",
    "/openapi.json",
    "/redoc",
    "/favicon.ico",
    "/health",
)


class OTPAuthMiddleware(BaseHTTPMiddleware):
    """
    Middleware ASGI que valida el token de sesión en rutas protegidas.

    Flujo de validación
    -------------------
    1. Determinar si la ruta es pública → dejar pasar sin validación.
    2. Leer el header 'X-Session-Token'.
    3. Buscar el token en el diccionario de sesiones activas importado
       dinámicamente para evitar importaciones circulares.
    4. Verificar que la sesión no haya expirado.
    5. Inyectar los datos de sesión en request.state para uso posterior.
    """

    async def dispatch(self, request: Request, call_next):
        ruta = request.url.path

        # ── 1. Verificar si la ruta es pública ──────────────────────────────
        # La ruta raíz "/" se compara exactamente para no incluir "/usuarios/"
        es_publica = (
            ruta == "/"
            or any(ruta.startswith(prefijo) for prefijo in RUTAS_PUBLICAS_PREFIJOS)
        )

        if es_publica:
            return await call_next(request)

        # ── 2. Leer el token del header ──────────────────────────────────────
        token = request.headers.get("X-Session-Token")
        if not token:
            return JSONResponse(
                status_code=status.HTTP_401_UNAUTHORIZED,
                content={
                    "error": "No autorizado",
                    "detalle": "Se requiere el header 'X-Session-Token' para acceder a este recurso.",
                },
            )

        # ── 3. Importación diferida para evitar ciclos ───────────────────────
        from app.routes.auth import sesiones_activas

        sesion = sesiones_activas.get(token)
        if sesion is None:
            return JSONResponse(
                status_code=status.HTTP_401_UNAUTHORIZED,
                content={
                    "error": "Token inválido",
                    "detalle": "El token de sesión no existe o ya fue invalidado.",
                },
            )

        # ── 4. Verificar expiración ──────────────────────────────────────────
        if datetime.utcnow() > sesion["expira_en"]:
            del sesiones_activas[token]
            return JSONResponse(
                status_code=status.HTTP_401_UNAUTHORIZED,
                content={
                    "error": "Sesión expirada",
                    "detalle": "Tu sesión ha expirado. Por favor, vuelve a autenticarte.",
                },
            )

        # ── 5. Inyectar datos de sesión en request.state ─────────────────────
        request.state.sesion = sesion
        request.state.token = token

        # Continuar con el siguiente handler
        response = await call_next(request)
        return response
