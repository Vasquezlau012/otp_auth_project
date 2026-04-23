import nodemailer from "nodemailer";

// Configurar transporte SMTP con Gmail
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.GMAIL_USER || "mendozajaider2003@gmail.com",
    pass: process.env.GMAIL_APP_PASSWORD || "htuq veze pdtt ntgv",
  },
});

/**
 * Enviar OTP por correo
 */
export async function sendOtpEmail(email: string, otpCode: string): Promise<boolean> {
  try {
    const mailOptions = {
      from: process.env.GMAIL_USER || "mendozajaider2003@gmail.com",
      to: email,
      subject: "Tu código de verificación OTP",
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="UTF-8">
            <style>
              body { font-family: Arial, sans-serif; background-color: #f5f5f5; }
              .container { max-width: 600px; margin: 0 auto; background-color: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
              .header { text-align: center; color: #333; margin-bottom: 30px; }
              .code-box { background-color: #f0f0f0; padding: 20px; border-radius: 8px; text-align: center; margin: 20px 0; }
              .otp-code { font-size: 36px; font-weight: bold; color: #4F46E5; letter-spacing: 5px; font-family: monospace; }
              .expiry { color: #666; font-size: 14px; margin-top: 15px; }
              .footer { text-align: center; color: #999; font-size: 12px; margin-top: 30px; border-top: 1px solid #eee; padding-top: 20px; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>🔐 Código de Verificación</h1>
              </div>
              
              <p>Hola,</p>
              <p>Se ha solicitado un código de verificación para tu cuenta. Aquí está tu código OTP:</p>
              
              <div class="code-box">
                <div class="otp-code">${otpCode}</div>
              </div>
              
              <p class="expiry">⏰ Este código expira en 5 minutos. No lo compartas con nadie.</p>
              
              <p>Si no solicitaste este código, ignora este correo.</p>
              
              <div class="footer">
                <p>© 2026 OTP Auth System. Todos los derechos reservados.</p>
              </div>
            </div>
          </body>
        </html>
      `,
      text: `Tu código OTP es: ${otpCode}\n\nEste código expira en 5 minutos.`,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`[EMAIL OK] Correo enviado a ${email}. Message ID: ${info.messageId}`);
    return true;
  } catch (error: any) {
    console.error(`[EMAIL ERROR] No se pudo enviar correo a ${email}:`, error.message);
    throw new Error(`Error al enviar correo: ${error.message}`);
  }
}

/**
 * Verificar conexión SMTP
 */
export async function verifySmtpConnection(): Promise<boolean> {
  try {
    await transporter.verify();
    console.log("[SMTP] Conexión verificada correctamente");
    return true;
  } catch (error: any) {
    console.error("[SMTP] Error de conexión:", error.message);
    return false;
  }
}
