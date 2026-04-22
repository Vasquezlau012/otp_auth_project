/**
 * auth.js — Lógica de autenticación OTP con manipulación del DOM puro.
 *
 * Flujo de usuario:
 *   1. El usuario ingresa su email → se captura con getElementById("email").
 *   2. Se llama a POST /auth/send-otp → el backend genera y envía el OTP.
 *   3. El usuario ingresa el OTP → se captura con getElementById("otp").
 *   4. Se llama a POST /auth/verify-otp → el backend valida el código.
 *   5. Si es válido, se guarda el token en sessionStorage y se redirige
 *      al dashboard.
 *
 * Todos los elementos del DOM se referencian por ID para cumplir con
 * el requisito de uso explícito de getElementById.
 */

"use strict";

/* ══════════════════════════════════════════════════════════════════
   REFERENCIAS AL DOM — Capturadas una sola vez al cargar el script
══════════════════════════════════════════════════════════════════ */

// ── Paso 1: Formulario de email ──────────────────────────────────
const stepEmail      = document.getElementById("step-email");
const formEmail      = document.getElementById("form-email");
const inputEmail     = document.getElementById("email");           // id="email"
const errorEmail     = document.getElementById("error-email");
const btnSendOTP     = document.getElementById("btn-send-otp");
const btnSendText    = document.getElementById("btn-send-text");
const btnSendSpinner = document.getElementById("btn-send-spinner");
const alertEmail     = document.getElementById("alert-email");

// ── Paso 2: Formulario de OTP ────────────────────────────────────
const stepOTP         = document.getElementById("step-otp");
const formOTP         = document.getElementById("form-otp");
const inputOTP        = document.getElementById("otp");            // id="otp"
const errorOTP        = document.getElementById("error-otp");
const btnVerifyOTP    = document.getElementById("btn-verify-otp");
const btnVerifyText   = document.getElementById("btn-verify-text");
const btnVerifySpinner= document.getElementById("btn-verify-spinner");
const alertOTP        = document.getElementById("alert-otp");
const otpEmailDisplay = document.getElementById("otp-email-display");
const btnResend       = document.getElementById("btn-resend");
const btnChangeEmail  = document.getElementById("btn-change-email");
const timerDisplay    = document.getElementById("timer-display");
const otpTimer        = document.getElementById("otp-timer");

/* ══════════════════════════════════════════════════════════════════
   ESTADO DE LA APLICACIÓN
══════════════════════════════════════════════════════════════════ */

const API_BASE = "";        // Mismo origen; cambiar si el backend está en otro puerto
let emailActual = "";       // Email ingresado en el paso 1
let timerInterval = null;   // Referencia al intervalo del temporizador

/* ══════════════════════════════════════════════════════════════════
   UTILIDADES
══════════════════════════════════════════════════════════════════ */

/**
 * Muestra u oculta un elemento usando la clase CSS "hidden".
 * @param {HTMLElement} el  — Elemento a manipular.
 * @param {boolean}     show — true para mostrar, false para ocultar.
 */
function toggleVisibility(el, show) {
  if (show) {
    el.classList.remove("hidden");
  } else {
    el.classList.add("hidden");
  }
}

/**
 * Muestra una alerta con tipo y mensaje dados.
 * @param {HTMLElement} alertEl — Contenedor de la alerta.
 * @param {"success"|"error"|"info"} tipo — Tipo visual de la alerta.
 * @param {string} mensaje — Texto a mostrar.
 */
function mostrarAlerta(alertEl, tipo, mensaje) {
  alertEl.textContent = mensaje;
  alertEl.className = `alert alert-${tipo}`;
  toggleVisibility(alertEl, true);
}

/** Limpia y oculta una alerta. */
function limpiarAlerta(alertEl) {
  alertEl.textContent = "";
  alertEl.className = "alert hidden";
}

/**
 * Muestra un mensaje de error bajo un input y aplica estilos de error.
 * @param {HTMLElement} inputEl — Input con error.
 * @param {HTMLElement} errorEl — Span donde mostrar el mensaje.
 * @param {string}      mensaje — Texto del error.
 */
function mostrarErrorInput(inputEl, errorEl, mensaje) {
  errorEl.textContent = mensaje;
  inputEl.classList.add("input-error");
}

