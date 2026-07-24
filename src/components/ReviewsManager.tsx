import React, { useState, useEffect } from "react";
import { collection, getDocs, doc, setDoc, deleteDoc } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../lib/firebase";
import { AdminTheme, Review, ReviewStatus } from "../types";
import {
  MessageSquare,
  Check,
  ShieldAlert,
  Trash2,
  Calendar,
  User,
  MapPin,
  Loader2,
  AlertTriangle,
  FileSpreadsheet,
  Inbox
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface ReviewsManagerProps {
  theme?: AdminTheme;
}

export default function ReviewsManager({ theme = "dark" }: ReviewsManagerProps) {
  const isDark = theme === "dark";
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<ReviewStatus | "all">("Pending");
  const [error, setError] = useState<string | null>(null);

  const loadReviews = async () => {
    setLoading(true);
    setError(null);
    try {
      const snap = await getDocs(collection(db, "reviews"));
      const list: Review[] = [];
      snap.forEach((doc) => {
        list.push({ id: doc.id, ...doc.data() } as Review);
      });
      setReviews(list);
    } catch (err) {
      console.error("Error loading reviews:", err);
      setError("Erreur lors du chargement des avis. Vérifiez vos permissions.");
      handleFirestoreError(err, OperationType.LIST, "reviews");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const handleUpdateStatus = async (reviewId: string, newStatus: ReviewStatus) => {
    try {
      const review = reviews.find((r) => r.id === reviewId);
      if (!review) return;

      const docRef = doc(db, "reviews", reviewId);
      await setDoc(docRef, { ...review, status: newStatus });

      // Update local state
      setReviews(reviews.map((r) => (r.id === reviewId ? { ...r, status: newStatus } : r)));
    } catch (err) {
      console.error("Error updating review status:", err);
      handleFirestoreError(err, OperationType.WRITE, `reviews/${reviewId}`);
    }
  };

  const handleDelete = async (reviewId: string) => {
    try {
      await deleteDoc(doc(db, "reviews", reviewId));
      setReviews(reviews.filter((r) => r.id !== reviewId));
    } catch (err) {
      console.error("Error deleting review:", err);
      handleFirestoreError(err, OperationType.DELETE, `reviews/${reviewId}`);
    }
  };

  // Counting helpers
  const countPending = reviews.filter((r) => r.status === "Pending").length;
  const countValidated = reviews.filter((r) => r.status === "Validated").length;
  const countFlagged = reviews.filter((r) => r.status === "Flagged").length;

  const filteredReviews = reviews.filter((rev) => {
    if (activeFilter === "all") return true;
    return rev.status === activeFilter;
  });

  return (
    <div className="p-8 space-y-6 bg-[#0d0f12] min-h-screen text-slate-100 flex-1">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Modération des Avis Clients</h1>
        <p className="text-xs text-slate-400">
          Modérez, approuvez ou masquez les commentaires et évaluations soumis par les utilisateurs sur Visit Kinshasa.
        </p>
      </div>

      {error && (
        <div className="p-4 bg-red-950/40 border border-red-900/40 text-red-200 text-xs rounded-lg flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Review Counters Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div
          onClick={() => setActiveFilter("Pending")}
          className={`p-4 rounded-xl border transition-all duration-150 cursor-pointer ${
            activeFilter === "Pending"
              ? "bg-[#1f212a] border-yellow-600/50 shadow-md"
              : "bg-[#161920] border-slate-800 hover:bg-[#1a1d26]"
          }`}
        >
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
            En Attente de validation
          </span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-black text-yellow-500">{countPending}</span>
            <span className="text-[10px] text-yellow-400 font-medium bg-yellow-950/40 px-2 py-0.5 rounded border border-yellow-900/20">
              Modération requise
            </span>
          </div>
        </div>

        <div
          onClick={() => setActiveFilter("Validated")}
          className={`p-4 rounded-xl border transition-all duration-150 cursor-pointer ${
            activeFilter === "Validated"
              ? "bg-[#1d232e] border-emerald-600/50 shadow-md"
              : "bg-[#161920] border-slate-800 hover:bg-[#1a1d26]"
          }`}
        >
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
            Validés & En ligne
          </span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-black text-emerald-500">{countValidated}</span>
            <span className="text-[10px] text-emerald-400 font-medium bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-900/20">
              Actifs
            </span>
          </div>
        </div>

        <div
          onClick={() => setActiveFilter("Flagged")}
          className={`p-4 rounded-xl border transition-all duration-150 cursor-pointer ${
            activeFilter === "Flagged"
              ? "bg-[#251b1e] border-red-600/50 shadow-md"
              : "bg-[#161920] border-slate-800 hover:bg-[#1a1d26]"
          }`}
        >
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
            Signalés & Masqués
          </span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-black text-red-500">{countFlagged}</span>
            <span className="text-[10px] text-red-400 font-medium bg-red-950/40 px-2 py-0.5 rounded border border-red-900/20">
              Hors-ligne
            </span>
          </div>
        </div>
      </div>

      {/* Filter Tabs & Content */}
      <div className="bg-[#161920] border border-slate-800 rounded-xl overflow-hidden shadow-xl">
        <div className="flex bg-[#111318] border-b border-slate-800 px-6">
          {[
            { id: "Pending", label: `En Attente (${countPending})` },
            { id: "Validated", label: `Validés (${countValidated})` },
            { id: "Flagged", label: `Signalés (${countFlagged})` },
            { id: "all", label: `Tous (${reviews.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveFilter(tab.id as any)}
              className={`py-4 px-4 text-xs font-semibold border-b-2 tracking-wide transition-colors cursor-pointer ${
                activeFilter === tab.id
                  ? "border-cyan-500 text-cyan-400"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="h-64 flex flex-col items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
            <span className="text-xs text-slate-400 mt-2">Chargement des retours clients...</span>
          </div>
        ) : filteredReviews.length === 0 ? (
          <div className="p-16 text-center text-slate-500 text-xs flex flex-col items-center gap-3">
            <Inbox className="w-8 h-8 text-slate-600" />
            <span>Aucun avis présent dans cette catégorie.</span>
          </div>
        ) : (
          <div className="divide-y divide-slate-800/60">
            {filteredReviews.map((rev) => (
              <div key={rev.id} className="p-6 hover:bg-[#1a1e27] transition-all flex flex-col md:flex-row justify-between gap-6 items-start md:items-center">
                <div className="space-y-2.5 flex-1 max-w-2xl">
                  {/* Top line with user & destination info */}
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                    <span className="flex items-center gap-1 font-semibold text-white">
                      <User className="w-3.5 h-3.5 text-cyan-400" />
                      {rev.user}
                    </span>
                    <span>·</span>
                    <span className="flex items-center gap-1 text-slate-300 font-medium">
                      <MapPin className="w-3.5 h-3.5 text-slate-500" />
                      {rev.destination}
                    </span>
                    <span>·</span>
                    <span className="flex items-center gap-1 text-slate-500 text-[10px]">
                      <Calendar className="w-3.5 h-3.5" />
                      {rev.date}
                    </span>
                  </div>

                  {/* Comment */}
                  <div className="p-4 bg-[#111318] rounded-xl border border-slate-800/80 italic text-slate-300 leading-relaxed text-xs relative">
                    "{rev.comment}"
                    {/* Badge status indication */}
                    <span
                      className={`absolute right-3 top-3 text-[9px] font-bold px-2 py-0.5 rounded-full ${
                        rev.status === "Validated"
                          ? "bg-emerald-950/50 text-emerald-400 border border-emerald-800/20"
                          : rev.status === "Flagged"
                          ? "bg-red-950/50 text-red-400 border border-red-800/20"
                          : "bg-yellow-950/50 text-yellow-400 border border-yellow-800/20"
                      }`}
                    >
                      {rev.status}
                    </span>
                  </div>
                </div>

                {/* Moderation Actions Button Grid */}
                <div className="flex flex-row md:flex-col lg:flex-row gap-2 w-full md:w-auto flex-shrink-0">
                  {rev.status !== "Validated" && (
                    <button
                      onClick={() => handleUpdateStatus(rev.id, "Validated")}
                      className="flex-1 md:flex-none px-3 py-2 bg-emerald-950/50 hover:bg-emerald-900 border border-emerald-800/30 text-emerald-400 hover:text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Approuver
                    </button>
                  )}

                  {rev.status !== "Flagged" && (
                    <button
                      onClick={() => handleUpdateStatus(rev.id, "Flagged")}
                      className="flex-1 md:flex-none px-3 py-2 bg-yellow-950/30 hover:bg-yellow-900/60 border border-yellow-900/20 text-yellow-500 hover:text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                      Masquer / Signaler
                    </button>
                  )}

                  <button
                    onClick={() => handleDelete(rev.id)}
                    className="flex-1 md:flex-none px-3 py-2 bg-red-950/40 hover:bg-red-600 border border-red-900/10 text-red-400 hover:text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    title="Supprimer définitivement l'avis"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Supprimer
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
