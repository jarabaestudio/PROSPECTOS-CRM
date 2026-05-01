import { useState } from "react";
import { useLocation } from "react-router-dom";
import { ChevronRight, User, Upload, LogOut } from "lucide-react";
import { Button } from "@/src/components/ui/Button";
import { UploadCSVModal } from "@/src/components/UploadCSVModal";
import { useAuth } from "../AuthContext";

export function Header() {
  const location = useLocation();
  const { user, logout } = useAuth();
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const pathnames = location.pathname.split("/").filter((x) => x);

  const getBreadcrumbName = (path: string) => {
    switch (path) {
      case "prospectos":
        return "Prospectos";
      case "seguimiento":
        return "Seguimiento";
      case "configuracion":
        return "Configuración";
      default:
        return path.charAt(0).toUpperCase() + path.slice(1);
    }
  };

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-gray-200 bg-white px-8">
      {/* Breadcrumbs */}
      <nav className="flex items-center text-sm font-medium text-gray-500">
        <span className="hover:text-gray-900">Principal</span>
        {pathnames.length > 0 && (
          <ChevronRight className="mx-2 h-4 w-4 flex-shrink-0 text-gray-400" />
        )}
        {pathnames.map((name, index) => {
          const isLast = index === pathnames.length - 1;
          return (
            <div key={name} className="flex items-center">
              <span className={isLast ? "text-gray-900" : "hover:text-gray-900"}>
                {getBreadcrumbName(name)}
              </span>
              {!isLast && <ChevronRight className="mx-2 h-4 w-4 flex-shrink-0 text-gray-400" />}
            </div>
          );
        })}
        {pathnames.length === 0 && (
          <>
            <ChevronRight className="mx-2 h-4 w-4 flex-shrink-0 text-gray-400" />
            <span className="text-gray-900">Dashboard</span>
          </>
        )}
      </nav>

      {/* User Profile and Actions */}
      <div className="flex items-center gap-4">
        <Button 
          variant="secondary" 
          size="sm" 
          className="hidden md:flex gap-2"
          onClick={() => setIsUploadModalOpen(true)}
        >
          <Upload className="h-4 w-4" />
          Ingesta CSV
        </Button>
        
        <div className="flex items-center gap-3 border-l border-gray-200 pl-4">
          <div className="hidden flex-col items-end sm:flex">
            <span className="text-sm font-medium text-gray-900">{user?.displayName || "Usuario"}</span>
            <span className="text-xs text-gray-500">{user?.email || "Invitado"}</span>
          </div>
          {user?.photoURL ? (
            <img src={user.photoURL} alt="Avatar" className="h-9 w-9 rounded-full object-cover" />
          ) : (
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-gray-600">
              <User className="h-5 w-5" />
            </div>
          )}
          <button 
            onClick={logout}
            className="ml-2 text-gray-400 hover:text-red-500 transition-colors"
            title="Cerrar Sesión"
          >
            <LogOut className="h-5 w-5" />
          </button>
        </div>
      </div>
      
      <UploadCSVModal 
        isOpen={isUploadModalOpen} 
        onClose={() => setIsUploadModalOpen(false)} 
      />
    </header>
  );
}
