"""
usuarios.py — Controlador CRUD para el recurso 'usuarios'.

Endpoints:
  GET    /usuarios/          — Listar todos los usuarios.
  GET    /usuarios/{id}      — Obtener usuario por ID.
  POST   /usuarios/          — Crear nuevo usuario.
  PUT    /usuarios/{id}      — Actualizar usuario existente.
  DELETE /usuarios/{id}      — Eliminar usuario.

Todos los endpoints requieren el header X-Session-Token con un token
válido emitido por /auth/verify-otp (validado por el middleware).
"""

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, field_validator
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.models.user import Usuario

router = APIRouter(prefix="/usuarios", tags=["CRUD Usuarios"])


# ─── Schemas Pydantic ───────────────────────────────────────────────────────────

class UsuarioCrear(BaseModel):
    email: str
    nombre: str

    @field_validator("email")
    @classmethod
    def normalizar_email(cls, v: str) -> str:
        return v.strip().lower()

    @field_validator("nombre")
    @classmethod
    def validar_nombre(cls, v: str) -> str:
        v = v.strip()
        if len(v) < 2:
            raise ValueError("El nombre debe tener al menos 2 caracteres.")
        return v


class UsuarioActualizar(BaseModel):
    nombre: str | None = None
    verificado: bool | None = None

    @field_validator("nombre")
    @classmethod
    def validar_nombre(cls, v: str | None) -> str | None:
        if v is not None:
            v = v.strip()
            if len(v) < 2:
                raise ValueError("El nombre debe tener al menos 2 caracteres.")
        return v


# ─── Endpoints CRUD ─────────────────────────────────────────────────────────────

@router.get("/", summary="Listar todos los usuarios")
async def listar_usuarios(
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db),
):
    """
    Retorna una lista paginada de usuarios.
    - skip  : número de registros a omitir (offset).
    - limit : máximo de registros a retornar.
    """
    usuarios = db.query(Usuario).offset(skip).limit(limit).all()
    return {
        "total": db.query(Usuario).count(),
        "usuarios": [u.to_dict() for u in usuarios],
    }


@router.get("/{usuario_id}", summary="Obtener usuario por ID")
async def obtener_usuario(usuario_id: int, db: Session = Depends(get_db)):
    """
    Busca un usuario por su ID único (primary key autoincremental).
    Retorna 404 si no existe.
    """
    usuario = db.query(Usuario).filter(Usuario.id == usuario_id).first()
    if usuario is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Usuario con ID {usuario_id} no encontrado.",
        )
    return usuario.to_dict()


@router.post("/", status_code=status.HTTP_201_CREATED, summary="Crear nuevo usuario")
async def crear_usuario(datos: UsuarioCrear, db: Session = Depends(get_db)):
    """
    Crea un nuevo usuario. El ID se asigna automáticamente (autoincrement).
    Retorna 409 si el email ya está registrado.
    """
    existente = db.query(Usuario).filter(Usuario.email == datos.email).first()
    if existente:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"El email '{datos.email}' ya está registrado.",
        )
    nuevo = Usuario(email=datos.email, nombre=datos.nombre)
    db.add(nuevo)
    db.commit()
    db.refresh(nuevo)
    return {"mensaje": "Usuario creado exitosamente.", "usuario": nuevo.to_dict()}


@router.put("/{usuario_id}", summary="Actualizar usuario existente")
async def actualizar_usuario(
    usuario_id: int,
    datos: UsuarioActualizar,
    db: Session = Depends(get_db),
):
    """
    Actualiza los campos proporcionados del usuario identificado por su ID.
    Solo se modifican los campos incluidos en el cuerpo de la petición.
    """
    usuario = db.query(Usuario).filter(Usuario.id == usuario_id).first()
    if usuario is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Usuario con ID {usuario_id} no encontrado.",
        )
    if datos.nombre is not None:
        usuario.nombre = datos.nombre
    if datos.verificado is not None:
        usuario.verificado = datos.verificado

    db.commit()
    db.refresh(usuario)
    return {"mensaje": "Usuario actualizado.", "usuario": usuario.to_dict()}


@router.delete("/{usuario_id}", summary="Eliminar usuario")
async def eliminar_usuario(usuario_id: int, db: Session = Depends(get_db)):
    """
    Elimina permanentemente el usuario con el ID indicado.
    Retorna 404 si no existe.
    """
    usuario = db.query(Usuario).filter(Usuario.id == usuario_id).first()
    if usuario is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Usuario con ID {usuario_id} no encontrado.",
        )
    db.delete(usuario)
    db.commit()
    return {"mensaje": f"Usuario con ID {usuario_id} eliminado correctamente."}
