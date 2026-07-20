/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { onAuthStateChanged, signOut, User } from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db, handleFirestoreError, OperationType } from "./lib/firebase";
import { AdminUser } from "./types";

// Components
import LoginScreen from "./components/LoginScreen";
import Sidebar, { AdminTab } from "./components/Sidebar";
import DashboardView from "./components/DashboardView";
import DestinationsManager from "./components/DestinationsManager";
import ArticlesManager from "./components/ArticlesManager";
import ReviewsManager from "./components/ReviewsManager";
import BookingsManager from "./components/BookingsManager";

import { Loader2, ShieldCheck, AlertCircle, LogOut, UserCheck, Briefcase, Mail, Phone, Clock, Terminal } from "lucide-react";
import { motion } from "motion/react";

export default function App() {
  const [loading, setLoading] = useState(true);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [adminProfile, setAdminProfile] = useState<AdminUser | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>("dashboard");
  const [verifyError, setVerifyError] = useState<string | null>(null);

  // Diagnostics state to provide exact evidence on screen for security debugging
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

  // Load and subscribe to Auth states
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      async (user) => {
        setLoading(true);
        setVerifyError(null);

        if (user) {
          setFirebaseUser(user);
          // Pre-fill profile completion inputs if user doesn't have profile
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
              
              console.log(`[Admin Management] Document admins/${user.uid} non trouvé. Création automatique avec le rôle ${newAdminData.role} et statut ${newAdminData.status}`);
              await setDoc(adminDocRef, newAdminData);
              
              // Vérifie immédiatement la lecture après la création pour s'assurer que tout fonctionne
              const verifiedSnap = await getDoc(adminDocRef);
              if (verifiedSnap.exists()) {
                console.log("[Admin Management] Document d'administration créé et vérifié avec succès.");
                setAdminProfile(verifiedSnap.data() as AdminUser);
              } else {
                setAdminProfile(newAdminData as any);
              }
            }
          } catch (err: any) {
            console.error("Error reading admin profile from firestore:", err);
            setVerifyError(`Erreur d'accès à Firestore : ${err.message || "Règles d'accès refusées."}`);
            
            // Gather exact runtime values
            const authProj = auth.app?.options?.projectId || "Inconnu";
            const dbProj = db.app?.options?.projectId || "Inconnu";
            const currentUid = user.uid || "Non connecté";
            const queryPath = `admins/${user.uid}`;
            const codeText = "const adminDocRef = doc(db, \"admins\", user.uid);\nconst adminDocSnap = await getDoc(adminDocRef);";
            
            setDiagnosticData({
              authProjectId: authProj,
              dbProjectId: dbProj,
              uid: currentUid,
              path: queryPath,
              codeCall: codeText,
              exists: "Non disponible (l'opération a levé une exception avant de pouvoir évaluer exists())",
              errorDetails: `Code: ${err.code || "aucun"}\nMessage: ${err.message || "aucun"}\nStack: ${err.stack || "aucune"}`,
              originErrorCause: "Cette erreur (permission-denied / Missing or insufficient permissions) provient DIRECTEMENT des Règles Firestore (Firestore Rules) configurées ou déployées sur le serveur Firebase. Les règles de sécurité actuelles sur votre console Firebase (ou dans votre fichier firestore.rules s'il n'a pas encore été déployé) n'autorisent pas cet utilisateur authentifié à lire le document 'admins/" + currentUid + "'."
            });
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
        if (error.code === "auth/network-request-failed" || (error.message && error.message.includes("network-request-failed"))) {
          setVerifyError("Erreur réseau Firebase (auth/network-request-failed). Veuillez vérifier votre connexion ou rafraîchir la page.");
        } else {
          setVerifyError(`Erreur d'authentification : ${error.message || "Erreur de connexion Firebase."}`);
        }
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const handleLoginSuccess = (uid: string, email: string) => {
    // Just a fallback trigger - auth observer usually does the transition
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

  // Submit complete profile form
  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;

    if (!fullName.trim()) {
      setVerifyError("Veuillez renseigner votre nom complet.");
      return;
    }
    if (!emailInput.trim()) {
      setVerifyError("Veuillez renseigner votre adresse email.");
      return;
    }
    if (!phoneInput.trim()) {
      setVerifyError("Veuillez renseigner votre numéro de téléphone.");
      return;
    }
    if (!functionInput.trim()) {
      setVerifyError("Veuillez renseigner votre fonction dans l'organisation.");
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
        role: "pending", // ALWAYS "pending" on registration
        createdAt: new Date().toISOString()
      };

      await setDoc(doc(db, "admins", firebaseUser.uid), newProfile);
      setAdminProfile(newProfile);
    } catch (err: any) {
      console.error("Error creating profile:", err);
      setVerifyError(`Impossible de soumettre le profil : ${err.message || "Veuillez vérifier les règles Firestore."}`);
      handleFirestoreError(err, OperationType.CREATE, `admins/${firebaseUser.uid}`);
    } finally {
      setSubmittingProfile(false);
    }
  };

  // Render the current view based on tab selection
  const renderTabView = () => {
    switch (activeTab) {
      case "dashboard":
        return <DashboardView />;
      case "destinations":
        return <DestinationsManager />;
      case "articles":
        return <ArticlesManager />;
      case "reviews":
        return <ReviewsManager />;
      case "bookings":
        return <BookingsManager />;
      default:
        return <DashboardView />;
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

  // 3. Authenticated but profile doesn't exist (Needs mandatory completion)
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

          {verifyError && (
            <div className="mb-5 p-4 bg-red-950/40 border border-red-900/30 text-red-200 text-xs rounded-lg flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
              <span>{verifyError}</span>
            </div>
          )}

          {verifyError && diagnosticData && (
            <div className="mb-5 p-4 bg-slate-900/90 border border-cyan-500/30 rounded-lg text-left text-xs font-mono space-y-4 max-h-96 overflow-y-auto">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-800 text-cyan-400 font-sans font-bold">
                <Terminal className="w-4 h-4 animate-pulse" />
                <span>RÉSULTAT DU DIAGNOSTIC DE SÉCURITÉ</span>
              </div>
              
              <div className="space-y-3">
                <div>
                  <span className="text-slate-400 block text-[10px] font-semibold uppercase tracking-wider">1. firebaseApp.options.projectId</span>
                  <span className="text-emerald-400">{diagnosticData.authProjectId}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] font-semibold uppercase tracking-wider">2. db.app.options.projectId</span>
                  <span className="text-emerald-400">{diagnosticData.dbProjectId}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] font-semibold uppercase tracking-wider">3. UID Firebase de l'utilisateur connecté</span>
                  <span className="text-yellow-400 break-all">{diagnosticData.uid}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] font-semibold uppercase tracking-wider">4. Chemin exact de getDoc()</span>
                  <span className="text-cyan-400">{diagnosticData.path}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] font-semibold uppercase tracking-wider">5. Code exact exécuté</span>
                  <pre className="p-2 bg-slate-950 rounded text-[11px] overflow-x-auto text-slate-300 leading-relaxed border border-slate-800">
                    {diagnosticData.codeCall}
                  </pre>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] font-semibold uppercase tracking-wider">6. docSnap.exists()</span>
                  <span className="text-red-400">{diagnosticData.exists}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] font-semibold uppercase tracking-wider">7. Détails de l'erreur brute</span>
                  <pre className="p-2 bg-red-950/20 rounded text-[11px] overflow-x-auto text-red-300 leading-relaxed border border-red-900/30 whitespace-pre-wrap font-mono">
                    {diagnosticData.errorDetails}
                  </pre>
                </div>
                <div className="pt-2 border-t border-slate-800 font-sans">
                  <span className="text-cyan-400 block text-[10px] font-bold uppercase tracking-wider mb-1">8. ANALYSE ET ORIGINE DU PROBLÈME</span>
                  <p className="text-slate-300 text-xs leading-relaxed font-normal">
                    {diagnosticData.originErrorCause}
                  </p>
                </div>
              </div>
            </div>
          )}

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
                className="w-full px-4 py-2.5 bg-[#1b1f28] border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Adresse Email
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                    <Mail className="w-4 h-4" />
                  </span>
                  <input
                    type="email"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="nom@visitkinshasa.cd"
                    className="w-full pl-10 pr-4 py-2.5 bg-[#1b1f28] border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Téléphone
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                    <Phone className="w-4 h-4" />
                  </span>
                  <input
                    type="tel"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="Ex: +243..."
                    className="w-full pl-10 pr-4 py-2.5 bg-[#1b1f28] border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
                    required
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Fonction dans l'Organisation
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                  <Briefcase className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  value={functionInput}
                  onChange={(e) => setFunctionInput(e.target.value)}
                  placeholder="Ex: Rédacteur Web, Agent de modération..."
                  className="w-full pl-10 pr-4 py-2.5 bg-[#1b1f28] border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
                  required
                />
              </div>
            </div>

            <div className="pt-4 flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={handleLogout}
                className="flex-1 py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                Annuler et Déconnexion
              </button>

              <button
                type="submit"
                disabled={submittingProfile}
                className="flex-1 py-2.5 px-4 bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-800 text-white font-semibold text-xs rounded-lg shadow-md transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                {submittingProfile ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Enregistrement...
                  </>
                ) : (
                  "Soumettre le Profil"
                )}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    );
  }

  // 4. Profile exists, but status is 'pending'
  if (adminProfile && adminProfile.role === "pending") {
    return (
      <div className="min-h-screen bg-[#0d0f12] text-slate-100 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md bg-[#161920] border border-slate-800 rounded-xl shadow-2xl p-8 text-center relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-yellow-500" />

          <div className="inline-flex p-3 bg-yellow-950/40 border border-yellow-900/30 text-yellow-500 rounded-xl mb-4 shadow-inner">
            <Clock className="w-8 h-8" />
          </div>

          <h2 className="text-lg font-bold text-white mb-2">Accès en attente de validation</h2>
          <p className="text-xs text-slate-400 mb-6 leading-relaxed">
            Votre profil a été enregistré. Un administrateur principal de <strong>Visit Kinshasa</strong> doit activer vos accès avant que vous ne puissiez gérer la plateforme.
          </p>

          {/* Profile Summary card */}
          <div className="p-4 bg-[#0d0f12] border border-slate-800/80 rounded-xl text-left text-xs mb-6 space-y-2">
            <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold block mb-1">Résumé de votre demande</span>
            <div className="flex justify-between">
              <span className="text-slate-400">Nom :</span>
              <span className="text-white font-medium">{adminProfile.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Fonction :</span>
              <span className="text-white font-medium">{adminProfile.function}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Statut :</span>
              <span className="text-yellow-500 font-bold uppercase tracking-wider text-[10px]">En attente</span>
            </div>
          </div>

          <div className="space-y-4">
            <p className="text-[10px] text-slate-500 leading-relaxed">
              Veuillez contacter le webmaster ou votre responsable hiérarchique pour finaliser l'autorisation.
            </p>

            <button
              onClick={handleLogout}
              className="w-full py-2.5 px-4 bg-slate-800 hover:bg-slate-700 border border-slate-700/60 text-slate-200 font-semibold text-xs rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              Se déconnecter
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  // 5. Authorized (role === 'admin' || role === 'editor')
  return (
    <div className="flex min-h-screen bg-[#0d0f12] text-slate-100">
      {/* Fixed Sidebar */}
      <Sidebar
        activeTab={activeTab}
        onTabChange={(tab) => {
          setVerifyError(null);
          setActiveTab(tab);
        }}
        adminEmail={adminProfile?.email || firebaseUser.email || ""}
        onLogout={handleLogout}
      />

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-x-hidden">
        {renderTabView()}
      </main>
    </div>
  );
}
