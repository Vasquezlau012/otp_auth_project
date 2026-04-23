import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Lock, Users, LogOut, LogIn } from "lucide-react";
import { useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";

export default function Home() {
  const [, navigate] = useLocation();
  const { user, logout, isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-6xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Lock className="h-8 w-8 text-blue-600" />
            <h1 className="text-2xl font-bold text-gray-900">OTP Auth System</h1>
          </div>
          <div className="flex items-center gap-4">
            {isAuthenticated && user ? (
              <>
                <span className="text-gray-700">
                  Bienvenido, <strong>{user.name || user.email || "Usuario"}</strong>
                </span>
                <Button
                  onClick={() => {
                    logout();
                    navigate("/");
                  }}
                  variant="outline"
                  className="gap-2"
                >
                  <LogOut className="h-4 w-4" />
                  Cerrar sesión
                </Button>
              </>
            ) : (
              <Button
                onClick={() => (window.location.href = getLoginUrl())}
                className="gap-2 bg-blue-600 hover:bg-blue-700"
              >
                <LogIn className="h-4 w-4" />
                Iniciar sesión
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-6 py-12">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Sistema de Autenticación OTP
          </h2>
          <p className="text-xl text-gray-600 mb-8">
            Gestiona tu autenticación y accede al sistema de estudiantes de forma segura
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
          {/* OTP Card */}
          <Card className="p-8 hover:shadow-lg transition-shadow">
            <div className="flex items-center gap-4 mb-4">
              <div className="bg-blue-100 p-3 rounded-lg">
                <Lock className="h-8 w-8 text-blue-600" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900">Autenticación OTP</h3>
            </div>
            <p className="text-gray-600 mb-6">
              Verifica tu identidad con un código de acceso único enviado a tu correo electrónico. 
              Sistema seguro y confiable para proteger tu cuenta.
            </p>
            <Button
              onClick={() => navigate("/otp")}
              className="w-full bg-blue-600 hover:bg-blue-700"
            >
              Ir a Verificación OTP
            </Button>
          </Card>

          {/* Students Card */}
          <Card className="p-8 hover:shadow-lg transition-shadow">
            <div className="flex items-center gap-4 mb-4">
              <div className="bg-indigo-100 p-3 rounded-lg">
                <Users className="h-8 w-8 text-indigo-600" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900">Gestión de Estudiantes</h3>
            </div>
            <p className="text-gray-600 mb-6">
              Administra el registro completo de estudiantes. Crea, edita, visualiza y elimina 
              registros de forma sencilla y segura.
            </p>
            <Button
              onClick={() => navigate("/students")}
              className="w-full bg-indigo-600 hover:bg-indigo-700"
              disabled={!isAuthenticated}
            >
              {isAuthenticated ? "Ir a Estudiantes" : "Autentícate primero"}
            </Button>
          </Card>
        </div>

        {/* Info Section */}
        <Card className="p-8 bg-blue-50 border-blue-200">
          <h3 className="text-xl font-bold text-gray-900 mb-4">📋 Instrucciones</h3>
          <ol className="space-y-3 text-gray-700">
            <li className="flex gap-3">
              <span className="font-bold text-blue-600">1.</span>
              <span>Haz clic en "Ir a Verificación OTP" para iniciar el proceso de autenticación</span>
            </li>
            <li className="flex gap-3">
              <span className="font-bold text-blue-600">2.</span>
              <span>Ingresa tu correo electrónico y recibirás un código de 6 dígitos</span>
            </li>
            <li className="flex gap-3">
              <span className="font-bold text-blue-600">3.</span>
              <span>Verifica el código en la siguiente pantalla</span>
            </li>
            <li className="flex gap-3">
              <span className="font-bold text-blue-600">4.</span>
              <span>Una vez autenticado, podrás acceder a la gestión de estudiantes</span>
            </li>
          </ol>
        </Card>
      </main>

      {/* Footer */}
      <footer className="bg-gray-900 text-white mt-16 py-8">
        <div className="max-w-6xl mx-auto px-6 text-center">
          <p className="text-gray-400">
            © 2026 OTP Auth System. Todos los derechos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
}
