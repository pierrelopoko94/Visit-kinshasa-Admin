import React, { useState, useEffect } from "react";
import { collection, getDocs, doc, setDoc, deleteDoc } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../lib/firebase";
import { Destination, DestinationCategory } from "../types";
import ImageUploader from "./ImageUploader";
import MapPicker from "./MapPicker";

export const getLocationString = (loc: any): string => {
  if (!loc) return "";
  if (typeof loc === "string") return loc;
  return loc.address || loc.city || "";
};
import {
  Plus,
  Search,
  Filter,
  Edit2,
  Trash2,
  X,
  PlusCircle,
  MapPin,
  Globe,
  DollarSign,
  Star,
  MessageCircle,
  Phone,
  Clock,
  HelpCircle,
  Info,
  ChevronRight,
  CheckCircle,
  AlertTriangle,
  Loader2,
  Map
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

const CATEGORIES: { value: DestinationCategory; label: string }[] = [
  { value: "beach", label: "Plage / Détente" },
  { value: "mountain", label: "Montagne" },
  { value: "desert", label: "Désert" },
  { value: "jungle", label: "Jungle / Forêt" },
  { value: "city", label: "Ville / Urban" },
  { value: "hotel", label: "Hôtel / Logement" },
  { value: "restaurant", label: "Restaurant" },
  { value: "activity", label: "Activité / Loisir" },
  { value: "museum", label: "Musée" },
  { value: "market", label: "Marché" },
  { value: "monument", label: "Monument Historique" },
  { value: "event", label: "Événement" },
];

export default function DestinationsManager() {
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [error, setError] = useState<string | null>(null);

  // Form State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [activeFormTab, setActiveFormTab] = useState<"general" | "location" | "amenities" | "contact_faq">("general");
  const [formData, setFormData] = useState<Partial<Destination>>({});

  // Tag inputs
  const [amenityInput, setAmenityInput] = useState("");
  const [highlightInput, setHighlightInput] = useState("");

  // FAQ input
  const [faqQ, setFaqQ] = useState("");
  const [faqA, setFaqA] = useState("");

  // Delete confirmation
  const [deletingDest, setDeletingDest] = useState<Destination | null>(null);

  // Load destinations
  const loadDestinations = async () => {
    setLoading(true);
    setError(null);
    try {
      const snap = await getDocs(collection(db, "destinations"));
      const list: Destination[] = [];
      snap.forEach((doc) => {
        list.push({ id: doc.id, ...doc.data() } as Destination);
      });
      setDestinations(list);
    } catch (err) {
      console.error("Error fetching destinations:", err);
      setError("Une erreur est survenue lors du chargement des destinations.");
      handleFirestoreError(err, OperationType.LIST, "destinations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDestinations();
  }, []);

  // Open form for Create
  const handleCreateNew = () => {
    // Pre-generate doc ID so Storage can use it right away!
    const newId = doc(collection(db, "destinations")).id;
    setFormData({
      id: newId,
      name: "",
      location: "",
      country: "République Démocratique du Congo",
      category: "hotel",
      pricePerNight: 0,
      rating: 5,
      reviewCount: 0,
      images: [],
      description: "",
      amenities: [],
      highlights: [],
      faq: [],
      contact: { phone: "", whatsapp: "", email: "", website: "" },
      openingHours: "",
      bestTimeToVisit: "",
      coords: { x: 0, y: 0 },
      gpsCoords: { lat: -4.321, lng: 15.313 }
    });
    setActiveFormTab("general");
    setIsFormOpen(true);
  };

  // Open form for Edit
  const handleEdit = (dest: Destination) => {
    setFormData({
      ...dest,
      contact: dest.contact || { phone: "", whatsapp: "", email: "", website: "" },
      faq: dest.faq || [],
      amenities: dest.amenities || [],
      highlights: dest.highlights || [],
      coords: dest.coords || { x: 0, y: 0 },
      gpsCoords: dest.gpsCoords || { lat: -4.321, lng: 15.313 }
    });
    setActiveFormTab("general");
    setIsFormOpen(true);
  };

  // Handle Save
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.id || !formData.name || !formData.location || !formData.category || !formData.description) {
      setError("Veuillez remplir tous les champs requis du formulaire.");
      return;
    }

    try {
      // Cast / prepare values
      const finalData: Destination = {
        id: formData.id,
        name: formData.name,
        location: formData.location,
        country: formData.country || "RD Congo",
        category: formData.category as DestinationCategory,
        pricePerNight: Number(formData.pricePerNight) || 0,
        rating: Number(formData.rating) || 5,
        reviewCount: Number(formData.reviewCount) || 0,
        images: formData.images || [],
        description: formData.description,
        amenities: formData.amenities || [],
        highlights: formData.highlights || [],
        coords: formData.coords || { x: 0, y: 0 },
        gpsCoords: formData.gpsCoords || { lat: -4.321, lng: 15.313 },
        openingHours: formData.openingHours || "",
        contact: formData.contact || {},
        bestTimeToVisit: formData.bestTimeToVisit || "",
        faq: formData.faq || []
      };

      // Write to Firestore
      const docRef = doc(db, "destinations", finalData.id);
      await setDoc(docRef, finalData);

      setIsFormOpen(false);
      setFormData({});
      loadDestinations();
    } catch (err) {
      console.error("Error saving destination:", err);
      handleFirestoreError(err, OperationType.WRITE, `destinations/${formData.id}`);
    }
  };

  // Handle Delete
  const handleDeleteConfirm = async () => {
    if (!deletingDest) return;
    try {
      await deleteDoc(doc(db, "destinations", deletingDest.id));
      setDeletingDest(null);
      loadDestinations();
    } catch (err) {
      console.error("Error deleting destination:", err);
      handleFirestoreError(err, OperationType.DELETE, `destinations/${deletingDest.id}`);
    }
  };

  // Tags modifiers
  const addAmenity = () => {
    if (!amenityInput.trim()) return;
    const current = formData.amenities || [];
    if (!current.includes(amenityInput.trim())) {
      setFormData({ ...formData, amenities: [...current, amenityInput.trim()] });
    }
    setAmenityInput("");
  };

  const removeAmenity = (index: number) => {
    const current = formData.amenities || [];
    setFormData({ ...formData, amenities: current.filter((_, idx) => idx !== index) });
  };

  const addHighlight = () => {
    if (!highlightInput.trim()) return;
    const current = formData.highlights || [];
    if (!current.includes(highlightInput.trim())) {
      setFormData({ ...formData, highlights: [...current, highlightInput.trim()] });
    }
    setHighlightInput("");
  };

  const removeHighlight = (index: number) => {
    const current = formData.highlights || [];
    setFormData({ ...formData, highlights: current.filter((_, idx) => idx !== index) });
  };

  // FAQ Modifiers
  const addFAQ = () => {
    if (!faqQ.trim() || !faqA.trim()) return;
    const current = formData.faq || [];
    setFormData({
      ...formData,
      faq: [...current, { q: faqQ.trim(), a: faqA.trim() }]
    });
    setFaqQ("");
    setFaqA("");
  };

  const removeFAQ = (index: number) => {
    const current = formData.faq || [];
    setFormData({ ...formData, faq: current.filter((_, idx) => idx !== index) });
  };

  // Filters
  const filteredDestinations = destinations.filter((dest) => {
    const matchesSearch =
      dest.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      getLocationString(dest.location).toLowerCase().includes(searchQuery.toLowerCase()) ||
      dest.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "all" || dest.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="p-8 space-y-6 bg-[#0d0f12] min-h-screen text-slate-100 flex-1">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Gestion des Destinations</h1>
          <p className="text-xs text-slate-400">
            Création, modification et suppression des points d'intérêt de Visit Kinshasa.
          </p>
        </div>
        <button
          onClick={handleCreateNew}
          className="px-4 py-2 bg-gradient-to-r from-cyan-600 to-cyan-700 hover:from-cyan-500 hover:to-cyan-600 text-white font-medium text-xs rounded-lg flex items-center gap-2 shadow-lg transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Ajouter une Destination
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-950/40 border border-red-900/40 text-red-200 text-xs rounded-lg flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filters Bar */}
      <div className="flex flex-col md:flex-row gap-4 items-center bg-[#161920] border border-slate-800 p-4 rounded-xl">
        {/* Search */}
        <div className="relative flex-1 w-full">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Rechercher par nom, emplacement, description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-[#1b1f28] border border-slate-700/60 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
          />
        </div>

        {/* Category filter */}
        <div className="flex items-center gap-2 w-full md:w-auto">
          <Filter className="w-4 h-4 text-slate-500" />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full md:w-48 px-3 py-2 bg-[#1b1f28] border border-slate-700/60 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500 transition-colors"
          >
            <option value="all">Toutes catégories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table / List */}
      {loading ? (
        <div className="h-64 flex flex-col items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
          <span className="text-xs text-slate-400 mt-2">Chargement de la base de données...</span>
        </div>
      ) : filteredDestinations.length === 0 ? (
        <div className="bg-[#161920] border border-slate-800 rounded-xl p-12 text-center text-slate-500 text-xs">
          Aucune destination ne correspond aux critères de recherche.
        </div>
      ) : (
        <div className="bg-[#161920] border border-slate-800 rounded-xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-[#111318] border-b border-slate-800/80 text-xs text-slate-400 font-semibold">
                  <th className="p-4">Destination</th>
                  <th className="p-4">Catégorie</th>
                  <th className="p-4">Emplacement</th>
                  <th className="p-4">Prix moyen</th>
                  <th className="p-4">Avis / Note</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-xs">
                {filteredDestinations.map((dest) => (
                  <tr key={dest.id} className="hover:bg-[#1a1e27] transition-colors">
                    <td className="p-4 flex items-center gap-3">
                      <img
                        src={dest.images?.[0] || "https://images.unsplash.com/photo-1571896349842-33c89424de2d"}
                        alt={dest.name}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded object-cover flex-shrink-0"
                      />
                      <div>
                        <span className="font-semibold text-white block">{dest.name}</span>
                        <span className="text-[10px] text-slate-500 block">ID: {dest.id}</span>
                      </div>
                    </td>
                    <td className="p-4 font-medium text-slate-300">
                      <span className="px-2 py-1 rounded bg-cyan-950/40 text-cyan-400 border border-cyan-900/30">
                        {CATEGORIES.find((c) => c.value === dest.category)?.label || dest.category}
                      </span>
                    </td>
                    <td className="p-4 text-slate-300">
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-500" />
                        <span>{getLocationString(dest.location)}</span>
                      </div>
                    </td>
                    <td className="p-4 font-bold text-white">
                      {dest.pricePerNight > 0 ? `$${dest.pricePerNight} / nuit` : "Gratuit / N/A"}
                    </td>
                    <td className="p-4 text-slate-300">
                      <div className="flex items-center gap-1 text-yellow-500">
                        <Star className="w-3.5 h-3.5 fill-yellow-500 text-yellow-500" />
                        <span className="font-semibold">{dest.rating}</span>
                        <span className="text-slate-500 text-[10px]">({dest.reviewCount} avis)</span>
                      </div>
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleEdit(dest)}
                          className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer transition-colors"
                          title="Modifier"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeletingDest(dest)}
                          className="p-1.5 rounded bg-red-950/40 hover:bg-red-900/60 text-red-400 border border-red-900/10 cursor-pointer transition-colors"
                          title="Supprimer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CREATE / EDIT DRAWER (MODAL) */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex justify-end">
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.3 }}
              className="w-full max-w-3xl bg-[#111318] border-l border-slate-800 h-full flex flex-col shadow-2xl overflow-hidden"
            >
              {/* Header */}
              <div className="p-6 border-b border-slate-800 flex justify-between items-center">
                <div>
                  <h2 className="text-lg font-bold text-white">
                    {formData.id ? "Modifier" : "Créer"} une Destination
                  </h2>
                  <span className="text-xs text-slate-500">ID: {formData.id}</span>
                </div>
                <button
                  onClick={() => setIsFormOpen(false)}
                  className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800/50 transition-all cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Form Tabs */}
              <div className="flex bg-[#161920] border-b border-slate-800 px-6">
                {[
                  { id: "general", label: "Informations" },
                  { id: "location", label: "Localisation & Tarifs" },
                  { id: "amenities", label: "Tags & Services" },
                  { id: "contact_faq", label: "Contact & FAQ" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveFormTab(tab.id as any)}
                    className={`py-3.5 px-4 text-xs font-semibold border-b-2 tracking-wide transition-colors cursor-pointer ${
                      activeFormTab === tab.id
                        ? "border-cyan-500 text-cyan-400"
                        : "border-transparent text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Scrollable body */}
              <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* GENERAL TAB */}
                {activeFormTab === "general" && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                          Nom de la Destination *
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.name || ""}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          placeholder="Ex: Hôtel de Ville de Kinshasa"
                          className="w-full px-3 py-2.5 bg-[#1b1f28] border border-slate-700/60 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500 transition-colors"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                          Catégorie *
                        </label>
                        <select
                          required
                          value={formData.category || "hotel"}
                          onChange={(e) => setFormData({ ...formData, category: e.target.value as DestinationCategory })}
                          className="w-full px-3 py-2.5 bg-[#1b1f28] border border-slate-700/60 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500 transition-colors"
                        >
                          {CATEGORIES.map((cat) => (
                            <option key={cat.value} value={cat.value}>
                              {cat.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                        Description de présentation *
                      </label>
                      <textarea
                        required
                        rows={5}
                        value={formData.description || ""}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        placeholder="Donnez une description complète de la destination..."
                        className="w-full px-3 py-2.5 bg-[#1b1f28] border border-slate-700/60 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500 transition-colors resize-none"
                      />
                    </div>

                    {/* Integrated Image Uploader */}
                    <div className="border-t border-slate-800 pt-6">
                      <ImageUploader
                        destinationId={formData.id || ""}
                        images={formData.images || []}
                        onChange={(imgs) => setFormData({ ...formData, images: imgs })}
                      />
                    </div>
                  </div>
                )}

                {/* LOCATION TAB */}
                {activeFormTab === "location" && (
                  <div className="space-y-6">
                    <MapPicker
                      address={
                        typeof formData.location === "object" && formData.location !== null
                          ? formData.location.address
                          : typeof formData.location === "string"
                          ? formData.location
                          : ""
                      }
                      city={
                        typeof formData.location === "object" && formData.location !== null
                          ? formData.location.city
                          : ""
                      }
                      country={
                        typeof formData.location === "object" && formData.location !== null
                          ? formData.location.country
                          : formData.country || ""
                      }
                      latitude={
                        typeof formData.location === "object" && formData.location !== null
                          ? formData.location.latitude
                          : formData.gpsCoords?.lat ?? -4.321
                      }
                      longitude={
                        typeof formData.location === "object" && formData.location !== null
                          ? formData.location.longitude
                          : formData.gpsCoords?.lng ?? 15.313
                      }
                      onChange={(details) => {
                        setFormData({
                          ...formData,
                          location: {
                            address: details.address,
                            city: details.city,
                            country: details.country,
                            latitude: details.latitude,
                            longitude: details.longitude,
                          },
                          country: details.country,
                          gpsCoords: {
                            lat: details.latitude,
                            lng: details.longitude,
                          }
                        });
                      }}
                    />

                    <div className="grid grid-cols-3 gap-4 border-t border-slate-800 pt-6">
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                          Prix Estimé / Nuit ($)
                        </label>
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                            <DollarSign className="w-4 h-4" />
                          </span>
                          <input
                            type="number"
                            min={0}
                            value={formData.pricePerNight ?? 0}
                            onChange={(e) => setFormData({ ...formData, pricePerNight: Number(e.target.value) })}
                            className="w-full pl-10 pr-3 py-2.5 bg-[#1b1f28] border border-slate-700/60 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500 transition-colors"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                          Note de Départ (0 - 5)
                        </label>
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                            <Star className="w-4 h-4" />
                          </span>
                          <input
                            type="number"
                            step="0.1"
                            min={0}
                            max={5}
                            value={formData.rating ?? 5}
                            onChange={(e) => setFormData({ ...formData, rating: Number(e.target.value) })}
                            className="w-full pl-10 pr-3 py-2.5 bg-[#1b1f28] border border-slate-700/60 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500 transition-colors"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                          Compteur d'Avis
                        </label>
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                            <MessageCircle className="w-4 h-4" />
                          </span>
                          <input
                            type="number"
                            min={0}
                            value={formData.reviewCount ?? 0}
                            onChange={(e) => setFormData({ ...formData, reviewCount: Number(e.target.value) })}
                            className="w-full pl-10 pr-3 py-2.5 bg-[#1b1f28] border border-slate-700/60 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500 transition-colors"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* AMENITIES & HIGHLIGHTS TAB */}
                {activeFormTab === "amenities" && (
                  <div className="space-y-6">
                    {/* Amenities Tag Editor */}
                    <div className="p-4 bg-[#161920] border border-slate-800 rounded-xl space-y-4">
                      <div>
                        <h4 className="text-xs font-semibold text-white uppercase tracking-wider">Services & Équipements</h4>
                        <p className="text-[10px] text-slate-500 mt-1">
                          Ajoutez les équipements disponibles à cet emplacement (ex: WiFi, Parking, Piscine, Terrasse...)
                        </p>
                      </div>

                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={amenityInput}
                          onChange={(e) => setAmenityInput(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addAmenity())}
                          placeholder="Saisir un équipement et appuyer sur Entrée..."
                          className="flex-1 px-3 py-2 bg-[#1b1f28] border border-slate-700/60 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500 transition-colors"
                        />
                        <button
                          type="button"
                          onClick={addAmenity}
                          className="px-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs text-slate-200 cursor-pointer"
                        >
                          Ajouter
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {(formData.amenities || []).length === 0 ? (
                          <span className="text-[10px] text-slate-500 italic">Aucun équipement renseigné</span>
                        ) : (
                          (formData.amenities || []).map((tag, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-cyan-950/40 text-cyan-400 border border-cyan-800/30 rounded text-xs"
                            >
                              {tag}
                              <button
                                type="button"
                                onClick={() => removeAmenity(idx)}
                                className="text-cyan-500 hover:text-cyan-300 focus:outline-none"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </span>
                          ))
                        )}
                      </div>
                    </div>

                    {/* Highlights Tag Editor */}
                    <div className="p-4 bg-[#161920] border border-slate-800 rounded-xl space-y-4">
                      <div>
                        <h4 className="text-xs font-semibold text-white uppercase tracking-wider">Points Forts</h4>
                        <p className="text-[10px] text-slate-500 mt-1">
                          Ajoutez des points notables uniques (ex: Vue sur le fleuve, Ambiance locale, Calme absolu...)
                        </p>
                      </div>

                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={highlightInput}
                          onChange={(e) => setHighlightInput(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addHighlight())}
                          placeholder="Saisir un point fort et appuyer sur Entrée..."
                          className="flex-1 px-3 py-2 bg-[#1b1f28] border border-slate-700/60 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500 transition-colors"
                        />
                        <button
                          type="button"
                          onClick={addHighlight}
                          className="px-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs text-slate-200 cursor-pointer"
                        >
                          Ajouter
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {(formData.highlights || []).length === 0 ? (
                          <span className="text-[10px] text-slate-500 italic">Aucun point fort renseigné</span>
                        ) : (
                          (formData.highlights || []).map((tag, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-950/40 text-emerald-400 border border-emerald-800/30 rounded text-xs"
                            >
                              {tag}
                              <button
                                type="button"
                                onClick={() => removeHighlight(idx)}
                                className="text-emerald-500 hover:text-emerald-300 focus:outline-none"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </span>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* CONTACT & FAQ TAB */}
                {activeFormTab === "contact_faq" && (
                  <div className="space-y-6">
                    {/* Contacts block */}
                    <div className="p-4 bg-[#161920] border border-slate-800 rounded-xl space-y-4">
                      <h4 className="text-xs font-semibold text-white uppercase tracking-wider flex items-center gap-2">
                        <Phone className="w-4 h-4 text-cyan-500" /> Coordonnées de Contact
                      </h4>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[11px] text-slate-400 mb-2">Téléphone</label>
                          <input
                            type="text"
                            value={formData.contact?.phone || ""}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                contact: { ...formData.contact, phone: e.target.value }
                              })
                            }
                            placeholder="+243 81 234 5678"
                            className="w-full px-3 py-2 bg-[#1b1f28] border border-slate-700/60 rounded-lg text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-400 mb-2">WhatsApp</label>
                          <input
                            type="text"
                            value={formData.contact?.whatsapp || ""}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                contact: { ...formData.contact, whatsapp: e.target.value }
                              })
                            }
                            placeholder="+243 81 234 5678"
                            className="w-full px-3 py-2 bg-[#1b1f28] border border-slate-700/60 rounded-lg text-xs text-white"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[11px] text-slate-400 mb-2">Email public</label>
                          <input
                            type="email"
                            value={formData.contact?.email || ""}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                contact: { ...formData.contact, email: e.target.value }
                              })
                            }
                            placeholder="info@destination.cd"
                            className="w-full px-3 py-2 bg-[#1b1f28] border border-slate-700/60 rounded-lg text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-400 mb-2">Site Web (URL)</label>
                          <input
                            type="text"
                            value={formData.contact?.website || ""}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                contact: { ...formData.contact, website: e.target.value }
                              })
                            }
                            placeholder="https://www.destination.cd"
                            className="w-full px-3 py-2 bg-[#1b1f28] border border-slate-700/60 rounded-lg text-xs text-white"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Opening hours & Best season */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 bg-[#161920] border border-slate-800 rounded-xl space-y-3">
                        <h4 className="text-xs font-semibold text-white uppercase tracking-wider flex items-center gap-2">
                          <Clock className="w-4 h-4 text-cyan-500" /> Heures d'Ouverture
                        </h4>
                        <input
                          type="text"
                          value={formData.openingHours || ""}
                          onChange={(e) => setFormData({ ...formData, openingHours: e.target.value })}
                          placeholder="Ex: Lun - Dim : 08h00 - 22h00"
                          className="w-full px-3 py-2 bg-[#1b1f28] border border-slate-700/60 rounded-lg text-xs text-white focus:outline-none"
                        />
                      </div>

                      <div className="p-4 bg-[#161920] border border-slate-800 rounded-xl space-y-3">
                        <h4 className="text-xs font-semibold text-white uppercase tracking-wider flex items-center gap-2">
                          <Info className="w-4 h-4 text-cyan-500" /> Meilleur moment
                        </h4>
                        <input
                          type="text"
                          value={formData.bestTimeToVisit || ""}
                          onChange={(e) => setFormData({ ...formData, bestTimeToVisit: e.target.value })}
                          placeholder="Ex: Juin à Septembre (saison sèche)"
                          className="w-full px-3 py-2 bg-[#1b1f28] border border-slate-700/60 rounded-lg text-xs text-white focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* FAQ dynamic list */}
                    <div className="p-4 bg-[#161920] border border-slate-800 rounded-xl space-y-4">
                      <h4 className="text-xs font-semibold text-white uppercase tracking-wider flex items-center gap-2">
                        <HelpCircle className="w-4 h-4 text-cyan-500" /> Foire Aux Questions (FAQ)
                      </h4>

                      <div className="space-y-3 bg-[#111318] p-3 rounded-lg border border-slate-800/80">
                        <span className="text-[10px] font-semibold text-slate-400 block uppercase tracking-wider">
                          Créer une nouvelle Question/Réponse
                        </span>
                        <input
                          type="text"
                          placeholder="Saisir la question..."
                          value={faqQ}
                          onChange={(e) => setFaqQ(e.target.value)}
                          className="w-full px-3 py-2 bg-[#1b1f28] border border-slate-700/60 rounded-lg text-xs text-white"
                        />
                        <textarea
                          placeholder="Saisir la réponse..."
                          rows={2}
                          value={faqA}
                          onChange={(e) => setFaqA(e.target.value)}
                          className="w-full px-3 py-2 bg-[#1b1f28] border border-slate-700/60 rounded-lg text-xs text-white resize-none"
                        />
                        <button
                          type="button"
                          onClick={addFAQ}
                          className="w-full py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded text-xs font-medium flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <PlusCircle className="w-3.5 h-3.5" />
                          Insérer dans la FAQ
                        </button>
                      </div>

                      {/* Render current FAQ list */}
                      <div className="space-y-3">
                        {(formData.faq || []).length === 0 ? (
                          <p className="text-[10px] text-slate-500 italic text-center py-4">Aucune FAQ renseignée</p>
                        ) : (
                          (formData.faq || []).map((item, idx) => (
                            <div key={idx} className="p-3 bg-[#1b1f28] border border-slate-800 rounded-lg flex justify-between gap-4">
                              <div className="space-y-1">
                                <span className="text-xs font-bold text-white block">Q: {item.q}</span>
                                <span className="text-[11px] text-slate-400 block">R: {item.a}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => removeFAQ(idx)}
                                className="p-1 text-red-400 hover:bg-red-950/30 rounded focus:outline-none self-start"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </form>

              {/* Footer */}
              <div className="p-6 border-t border-slate-800 bg-[#161920] flex justify-between items-center">
                <span className="text-[10px] text-slate-500">
                  * Champs obligatoires
                </span>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    className="px-4 py-2 bg-[#1b1f28] hover:bg-slate-800 text-slate-400 font-medium text-xs rounded-lg border border-slate-700/80 cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="button"
                    onClick={handleSave}
                    className="px-4 py-2 bg-gradient-to-r from-cyan-600 to-cyan-700 hover:from-cyan-500 hover:to-cyan-600 text-white font-medium text-xs rounded-lg flex items-center gap-1.5 shadow-md cursor-pointer"
                  >
                    <CheckCircle className="w-4 h-4" />
                    Enregistrer les Modifications
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DELETE CONFIRMATION MODAL */}
      <AnimatePresence>
        {deletingDest && (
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
              <h3 className="text-lg font-bold text-white mb-2">Confirmer la suppression</h3>
              <p className="text-xs text-slate-400 mb-6 leading-relaxed">
                Êtes-vous sûr de vouloir supprimer définitivement la destination{" "}
                <span className="text-white font-semibold">"{deletingDest.name}"</span> ?<br />
                Cette action est irréversible et supprimera le lieu du portail client.
              </p>
              <div className="flex gap-3 justify-center">
                <button
                  onClick={() => setDeletingDest(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  onClick={handleDeleteConfirm}
                  className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Supprimer Définitivement
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