/** Limpia el error de un input. */
function limpiarErrorInput(inputEl, errorEl) {
  errorEl.textContent = "";
  inputEl.classList.remove("input-error");
}

/**
 * Activa o desactiva el estado de carga de un botón.
 * @param {HTMLElement} btn     — Botón a modificar.
 * @param {HTMLElement} textEl  — Span con el texto del botón.
 * @param {HTMLElement} spinner — Span con el spinner.
 * @param {boolean}     loading — true para activar carga.
 */
function setLoading(btn, textEl, spinner, loading) {
  btn.disabled = loading;
  toggleVisibility(textEl, !loading);
  toggleVisibility(spinner, loading);
}

/**
 * Valida el formato de un correo electrónico.
 * @param {string} email
 * @returns {boolean}
 */
function esEmailValido(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/**
 * Valida que el OTP sea exactamente 6 dígitos numéricos.
 * @param {string} otp
 * @returns {boolean}
 */
function esOTPValido(otp) {
  return /^\d{6}$/.test(otp.trim());
}

/* ══════════════════════════════════════════════════════════════════
   TEMPORIZADOR DE EXPIRACIÓN OTP (5 minutos = 300 segundos)
══════════════════════════════════════════════════════════════════ */

/**
 * Inicia el temporizador de cuenta regresiva de 5 minutos.
 * Cuando llega a 0 deshabilita el botón de verificación.
 */
function iniciarTemporizador() {
  detenerTemporizador();
  let segundosRestantes = 5 * 60; // 300 segundos

  otpTimer.classList.remove("expired");

  function actualizar() {
    const minutos = Math.floor(segundosRestantes / 60);
    const segundos = segundosRestantes % 60;
    timerDisplay.textContent =
      `${String(minutos).padStart(2, "0")}:${String(segundos).padStart(2, "0")}`;

    if (segundosRestantes <= 0) {
      detenerTemporizador();
      timerDisplay.textContent = "00:00";
      otpTimer.classList.add("expired");
      btnVerifyOTP.disabled = true;
      mostrarAlerta(alertOTP, "error", "El código OTP ha expirado. Solicita uno nuevo.");
    }
    segundosRestantes--;
  }

  actualizar();
  timerInterval = setInterval(actualizar, 1000);
}

/** Detiene el temporizador activo. */
function detenerTemporizador() {
  if (timerInterval !== null) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

/* ══════════════════════════════════════════════════════════════════
   PASO 1 — ENVÍO DEL OTP AL CORREO
══════════════════════════════════════════════════════════════════ */

formEmail.addEventListener("submit", async function (event) {
  event.preventDefault();
  limpiarAlerta(alertEmail);
  limpiarErrorInput(inputEmail, errorEmail);

  // Captura del valor usando getElementById (requisito explícito del DOM)
  const email = document.getElementById("email").value.trim();

  // ── Validación en el frontend ────────────────────────────────────
  if (!email) {
    mostrarErrorInput(inputEmail, errorEmail, "El correo electrónico es obligatorio.");
    inputEmail.focus();
    return;
  }

  if (!esEmailValido(email)) {
    mostrarErrorInput(inputEmail, errorEmail, "Ingresa un correo electrónico válido.");
    inputEmail.focus();
    return;
  }

  // ── Llamada al backend ───────────────────────────────────────────
  setLoading(btnSendOTP, btnSendText, btnSendSpinner, true);

  try {
    const respuesta = await fetch(`${API_BASE}/auth/send-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });

    const datos = await respuesta.json();

    if (!respuesta.ok) {
      mostrarAlerta(alertEmail, "error", datos.detail || "Error al enviar el OTP.");
      return;
    }

    // ── Transición al paso 2 ─────────────────────────────────────
    emailActual = email;
    otpEmailDisplay.textContent = email;

    toggleVisibility(stepEmail, false);
    toggleVisibility(stepOTP, true);

    // Limpiar el input OTP y enfocar
    document.getElementById("otp").value = "";
    limpiarErrorInput(inputOTP, errorOTP);
    limpiarAlerta(alertOTP);
    btnVerifyOTP.disabled = false;

    iniciarTemporizador();
    inputOTP.focus();

  } catch (err) {
    mostrarAlerta(alertEmail, "error", "Error de conexión. Verifica que el servidor esté activo.");
    console.error("[send-otp] Error:", err);
  } finally {
    setLoading(btnSendOTP, btnSendText, btnSendSpinner, false);
  }
});

/* ══════════════════════════════════════════════════════════════════
   PASO 2 — VERIFICACIÓN DEL OTP
══════════════════════════════════════════════════════════════════ */

formOTP.addEventListener("submit", async function (event) {
  event.preventDefault();
  limpiarAlerta(alertOTP);
  limpiarErrorInput(inputOTP, errorOTP);

  // Captura del valor usando getElementById (requisito explícito del DOM)
  const otp = document.getElementById("otp").value.trim();

  // ── Validación en el frontend ────────────────────────────────────
  if (!otp) {
    mostrarErrorInput(inputOTP, errorOTP, "El código OTP es obligatorio.");
    inputOTP.focus();
    return;
  }

  if (!esOTPValido(otp)) {
    mostrarErrorInput(inputOTP, errorOTP, "El código debe ser exactamente 6 dígitos numéricos.");
    inputOTP.focus();
    return;
  }

  // ── Llamada al backend ───────────────────────────────────────────
  setLoading(btnVerifyOTP, btnVerifyText, btnVerifySpinner, true);

  try {
    const respuesta = await fetch(`${API_BASE}/auth/verify-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: emailActual, otp }),
    });

    const datos = await respuesta.json();

    if (!respuesta.ok) {
      mostrarAlerta(alertOTP, "error", datos.detail || "Código OTP incorrecto.");
      inputOTP.value = "";
      inputOTP.focus();
      return;
    }

    // ── Autenticación exitosa ────────────────────────────────────
    detenerTemporizador();

    // Guardar token y datos de usuario en sessionStorage
    sessionStorage.setItem("otp_token", datos.token);
    sessionStorage.setItem("otp_usuario", JSON.stringify(datos.usuario));

    mostrarAlerta(alertOTP, "success", "✓ Verificación exitosa. Redirigiendo...");

    // Redirigir al dashboard tras 1.2 segundos
    setTimeout(() => {
      window.location.href = "/dashboard";
    }, 1200);

  } catch (err) {
    mostrarAlerta(alertOTP, "error", "Error de conexión. Verifica que el servidor esté activo.");
    console.error("[verify-otp] Error:", err);
  } finally {
    setLoading(btnVerifyOTP, btnVerifyText, btnVerifySpinner, false);
  }
});

