"""
email_service.py — Servicio de envío de correos mediante SMTP con Gmail.

Utiliza las variables de entorno GMAIL_USER y GMAIL_APP_PASSWORD para
autenticarse. Se recomienda usar una contraseña de aplicación de Google
en lugar de la contraseña principal de la cuenta.
"""

import os
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

# Credenciales leídas desde variables de entorno (nunca hardcodeadas)
GMAIL_USER: str = os.getenv("GMAIL_USER", "tu_correo@gmail.com")
GMAIL_APP_PASSWORD: str = os.getenv("GMAIL_APP_PASSWORD", "tu_app_password")

# Servidor SMTP de Gmail
SMTP_HOST = "smtp.gmail.com"
SMTP_PORT = 587


def send_otp_email(destinatario: str, otp_code: str) -> bool:
    """
    Envía un correo con el código OTP al destinatario indicado.

    Parámetros
    ----------
    destinatario : str  — Dirección de correo del receptor.
    otp_code     : str  — Código OTP de 6 dígitos a enviar.

    Retorna
    -------
    bool — True si el envío fue exitoso, False en caso contrario.
    """
    try:
        # Construir el mensaje MIME con partes HTML y texto plano
        mensaje = MIMEMultipart("alternative")
        mensaje["Subject"] = "Tu código de verificación OTP"
        mensaje["From"] = GMAIL_USER
        mensaje["To"] = destinatario

        # Cuerpo en texto plano (fallback)
        cuerpo_texto = (
            f"Tu código de verificación es: {otp_code}\n"
            f"Este código expira en 5 minutos.\n"
            f"Si no solicitaste este código, ignora este mensaje."
        )

        # Cuerpo en HTML con estilos inline
        cuerpo_html = f"""
        <!DOCTYPE html>
        <html lang="es">
        <head><meta charset="UTF-8"></head>
        <body style="font-family: Arial, sans-serif; background:#f4f4f4; padding:20px;">
          <div style="max-width:480px; margin:auto; background:#fff;
                      border-radius:8px; padding:32px; box-shadow:0 2px 8px rgba(0,0,0,.1);">
            <h2 style="color:#4f46e5; margin-bottom:8px;">Verificación de identidad</h2>
            <p style="color:#555;">Usa el siguiente código para completar tu inicio de sesión:</p>
            <div style="font-size:36px; font-weight:bold; letter-spacing:8px;
                        color:#1e1b4b; text-align:center; padding:16px 0;">
              {otp_code}
            </div>
            <p style="color:#888; font-size:13px;">
              Este código es válido por <strong>5 minutos</strong>.<br>
              Si no solicitaste este código, ignora este mensaje.
            </p>
          </div>
        </body>
        </html>
        """

        mensaje.attach(MIMEText(cuerpo_texto, "plain", "utf-8"))
        mensaje.attach(MIMEText(cuerpo_html, "html", "utf-8"))

        # Conexión TLS al servidor SMTP de Gmail
        with smtplib.SMTP(SMTP_HOST, SMTP_PORT) as servidor:
            servidor.ehlo()
            servidor.starttls()
            servidor.ehlo()
            servidor.login(GMAIL_USER, GMAIL_APP_PASSWORD)
            servidor.sendmail(GMAIL_USER, destinatario, mensaje.as_string())

        return True

    except smtplib.SMTPAuthenticationError:
        print("[EMAIL ERROR] Credenciales SMTP incorrectas.")
        return False
    except smtplib.SMTPException as exc:
        print(f"[EMAIL ERROR] Error SMTP: {exc}")
        return False
    except Exception as exc:
        print(f"[EMAIL ERROR] Error inesperado: {exc}")
        return False
