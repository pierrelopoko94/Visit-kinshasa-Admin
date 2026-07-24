import React, { useState, useEffect } from "react";
import { collection, getDocs, doc, deleteDoc } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../lib/firebase";
import { AdminTheme, Booking } from "../types";
import {
  CalendarDays,
  Search,
  User,
  MapPin,
  Clock,
  Coins,
  ShieldX,
  AlertTriangle,
  Loader2,
  BookmarkCheck,
  ChevronRight,
  Info,
  CalendarCheck,
  CheckCircle,
  Coffee
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface BookingsManagerProps {
  theme?: AdminTheme;
}

export default function BookingsManager({ theme = "dark" }: BookingsManagerProps) {
  const isDark = theme === "dark";
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Expanded booking for details
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

  // Cancellation state
  const [cancellingBooking, setCancellingBooking] = useState<Booking | null>(null);

  const loadBookings = async () => {
    setLoading(true);
    setError(null);
    try {
      const snap = await getDocs(collection(db, "bookings"));
      const list: Booking[] = [];
      snap.forEach((doc) => {
        list.push({ id: doc.id, ...doc.data() } as Booking);
      });
      // Sort bookings by booking timestamp desc
      list.sort((a, b) => new Date(b.bookedAt || 0).getTime() - new Date(a.bookedAt || 0).getTime());
      setBookings(list);
    } catch (err) {
      console.error("Error fetching bookings:", err);
      setError("Impossible de récupérer la liste des réservations de Visit Kinshasa.");
      handleFirestoreError(err, OperationType.LIST, "bookings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const handleCancelConfirm = async () => {
    if (!cancellingBooking) return;
    try {
      await deleteDoc(doc(db, "bookings", cancellingBooking.id));
      setBookings(bookings.filter((b) => b.id !== cancellingBooking.id));
      if (selectedBooking?.id === cancellingBooking.id) {
        setSelectedBooking(null);
      }
      setCancellingBooking(null);
    } catch (err) {
      console.error("Error cancelling booking:", err);
      handleFirestoreError(err, OperationType.DELETE, `bookings/${cancellingBooking.id}`);
    }
  };

  const filteredBookings = bookings.filter((b) => {
    return (
      b.destinationName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.destinationLocation.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  return (
    <div className="p-8 space-y-6 bg-[#0d0f12] min-h-screen text-slate-100 flex-1">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Suivi des Réservations</h1>
        <p className="text-xs text-slate-400">
          Consultez, recherchez et annulez les réservations d'hôtels, restaurants ou activités de Visit Kinshasa.
        </p>
      </div>

      {error && (
        <div className="p-4 bg-red-950/40 border border-red-900/40 text-red-200 text-xs rounded-lg flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 bg-[#161920] border border-slate-800 rounded-xl">
          <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block">Total Réservations</span>
          <span className="text-xl font-bold text-white mt-1 block">{bookings.length}</span>
        </div>
        <div className="p-4 bg-[#161920] border border-slate-800 rounded-xl">
          <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block">Chiffre d'Affaires</span>
          <span className="text-xl font-bold text-cyan-400 mt-1 block">
            ${bookings.reduce((sum, b) => sum + (b.totalPrice || 0), 0)}
          </span>
        </div>
        <div className="p-4 bg-[#161920] border border-slate-800 rounded-xl">
          <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block">Voyageurs cumulés</span>
          <span className="text-xl font-bold text-emerald-400 mt-1 block">
            {bookings.reduce((sum, b) => sum + (b.guests || 0), 0)} personnes
          </span>
        </div>
        <div className="p-4 bg-[#161920] border border-slate-800 rounded-xl">
          <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block">Dernière activité</span>
          <span className="text-xs font-semibold text-slate-300 mt-1.5 block truncate">
            {bookings[0] ? new Date(bookings[0].bookedAt).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) : "Aucune"}
          </span>
        </div>
      </div>

      {/* Main content grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Bookings list */}
        <div className="lg:col-span-2 space-y-4">
          {/* Search bar */}
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder="Rechercher par hôtel, destination, ID de réservation..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-[#161920] border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
            />
          </div>

          {loading ? (
            <div className="h-64 flex flex-col items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
              <span className="text-xs text-slate-400 mt-2">Chargement du planning des réservations...</span>
            </div>
          ) : filteredBookings.length === 0 ? (
            <div className="bg-[#161920] border border-slate-800 rounded-xl p-12 text-center text-slate-500 text-xs">
              Aucune réservation trouvée dans la base de données.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredBookings.map((b) => (
                <div
                  key={b.id}
                  onClick={() => setSelectedBooking(b)}
                  className={`p-4 bg-[#161920] border rounded-xl flex items-center justify-between gap-4 cursor-pointer transition-all ${
                    selectedBooking?.id === b.id
                      ? "border-cyan-500/80 bg-[#1d232e]"
                      : "border-slate-800 hover:border-slate-700/80 hover:bg-[#1a1d26]"
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img
                      src={b.destinationImage || "https://images.unsplash.com/photo-1566073771259-6a8506099945"}
                      alt={b.destinationName}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-lg object-cover flex-shrink-0 border border-slate-800"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="text-xs font-bold text-white truncate">{b.destinationName}</h4>
                        {b.type && (
                          <span className="text-[9px] bg-cyan-950/40 text-cyan-400 border border-cyan-900/30 px-1.5 py-0.5 rounded uppercase font-semibold">
                            {b.type}
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-slate-500" /> {b.destinationLocation}
                      </p>
                      <p className="text-[9px] text-slate-500 mt-1">
                        Dates : <span className="text-slate-300 font-medium">{b.checkIn}</span> au <span className="text-slate-300 font-medium">{b.checkOut}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 flex-shrink-0">
                    <div className="text-right">
                      <span className="text-xs font-bold text-white block">${b.totalPrice}</span>
                      <span className="text-[9px] text-slate-400 block">{b.guests} Pers.</span>
                    </div>
                    <ChevronRight className={`w-4 h-4 text-slate-500 transition-transform ${selectedBooking?.id === b.id ? "rotate-90 text-cyan-400" : ""}`} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Selected booking detail sidebar panel */}
        <div className="bg-[#161920] border border-slate-800 rounded-xl p-6 sticky top-24">
          <h3 className="text-xs font-bold uppercase text-slate-400 tracking-wider mb-4 flex items-center gap-2">
            <Info className="w-4 h-4 text-cyan-400" />
            Détails de la réservation
          </h3>

          {selectedBooking ? (
            <div className="space-y-5">
              <div className="aspect-video rounded-lg overflow-hidden bg-[#111318] border border-slate-800 relative">
                <img
                  src={selectedBooking.destinationImage || "https://images.unsplash.com/photo-1566073771259-6a8506099945"}
                  alt={selectedBooking.destinationName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>

              <div>
                <h4 className="text-sm font-bold text-white leading-snug">{selectedBooking.destinationName}</h4>
                <p className="text-xs text-slate-400 mt-0.5">{selectedBooking.destinationLocation}</p>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-800/80 text-xs">
                <div className="flex justify-between py-1">
                  <span className="text-slate-400">Réf. Réservation</span>
                  <span className="font-mono text-white text-[10px]">{selectedBooking.id}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-400">Date d'enregistrement (In)</span>
                  <span className="font-semibold text-white">{selectedBooking.checkIn}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-400">Date de départ (Out)</span>
                  <span className="font-semibold text-white">{selectedBooking.checkOut}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-400">Nombre de voyageurs</span>
                  <span className="font-semibold text-white">{selectedBooking.guests} pers.</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-400">Prix total payé</span>
                  <span className="font-bold text-cyan-400">${selectedBooking.totalPrice}</span>
                </div>

                {/* Render optional parameters if defined */}
                {selectedBooking.type && (
                  <div className="flex justify-between py-1">
                    <span className="text-slate-400">Type</span>
                    <span className="font-semibold text-slate-200 capitalize">{selectedBooking.type}</span>
                  </div>
                )}
                {selectedBooking.roomType && (
                  <div className="flex justify-between py-1">
                    <span className="text-slate-400">Catégorie de chambre</span>
                    <span className="font-semibold text-slate-200">{selectedBooking.roomType}</span>
                  </div>
                )}
                {selectedBooking.reservationTime && (
                  <div className="flex justify-between py-1">
                    <span className="text-slate-400">Heure de réservation</span>
                    <span className="font-semibold text-slate-200">{selectedBooking.reservationTime}</span>
                  </div>
                )}
                {selectedBooking.covers !== undefined && (
                  <div className="flex justify-between py-1">
                    <span className="text-slate-400">Couverts (Table)</span>
                    <span className="font-semibold text-slate-200">{selectedBooking.covers} convives</span>
                  </div>
                )}
                {selectedBooking.reminderDaysBefore !== undefined && (
                  <div className="flex justify-between py-1">
                    <span className="text-slate-400">Alerte de rappel</span>
                    <span className="font-semibold text-slate-200">{selectedBooking.reminderDaysBefore} jours avant</span>
                  </div>
                )}

                <div className="flex justify-between py-1 border-t border-slate-800/60 mt-2 text-[10px]">
                  <span className="text-slate-500">Date de transaction</span>
                  <span className="text-slate-500">
                    {selectedBooking.bookedAt ? new Date(selectedBooking.bookedAt).toLocaleString() : "N/A"}
                  </span>
                </div>
              </div>

              {/* Action cancel booking */}
              <button
                onClick={() => setCancellingBooking(selectedBooking)}
                className="w-full py-2.5 px-4 bg-red-950/40 hover:bg-red-600 border border-red-900/10 hover:border-transparent text-red-400 hover:text-white font-semibold text-xs rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <ShieldX className="w-4 h-4" />
                Annuler et Rembourser
              </button>
            </div>
          ) : (
            <div className="py-12 text-center text-xs text-slate-500">
              Sélectionnez une réservation de la liste pour voir les détails et options de gestion.
            </div>
          )}
        </div>
      </div>

      {/* CANCELLATION DOUBLE CONFIRMATION */}
      <AnimatePresence>
        {cancellingBooking && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#161920] border border-slate-800 rounded-xl max-w-md w-full p-6 text-center shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 right-0 h-[2px] bg-red-600" />
              <div className="inline-flex p-3 bg-red-950/40 border border-red-900/40 text-red-400 rounded-xl mb-4">
                <AlertTriangle className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Annuler la réservation ?</h3>
              <p className="text-xs text-slate-400 mb-6 leading-relaxed">
                Êtes-vous sûr de vouloir supprimer définitivement la réservation{" "}
                <span className="text-white font-semibold">"{cancellingBooking.id}"</span> pour{" "}
                <span className="text-white font-semibold">{cancellingBooking.destinationName}</span> ?<br />
                Cela supprimera l'historique et libérera les créneaux pour l'utilisateur.
              </p>
              <div className="flex gap-3 justify-center">
                <button
                  onClick={() => setCancellingBooking(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Garder la Réservation
                </button>
                <button
                  onClick={handleCancelConfirm}
                  className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Confirmer l'Annulation
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
