import React, { useState, useEffect, useRef } from "react";
import {
  GoogleAuthProvider,
  signInWithPopup,
  RecaptchaVerifier,
  signInWithPhoneNumber
} from "firebase/auth";
import { auth } from "../lib/firebase";
import { Shield, Loader2, Phone, Key, HelpCircle, ArrowLeft, RefreshCw, AlertTriangle } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface LoginScreenProps {
  onLoginSuccess: (uid: string, email: string) => void;
}

export default function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [authMethod, setAuthMethod] = useState<"choose" | "phone">("choose");

  // Phone states
  const [phoneNumber, setPhoneNumber] = useState("+243");
  const [verificationCode, setVerificationCode] = useState("");
  const [phoneStep, setPhoneStep] = useState<"input" | "verify">("input");
  const [confirmationResult, setConfirmationResult] = useState<any>(null);
  const [countdown, setCountdown] = useState(0);

  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);

  // Timer for code resend countdown
  useEffect(() => {
    let interval: any;
    if (countdown > 0) {
      interval = setInterval(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [countdown]);

  // Clean up reCAPTCHA on unmount
  useEffect(() => {
    return () => {
      if (recaptchaVerifierRef.current) {
        try {
          recaptchaVerifierRef.current.clear();
        } catch (e) {
          console.error("Error clearing recaptcha:", e);
        }
      }
    };
  }, []);

  // Google Sign-In
  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      
      const result = await signInWithPopup(auth, provider);
      if (result.user) {
        onLoginSuccess(result.user.uid, result.user.email || "");
      }
    } catch (err: any) {
      console.error("Google login error:", err);
      if (err.code === "auth/popup-closed-by-user") {
        setError("La fenêtre de connexion Google a été fermée avant la fin de l'authentification.");
      } else if (err.code === "auth/unauthorized-domain") {
        setError(`Domaine non autorisé (auth/unauthorized-domain). Pour résoudre ce problème, vous devez ajouter le domaine "${window.location.hostname}" à la liste des "Domaines autorisés" dans votre console Firebase (Authentification -> Paramètres -> Domaines autorisés).`);
      } else if (err.code === "auth/network-request-failed" || (err.message && err.message.includes("network-request-failed"))) {
        setError("Erreur réseau (auth/network-request-failed). Cela arrive fréquemment si un bloqueur de publicité (AdBlock) est actif ou s'il y a des restrictions d'iframe. Essayez de désactiver AdBlock ou d'ouvrir l'application dans un nouvel onglet.");
      } else {
        setError(err.message || "Une erreur est survenue lors de la connexion Google.");
      }
    } finally {
      setLoading(false);
    }
  };

  // Setup invisible Recaptcha Verifier
  const setupRecaptcha = () => {
    try {
      if (recaptchaVerifierRef.current) {
        recaptchaVerifierRef.current.clear();
      }
      const verifier = new RecaptchaVerifier(auth, "recaptcha-invisible-container", {
        size: "invisible",
        callback: () => {
          // reCAPTCHA solved, will proceed
        },
        "expired-callback": () => {
          setError("Le captcha a expiré. Veuillez réémettre le code.");
        }
      });
      recaptchaVerifierRef.current = verifier;
      return verifier;
    } catch (err: any) {
      console.error("Recaptcha setup error:", err);
      setError("Erreur d'initialisation du système de sécurité ReCAPTCHA.");
      return null;
    }
  };

  // Send verification code
  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneNumber || phoneNumber.trim() === "" || phoneNumber === "+243") {
      setError("Veuillez saisir un numéro de téléphone valide.");
      return;
    }

    setLoading(true);
    setError(null);

    const verifier = setupRecaptcha();
    if (!verifier) {
      setLoading(false);
      return;
    }

    try {
      const cleanPhone = phoneNumber.trim().replace(/\s+/g, "");
      const confirmResult = await signInWithPhoneNumber(auth, cleanPhone, verifier);
      setConfirmationResult(confirmResult);
      setPhoneStep("verify");
      setCountdown(45); // 45 seconds countdown for resend
    } catch (err: any) {
      console.error("Phone sign in error:", err);
      if (err.code === "auth/invalid-phone-number") {
        setError("Le format du numéro de téléphone est incorrect. Exemple: +243810000000");
      } else if (err.code === "auth/too-many-requests") {
        setError("Trop de demandes de SMS pour ce numéro. Veuillez réessayer plus tard.");
      } else if (err.code === "auth/network-request-failed" || (err.message && err.message.includes("network-request-failed"))) {
        setError("Erreur réseau (auth/network-request-failed). Veuillez vérifier votre connexion ou désactiver votre bloqueur de publicité (AdBlock).");
      } else {
        setError(err.message || "Une erreur est survenue lors de l'envoi du code SMS.");
      }
      // Reset recaptcha on failure
      if (recaptchaVerifierRef.current) {
        try {
          recaptchaVerifierRef.current.clear();
        } catch (e) {}
      }
    } finally {
      setLoading(false);
    }
  };

  // Verify code
  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verificationCode || verificationCode.length < 6) {
      setError("Le code de confirmation doit contenir 6 chiffres.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await confirmationResult.confirm(verificationCode);
      if (result.user) {
        onLoginSuccess(result.user.uid, result.user.email || "");
      }
    } catch (err: any) {
      console.error("OTP Verification error:", err);
      if (err.code === "auth/invalid-verification-code") {
        setError("Le code SMS saisi est incorrect ou a expiré.");
      } else if (err.code === "auth/network-request-failed" || (err.message && err.message.includes("network-request-failed"))) {
        setError("Erreur réseau (auth/network-request-failed). Impossible de vérifier le code, veuillez vérifier votre connexion.");
      } else {
        setError(err.message || "Erreur lors de la validation du code de sécurité.");
      }
    } finally {
      setLoading(false);
    }
  };

  // Resend code
  const handleResendCode = async () => {
    if (countdown > 0) return;
    if (recaptchaVerifierRef.current) {
      try {
        recaptchaVerifierRef.current.clear();
      } catch (e) {}
    }
    const verifier = setupRecaptcha();
    if (!verifier) return;

    setLoading(true);
    setError(null);
    try {
      const cleanPhone = phoneNumber.trim().replace(/\s+/g, "");
      const confirmResult = await signInWithPhoneNumber(auth, cleanPhone, verifier);
      setConfirmationResult(confirmResult);
      setCountdown(45);
    } catch (err: any) {
      console.error("Resend error:", err);
      setError("Échec du renvoi du code. Veuillez réessayer.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0d0f12] text-slate-100 flex items-center justify-center p-4 relative">
      {/* Invisible ReCAPTCHA Target */}
      <div id="recaptcha-invisible-container" className="absolute"></div>

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md bg-[#161920] border border-slate-800 rounded-xl shadow-2xl p-8 relative overflow-hidden"
      >
        {/* Subtle top light effect */}
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />

        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center p-3 rounded-xl bg-cyan-950/40 border border-cyan-800/40 text-cyan-400 mb-4 shadow-inner">
            <Shield className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Visit Kinshasa
          </h1>
          <p className="text-slate-400 text-xs mt-1">Portail d'Administration Sécurisé</p>
        </div>

        {error && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="mb-6 p-4 bg-red-950/40 border border-red-900/30 text-red-200 text-xs rounded-lg flex flex-col gap-1"
          >
            <span className="font-semibold flex items-center gap-1.5 text-red-400">
              <AlertTriangle className="w-4 h-4" />
              Erreur d'authentification
            </span>
            <span className="leading-relaxed">{error}</span>
          </motion.div>
        )}

        <AnimatePresence mode="wait">
          {authMethod === "choose" ? (
            <motion.div
              key="choose"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              transition={{ duration: 0.2 }}
              className="space-y-4"
            >
              {/* Google Sign In */}
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="w-full py-3 px-4 bg-[#1b1f28] hover:bg-[#222733] border border-slate-800 hover:border-slate-700 text-slate-100 font-medium text-xs rounded-lg transition-all duration-150 flex items-center justify-center gap-3 cursor-pointer group shadow"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
                ) : (
                  <svg className="w-4 h-4 flex-shrink-0 group-hover:scale-110 transition-transform" viewBox="0 0 24 24">
                    <path
                      fill="#EA4335"
                      d="M12.24 10.285V14.4h6.887c-.275 1.565-1.88 4.604-6.887 4.604-4.33 0-7.859-3.578-7.859-8s3.53-8 7.859-8c2.46 0 4.105 1.025 5.047 1.926l3.245-3.125C18.23 1.954 15.48.979 12.24.979 6.134.979 1.18 5.933 1.18 12s4.954 11.021 11.06 11.021c6.377 0 10.608-4.484 10.608-10.792 0-.726-.077-1.282-.172-1.944H12.24z"
                    />
                  </svg>
                )}
                Continuer avec Google
              </button>

              <div className="relative flex py-2 items-center">
                <div className="flex-grow border-t border-slate-800/80"></div>
                <span className="flex-shrink mx-4 text-[10px] text-slate-500 font-semibold uppercase tracking-widest">OU</span>
                <div className="flex-grow border-t border-slate-800/80"></div>
              </div>

              {/* Phone Sign In Trigger */}
              <button
                type="button"
                onClick={() => setAuthMethod("phone")}
                disabled={loading}
                className="w-full py-3 px-4 bg-cyan-950/40 hover:bg-cyan-900/30 border border-cyan-800/20 text-cyan-400 hover:text-cyan-300 font-medium text-xs rounded-lg transition-all duration-150 flex items-center justify-center gap-3 cursor-pointer group shadow"
              >
                <Phone className="w-4 h-4 group-hover:rotate-12 transition-transform" />
                Continuer avec un numéro de téléphone
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="phone"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
              className="space-y-5"
            >
              <div className="flex items-center justify-between mb-2">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMethod("choose");
                    setPhoneStep("input");
                    setError(null);
                  }}
                  className="text-xs text-slate-400 hover:text-white flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Retour
                </button>
                <span className="text-[10px] bg-slate-900 border border-slate-800 text-slate-400 px-2 py-0.5 rounded font-semibold tracking-wide">
                  Option Téléphone
                </span>
              </div>

              {phoneStep === "input" ? (
                <form onSubmit={handleSendCode} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                      Numéro de Téléphone (DRC default +243)
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                        <Phone className="w-4 h-4" />
                      </span>
                      <input
                        type="tel"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        placeholder="+243810000000"
                        className="w-full pl-10 pr-4 py-2.5 bg-[#1b1f28] border border-slate-700/60 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all duration-200 font-mono"
                        disabled={loading}
                      />
                    </div>
                    <p className="text-[10px] text-slate-500 mt-2 leading-relaxed">
                      Saisissez le numéro au format international (ex: +243 suivi de 9 chiffres).
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 px-4 bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-semibold text-xs rounded-lg transition-all duration-150 shadow-md flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Génération du SMS...
                      </>
                    ) : (
                      "Envoyer le code par SMS"
                    )}
                  </button>

                  <div className="p-3 bg-cyan-950/20 border border-cyan-900/20 text-cyan-400 rounded-lg flex items-start gap-2.5 mt-2">
                    <HelpCircle className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-0.5" />
                    <p className="text-[10px] leading-relaxed">
                      <strong>Remarque :</strong> Firebase nécessite l'activation du forfait <strong>Blaze (Pay-as-you-go)</strong> pour l'envoi de SMS réels en production. Si vous êtes sur l'offre gratuite Spark, utilisez les numéros de test pré-configurés.
                    </p>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleVerifyCode} className="space-y-4">
                  <div className="p-3 bg-emerald-950/20 border border-emerald-900/20 text-emerald-400 rounded-lg flex items-start gap-2 text-xs">
                    <p className="text-[10px] leading-relaxed">
                      Un code à 6 chiffres a été envoyé à <span className="font-mono font-bold text-white">{phoneNumber}</span>.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                      Code de Sécurité (6 chiffres)
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500 font-mono font-bold">
                        <Key className="w-4 h-4" />
                      </span>
                      <input
                        type="text"
                        maxLength={6}
                        value={verificationCode}
                        onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ""))}
                        placeholder="123456"
                        className="w-full pl-10 pr-4 py-2.5 bg-[#1b1f28] border border-slate-700/60 rounded-lg text-sm text-white placeholder-slate-500 tracking-[0.4em] text-center focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all duration-200 font-mono font-bold"
                        disabled={loading}
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || verificationCode.length < 6}
                    className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-semibold text-xs rounded-lg transition-all duration-150 shadow-md flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Validation...
                      </>
                    ) : (
                      "Vérifier et Se Connecter"
                    )}
                  </button>

                  <div className="flex justify-center items-center pt-2">
                    {countdown > 0 ? (
                      <span className="text-[10px] text-slate-500">
                        Renvoyer un code dans <strong className="text-slate-300 font-mono">{countdown}s</strong>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleResendCode}
                        disabled={loading}
                        className="text-[10px] text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" /> Renvoyer le SMS de confirmation
                      </button>
                    )}
                  </div>
                </form>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-8 pt-6 border-t border-slate-800/60 text-center">
          <p className="text-[10px] text-slate-500 leading-relaxed">
            Portail sécurisé de Visit Kinshasa. Tous les accès sont journalisés et surveillés.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
