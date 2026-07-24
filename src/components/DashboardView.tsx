import React, { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../lib/firebase";
import {
  Compass,
  FileText,
  MessageSquare,
  CalendarRange,
  TrendingUp,
  AlertCircle,
  Loader2,
  Clock,
  Sparkles,
  Wifi,
  Plus,
  Eye,
  Globe,
  MapPin,
  CheckCircle2
} from "lucide-react";
import { motion } from "motion/react";
import { AdminTheme, Booking, Destination, Review } from "../types";

interface DashboardViewProps {
  theme?: AdminTheme;
  onNavigateToExperiences?: () => void;
}

export default function DashboardView({
  theme = "dark",
  onNavigateToExperiences,
}: DashboardViewProps) {
  const [stats, setStats] = useState({
    destinationsTotal: 0,
    destinationsPublished: 0,
    destinationsDraft: 0,
    articlesPublished: 0,
    articlesDraft: 0,
    reviewsPending: 0,
    bookingsCount: 0,
    totalRevenue: 0,
  });

  const [lastDestination, setLastDestination] = useState<Destination | null>(null);
  const [recentBookings, setRecentBookings] = useState<Booking[]>([]);
  const [recentReviews, setRecentReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isDark = theme === "dark";

  useEffect(() => {
    async function fetchDashboardData() {
      setLoading(true);
      setError(null);
      try {
        // 1. Fetch counts & totals from Firestore
        const destSnap = await getDocs(collection(db, "destinations"));
        const articlesSnap = await getDocs(collection(db, "articles"));
        const reviewsSnap = await getDocs(collection(db, "reviews"));
        const bookingsSnap = await getDocs(collection(db, "bookings"));

        // Calculate destination stats
        let destPublished = 0;
        let destDraft = 0;
        const destList: Destination[] = [];

        destSnap.forEach((doc) => {
          const data = { id: doc.id, ...doc.data() } as Destination;
          destList.push(data);
          if (data.status === "draft") {
            destDraft++;
          } else {
            // default is published
            destPublished++;
          }
        });

        // Find last added destination
        if (destList.length > 0) {
          destList.sort((a, b) => {
            const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
            const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
            return timeB - timeA;
          });
          setLastDestination(destList[0]);
        }

        // Calculate article stats
        let pubArt = 0;
        let draftArt = 0;
        articlesSnap.forEach((doc) => {
          const data = doc.data();
          if (data.status === "published") pubArt++;
          else draftArt++;
        });

        // Calculate review stats
        let pendingRev = 0;
        reviewsSnap.forEach((doc) => {
          const data = doc.data();
          if (data.status === "Pending") pendingRev++;
        });

        // Calculate booking stats
        let revenue = 0;
        bookingsSnap.forEach((doc) => {
          const data = doc.data();
          revenue += typeof data.totalPrice === "number" ? data.totalPrice : 0;
        });

        setStats({
          destinationsTotal: destSnap.size,
          destinationsPublished: destPublished,
          destinationsDraft: destDraft,
          articlesPublished: pubArt,
          articlesDraft: draftArt,
          reviewsPending: pendingRev,
          bookingsCount: bookingsSnap.size,
          totalRevenue: revenue,
        });

        // Fetch recent bookings
        const bookingsList: Booking[] = [];
        bookingsSnap.forEach((doc) => {
          bookingsList.push({ id: doc.id, ...doc.data() } as Booking);
        });
        bookingsList.sort((a, b) => new Date(b.bookedAt || 0).getTime() - new Date(a.bookedAt || 0).getTime());
        setRecentBookings(bookingsList.slice(0, 4));

        // Fetch recent reviews
        const reviewsList: Review[] = [];
        reviewsSnap.forEach((doc) => {
          reviewsList.push({ id: doc.id, ...doc.data() } as Review);
        });
        reviewsList.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());
        setRecentReviews(reviewsList.slice(0, 4));
      } catch (err: any) {
        console.error("Dashboard metrics fetch error:", err);
        setError("Impossible de charger les indicateurs en temps réel.");
      } finally {
        setLoading(false);
      }
    }

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className={`flex-1 flex items-center justify-center min-h-[60vh] transition-colors ${isDark ? "bg-[#0d0f12]" : "bg-slate-50"}`}>
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-cyan-500" />
          <p className={`text-xs font-medium ${isDark ? "text-slate-400" : "text-slate-600"}`}>
            Calcul des métriques en temps réel...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`p-4 sm:p-6 lg:p-8 space-y-6 sm:space-y-8 min-h-screen transition-colors ${
        isDark ? "bg-[#0d0f12] text-slate-100" : "bg-slate-50 text-slate-900"
      }`}
    >
      {/* Header section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight flex items-center gap-2">
            Tableau de Bord Admin
          </h1>
          <p className={`text-xs mt-1 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
            Aperçu global et statut opérationnel du catalogue Visit Kinshasa.
          </p>
        </div>

        {/* Action Shortcut */}
        {onNavigateToExperiences && (
          <button
            onClick={onNavigateToExperiences}
            className="w-full sm:w-auto px-4 py-2.5 bg-gradient-to-r from-cyan-600 to-cyan-700 hover:from-cyan-500 hover:to-cyan-600 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Gérer les Expériences
          </button>
        )}
      </div>

      {error && (
        <div className="p-4 bg-red-950/40 border border-red-900/40 text-red-200 text-xs rounded-xl flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Grid Key Stats Cards (1 col mobile, 2 cols tablet, 4 cols desktop) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {/* Expériences Publiées */}
        <div
          className={`p-5 sm:p-6 rounded-2xl border transition-colors relative overflow-hidden group ${
            isDark ? "bg-[#161920] border-slate-800" : "bg-white border-slate-200 shadow-sm"
          }`}
        >
          <div className="flex justify-between items-start mb-3">
            <span className={`text-xs font-bold uppercase tracking-wider ${isDark ? "text-slate-400" : "text-slate-500"}`}>
              Expériences Publiées
            </span>
            <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-emerald-500 mb-1">
            {stats.destinationsPublished}
          </div>
          <p className={`text-[11px] ${isDark ? "text-slate-400" : "text-slate-500"}`}>
            Visibles en ligne sur le site public
          </p>
        </div>

        {/* Expériences en Brouillon */}
        <div
          className={`p-5 sm:p-6 rounded-2xl border transition-colors relative overflow-hidden group ${
            isDark ? "bg-[#161920] border-slate-800" : "bg-white border-slate-200 shadow-sm"
          }`}
        >
          <div className="flex justify-between items-start mb-3">
            <span className={`text-xs font-bold uppercase tracking-wider ${isDark ? "text-slate-400" : "text-slate-500"}`}>
              En Brouillon
            </span>
            <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/20">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-amber-500 mb-1">
            {stats.destinationsDraft}
          </div>
          <p className={`text-[11px] ${isDark ? "text-slate-400" : "text-slate-500"}`}>
            En attente de finalisation ou validation
          </p>
        </div>

        {/* Total Catalogue */}
        <div
          className={`p-5 sm:p-6 rounded-2xl border transition-colors relative overflow-hidden group ${
            isDark ? "bg-[#161920] border-slate-800" : "bg-white border-slate-200 shadow-sm"
          }`}
        >
          <div className="flex justify-between items-start mb-3">
            <span className={`text-xs font-bold uppercase tracking-wider ${isDark ? "text-slate-400" : "text-slate-500"}`}>
              Total Catalogue
            </span>
            <div className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-500 border border-cyan-500/20">
              <Compass className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-cyan-500 mb-1">
            {stats.destinationsTotal}
          </div>
          <p className={`text-[11px] ${isDark ? "text-slate-400" : "text-slate-500"}`}>
            Total des fiches créées
          </p>
        </div>

        {/* Statut Système / En ligne */}
        <div
          className={`p-5 sm:p-6 rounded-2xl border transition-colors relative overflow-hidden group ${
            isDark ? "bg-[#161920] border-slate-800" : "bg-white border-slate-200 shadow-sm"
          }`}
        >
          <div className="flex justify-between items-start mb-3">
            <span className={`text-xs font-bold uppercase tracking-wider ${isDark ? "text-slate-400" : "text-slate-500"}`}>
              Statut Système
            </span>
            <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-500 border border-purple-500/20">
              <Wifi className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-lg font-bold text-emerald-500">En Ligne (100%)</span>
          </div>
          <p className={`text-[11px] ${isDark ? "text-slate-400" : "text-slate-500"}`}>
            Base Firestore & API réactives
          </p>
        </div>
      </div>

      {/* Highlight Section: Last Added Experience Card */}
      {lastDestination && (
        <div
          className={`p-5 sm:p-6 rounded-2xl border transition-colors ${
            isDark ? "bg-[#161920] border-slate-800" : "bg-white border-slate-200 shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800/40">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-500" />
              <h3 className="font-bold text-xs uppercase tracking-wider text-cyan-500">
                Dernière Expérience Ajoutée
              </h3>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                lastDestination.status === "draft"
                  ? "bg-amber-500/10 text-amber-500 border border-amber-500/20"
                  : "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
              }`}
            >
              {lastDestination.status === "draft" ? "Brouillon" : "Publié"}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <img
              src={lastDestination.images?.[0] || "https://images.unsplash.com/photo-1571896349842-33c89424de2d"}
              alt={lastDestination.name}
              referrerPolicy="no-referrer"
              className="w-full sm:w-28 h-24 rounded-xl object-cover flex-shrink-0"
            />
            <div className="space-y-1.5 flex-1 min-w-0">
              <h4 className="font-bold text-base text-cyan-500 truncate">{lastDestination.name}</h4>
              <p className={`text-xs line-clamp-2 ${isDark ? "text-slate-300" : "text-slate-600"}`}>
                {lastDestination.description}
              </p>
              <div className="flex items-center gap-3 text-[11px] text-slate-500 pt-1">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {typeof lastDestination.location === "string"
                    ? lastDestination.location
                    : lastDestination.location?.address || "Kinshasa"}
                </span>
                <span>•</span>
                <span className="font-semibold text-emerald-500">
                  ${lastDestination.pricePerNight}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Grid Recent Actions: Bookings & Reviews */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Bookings List */}
        <div
          className={`p-5 sm:p-6 rounded-2xl border transition-colors flex flex-col ${
            isDark ? "bg-[#161920] border-slate-800" : "bg-white border-slate-200 shadow-sm"
          }`}
        >
          <div className="flex justify-between items-center mb-5 pb-3 border-b border-slate-800/40">
            <h3 className="font-bold text-sm flex items-center gap-2">
              <CalendarRange className="w-4 h-4 text-cyan-500" />
              Réservations Récentes
            </h3>
            <span className="text-[10px] bg-cyan-500/10 border border-cyan-500/20 text-cyan-500 px-2.5 py-0.5 rounded-full font-bold">
              Flux Live
            </span>
          </div>

          <div className="space-y-3 flex-1">
            {recentBookings.length === 0 ? (
              <div className="h-36 flex items-center justify-center text-xs text-slate-500">
                Aucune réservation enregistrée.
              </div>
            ) : (
              recentBookings.map((booking) => (
                <div
                  key={booking.id}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                    isDark ? "bg-[#1b1f28] border-slate-800" : "bg-slate-50 border-slate-200"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={booking.destinationImage || "https://images.unsplash.com/photo-1506744038136-46273834b3fb"}
                      alt={booking.destinationName}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-lg object-cover flex-shrink-0"
                    />
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold truncate">{booking.destinationName}</h4>
                      <p className="text-[10px] text-slate-500 truncate">{booking.destinationLocation}</p>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <span className="text-xs font-extrabold text-cyan-500">${booking.totalPrice}</span>
                    <p className="text-[9px] text-slate-500">{new Date(booking.bookedAt).toLocaleDateString()}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Reviews List */}
        <div
          className={`p-5 sm:p-6 rounded-2xl border transition-colors flex flex-col ${
            isDark ? "bg-[#161920] border-slate-800" : "bg-white border-slate-200 shadow-sm"
          }`}
        >
          <div className="flex justify-between items-center mb-5 pb-3 border-b border-slate-800/40">
            <h3 className="font-bold text-sm flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-cyan-500" />
              Derniers Avis Client
            </h3>
            <span className="text-[10px] bg-amber-500/10 border border-amber-500/20 text-amber-500 px-2.5 py-0.5 rounded-full font-bold">
              Modération
            </span>
          </div>

          <div className="space-y-3 flex-1">
            {recentReviews.length === 0 ? (
              <div className="h-36 flex items-center justify-center text-xs text-slate-500">
                Aucun avis soumis.
              </div>
            ) : (
              recentReviews.map((review) => (
                <div
                  key={review.id}
                  className={`p-3 rounded-xl border flex flex-col gap-1.5 ${
                    isDark ? "bg-[#1b1f28] border-slate-800" : "bg-slate-50 border-slate-200"
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="text-xs font-bold">{review.user}</span>
                      <span className="text-[10px] text-slate-500 ml-1.5">sur {review.destination}</span>
                    </div>
                    <span
                      className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                        review.status === "Validated"
                          ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                          : review.status === "Flagged"
                          ? "bg-red-500/10 text-red-500 border border-red-500/20"
                          : "bg-amber-500/10 text-amber-500 border border-amber-500/20"
                      }`}
                    >
                      {review.status}
                    </span>
                  </div>
                  <p className={`text-[11px] italic truncate ${isDark ? "text-slate-300" : "text-slate-600"}`}>
                    "{review.comment}"
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
