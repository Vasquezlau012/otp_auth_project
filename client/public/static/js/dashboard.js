/**
 * dashboard.js — Panel de administración CRUD con manipulación del DOM puro.
 *
 * Funcionalidades:
 *   - Verificación de sesión activa al cargar la página.
 *   - Listado paginado de usuarios con renderizado dinámico de tabla.
 *   - Creación de usuarios (POST /usuarios/).
 *   - Edición de usuarios (PUT /usuarios/{id}).
 *   - Eliminación de usuarios con modal de confirmación (DELETE /usuarios/{id}).
 *   - Cierre de sesión (POST /auth/logout).
 *
 * Todos los elementos del DOM se referencian por ID para cumplir con
 * el requisito de uso explícito de getElementById.
 */

"use strict";

/* ══════════════════════════════════════════════════════════════════
   REFERENCIAS AL DOM — Capturadas por getElementById
══════════════════════════════════════════════════════════════════ */

// Navbar
const navEmail       = document.getElementById("nav-email");
const btnLogout      = document.getElementById("btn-logout");

// Banner de bienvenida
const welcomeNombre  = document.getElementById("welcome-nombre");

// Sección CRUD
const btnNuevoUsuario    = document.getElementById("btn-nuevo-usuario");
const formUsuarioCard    = document.getElementById("form-usuario-card");
const formUsuarioTitulo  = document.getElementById("form-usuario-titulo");
const formUsuario        = document.getElementById("form-usuario");
const inputUsuarioId     = document.getElementById("usuario-id");      // ID oculto
const inputUsuarioNombre = document.getElementById("usuario-nombre");  // id="usuario-nombre"
const inputUsuarioEmail  = document.getElementById("usuario-email");   // id="usuario-email"
const errorNombre        = document.getElementById("error-nombre");
const errorUsuarioEmail  = document.getElementById("error-usuario-email");
const btnGuardarUsuario  = document.getElementById("btn-guardar-usuario");
const btnCancelarUsuario = document.getElementById("btn-cancelar-usuario");
const alertCrud          = document.getElementById("alert-crud");

// Tabla
const tbodyUsuarios = document.getElementById("tbody-usuarios");

// Paginación
const btnPrev      = document.getElementById("btn-prev");
const btnNext      = document.getElementById("btn-next");
const paginaInfo   = document.getElementById("pagina-info");

// Modal de eliminación
const modalEliminar        = document.getElementById("modal-eliminar");
const modalUsuarioId       = document.getElementById("modal-usuario-id");
const btnConfirmarEliminar = document.getElementById("btn-confirmar-eliminar");
const btnCancelarEliminar  = document.getElementById("btn-cancelar-eliminar");

/* ══════════════════════════════════════════════════════════════════
   ESTADO DE LA APLICACIÓN
══════════════════════════════════════════════════════════════════ */

const API_BASE    = "";
const LIMIT       = 10;          // Usuarios por página
let paginaActual  = 1;
let totalUsuarios = 0;
let modoEdicion   = false;       // false = crear, true = editar
let idEliminar    = null;        // ID del usuario a eliminar

// Leer token y datos de sesión desde sessionStorage
const token   = sessionStorage.getItem("otp_token");
const usuario = JSON.parse(sessionStorage.getItem("otp_usuario") || "null");

/* ══════════════════════════════════════════════════════════════════
   INICIALIZACIÓN — Verificar sesión al cargar
══════════════════════════════════════════════════════════════════ */

(function inicializar() {
  // Si no hay token, redirigir al login
  if (!token) {
    window.location.href = "/";
    return;
  }

  // Mostrar datos del usuario en la UI
  if (usuario) {
    navEmail.textContent = usuario.email;
    welcomeNombre.textContent = usuario.nombre || usuario.email;
  }

  // Cargar la primera página de usuarios
  cargarUsuarios();
})();

/* ══════════════════════════════════════════════════════════════════
   UTILIDADES
══════════════════════════════════════════════════════════════════ */

function toggleVisibility(el, show) {
  show ? el.classList.remove("hidden") : el.classList.add("hidden");
}

function mostrarAlerta(tipo, mensaje) {
  alertCrud.textContent = mensaje;
  alertCrud.className = `alert alert-${tipo}`;
  toggleVisibility(alertCrud, true);
  // Auto-ocultar después de 4 segundos
  setTimeout(() => toggleVisibility(alertCrud, false), 4000);
}

