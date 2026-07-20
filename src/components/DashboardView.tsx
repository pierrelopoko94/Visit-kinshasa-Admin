import { useEffect, useState } from "react";
import { collection, getDocs, query, where, orderBy, limit } from "firebase/firestore";
import { db } from "../lib/firebase";
import { MapPin, FileText, MessageSquare, CalendarRange, TrendingUp, AlertCircle, Loader2 } from "lucide-react";
import { motion } from "motion/react";
import { Booking, Review } from "../types";

export default function DashboardView() {
  const [stats, setStats] = useState({
    destinationsCount: 0,
    articlesPublished: 0,
    articlesDraft: 0,
    reviewsPending: 0,
    bookingsCount: 0,
    totalRevenue: 0,
  });

  const [recentBookings, setRecentBookings] = useState<Booking[]>([]);
  const [recentReviews, setRecentReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);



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

        // Calculate article stats
        let published = 0;
        let draft = 0;
        articlesSnap.forEach((doc) => {
          const data = doc.data();
          if (data.status === "published") published++;
          else draft++;
        });

        // Calculate review stats
        let pending = 0;
        reviewsSnap.forEach((doc) => {
          const data = doc.data();
          if (data.status === "Pending") pending++;
        });

        // Calculate booking stats
        let revenue = 0;
        bookingsSnap.forEach((doc) => {
          const data = doc.data();
          revenue += typeof data.totalPrice === "number" ? data.totalPrice : 0;
        });

        setStats({
          destinationsCount: destSnap.size,
          articlesPublished: published,
          articlesDraft: draft,
          reviewsPending: pending,
          bookingsCount: bookingsSnap.size,
          totalRevenue: revenue,
        });

        // 2. Fetch 4 recent bookings ordered by bookedAt
        const bookingsList: Booking[] = [];
        bookingsSnap.forEach((doc) => {
          bookingsList.push({ id: doc.id, ...doc.data() } as Booking);
        });
        // Sort by bookedAt desc
        bookingsList.sort((a, b) => new Date(b.bookedAt || 0).getTime() - new Date(a.bookedAt || 0).getTime());
        setRecentBookings(bookingsList.slice(0, 4));

        // 3. Fetch 4 recent reviews ordered by date
        const reviewsList: Review[] = [];
        reviewsSnap.forEach((doc) => {
          reviewsList.push({ id: doc.id, ...doc.data() } as Review);
        });
        // Sort by date desc
        reviewsList.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());
        setRecentReviews(reviewsList.slice(0, 4));

      } catch (err: any) {
        console.error("Dashboard metrics fetch error:", err);
        setError("Impossible de charger les indicateurs de synthèse de Visit Kinshasa.");
      } finally {
        setLoading(false);
      }
    }

    fetchDashboardData();
  }, []);



  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[#0d0f12] h-full">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
          <p className="text-xs text-slate-400 font-medium">Calcul des statistiques en temps réel...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-8 bg-[#0d0f12] min-h-screen text-slate-100 flex-1">
      {/* Header section */}
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight text-white">Tableau de Bord</h1>
        <p className="text-xs text-slate-400">
          Synthèse globale en temps réel de votre base de données Visit Kinshasa.
        </p>
      </div>

      {error && (
        <div className="p-4 bg-red-950/40 border border-red-900/40 text-red-200 text-xs rounded-lg flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}



      {/* Grid statistical cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Destinations */}
        <div className="bg-[#161920] border border-slate-800 p-6 rounded-xl flex items-center justify-between relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-cyan-500/5 rounded-full blur-xl group-hover:bg-cyan-500/10 transition-all" />
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Destinations</span>
            <p className="text-3xl font-extrabold text-white">{stats.destinationsCount}</p>
            <p className="text-[10px] text-slate-500">Lieux, Hôtels & Restos</p>
          </div>
          <div className="p-3 bg-cyan-950/40 border border-cyan-800/30 text-cyan-400 rounded-xl">
            <MapPin className="w-6 h-6" />
          </div>
        </div>

        {/* Articles Guide */}
        <div className="bg-[#161920] border border-slate-800 p-6 rounded-xl flex items-center justify-between relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-xl group-hover:bg-emerald-500/10 transition-all" />
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Articles & Guides</span>
            <p className="text-3xl font-extrabold text-white">
              {stats.articlesPublished + stats.articlesDraft}
            </p>
            <p className="text-[10px] text-slate-500">
              <span className="text-emerald-400 font-semibold">{stats.articlesPublished}</span> publiés ·{" "}
              <span className="text-yellow-500 font-semibold">{stats.articlesDraft}</span> brouillons
            </p>
          </div>
          <div className="p-3 bg-emerald-950/40 border border-emerald-800/30 text-emerald-400 rounded-xl">
            <FileText className="w-6 h-6" />
          </div>
        </div>

        {/* Pending Reviews */}
        <div className="bg-[#161920] border border-slate-800 p-6 rounded-xl flex items-center justify-between relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-yellow-500/5 rounded-full blur-xl group-hover:bg-yellow-500/10 transition-all" />
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Avis en Attente</span>
            <p className="text-3xl font-extrabold text-white">{stats.reviewsPending}</p>
            <p className="text-[10px] text-slate-500">
              {stats.reviewsPending > 0 ? (
                <span className="text-yellow-400 font-medium">Action de modération requise</span>
              ) : (
                "Tous les avis sont modérés"
              )}
            </p>
          </div>
          <div className="p-3 bg-yellow-950/40 border border-yellow-800/30 text-yellow-400 rounded-xl">
            <MessageSquare className="w-6 h-6" />
          </div>
        </div>

        {/* Bookings / Volume */}
        <div className="bg-[#161920] border border-slate-800 p-6 rounded-xl flex items-center justify-between relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/5 rounded-full blur-xl group-hover:bg-purple-500/10 transition-all" />
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Volume d'Affaires</span>
            <p className="text-2xl font-extrabold text-white">
              {stats.totalRevenue.toLocaleString("fr-FR", { style: "currency", currency: "USD", minimumFractionDigits: 0 })}
            </p>
            <p className="text-[10px] text-slate-500">
              <span className="text-purple-400 font-semibold">{stats.bookingsCount}</span> réservations enregistrées
            </p>
          </div>
          <div className="p-3 bg-purple-950/40 border border-purple-800/30 text-purple-400 rounded-xl">
            <CalendarRange className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Grid Recent Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Bookings List */}
        <div className="bg-[#161920] border border-slate-800 rounded-xl p-6 flex flex-col">
          <div className="flex justify-between items-center mb-5 pb-3 border-b border-slate-800/60">
            <h3 className="font-semibold text-sm text-white flex items-center gap-2">
              <CalendarRange className="w-4 h-4 text-cyan-400" />
              Réservations Récentes
            </h3>
            <span className="text-[10px] bg-cyan-950/50 border border-cyan-800/30 text-cyan-400 px-2 py-0.5 rounded-full font-medium">
              Activité live
            </span>
          </div>

          <div className="space-y-4 flex-1">
            {recentBookings.length === 0 ? (
              <div className="h-40 flex flex-col items-center justify-center text-slate-500 text-xs">
                Aucune réservation enregistrée.
              </div>
            ) : (
              recentBookings.map((booking) => (
                <div key={booking.id} className="p-3 bg-[#1c202a] border border-slate-800/60 rounded-lg flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <img
                      src={booking.destinationImage || "https://images.unsplash.com/photo-1506744038136-46273834b3fb"}
                      alt={booking.destinationName}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded object-cover flex-shrink-0"
                    />
                    <div className="min-w-0">
                      <h4 className="text-xs font-semibold text-white truncate">{booking.destinationName}</h4>
                      <p className="text-[10px] text-slate-400 truncate">{booking.destinationLocation}</p>
                      <p className="text-[9px] text-slate-500 mt-0.5">
                        {booking.checkIn} → {booking.checkOut} · {booking.guests} voyageur(s)
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-white">
                      ${booking.totalPrice}
                    </span>
                    <p className="text-[8px] text-slate-500">{new Date(booking.bookedAt).toLocaleDateString()}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Reviews List */}
        <div className="bg-[#161920] border border-slate-800 rounded-xl p-6 flex flex-col">
          <div className="flex justify-between items-center mb-5 pb-3 border-b border-slate-800/60">
            <h3 className="font-semibold text-sm text-white flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-cyan-400" />
              Derniers Avis Client
            </h3>
            <span className="text-[10px] bg-yellow-950/50 border border-yellow-800/30 text-yellow-400 px-2 py-0.5 rounded-full font-medium">
              Modération rapide
            </span>
          </div>

          <div className="space-y-4 flex-1">
            {recentReviews.length === 0 ? (
              <div className="h-40 flex flex-col items-center justify-center text-slate-500 text-xs">
                Aucun avis soumis.
              </div>
            ) : (
              recentReviews.map((review) => (
                <div key={review.id} className="p-3 bg-[#1c202a] border border-slate-800/60 rounded-lg flex flex-col gap-1.5">
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="text-xs font-semibold text-white">{review.user}</span>
                      <span className="text-[9px] text-slate-500 ml-2">sur {review.destination}</span>
                    </div>
                    <span
                      className={`text-[9px] font-semibold px-2 py-0.5 rounded-full ${
                        review.status === "Validated"
                          ? "bg-emerald-950/50 text-emerald-400 border border-emerald-800/30"
                          : review.status === "Flagged"
                          ? "bg-red-950/50 text-red-400 border border-red-800/30"
                          : "bg-yellow-950/50 text-yellow-400 border border-yellow-800/30"
                      }`}
                    >
                      {review.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 italic truncate" title={review.comment}>
                    "{review.comment}"
                  </p>
                  <p className="text-[8px] text-slate-500 self-end">{review.date}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
