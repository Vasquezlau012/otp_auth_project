"""
email_service.py — Servicio de envío de correos mediante SMTP con Gmail.

Utiliza credenciales de Gmail con Contraseña de Aplicación para enviar
correos OTP de forma segura.
"""

import os
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

# Credenciales de Gmail
GMAIL_USER = os.getenv("GMAIL_USER", "mendozajaider2003@gmail.com")
GMAIL_APP_PASSWORD = os.getenv("GMAIL_APP_PASSWORD", "htuq veze pdtt ntgv")

# Email desde el cual se enviarán los OTP
FROM_EMAIL = os.getenv("FROM_EMAIL", GMAIL_USER)


def send_otp_email(destinatario: str, otp_code: str) -> bool:
    """
    Envía un correo con el código OTP al destinatario indicado usando Gmail SMTP.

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
        mensaje["From"] = FROM_EMAIL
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
        with smtplib.SMTP("smtp.gmail.com", 587) as servidor:
            servidor.ehlo()
            servidor.starttls()
            servidor.ehlo()
            servidor.login(GMAIL_USER, GMAIL_APP_PASSWORD)
            servidor.sendmail(FROM_EMAIL, destinatario, mensaje.as_string())

        print(f"[EMAIL OK] OTP enviado a {destinatario} (Gmail SMTP)")
        return True

    except smtplib.SMTPAuthenticationError as e:
        print(f"[EMAIL ERROR] Autenticación fallida: {e}")
        return False
    except smtplib.SMTPException as exc:
        print(f"[EMAIL ERROR] Error SMTP: {exc}")
        return False
    except Exception as exc:
        print(f"[EMAIL ERROR] Error inesperado: {exc}")
        return False