function mostrarErrorInput(inputEl, errorEl, mensaje) {
  errorEl.textContent = mensaje;
  inputEl.classList.add("input-error");
}

function limpiarErrorInput(inputEl, errorEl) {
  errorEl.textContent = "";
  inputEl.classList.remove("input-error");
}

function limpiarFormulario() {
  formUsuario.reset();
  inputUsuarioId.value = "";
  limpiarErrorInput(inputUsuarioNombre, errorNombre);
  limpiarErrorInput(inputUsuarioEmail, errorUsuarioEmail);
}

/**
 * Cabeceras HTTP comunes para peticiones autenticadas.
 * Incluye el token de sesión en el header X-Session-Token.
 */
function headersAutenticados() {
  return {
    "Content-Type": "application/json",
    "X-Session-Token": token,
  };
}

/**
 * Formatea una fecha ISO a formato local legible.
 * @param {string} isoString
 * @returns {string}
 */
function formatearFecha(isoString) {
  if (!isoString) return "—";
  const fecha = new Date(isoString);
  return fecha.toLocaleDateString("es-MX", {
    year: "numeric", month: "short", day: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

/* ══════════════════════════════════════════════════════════════════
   CRUD — LISTAR USUARIOS
══════════════════════════════════════════════════════════════════ */

async function cargarUsuarios() {
  const skip = (paginaActual - 1) * LIMIT;

  try {
    const respuesta = await fetch(
      `${API_BASE}/usuarios/?skip=${skip}&limit=${LIMIT}`,
      { headers: headersAutenticados() }
    );

    if (respuesta.status === 401) {
      // Sesión inválida o expirada
      sessionStorage.clear();
      window.location.href = "/";
      return;
    }

    const datos = await respuesta.json();
    totalUsuarios = datos.total || 0;
    renderizarTabla(datos.usuarios || []);
    actualizarPaginacion();

  } catch (err) {
    tbodyUsuarios.innerHTML = `
      <tr><td colspan="6" class="table-empty">
        Error al cargar usuarios. Verifica la conexión.
      </td></tr>`;
    console.error("[cargarUsuarios] Error:", err);
  }
}

/**
 * Renderiza dinámicamente las filas de la tabla de usuarios.
 * Cada fila incluye botones de edición y eliminación con el ID del usuario.
 * @param {Array} usuarios — Lista de objetos usuario.
 */
function renderizarTabla(usuarios) {
  if (usuarios.length === 0) {
    tbodyUsuarios.innerHTML = `
      <tr><td colspan="6" class="table-empty">
        No hay usuarios registrados aún.
      </td></tr>`;
    return;
  }

  // Construcción del HTML de filas usando manipulación del DOM
  const fragment = document.createDocumentFragment();

  usuarios.forEach(function (u) {
    const tr = document.createElement("tr");

    // Celda ID
    const tdId = document.createElement("td");
    tdId.textContent = u.id;
    tdId.style.fontWeight = "600";
    tdId.style.color = "#4f46e5";

    // Celda Nombre
    const tdNombre = document.createElement("td");
    tdNombre.textContent = u.nombre;

    // Celda Email
    const tdEmail = document.createElement("td");
    tdEmail.textContent = u.email;

    // Celda Verificado (badge)
    const tdVerificado = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = u.verificado ? "badge badge-success" : "badge badge-warning";
    badge.textContent = u.verificado ? "✓ Verificado" : "Pendiente";
    tdVerificado.appendChild(badge);

    // Celda Fecha
    const tdFecha = document.createElement("td");
    tdFecha.textContent = formatearFecha(u.creado_en);
    tdFecha.style.color = "#6b7280";
    tdFecha.style.fontSize = "0.8rem";

    // Celda Acciones
    const tdAcciones = document.createElement("td");
    const divBtns = document.createElement("div");
    divBtns.className = "action-btns";

    // Botón Editar — referencia al ID del usuario
    const btnEditar = document.createElement("button");
    btnEditar.className = "btn btn-sm btn-edit";
    btnEditar.textContent = "Editar";
    btnEditar.dataset.id = u.id;  // Almacena el ID en data-attribute
    btnEditar.addEventListener("click", function () {
      abrirFormularioEdicion(u);
    });

    // Botón Eliminar — referencia al ID del usuario
    const btnEliminar = document.createElement("button");
    btnEliminar.className = "btn btn-sm btn-delete";
    btnEliminar.textContent = "Eliminar";
    btnEliminar.dataset.id = u.id;
    btnEliminar.addEventListener("click", function () {
      abrirModalEliminar(u.id);
    });

    divBtns.appendChild(btnEditar);
    divBtns.appendChild(btnEliminar);
    tdAcciones.appendChild(divBtns);

    tr.appendChild(tdId);
    tr.appendChild(tdNombre);
    tr.appendChild(tdEmail);
    tr.appendChild(tdVerificado);
    tr.appendChild(tdFecha);
    tr.appendChild(tdAcciones);

    fragment.appendChild(tr);
  });

  tbodyUsuarios.innerHTML = "";
  tbodyUsuarios.appendChild(fragment);
}

/* ══════════════════════════════════════════════════════════════════
   CRUD — FORMULARIO DE CREACIÓN / EDICIÓN
══════════════════════════════════════════════════════════════════ */

btnNuevoUsuario.addEventListener("click", function () {
  modoEdicion = false;
  limpiarFormulario();
  formUsuarioTitulo.textContent = "Crear nuevo usuario";
  inputUsuarioEmail.disabled = false;
  toggleVisibility(formUsuarioCard, true);
  inputUsuarioNombre.focus();
});

btnCancelarUsuario.addEventListener("click", function () {
  toggleVisibility(formUsuarioCard, false);
  limpiarFormulario();
});

/**
 * Abre el formulario en modo edición y rellena los campos con los
 * datos del usuario seleccionado, usando su ID único.
 * @param {Object} u — Objeto usuario.
 */
function abrirFormularioEdicion(u) {
  modoEdicion = true;
  limpiarFormulario();
  formUsuarioTitulo.textContent = `Editar usuario #${u.id}`;

  // Rellenar campos usando getElementById
  document.getElementById("usuario-id").value     = u.id;
  document.getElementById("usuario-nombre").value = u.nombre;
  document.getElementById("usuario-email").value  = u.email;
  document.getElementById("usuario-email").disabled = true; // No se puede cambiar el email

  toggleVisibility(formUsuarioCard, true);
  inputUsuarioNombre.focus();
}

/* ── Envío del formulario (crear o actualizar) ───────────────────── */
formUsuario.addEventListener("submit", async function (event) {
  event.preventDefault();

  // Captura de valores usando getElementById
  const id     = document.getElementById("usuario-id").value;
  const nombre = document.getElementById("usuario-nombre").value.trim();
  const email  = document.getElementById("usuario-email").value.trim();

  // Validaciones frontend
  let valido = true;

  if (!nombre || nombre.length < 2) {
    mostrarErrorInput(inputUsuarioNombre, errorNombre, "El nombre debe tener al menos 2 caracteres.");
    valido = false;
  } else {
    limpiarErrorInput(inputUsuarioNombre, errorNombre);
  }

  if (!modoEdicion) {
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      mostrarErrorInput(inputUsuarioEmail, errorUsuarioEmail, "Ingresa un correo electrónico válido.");
      valido = false;
    } else {
      limpiarErrorInput(inputUsuarioEmail, errorUsuarioEmail);
    }
  }

  if (!valido) return;

  btnGuardarUsuario.disabled = true;
  btnGuardarUsuario.textContent = "Guardando...";

  try {
    let respuesta, datos;

    if (modoEdicion) {
      // PUT /usuarios/{id} — Actualizar usuario por ID
      respuesta = await fetch(`${API_BASE}/usuarios/${id}`, {
        method: "PUT",
        headers: headersAutenticados(),
        body: JSON.stringify({ nombre }),
      });
    } else {
      // POST /usuarios/ — Crear nuevo usuario
      respuesta = await fetch(`${API_BASE}/usuarios/`, {
        method: "POST",
        headers: headersAutenticados(),
        body: JSON.stringify({ nombre, email }),
      });
    }

    datos = await respuesta.json();

    if (!respuesta.ok) {
      mostrarAlerta("error", datos.detail || "Error al guardar el usuario.");
      return;
    }

    mostrarAlerta("success", modoEdicion
      ? `Usuario #${id} actualizado correctamente.`
      : "Usuario creado exitosamente.");

    toggleVisibility(formUsuarioCard, false);
    limpiarFormulario();
    cargarUsuarios();

  } catch (err) {
    mostrarAlerta("error", "Error de conexión al guardar el usuario.");
    console.error("[guardar-usuario] Error:", err);
  } finally {
    btnGuardarUsuario.disabled = false;
    btnGuardarUsuario.textContent = "Guardar";
  }
});

/* ══════════════════════════════════════════════════════════════════
   CRUD — ELIMINACIÓN CON MODAL DE CONFIRMACIÓN
══════════════════════════════════════════════════════════════════ */

/**
 * Abre el modal de confirmación mostrando el ID del usuario a eliminar.
 * @param {number} id — ID único del usuario.
 */
function abrirModalEliminar(id) {
  idEliminar = id;
  // Mostrar el ID en el modal usando getElementById
  document.getElementById("modal-usuario-id").textContent = id;
  toggleVisibility(modalEliminar, true);
}

btnCancelarEliminar.addEventListener("click", function () {
  idEliminar = null;
  toggleVisibility(modalEliminar, false);
});

btnConfirmarEliminar.addEventListener("click", async function () {
  if (!idEliminar) return;

  btnConfirmarEliminar.disabled = true;
  btnConfirmarEliminar.textContent = "Eliminando...";

  try {
    const respuesta = await fetch(`${API_BASE}/usuarios/${idEliminar}`, {
      method: "DELETE",
      headers: headersAutenticados(),
    });

    const datos = await respuesta.json();

    if (!respuesta.ok) {
      mostrarAlerta("error", datos.detail || "Error al eliminar el usuario.");
      return;
    }

    mostrarAlerta("success", `Usuario #${idEliminar} eliminado correctamente.`);
    toggleVisibility(modalEliminar, false);
    idEliminar = null;

    // Si era el último de la página, retroceder una página
    const skip = (paginaActual - 1) * LIMIT;
    if (skip >= totalUsuarios - 1 && paginaActual > 1) {
      paginaActual--;
    }
    cargarUsuarios();

  } catch (err) {
    mostrarAlerta("error", "Error de conexión al eliminar el usuario.");
    console.error("[eliminar-usuario] Error:", err);
  } finally {
    btnConfirmarEliminar.disabled = false;
    btnConfirmarEliminar.textContent = "Eliminar";
  }
});

// Cerrar modal al hacer clic fuera del contenido
modalEliminar.addEventListener("click", function (e) {
  if (e.target === modalEliminar) {
    idEliminar = null;
    toggleVisibility(modalEliminar, false);
  }
});

/* ══════════════════════════════════════════════════════════════════
   PAGINACIÓN
══════════════════════════════════════════════════════════════════ */

function actualizarPaginacion() {
  const totalPaginas = Math.ceil(totalUsuarios / LIMIT) || 1;
  paginaInfo.textContent = `Página ${paginaActual} de ${totalPaginas} (${totalUsuarios} usuarios)`;
  btnPrev.disabled = paginaActual <= 1;
  btnNext.disabled = paginaActual >= totalPaginas;
}

btnPrev.addEventListener("click", function () {
  if (paginaActual > 1) {
    paginaActual--;
    cargarUsuarios();
  }
});

btnNext.addEventListener("click", function () {
  const totalPaginas = Math.ceil(totalUsuarios / LIMIT);
  if (paginaActual < totalPaginas) {
    paginaActual++;
    cargarUsuarios();
  }
});

/* ══════════════════════════════════════════════════════════════════
   CIERRE DE SESIÓN
══════════════════════════════════════════════════════════════════ */

btnLogout.addEventListener("click", async function () {
  btnLogout.disabled = true;
  btnLogout.textContent = "Cerrando...";

  try {
    await fetch(`${API_BASE}/auth/logout?token=${encodeURIComponent(token)}`, {
      method: "POST",
    });
  } catch (_) {
    // Ignorar errores de red al cerrar sesión
  } finally {
    sessionStorage.clear();
    window.location.href = "/";
  }
});
