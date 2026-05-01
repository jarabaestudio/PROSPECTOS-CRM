import { NavLink } from "react-router-dom";
import { LayoutDashboard, Users, FileText, Settings, Target } from "lucide-react";
import { cn } from "@/src/lib/utils";

const navItems = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Prospectos", href: "/prospectos", icon: Users },
  { name: "Seguimiento", href: "/seguimiento", icon: FileText },
  { name: "Configuración", href: "/configuracion", icon: Settings },
];

export function Sidebar() {
  return (
    <div className="flex h-screen w-64 flex-col border-r border-gray-200 bg-sidebar pt-6 pb-4">
      <div className="mb-8 flex items-center gap-2 px-6">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Target className="h-5 w-5" />
        </div>
        <span className="text-xl font-bold tracking-tight text-foreground">Rector CRM</span>
      </div>
      
      <nav className="flex-1 space-y-1 px-3">
        {navItems.map((item) => (
          <NavLink
            key={item.name}
            to={item.href}
            className={({ isActive }) =>
              cn(
                "group flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary/10 text-primary"
                  : "text-gray-600 hover:bg-gray-100 hover:text-foreground"
              )
            }
          >
            {({ isActive }) => (
              <>
                <item.icon
                  className={cn("h-5 w-5 flex-shrink-0 transition-colors", isActive ? "text-primary" : "text-gray-400 group-hover:text-gray-500")}
                  aria-hidden="true"
                />
                {item.name}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
