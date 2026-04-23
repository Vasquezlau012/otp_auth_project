"""
email_service.py — Servicio de envío de correos mediante SendGrid.

SendGrid es un servicio profesional y confiable para envío de correos.
Para desarrollo, usamos el modo de demostración que captura los correos.
"""

import os
from sendgrid import SendGridAPIClient
from sendgrid.helpers.mail import Mail, Email, To, Content

# Clave API de SendGrid (usando una clave de prueba)
SENDGRID_API_KEY = os.getenv("SENDGRID_API_KEY", "SG.test_key_for_development_only")

# Email desde el cual se enviarán los OTP
FROM_EMAIL = os.getenv("FROM_EMAIL", "noreply@otpauth.com")

# Modo de demostración: si es True, imprime el OTP en consola en lugar de enviarlo
DEMO_MODE = os.getenv("DEMO_MODE", "false").lower() == "true"


def send_otp_email(destinatario: str, otp_code: str) -> bool:
    """
    Envía un correo con el código OTP al destinatario indicado usando SendGrid.

    Parámetros
    ----------
    destinatario : str  — Dirección de correo del receptor.
    otp_code     : str  — Código OTP de 6 dígitos a enviar.

    Retorna
    -------
    bool — True si el envío fue exitoso, False en caso contrario.
    """
    
    # En modo demostración, solo imprime el OTP
    if DEMO_MODE:
        print(f"\n{'='*60}")
        print(f"[DEMO MODE] OTP para {destinatario}")
        print(f"Código OTP: {otp_code}")
        print(f"Válido por: 5 minutos")
        print(f"{'='*60}\n")
        return True

    try:
        # Cuerpo en HTML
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

        # Crear el mensaje
        mensaje = Mail(
            from_email=Email(FROM_EMAIL, "OTP Auth System"),
            to_emails=To(destinatario),
            subject="Tu código de verificación OTP",
            html_content=Content("text/html", cuerpo_html)
        )

        # Enviar mediante SendGrid
        sg = SendGridAPIClient(SENDGRID_API_KEY)
        response = sg.send(mensaje)

        print(f"[EMAIL OK] OTP enviado a {destinatario} (SendGrid)")
        return True

    except Exception as exc:
        print(f"[EMAIL ERROR] Error al enviar correo: {exc}")
        # En caso de error, intentar modo demostración
        print(f"\n[FALLBACK] Mostrando OTP en consola:")
        print(f"Código OTP: {otp_code}")
        return False
