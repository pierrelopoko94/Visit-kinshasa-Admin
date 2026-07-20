import { LayoutDashboard, MapPin, FileText, MessageSquare, CalendarRange, LogOut, ShieldCheck } from "lucide-react";

export type AdminTab = "dashboard" | "destinations" | "articles" | "reviews" | "bookings";

interface SidebarProps {
  activeTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
  adminEmail: string;
  onLogout: () => void;
}

export default function Sidebar({ activeTab, onTabChange, adminEmail, onLogout }: SidebarProps) {
  const menuItems = [
    { id: "dashboard", label: "Tableau de Bord", icon: LayoutDashboard },
    { id: "destinations", label: "Destinations", icon: MapPin },
    { id: "articles", label: "Articles & Guides", icon: FileText },
    { id: "reviews", label: "Modération Avis", icon: MessageSquare },
    { id: "bookings", label: "Réservations", icon: CalendarRange },
  ] as const;

  return (
    <div className="w-64 bg-[#111318] border-r border-slate-800 flex flex-col h-screen sticky top-0 text-slate-100">
      {/* Brand logo section */}
      <div className="p-6 border-b border-slate-800 flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold">
          VK
        </div>
        <div>
          <h2 className="font-semibold text-sm leading-tight text-white">Visit Kinshasa</h2>
          <span className="text-[11px] text-cyan-400 font-medium tracking-wider uppercase">Portal Admin</span>
        </div>
      </div>

      {/* Admin User Info Card */}
      <div className="p-4 mx-4 my-4 bg-[#1a1e26] border border-slate-800 rounded-lg flex items-center gap-3">
        <div className="p-2 rounded-md bg-cyan-950/50 text-cyan-400">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-slate-400 font-semibold truncate">Administrateur</p>
          <p className="text-[11px] text-slate-500 truncate" title={adminEmail}>
            {adminEmail}
          </p>
        </div>
      </div>

      {/* Navigation items */}
      <nav className="flex-1 px-3 space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-xs font-medium tracking-wide transition-all duration-150 cursor-pointer ${
                isActive
                  ? "bg-[#1d232e] text-cyan-400 border border-cyan-800/20 shadow-md"
                  : "text-slate-400 hover:text-slate-200 hover:bg-[#15181f]"
              }`}
            >
              <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? "text-cyan-400" : "text-slate-400"}`} />
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Footer / Sign Out */}
      <div className="p-4 border-t border-slate-800">
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-xs font-medium tracking-wide text-red-400 hover:text-red-300 hover:bg-red-950/20 hover:border-red-900/10 transition-all cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Se Déconnecter
        </button>
      </div>
    </div>
  );
}
