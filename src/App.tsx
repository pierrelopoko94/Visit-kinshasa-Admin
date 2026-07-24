/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { onAuthStateChanged, signOut, User } from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db, handleFirestoreError, OperationType } from "./lib/firebase";
import { AdminTheme, AdminUser } from "./types";

// Components
import LoginScreen from "./components/LoginScreen";
import Sidebar, { AdminTab } from "./components/Sidebar";
import DashboardView from "./components/DashboardView";
import DestinationsManager from "./components/DestinationsManager";
import ArticlesManager from "./components/ArticlesManager";
import ReviewsManager from "./components/ReviewsManager";
import BookingsManager from "./components/BookingsManager";
import SettingsView from "./components/SettingsView";

import { Loader2, ShieldCheck, AlertCircle, LogOut, UserCheck, Briefcase, Mail, Phone, Clock, Terminal } from "lucide-react";
import { motion } from "motion/react";

export default function App() {
  const [loading, setLoading] = useState(true);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [adminProfile, setAdminProfile] = useState<AdminUser | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>("dashboard");
  const [adminTheme, setAdminTheme] = useState<AdminTheme>("dark");
  const [verifyError, setVerifyError] = useState<string | null>(null);

  // Diagnostics state
  const [diagnosticData, setDiagnosticData] = useState<{
    authProjectId: string;
    dbProjectId: string;
    uid: string;
    path: string;
    codeCall: string;
    exists: string;
    errorDetails: string;
    originErrorCause: string;
  } | null>(null);

  // Form states for profile completion
  const [fullName, setFullName] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [phoneInput, setPhoneInput] = useState("");
  const [functionInput, setFunctionInput] = useState("");
  const [submittingProfile, setSubmittingProfile] = useState(false);

  // Theme persistence
  useEffect(() => {
    const saved = localStorage.getItem("vk_admin_theme") as AdminTheme;
    if (saved === "light" || saved === "dark") {
      setAdminTheme(saved);
    }
  }, []);

  const toggleAdminTheme = () => {
    const next = adminTheme === "dark" ? "light" : "dark";
    setAdminTheme(next);
    localStorage.setItem("vk_admin_theme", next);
  };

  // Subscribe to Auth states
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      async (user) => {
        setLoading(true);
        setVerifyError(null);

        if (user) {
          setFirebaseUser(user);
          setFullName(user.displayName || "");
          setEmailInput(user.email || "");
          setPhoneInput(user.phoneNumber || "");
          
          try {
            const adminDocRef = doc(db, "admins", user.uid);
            const adminDocSnap = await getDoc(adminDocRef);

            if (adminDocSnap.exists()) {
              setAdminProfile(adminDocSnap.data() as AdminUser);
            } else {
              const isOwner = user.email === "pierrelopoko94@gmail.com";
              const newAdminData = {
                uid: user.uid,
                email: user.email || "",
                displayName: user.displayName || "",
                photoURL: user.photoURL || "",
                name: user.displayName || user.email || "Utilisateur",
                role: (isOwner ? "admin" : "pending") as "admin" | "pending",
                status: (isOwner ? "approved" : "waiting") as "approved" | "waiting" | "rejected",
                createdAt: serverTimestamp()
              };
              
              await setDoc(adminDocRef, newAdminData);
              const verifiedSnap = await getDoc(adminDocRef);
              if (verifiedSnap.exists()) {
                setAdminProfile(verifiedSnap.data() as AdminUser);
              } else {
                setAdminProfile(newAdminData as any);
              }
            }
          } catch (err: any) {
            console.error("Error reading admin profile from firestore:", err);
            setVerifyError(`Erreur d'accès à Firestore : ${err.message || "Règles d'accès refusées."}`);
            handleFirestoreError(err, OperationType.GET, `admins/${user.uid}`);
          }
        } else {
          setFirebaseUser(null);
          setAdminProfile(null);
        }
        setLoading(false);
      },
      (error: any) => {
        console.error("Firebase Auth observer error:", error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const handleLoginSuccess = () => {
    setVerifyError(null);
  };

  const handleLogout = async () => {
    setLoading(true);
    try {
      await signOut(auth);
      setFirebaseUser(null);
      setAdminProfile(null);
    } catch (err) {
      console.error("Logout error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;

    if (!fullName.trim() || !emailInput.trim() || !phoneInput.trim() || !functionInput.trim()) {
      setVerifyError("Veuillez renseigner tous les champs obligatoires.");
      return;
    }

    setSubmittingProfile(true);
    setVerifyError(null);

    try {
      const newProfile: AdminUser = {
        uid: firebaseUser.uid,
        name: fullName.trim(),
        email: emailInput.trim(),
        phone: phoneInput.trim(),
        function: functionInput.trim(),
        role: "pending",
        createdAt: new Date().toISOString()
      };

      await setDoc(doc(db, "admins", firebaseUser.uid), newProfile);
      setAdminProfile(newProfile);
    } catch (err: any) {
      console.error("Error creating profile:", err);
      setVerifyError(`Impossible de soumettre le profil : ${err.message || "Erreur Firestore."}`);
      handleFirestoreError(err, OperationType.CREATE, `admins/${firebaseUser.uid}`);
    } finally {
      setSubmittingProfile(false);
    }
  };

  // Render current active view with Admin Theme
  const renderTabView = () => {
    switch (activeTab) {
      case "dashboard":
        return (
          <DashboardView
            theme={adminTheme}
            onNavigateToExperiences={() => setActiveTab("destinations")}
          />
        );
      case "destinations":
        return <DestinationsManager theme={adminTheme} />;
      case "articles":
        return <ArticlesManager theme={adminTheme} />;
      case "reviews":
        return <ReviewsManager theme={adminTheme} />;
      case "bookings":
        return <BookingsManager theme={adminTheme} />;
      case "settings":
        return (
          <SettingsView
            theme={adminTheme}
            onToggleTheme={toggleAdminTheme}
            adminEmail={adminProfile?.email || firebaseUser?.email || ""}
          />
        );
      default:
        return (
          <DashboardView
            theme={adminTheme}
            onNavigateToExperiences={() => setActiveTab("destinations")}
          />
        );
    }
  };

  // 1. Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-[#0d0f12] text-slate-100 flex flex-col items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-10 h-10 animate-spin text-cyan-400" />
          <p className="text-xs text-slate-400 font-medium">Initialisation sécurisée de Visit Kinshasa...</p>
        </div>
      </div>
    );
  }

  // 2. Unauthenticated user
  if (!firebaseUser) {
    return (
      <div className="relative">
        {verifyError && (
          <div className="absolute top-4 left-4 right-4 z-50 p-4 bg-red-950/80 border border-red-900/50 text-red-200 text-xs rounded-xl flex items-center gap-3 max-w-xl mx-auto shadow-2xl">
            <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
            <span>{verifyError}</span>
          </div>
        )}
        <LoginScreen onLoginSuccess={handleLoginSuccess} />
      </div>
    );
  }

  // 3. Profile creation required
  if (firebaseUser && !adminProfile) {
    return (
      <div className="min-h-screen bg-[#0d0f12] text-slate-100 flex items-center justify-center p-4 relative overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-lg bg-[#161920] border border-slate-800 rounded-xl shadow-2xl p-8 relative overflow-hidden my-8"
        >
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />

          <div className="flex items-center gap-3 pb-6 border-b border-slate-800/60 mb-6">
            <div className="p-2.5 rounded-xl bg-cyan-950/40 border border-cyan-900/30 text-cyan-400">
              <UserCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Complétion de profil requise</h2>
              <p className="text-[10px] text-slate-400">Renseignez vos informations pour demander un accès</p>
            </div>
          </div>

          <form onSubmit={handleProfileSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Nom Complet
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ex: Pierre Lopoko"
                className="w-full px-4 py-2.5 bg-[#1b1f28] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Adresse Email
                </label>
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="nom@visitkinshasa.cd"
                  className="w-full px-4 py-2.5 bg-[#1b1f28] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Téléphone
                </label>
                <input
                  type="tel"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="Ex: +243..."
                  className="w-full px-4 py-2.5 bg-[#1b1f28] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Fonction dans l'Organisation
              </label>
              <input
                type="text"
                value={functionInput}
                onChange={(e) => setFunctionInput(e.target.value)}
                placeholder="Ex: Rédacteur Web, Agent..."
                className="w-full px-4 py-2.5 bg-[#1b1f28] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500"
                required
              />
            </div>

            <div className="pt-4 flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={handleLogout}
                className="flex-1 py-2.5 px-4 bg-slate-800 text-slate-300 font-semibold text-xs rounded-lg cursor-pointer"
              >
                Annuler
              </button>

              <button
                type="submit"
                disabled={submittingProfile}
                className="flex-1 py-2.5 px-4 bg-cyan-600 text-white font-semibold text-xs rounded-lg shadow-md cursor-pointer flex items-center justify-center gap-2"
              >
                {submittingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : "Soumettre"}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    );
  }

  // 4. Authorized Admin Workspace
  return (
    <div className={`flex flex-col md:flex-row min-h-screen transition-colors ${adminTheme === "dark" ? "bg-[#0d0f12] text-slate-100" : "bg-slate-50 text-slate-900"}`}>
      {/* Sidebar with Responsive Navigation and Theme Toggle */}
      <Sidebar
        activeTab={activeTab}
        onTabChange={(tab) => {
          setVerifyError(null);
          setActiveTab(tab);
        }}
        adminEmail={adminProfile?.email || firebaseUser.email || ""}
        onLogout={handleLogout}
        theme={adminTheme}
        onToggleTheme={toggleAdminTheme}
      />

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-x-hidden pb-16 md:pb-0">
        {renderTabView()}
      </main>
    </div>
  );
}
