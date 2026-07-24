import React, { useState, useEffect } from "react";
import {
  Settings as SettingsIcon,
  ShieldCheck,
  Moon,
  Sun,
  Database,
  Download,
  Users,
  CheckCircle2,
  Clock,
  Wifi,
  Sparkles,
  Server,
  Lock,
  Globe
} from "lucide-react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../lib/firebase";
import { AdminTheme, AdminUser, Destination } from "../types";

interface SettingsViewProps {
  theme: AdminTheme;
  onToggleTheme: () => void;
  adminEmail: string;
}

export default function SettingsView({ theme, onToggleTheme, adminEmail }: SettingsViewProps) {
  const [adminsList, setAdminsList] = useState<AdminUser[]>([]);
  const [loadingAdmins, setLoadingAdmins] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);

  const isDark = theme === "dark";

  useEffect(() => {
    async function loadAdmins() {
      try {
        const snap = await getDocs(collection(db, "admins"));
        const list: AdminUser[] = [];
        snap.forEach((doc) => {
          list.push({ uid: doc.id, ...doc.data() } as AdminUser);
        });
        setAdminsList(list);
      } catch (err) {
        console.error("Error loading admins:", err);
      } finally {
        setLoadingAdmins(false);
      }
    }
    loadAdmins();
  }, []);

  const handleExportData = async () => {
    setExporting(true);
    try {
      const snap = await getDocs(collection(db, "destinations"));
      const list: Destination[] = [];
      snap.forEach((doc) => {
        list.push({ id: doc.id, ...doc.data() } as Destination);
      });

      const jsonString = JSON.stringify(list, null, 2);
      const blob = new Blob([jsonString], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `visit-kinshasa-experiences-backup-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);

      setExportSuccess(true);
      setTimeout(() => setExportSuccess(false), 4000);
    } catch (err) {
      console.error("Export error:", err);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      className={`p-4 sm:p-6 lg:p-8 space-y-6 min-h-screen transition-colors ${
        isDark ? "bg-[#0d0f12] text-slate-100" : "bg-slate-50 text-slate-900"
      }`}
    >
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight flex items-center gap-2">
          <SettingsIcon className="w-6 h-6 text-cyan-500" />
          Paramètres du Système
        </h1>
        <p className={`text-xs mt-1 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
          Configuration de votre environnement d'administration Visit Kinshasa.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Appearance & Interface Theme */}
        <div
          className={`p-6 rounded-2xl border transition-colors ${
            isDark ? "bg-[#161920] border-slate-800" : "bg-white border-slate-200 shadow-sm"
          }`}
        >
          <div className="flex items-center gap-3 mb-4 pb-3 border-b border-slate-800/40">
            <div className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-500">
              <Sun className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm">Apparence du Back-Office</h3>
              <p className={`text-[11px] ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                Personnalisez le thème visuel (Indépendant du site public)
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 rounded-xl border bg-opacity-50 transition-colors">
              <div>
                <span className="text-xs font-semibold block">Thème de l'Admin</span>
                <span className={`text-[11px] ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                  Mode actuel : <strong className="text-cyan-500 capitalize">{theme}</strong>
                </span>
              </div>

              <button
                onClick={onToggleTheme}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-all ${
                  isDark
                    ? "bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30"
                    : "bg-slate-800 hover:bg-slate-900 text-white"
                }`}
              >
                {isDark ? (
                  <>
                    <Sun className="w-4 h-4 text-amber-400" /> Passage en Mode Clair
                  </>
                ) : (
                  <>
                    <Moon className="w-4 h-4" /> Passage en Mode Sombre
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Database Backup & Export */}
        <div
          className={`p-6 rounded-2xl border transition-colors ${
            isDark ? "bg-[#161920] border-slate-800" : "bg-white border-slate-200 shadow-sm"
          }`}
        >
          <div className="flex items-center gap-3 mb-4 pb-3 border-b border-slate-800/40">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-500">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm">Sauvegarde des Données</h3>
              <p className={`text-[11px] ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                Exportation complète du catalogue au format JSON
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <p className={`text-xs leading-relaxed ${isDark ? "text-slate-300" : "text-slate-600"}`}>
              Téléchargez une copie intégrale de toutes vos expériences/destinations publiées et brouillons pour les conserver hors ligne.
            </p>

            <button
              onClick={handleExportData}
              disabled={exporting}
              className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              {exporting ? "Génération du fichier..." : "Exporter les Expériences (JSON)"}
            </button>

            {exportSuccess && (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 text-xs rounded-xl flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>Sauvegarde JSON exportée avec succès !</span>
              </div>
            )}
          </div>
        </div>

        {/* Team & Admin Permissions */}
        <div
          className={`p-6 rounded-2xl border transition-colors lg:col-span-2 ${
            isDark ? "bg-[#161920] border-slate-800" : "bg-white border-slate-200 shadow-sm"
          }`}
        >
          <div className="flex items-center gap-3 mb-4 pb-3 border-b border-slate-800/40">
            <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-500">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm">Équipe & Accès Administrateurs</h3>
              <p className={`text-[11px] ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                Membres habilités à gérer Visit Kinshasa
              </p>
            </div>
          </div>

          {loadingAdmins ? (
            <div className="py-8 text-center text-xs text-slate-500">Chargement des comptes administrateurs...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className={`border-b ${isDark ? "border-slate-800 text-slate-400" : "border-slate-200 text-slate-600"}`}>
                    <th className="py-2.5 px-3">Administrateur</th>
                    <th className="py-2.5 px-3">Fonction</th>
                    <th className="py-2.5 px-3">Rôle</th>
                    <th className="py-2.5 px-3">Statut</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${isDark ? "divide-slate-800/60" : "divide-slate-200"}`}>
                  {adminsList.map((adm) => (
                    <tr key={adm.uid}>
                      <td className="py-3 px-3 font-semibold">
                        <div>{adm.name || adm.displayName || "Inconnu"}</div>
                        <div className="text-[10px] text-slate-500 font-mono">{adm.email}</div>
                      </td>
                      <td className="py-3 px-3 text-slate-400">{adm.function || "Non précisée"}</td>
                      <td className="py-3 px-3 font-mono font-bold uppercase text-[10px] text-cyan-500">
                        {adm.role || "admin"}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            adm.role === "admin" || adm.status === "approved"
                              ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                              : "bg-yellow-500/10 text-yellow-500 border border-yellow-500/20"
                          }`}
                        >
                          {adm.role === "admin" ? "Approuvé" : adm.status || "En attente"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