/* ══════════════════════════════════════════════════════════════════
   ACCIONES SECUNDARIAS
══════════════════════════════════════════════════════════════════ */

// Reenviar OTP: simula un nuevo envío usando el email actual
btnResend.addEventListener("click", async function () {
  if (!emailActual) return;

  limpiarAlerta(alertOTP);
  btnResend.disabled = true;

  try {
    const respuesta = await fetch(`${API_BASE}/auth/send-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: emailActual }),
    });

    const datos = await respuesta.json();

    if (respuesta.ok) {
      document.getElementById("otp").value = "";
      btnVerifyOTP.disabled = false;
      iniciarTemporizador();
      mostrarAlerta(alertOTP, "info", "Nuevo código enviado a tu correo.");
    } else {
      mostrarAlerta(alertOTP, "error", datos.detail || "No se pudo reenviar el código.");
    }
  } catch (err) {
    mostrarAlerta(alertOTP, "error", "Error de conexión al reenviar el código.");
  } finally {
    // Habilitar el botón de reenvío después de 30 segundos
    setTimeout(() => { btnResend.disabled = false; }, 30000);
  }
});

// Cambiar email: volver al paso 1
btnChangeEmail.addEventListener("click", function (e) {
  e.preventDefault();
  detenerTemporizador();
  toggleVisibility(stepOTP, false);
  toggleVisibility(stepEmail, true);
  limpiarAlerta(alertEmail);
  inputEmail.focus();
});

// Permitir solo dígitos en el input OTP (validación en tiempo real)
inputOTP.addEventListener("input", function () {
  this.value = this.value.replace(/\D/g, "").slice(0, 6);
  limpiarErrorInput(inputOTP, errorOTP);
});

// Limpiar error de email al escribir
inputEmail.addEventListener("input", function () {
  limpiarErrorInput(inputEmail, errorEmail);
  limpiarAlerta(alertEmail);
});
