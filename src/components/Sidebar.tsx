import React, { useState } from "react";
import {
  LayoutDashboard,
  Compass,
  FileText,
  MessageSquare,
  CalendarRange,
  Settings,
  LogOut,
  ShieldCheck,
  Sun,
  Moon,
  Menu,
  X,
  Sparkles,
  Wifi
} from "lucide-react";
import { AdminTheme } from "../types";

export type AdminTab = "dashboard" | "destinations" | "articles" | "reviews" | "bookings" | "settings";

interface SidebarProps {
  activeTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
  adminEmail: string;
  onLogout: () => void;
  theme: AdminTheme;
  onToggleTheme: () => void;
}

export default function Sidebar({
  activeTab,
  onTabChange,
  adminEmail,
  onLogout,
  theme,
  onToggleTheme,
}: SidebarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const menuItems = [
    { id: "dashboard", label: "Dashboard", shortLabel: "Dashboard", icon: LayoutDashboard },
    { id: "destinations", label: "Expériences", shortLabel: "Expériences", icon: Compass },
    { id: "articles", label: "Articles & Guides", shortLabel: "Articles", icon: FileText },
    { id: "reviews", label: "Avis Clients", shortLabel: "Avis", icon: MessageSquare },
    { id: "bookings", label: "Réservations", shortLabel: "Réservations", icon: CalendarRange },
    { id: "settings", label: "Paramètres", shortLabel: "Paramètres", icon: Settings },
  ] as const;

  const isDark = theme === "dark";

  return (
    <>
      {/* MOBILE TOP BAR (<768px) */}
      <div
        className={`md:hidden flex items-center justify-between px-4 py-3 sticky top-0 z-40 border-b transition-colors ${
          isDark ? "bg-[#111318] border-slate-800 text-white" : "bg-white border-slate-200 text-slate-900"
        }`}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold text-xs shadow-md">
            VK
          </div>
          <div>
            <span className="font-bold text-xs leading-none block">Visit Kinshasa</span>
            <span className="text-[10px] text-cyan-500 font-semibold uppercase tracking-wider">Admin Suite</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Live system status dot */}
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-full text-[10px] bg-emerald-500/10 text-emerald-500 font-medium border border-emerald-500/20">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="hidden sm:inline">En Ligne</span>
          </div>

          {/* Theme Toggle Button */}
          <button
            onClick={onToggleTheme}
            className={`p-2 rounded-lg transition-colors cursor-pointer ${
              isDark ? "bg-slate-800 text-amber-400 hover:bg-slate-700" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
            title={isDark ? "Mode clair" : "Mode sombre"}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Mobile Menu Hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className={`p-2 rounded-lg transition-colors cursor-pointer ${
              isDark ? "bg-slate-800 text-slate-200" : "bg-slate-100 text-slate-700"
            }`}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* MOBILE HAMBURGER OVERLAY MENU (<768px) */}
      {mobileMenuOpen && (
        <div
          className={`md:hidden fixed inset-x-0 top-[57px] bottom-[64px] z-30 p-4 overflow-y-auto flex flex-col justify-between transition-colors ${
            isDark ? "bg-[#111318]/95 backdrop-blur-md text-white border-b border-slate-800" : "bg-white/95 backdrop-blur-md text-slate-900 border-b border-slate-200"
          }`}
        >
          <div className="space-y-1">
            <div className={`p-3 rounded-lg mb-4 flex items-center gap-3 ${isDark ? "bg-[#1a1e26] border border-slate-800" : "bg-slate-100 border border-slate-200"}`}>
              <div className="p-2 rounded-md bg-cyan-500/10 text-cyan-500">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold truncate">{adminEmail}</p>
                <p className="text-[10px] text-cyan-500 font-medium">Administrateur Autorisé</p>
              </div>
            </div>

            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onTabChange(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? "bg-cyan-600 text-white shadow-lg shadow-cyan-600/30"
                      : isDark
                      ? "text-slate-400 hover:text-white hover:bg-[#1a1e26]"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t border-slate-800/40 space-y-2">
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onLogout();
              }}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-bold text-red-500 bg-red-500/10 hover:bg-red-500/20 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Se Déconnecter
            </button>
          </div>
        </div>
      )}

      {/* MOBILE BOTTOM NAVIGATION BAR (<768px) */}
      <div
        className={`md:hidden fixed bottom-0 inset-x-0 z-40 border-t flex items-center justify-around px-1 py-1.5 transition-colors ${
          isDark ? "bg-[#111318] border-slate-800/80 text-slate-400" : "bg-white border-slate-200 text-slate-600"
        }`}
      >
        {menuItems.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`flex flex-col items-center justify-center py-1.5 px-2 rounded-lg min-w-[56px] text-[10px] font-medium transition-all cursor-pointer ${
                isActive
                  ? isDark
                    ? "text-cyan-400 font-bold bg-cyan-950/40"
                    : "text-cyan-600 font-bold bg-cyan-50"
                  : "hover:text-slate-300"
              }`}
            >
              <Icon className={`w-5 h-5 mb-0.5 ${isActive ? "scale-110" : ""}`} />
              <span className="truncate max-w-[64px]">{item.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* DESKTOP & TABLET SIDEBAR (>=768px) */}
      <aside
        className={`hidden md:flex flex-col h-screen sticky top-0 border-r transition-colors z-30 ${
          // Desktop: 256px wide, Tablet (768-1024): 80px mini-sidebar or full desktop
          "w-64 lg:w-64"
        } ${
          isDark
            ? "bg-[#111318] border-slate-800 text-slate-100"
            : "bg-white border-slate-200 text-slate-800"
        }`}
      >
        {/* Brand logo header */}
        <div className={`p-5 border-b flex items-center justify-between ${isDark ? "border-slate-800/80" : "border-slate-200"}`}>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold text-sm shadow-md">
              VK
            </div>
            <div>
              <h2 className="font-bold text-sm leading-tight">Visit Kinshasa</h2>
              <span className="text-[10px] text-cyan-500 font-semibold uppercase tracking-wider block">
                Admin Suite CMS
              </span>
            </div>
          </div>

          {/* Theme switcher */}
          <button
            onClick={onToggleTheme}
            className={`p-2 rounded-lg transition-colors cursor-pointer ${
              isDark
                ? "bg-[#1a1e26] text-amber-400 hover:bg-slate-800 border border-slate-800"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200"
            }`}
            title={isDark ? "Passer en Mode Clair" : "Passer en Mode Sombre"}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        {/* User Card */}
        <div className="p-3 mx-3 my-3">
          <div
            className={`p-3 rounded-xl border flex items-center gap-3 transition-colors ${
              isDark
                ? "bg-[#1a1e26] border-slate-800/80"
                : "bg-slate-50 border-slate-200"
            }`}
          >
            <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-500">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold truncate" title={adminEmail}>
                {adminEmail}
              </p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[10px] text-emerald-500 font-medium">Connecté</span>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation items */}
        <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 cursor-pointer ${
                  isActive
                    ? "bg-cyan-600 text-white shadow-md shadow-cyan-600/20"
                    : isDark
                    ? "text-slate-400 hover:text-slate-100 hover:bg-[#181c24]"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? "text-white" : "text-slate-400"}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Live Status indicator card */}
        <div className="p-3 mx-3 mb-2">
          <div className={`p-3 rounded-xl border text-[11px] space-y-1.5 ${isDark ? "bg-[#161920] border-slate-800/60 text-slate-400" : "bg-slate-50 border-slate-200 text-slate-600"}`}>
            <div className="flex justify-between items-center font-bold text-[10px] uppercase tracking-wider text-emerald-500">
              <span className="flex items-center gap-1">
                <Wifi className="w-3.5 h-3.5" /> Serveur API
              </span>
              <span>100% OK</span>
            </div>
            <p className="text-[10px] text-slate-500 leading-tight">
              Synchro Firestore active avec backup local.
            </p>
          </div>
        </div>

        {/* Footer Logout */}
        <div className={`p-3 border-t ${isDark ? "border-slate-800/80" : "border-slate-200"}`}>
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Se Déconnecter</span>
          </button>
        </div>
      </aside>
    </>
  );
}
