import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { useAuth } from "../AuthContext";
import { Button } from "../ui/Button";
import { Target, Loader2 } from "lucide-react";

export function AppLayout() {
  const { user, loading, signInWithGoogle, signInAsGuest } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="mx-auto flex w-full max-w-sm flex-col justify-center space-y-6 bg-white p-8 rounded-xl shadow-lg border border-gray-100">
          <div className="flex flex-col space-y-2 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
              <Target className="h-8 w-8 text-primary" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight mt-4">Iniciar Sesión</h1>
            <p className="text-sm text-gray-500">
              Ingresa al CRM Ecosistema de Agentes
            </p>
          </div>
          <div className="grid gap-4">
            <Button onClick={signInWithGoogle} variant="primary" className="w-full">
              Continuar con Google
            </Button>
            <Button onClick={signInAsGuest} variant="secondary" className="w-full">
              Ingresar como Invitado
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-background">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
