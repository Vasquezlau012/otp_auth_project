import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Loader2 } from "lucide-react";

interface OTPResponse {
  mensaje: string;
  otp_id: number;
  otp_codigo?: string;
}

interface VerifyResponse {
  mensaje: string;
  token: string;
  usuario: {
    id: number;
    email: string;
    nombre: string;
    verificado: boolean;
  };
}

export default function OTPAuthPage() {
  const [step, setStep] = useState<"email" | "otp">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [timeLeft, setTimeLeft] = useState(300); // 5 minutos
  const [user, setUser] = useState<any>(null);

  // Temporizador para OTP
  useEffect(() => {
    if (step !== "otp" || timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setError("El código OTP ha expirado. Solicita uno nuevo.");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [step, timeLeft]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const response = await fetch("/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data: OTPResponse = await response.json();

      if (!response.ok) {
        throw new Error(data.mensaje || "Error al enviar OTP");
      }

      setSuccess(`✅ ${data.mensaje}`);
      if (data.otp_codigo) {
        console.log(`[DEMO] OTP: ${data.otp_codigo}`);
        setSuccess(`✅ ${data.mensaje}\n[DEMO] Código: ${data.otp_codigo}`);
      }

      setTimeout(() => {
        setStep("otp");
        setTimeLeft(300);
      }, 1000);
    } catch (err: any) {
      setError(err.message || "Error al enviar el código");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const response = await fetch("/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp }),
      });

      const data: VerifyResponse = await response.json();

      if (!response.ok) {
        throw new Error(data.mensaje || "Código OTP incorrecto");
      }

      localStorage.setItem("sessionToken", data.token);
      localStorage.setItem("user", JSON.stringify(data.usuario));
      setUser(data.usuario);
      setSuccess(`✅ ${data.mensaje}`);

      setTimeout(() => {
        window.location.href = "/dashboard";
      }, 1500);
    } catch (err: any) {
      setError(err.message || "Error al verificar el código");
      setOtp("");
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data: OTPResponse = await response.json();

      if (!response.ok) {
        throw new Error(data.mensaje || "Error al reenviar OTP");
      }

      setSuccess("✅ Código reenviado a tu correo");
      setOtp("");
      setTimeLeft(300);
      if (data.otp_codigo) {
        console.log(`[DEMO] OTP: ${data.otp_codigo}`);
      }
    } catch (err: any) {
      setError(err.message || "Error al reenviar el código");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-blue-50 p-4">
      <Card className="w-full max-w-md shadow-xl">
        <div className="p-8">
          {/* Pantalla 1: Ingreso de correo */}
          {step === "email" && (
            <div className="space-y-6">
              <div className="text-center">
                <div className="text-5xl mb-4">🔐</div>
                <h1 className="text-3xl font-bold text-indigo-600 mb-2">
                  Verificación OTP
                </h1>
                <p className="text-gray-600">
                  Ingresa tu correo para recibir el código de acceso
                </p>
              </div>

              <form onSubmit={handleSendOTP} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Correo electrónico
                  </label>
                  <Input
                    type="email"
                    id="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="usuario@ejemplo.com"
                    required
                    disabled={loading}
                    className="w-full"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={loading || !email}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white"
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Enviando...
                    </>
                  ) : (
                    "Enviar código OTP"
                  )}
                </Button>
              </form>

              {error && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                  {error}
                </div>
              )}
              {success && (
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm whitespace-pre-wrap">
                  {success}
                </div>
              )}
            </div>
          )}

          {/* Pantalla 2: Ingreso de OTP */}
          {step === "otp" && (
            <div className="space-y-6">
              <div className="text-center">
                <div className="text-5xl mb-4">📧</div>
                <h1 className="text-3xl font-bold text-indigo-600 mb-2">
                  Código de Verificación
                </h1>
                <p className="text-gray-600">
                  Se envió un código a <strong>{email}</strong>
                </p>
              </div>

              <form onSubmit={handleVerifyOTP} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Ingresa el código de 6 dígitos
                  </label>
                  <Input
                    type="text"
                    id="otp"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="000000"
                    maxLength={6}
                    pattern="[0-9]{6}"
                    required
                    disabled={loading || timeLeft === 0}
                    className="w-full text-center text-2xl tracking-widest font-mono"
                  />
                </div>

                <div className={`text-center font-semibold ${timeLeft <= 60 ? "text-red-600" : "text-gray-600"}`}>
                  Expira en: {formatTime(timeLeft)}
                </div>

                <Button
                  type="submit"
                  disabled={loading || otp.length !== 6 || timeLeft === 0}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white"
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Verificando...
                    </>
                  ) : (
                    "Verificar código"
                  )}
                </Button>

                <Button
                  type="button"
                  onClick={handleResendOTP}
                  disabled={loading}
                  variant="outline"
                  className="w-full"
                >
                  Reenviar código
                </Button>

                <Button
                  type="button"
                  onClick={() => {
                    setStep("email");
                    setError("");
                    setSuccess("");
                  }}
                  variant="ghost"
                  className="w-full text-indigo-600"
                >
                  ← Cambiar correo
                </Button>
              </form>

              {error && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                  {error}
                </div>
              )}
              {success && (
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
                  {success}
                </div>
              )}
            </div>
          )}

          {/* Pantalla 3: Éxito */}
          {user && (
            <div className="space-y-6 text-center">
              <div className="text-5xl mb-4">✅</div>
              <h1 className="text-3xl font-bold text-green-600">
                ¡Verificación Exitosa!
              </h1>
              <p className="text-gray-600">
                Tu cuenta ha sido verificada correctamente
              </p>
              <div className="bg-indigo-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">
                  <strong>Usuario:</strong> {user.nombre}
                </p>
                <p className="text-sm text-gray-600">
                  <strong>Correo:</strong> {user.email}
                </p>
              </div>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
