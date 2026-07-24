import React, { useState, useEffect } from "react";
import { collection, getDocs, doc, setDoc, deleteDoc } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../lib/firebase";
import { AdminTheme, Destination, DestinationCategory } from "../types";
import { INITIAL_KINSHASA_DESTINATIONS, getCategoryStyle } from "../data/visitKinshasaDataset";
import ImageUploader from "./ImageUploader";
import MapPicker from "./MapPicker";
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
  CheckCircle,
  AlertTriangle,
  Loader2,
  Copy,
  Eye,
  CheckCircle2,
  Sparkles,
  Sun,
  Moon,
  Layers,
  Palette
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export const getLocationString = (loc: any): string => {
  if (!loc) return "";
  if (typeof loc === "string") return loc;
  return loc.address || loc.city || "";
};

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

// Presets for Card Gradient background
const GRADIENT_PRESETS = [
  { name: "Coucher de soleil Kinshasa", value: "from-amber-500 via-rose-600 to-purple-800" },
  { name: "Nuit Tropicale Cyan", value: "from-cyan-500 via-teal-600 to-blue-900" },
  { name: "Forêt de N'sele", value: "from-emerald-500 via-teal-700 to-slate-900" },
  { name: "Luxe Doré", value: "from-amber-400 via-[#855e14] to-[#241703]" },
  { name: "Sombres Reflets Fleuve", value: "from-slate-800 via-indigo-950 to-[#0a0c10]" },
  { name: "Rouge Fleuve Congo", value: "from-red-600 via-rose-800 to-slate-950" },
];

interface DestinationsManagerProps {
  theme?: AdminTheme;
}

export default function DestinationsManager({ theme = "dark" }: DestinationsManagerProps) {
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [error, setError] = useState<string | null>(null);

  // Form State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [activeFormTab, setActiveFormTab] = useState<"general" | "style" | "location" | "amenities" | "contact_faq">("general");
  const [formData, setFormData] = useState<Partial<Destination>>({});

  // Tag & FAQ inputs
  const [amenityInput, setAmenityInput] = useState("");
  const [highlightInput, setHighlightInput] = useState("");
  const [faqQ, setFaqQ] = useState("");
  const [faqA, setFaqA] = useState("");

  // Delete & Live Preview Modals
  const [deletingDest, setDeletingDest] = useState<Destination | null>(null);
  const [previewDest, setPreviewDest] = useState<Destination | null>(null);
  const [previewTheme, setPreviewTheme] = useState<"dark" | "light">("dark");
  const [previewImageIdx, setPreviewImageIdx] = useState(0);

  const isDarkAdmin = theme === "dark";

  // Load destinations
  const loadDestinations = async () => {
    setLoading(true);
    setError(null);
    try {
      const snap = await getDocs(collection(db, "destinations"));
      const list: Destination[] = [];
      snap.forEach((docSnap) => {
        const data = docSnap.data() as Destination;
        list.push({
          id: docSnap.id,
          ...data,
          status: data.status || "published", // default fallback
        });
      });

      // Merge 10 Visit Kinshasa dataset items if missing
      const existingIds = new Set(list.map((item) => item.id));
      const missingDefaults = INITIAL_KINSHASA_DESTINATIONS.filter(
        (item) => !existingIds.has(item.id)
      );

      const combinedList = [...list, ...missingDefaults];
      setDestinations(combinedList);
    } catch (err) {
      console.error("Error fetching destinations:", err);
      // Fallback to initial dataset if firestore fetch fails
      setDestinations(INITIAL_KINSHASA_DESTINATIONS);
      setError("Note: Chargement du jeu de données Visit Kinshasa en mode local.");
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
      shortDesc: "",
      status: "published",
      bgGradient: "from-cyan-500 via-teal-600 to-blue-900",
      amenities: [],
      highlights: [],
      faq: [],
      contact: { phone: "", whatsapp: "", email: "", website: "" },
      openingHours: "",
      bestTimeToVisit: "",
      coords: { x: 0, y: 0 },
      gpsCoords: { lat: -4.321, lng: 15.313 },
      createdAt: new Date().toISOString(),
    });
    setActiveFormTab("general");
    setIsFormOpen(true);
  };

  // Open form for Edit
  const handleEdit = (dest: Destination) => {
    setFormData({
      ...dest,
      status: dest.status || "published",
      bgGradient: dest.bgGradient || "from-cyan-500 via-teal-600 to-blue-900",
      contact: dest.contact || { phone: "", whatsapp: "", email: "", website: "" },
      faq: dest.faq || [],
      amenities: dest.amenities || [],
      highlights: dest.highlights || [],
      coords: dest.coords || { x: 0, y: 0 },
      gpsCoords: dest.gpsCoords || { lat: -4.321, lng: 15.313 },
    });
    setActiveFormTab("general");
    setIsFormOpen(true);
  };

  // Handle Duplicate (One-click Killer feature)
  const handleDuplicate = async (dest: Destination) => {
    const newId = doc(collection(db, "destinations")).id;
    const duplicatedData: Destination = {
      ...dest,
      id: newId,
      name: `[Copie] ${dest.name}`,
      status: "draft",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      await setDoc(doc(db, "destinations", newId), duplicatedData);
      loadDestinations();
    } catch (err) {
      console.error("Error duplicating experience:", err);
      handleFirestoreError(err, OperationType.CREATE, `destinations/${newId}`);
    }
  };

  // Quick Toggle Published / Draft in table/card list
  const handleToggleStatus = async (dest: Destination) => {
    const nextStatus = dest.status === "draft" ? "published" : "draft";
    const updated = { ...dest, status: nextStatus, updatedAt: new Date().toISOString() };
    try {
      await setDoc(doc(db, "destinations", dest.id), updated);
      setDestinations((prev) =>
        prev.map((d) => (d.id === dest.id ? { ...d, status: nextStatus } : d))
      );
    } catch (err) {
      console.error("Error updating status:", err);
    }
  };

  // Handle Save
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.id || !formData.name || !formData.location || !formData.category || !formData.description) {
      setError("Veuillez remplir les champs obligatoires (*).");
      return;
    }

    try {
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
        shortDesc: formData.shortDesc || "",
        status: formData.status || "published",
        bgGradient: formData.bgGradient || "from-cyan-500 via-teal-600 to-blue-900",
        amenities: formData.amenities || [],
        highlights: formData.highlights || [],
        coords: formData.coords || { x: 0, y: 0 },
        gpsCoords: formData.gpsCoords || { lat: -4.321, lng: 15.313 },
        openingHours: formData.openingHours || "",
        contact: formData.contact || {},
        bestTimeToVisit: formData.bestTimeToVisit || "",
        faq: formData.faq || [],
        updatedAt: new Date().toISOString(),
      };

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

  // Handle Delete Confirm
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

  // Tag Add/Remove functions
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

  const addFAQ = () => {
    if (!faqQ.trim() || !faqA.trim()) return;
    const current = formData.faq || [];
    setFormData({ ...formData, faq: [...current, { q: faqQ.trim(), a: faqA.trim() }] });
    setFaqQ("");
    setFaqA("");
  };

  const removeFAQ = (index: number) => {
    const current = formData.faq || [];
    setFormData({ ...formData, faq: current.filter((_, idx) => idx !== index) });
  };

  // Filtered List
  const filteredDestinations = destinations.filter((dest) => {
    const matchesSearch =
      dest.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      getLocationString(dest.location).toLowerCase().includes(searchQuery.toLowerCase()) ||
      dest.description.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory = selectedCategory === "all" || dest.category === selectedCategory;
    const matchesStatus =
      selectedStatus === "all" ||
      (selectedStatus === "published" && dest.status !== "draft") ||
      (selectedStatus === "draft" && dest.status === "draft");

    return matchesSearch && matchesCategory && matchesStatus;
  });

  return (
    <div
      className={`p-4 sm:p-6 lg:p-8 space-y-6 min-h-screen transition-colors ${
        isDarkAdmin ? "bg-[#0d0f12] text-slate-100" : "bg-slate-50 text-slate-900"
      }`}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight flex items-center gap-2">
            Gestion des Expériences
          </h1>
          <p className={`text-xs mt-1 ${isDarkAdmin ? "text-slate-400" : "text-slate-600"}`}>
            Créez, modifiez, dupliquez et prévisualisez en direct vos fiches touristiques.
          </p>
        </div>

        <button
          onClick={handleCreateNew}
          className="w-full sm:w-auto px-4 py-3 bg-gradient-to-r from-cyan-600 to-cyan-700 hover:from-cyan-500 hover:to-cyan-600 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer min-h-[48px]"
        >
          <Plus className="w-5 h-5" />
          Ajouter une Expérience
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-950/40 border border-red-900/40 text-red-200 text-xs rounded-xl flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filters Bar */}
      <div
        className={`p-4 rounded-2xl border flex flex-col md:flex-row gap-3 items-center transition-colors ${
          isDarkAdmin ? "bg-[#161920] border-slate-800" : "bg-white border-slate-200 shadow-sm"
        }`}
      >
        {/* Search Bar */}
        <div className="relative flex-1 w-full">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Rechercher par titre, lieu, description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`w-full pl-10 pr-4 py-2.5 rounded-xl text-xs transition-colors min-h-[44px] ${
              isDarkAdmin
                ? "bg-[#1b1f28] border border-slate-700/60 text-white placeholder-slate-500 focus:border-cyan-500"
                : "bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 focus:border-cyan-600"
            }`}
          />
        </div>

        {/* Category Filter */}
        <div className="w-full md:w-auto flex items-center gap-2">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className={`w-full md:w-48 px-3 py-2.5 rounded-xl text-xs transition-colors min-h-[44px] ${
              isDarkAdmin
                ? "bg-[#1b1f28] border border-slate-700/60 text-white"
                : "bg-slate-50 border border-slate-300 text-slate-900"
            }`}
          >
            <option value="all">Toutes catégories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>

        {/* Status Filter */}
        <div className="w-full md:w-auto flex items-center gap-2">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className={`w-full md:w-44 px-3 py-2.5 rounded-xl text-xs transition-colors min-h-[44px] ${
              isDarkAdmin
                ? "bg-[#1b1f28] border border-slate-700/60 text-white"
                : "bg-slate-50 border border-slate-300 text-slate-900"
            }`}
          >
            <option value="all">Tous statuts</option>
            <option value="published">Publiés uniquement</option>
            <option value="draft">Brouillons uniquement</option>
          </select>
        </div>
      </div>

      {/* LIST / TABLE CONTENT */}
      {loading ? (
        <div className="h-64 flex flex-col items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-cyan-500" />
          <span className="text-xs text-slate-400 mt-2">Chargement du catalogue...</span>
        </div>
      ) : filteredDestinations.length === 0 ? (
        <div
          className={`p-12 text-center rounded-2xl border text-xs ${
            isDarkAdmin ? "bg-[#161920] border-slate-800 text-slate-400" : "bg-white border-slate-200 text-slate-500 shadow-sm"
          }`}
        >
          Aucune expérience trouvée. Veuillez ajuster la recherche ou les filtres.
        </div>
      ) : (
        <>
          {/* DESKTOP & TABLET TABLE VIEW (Hidden on Mobile <768px) */}
          <div
            className={`hidden md:block rounded-2xl border overflow-hidden shadow-sm transition-colors ${
              isDarkAdmin ? "bg-[#161920] border-slate-800" : "bg-white border-slate-200"
            }`}
          >
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr
                    className={`border-b text-xs font-bold uppercase tracking-wider ${
                      isDarkAdmin
                        ? "bg-[#111318] border-slate-800 text-slate-400"
                        : "bg-slate-100 border-slate-200 text-slate-600"
                    }`}
                  >
                    <th className="p-4 text-left w-[32%]">Titre / Expérience</th>
                    <th className="p-4 text-left w-[18%]">Catégorie</th>
                    <th className="p-4 text-left w-[18%]">Localisation</th>
                    <th className="p-4 text-right w-[12%]">Prix</th>
                    <th className="p-4 text-center w-[10%]">Note</th>
                    <th className="p-4 text-center w-[10%]">Statut</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody
                  className={`divide-y ${
                    isDarkAdmin ? "divide-slate-800/60" : "divide-slate-200"
                  }`}
                >
                  {filteredDestinations.map((dest) => {
                    const isDraft = dest.status === "draft";
                    const catStyle = getCategoryStyle(
                      CATEGORIES.find((c) => c.value === dest.category)?.label || dest.category
                    );
                    const locationStr = getLocationString(dest.location);

                    return (
                      <tr
                        key={dest.id}
                        className={`transition-colors min-h-[56px] ${
                          isDarkAdmin ? "hover:bg-[#1b1f28]" : "hover:bg-slate-50"
                        }`}
                      >
                        {/* 1. Titre: Left aligned, semi-bold */}
                        <td className="p-4 text-left">
                          <div className="flex items-center gap-3">
                            <img
                              src={
                                dest.images?.[0] ||
                                "https://images.unsplash.com/photo-1571896349842-33c89424de2d"
                              }
                              alt={dest.name}
                              referrerPolicy="no-referrer"
                              className="w-12 h-12 rounded-xl object-cover flex-shrink-0 shadow-xs"
                            />
                            <div className="min-w-0">
                              <span
                                className={`font-semibold text-sm block truncate ${
                                  isDarkAdmin ? "text-slate-100" : "text-slate-900"
                                }`}
                              >
                                {dest.name}
                              </span>
                              <span className="text-[10px] text-slate-500 font-mono block">
                                ID: {dest.id}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* 2. Catégorie: Left aligned, pastel badge chip */}
                        <td className="p-4 text-left">
                          <span
                            className={`inline-block px-3 py-1 rounded-full text-xs font-medium tracking-wide ${
                              isDarkAdmin ? catStyle.badgeDark : catStyle.badgeLight
                            }`}
                          >
                            {catStyle.label}
                          </span>
                        </td>

                        {/* 3. Localisation: Left aligned, fine italic font */}
                        <td className="p-4 text-left">
                          <div className="flex items-center gap-1.5 text-slate-400 font-light italic text-xs">
                            <MapPin className="w-3.5 h-3.5 flex-shrink-0 not-italic text-slate-500" />
                            <span className="truncate max-w-[170px]">{locationStr}</span>
                          </div>
                        </td>

                        {/* 4. Prix: Right aligned, golden $ symbol + bold numeric figure */}
                        <td className="p-4 text-right">
                          {dest.pricePerNight === 0 ? (
                            <span className="font-bold text-xs text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20">
                              Gratuit
                            </span>
                          ) : (
                            <div className="font-bold text-sm inline-flex items-center justify-end gap-0.5">
                              <span className="text-[#F5A623] font-extrabold">$</span>
                              <span
                                className={isDarkAdmin ? "text-slate-100" : "text-slate-900"}
                              >
                                {dest.pricePerNight}
                              </span>
                            </div>
                          )}
                        </td>

                        {/* 5. Note: Centered, yellow filled stars (★ #F5A623) */}
                        <td className="p-4 text-center">
                          <div className="inline-flex items-center justify-center gap-1 font-bold text-xs">
                            <span className="text-[#F5A623] text-sm">★</span>
                            <span
                              className={isDarkAdmin ? "text-slate-200" : "text-slate-800"}
                            >
                              {Number(dest.rating || 5).toFixed(
                                dest.rating % 1 === 0 ? 1 : 2
                              )}
                            </span>
                          </div>
                        </td>

                        {/* 6. Statut: Centered, green indicator with pulsing dot */}
                        <td className="p-4 text-center">
                          <button
                            onClick={() => handleToggleStatus(dest)}
                            className={`inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-full border transition-all cursor-pointer ${
                              isDraft
                                ? "bg-amber-500/10 text-amber-500 border-amber-500/30 hover:bg-amber-500/20"
                                : "bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20"
                            }`}
                            title="Cliquer pour basculer le statut"
                          >
                            <span
                              className={`w-2 h-2 rounded-full ${
                                isDraft
                                  ? "bg-amber-500"
                                  : "bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.8)]"
                              }`}
                            />
                            <span className="font-bold text-[11px]">
                              {isDraft ? "Brouillon" : "Publié"}
                            </span>
                          </button>
                        </td>

                        {/* 7. Actions: Right aligned */}
                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Live Preview Button */}
                            <button
                              onClick={() => {
                                setPreviewDest(dest);
                                setPreviewImageIdx(0);
                              }}
                              className="p-2 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-500 border border-cyan-500/20 cursor-pointer transition-all"
                              title="Aperçu en direct (Public)"
                            >
                              <Eye className="w-4 h-4" />
                            </button>

                            {/* Edit Button */}
                            <button
                              onClick={() => handleEdit(dest)}
                              className={`p-2 rounded-xl transition-all cursor-pointer ${
                                isDarkAdmin
                                  ? "bg-slate-800 hover:bg-slate-700 text-slate-200"
                                  : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                              }`}
                              title="Modifier"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>

                            {/* Duplicate Button */}
                            <button
                              onClick={() => handleDuplicate(dest)}
                              className={`p-2 rounded-xl transition-all cursor-pointer ${
                                isDarkAdmin
                                  ? "bg-slate-800 hover:bg-slate-700 text-slate-200"
                                  : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                              }`}
                              title="Dupliquer l'expérience"
                            >
                              <Copy className="w-4 h-4" />
                            </button>

                            {/* Delete Button */}
                            <button
                              onClick={() => setDeletingDest(dest)}
                              className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 cursor-pointer transition-all"
                              title="Supprimer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* MOBILE CARD LIST VIEW (<768px) */}
          <div className="md:hidden space-y-4">
            {filteredDestinations.map((dest) => {
              const isDraft = dest.status === "draft";
              return (
                <div
                  key={dest.id}
                  className={`p-4 rounded-2xl border space-y-3 transition-colors ${
                    isDarkAdmin ? "bg-[#161920] border-slate-800" : "bg-white border-slate-200 shadow-sm"
                  }`}
                >
                  <div className="flex gap-3">
                    <img
                      src={dest.images?.[0] || "https://images.unsplash.com/photo-1571896349842-33c89424de2d"}
                      alt={dest.name}
                      referrerPolicy="no-referrer"
                      className="w-20 h-20 rounded-xl object-cover flex-shrink-0"
                    />

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-bold text-sm leading-tight truncate">{dest.name}</h3>
                        <button
                          onClick={() => handleToggleStatus(dest)}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider flex-shrink-0 cursor-pointer ${
                            isDraft
                              ? "bg-amber-500/10 text-amber-500 border border-amber-500/30"
                              : "bg-emerald-500/10 text-emerald-500 border border-emerald-500/30"
                          }`}
                        >
                          {isDraft ? "Brouillon" : "Publié"}
                        </button>
                      </div>

                      <p className="text-[11px] text-slate-500 truncate flex items-center gap-1">
                        <MapPin className="w-3 h-3 flex-shrink-0" />
                        {getLocationString(dest.location)}
                      </p>

                      <div className="flex items-center gap-3 text-xs font-bold pt-0.5">
                        <span className="text-cyan-500">${dest.pricePerNight}</span>
                        <span className="text-amber-500 flex items-center gap-1">
                          <Star className="w-3 h-3 fill-amber-500" /> {dest.rating}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Touch-friendly Mobile Actions Bar */}
                  <div className="pt-2 border-t border-slate-800/40 grid grid-cols-4 gap-2">
                    <button
                      onClick={() => {
                        setPreviewDest(dest);
                        setPreviewImageIdx(0);
                      }}
                      className="py-2.5 px-2 bg-cyan-500/10 text-cyan-500 font-bold text-xs rounded-xl flex items-center justify-center gap-1 cursor-pointer min-h-[44px]"
                    >
                      <Eye className="w-4 h-4" />
                      Aperçu
                    </button>

                    <button
                      onClick={() => handleEdit(dest)}
                      className={`py-2.5 px-2 font-bold text-xs rounded-xl flex items-center justify-center gap-1 cursor-pointer min-h-[44px] ${
                        isDarkAdmin ? "bg-slate-800 text-slate-200" : "bg-slate-100 text-slate-800"
                      }`}
                    >
                      <Edit2 className="w-4 h-4" />
                      Éditer
                    </button>

                    <button
                      onClick={() => handleDuplicate(dest)}
                      className={`py-2.5 px-2 font-bold text-xs rounded-xl flex items-center justify-center gap-1 cursor-pointer min-h-[44px] ${
                        isDarkAdmin ? "bg-slate-800 text-slate-200" : "bg-slate-100 text-slate-800"
                      }`}
                    >
                      <Copy className="w-4 h-4" />
                      Copier
                    </button>

                    <button
                      onClick={() => setDeletingDest(dest)}
                      className="py-2.5 px-2 bg-red-500/10 text-red-500 font-bold text-xs rounded-xl flex items-center justify-center gap-1 cursor-pointer min-h-[44px]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* CREATE / EDIT MODAL (Full Screen on Mobile <768px, Popup Drawer on Desktop) */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex justify-end">
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.25 }}
              className={`w-full md:max-w-3xl h-full flex flex-col shadow-2xl overflow-hidden transition-colors ${
                isDarkAdmin ? "bg-[#111318] text-white" : "bg-white text-slate-900"
              }`}
            >
              {/* Modal Header */}
              <div className={`p-4 sm:p-6 border-b flex justify-between items-center ${isDarkAdmin ? "border-slate-800" : "border-slate-200"}`}>
                <div>
                  <h2 className="text-base sm:text-lg font-bold">
                    {formData.id ? "Modifier" : "Créer"} une Expérience
                  </h2>
                  <span className="text-[11px] text-slate-500 font-mono">ID: {formData.id}</span>
                </div>

                <div className="flex items-center gap-2">
                  {/* Shortcut Live Preview in Modal */}
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewDest(formData as Destination);
                      setPreviewImageIdx(0);
                    }}
                    className="px-3 py-2 bg-cyan-500/10 text-cyan-500 font-bold text-xs rounded-xl border border-cyan-500/30 flex items-center gap-1.5 cursor-pointer min-h-[44px]"
                  >
                    <Eye className="w-4 h-4" />
                    Aperçu Direct
                  </button>

                  <button
                    onClick={() => setIsFormOpen(false)}
                    className="p-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/50 cursor-pointer min-h-[44px]"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>
              </div>

              {/* Navigation Tabs */}
              <div className={`flex overflow-x-auto border-b px-4 sm:px-6 ${isDarkAdmin ? "bg-[#161920] border-slate-800" : "bg-slate-50 border-slate-200"}`}>
                {[
                  { id: "general", label: "Informations" },
                  { id: "style", label: "Statut & Style" },
                  { id: "location", label: "Localisation" },
                  { id: "amenities", label: "Services" },
                  { id: "contact_faq", label: "Contacts & FAQ" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveFormTab(tab.id as any)}
                    className={`py-3.5 px-4 text-xs font-bold border-b-2 tracking-wide transition-colors whitespace-nowrap cursor-pointer min-h-[48px] ${
                      activeFormTab === tab.id
                        ? "border-cyan-500 text-cyan-500"
                        : "border-transparent text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Form Content */}
              <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
                {/* TAB GENERAL */}
                {activeFormTab === "general" && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                          Titre de l'Expérience *
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.name || ""}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          placeholder="Ex: Safari au Parc de la N'sele"
                          className={`w-full px-4 py-3 rounded-xl text-xs font-medium focus:outline-none focus:border-cyan-500 min-h-[48px] ${
                            isDarkAdmin ? "bg-[#1b1f28] border border-slate-700/60 text-white" : "bg-slate-50 border border-slate-300 text-slate-900"
                          }`}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                          Catégorie *
                        </label>
                        <select
                          required
                          value={formData.category || "hotel"}
                          onChange={(e) => setFormData({ ...formData, category: e.target.value as DestinationCategory })}
                          className={`w-full px-4 py-3 rounded-xl text-xs font-medium focus:outline-none focus:border-cyan-500 min-h-[48px] ${
                            isDarkAdmin ? "bg-[#1b1f28] border border-slate-700/60 text-white" : "bg-slate-50 border border-slate-300 text-slate-900"
                          }`}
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
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                        Description Courte (Heure / Durée / Accroche)
                      </label>
                      <input
                        type="text"
                        value={formData.shortDesc || ""}
                        onChange={(e) => setFormData({ ...formData, shortDesc: e.target.value })}
                        placeholder="Ex: 3 heures d'excursion guidée avec déjeuner"
                        className={`w-full px-4 py-3 rounded-xl text-xs font-medium focus:outline-none focus:border-cyan-500 min-h-[48px] ${
                          isDarkAdmin ? "bg-[#1b1f28] border border-slate-700/60 text-white" : "bg-slate-50 border border-slate-300 text-slate-900"
                        }`}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                        Description Complète *
                      </label>
                      <textarea
                        required
                        rows={5}
                        value={formData.description || ""}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        placeholder="Rédigez la description détaillée..."
                        className={`w-full px-4 py-3 rounded-xl text-xs font-medium focus:outline-none focus:border-cyan-500 resize-none ${
                          isDarkAdmin ? "bg-[#1b1f28] border border-slate-700/60 text-white" : "bg-slate-50 border border-slate-300 text-slate-900"
                        }`}
                      />
                    </div>

                    {/* Integrated Image Uploader */}
                    <div className="pt-4 border-t border-slate-800">
                      <ImageUploader
                        destinationId={formData.id || ""}
                        images={formData.images || []}
                        onChange={(imgs) => setFormData({ ...formData, images: imgs })}
                      />
                    </div>
                  </div>
                )}

                {/* TAB STATUS & STYLE */}
                {activeFormTab === "style" && (
                  <div className="space-y-6">
                    {/* Status Toggle Switch */}
                    <div className={`p-5 rounded-2xl border ${isDarkAdmin ? "bg-[#161920] border-slate-800" : "bg-slate-50 border-slate-200"}`}>
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-bold text-sm mb-1">Statut de Publication</h4>
                          <p className="text-xs text-slate-500">
                            Passez en "Publié" pour que la fiche apparaisse sur le site public.
                          </p>
                        </div>

                        {/* Large Touch Toggle Switch (+20% size) */}
                        <button
                          type="button"
                          onClick={() =>
                            setFormData({
                              ...formData,
                              status: formData.status === "draft" ? "published" : "draft",
                            })
                          }
                          className={`relative inline-flex h-8 w-16 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                            formData.status === "draft" ? "bg-slate-700" : "bg-emerald-500"
                          }`}
                        >
                          <span
                            className={`pointer-events-none inline-block h-7 w-7 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                              formData.status === "draft" ? "translate-x-0" : "translate-x-8"
                            }`}
                          />
                        </button>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-800/40 flex items-center gap-2 text-xs">
                        <span className="font-bold uppercase tracking-wider">Statut sélectionné :</span>
                        <span
                          className={`font-bold px-2.5 py-0.5 rounded-full text-[11px] ${
                            formData.status === "draft" ? "bg-amber-500/10 text-amber-500" : "bg-emerald-500/10 text-emerald-500"
                          }`}
                        >
                          {formData.status === "draft" ? "Brouillon (Masqué)" : "Publié (En ligne)"}
                        </span>
                      </div>
                    </div>

                    {/* Gradient Selector */}
                    <div className={`p-5 rounded-2xl border ${isDarkAdmin ? "bg-[#161920] border-slate-800" : "bg-slate-50 border-slate-200"}`}>
                      <h4 className="font-bold text-sm mb-2 flex items-center gap-2">
                        <Palette className="w-4 h-4 text-cyan-500" /> Dégradé Visuel de la Carte
                      </h4>
                      <p className="text-xs text-slate-500 mb-4">
                        Choisissez la combinaison de couleurs pour habiller la fiche sur le site.
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                        {GRADIENT_PRESETS.map((preset) => (
                          <button
                            key={preset.name}
                            type="button"
                            onClick={() => setFormData({ ...formData, bgGradient: preset.value })}
                            className={`p-3 rounded-xl border text-left flex items-center gap-3 cursor-pointer transition-all ${
                              formData.bgGradient === preset.value
                                ? "border-cyan-500 ring-2 ring-cyan-500/30"
                                : "border-slate-700/60"
                            }`}
                          >
                            <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${preset.value} flex-shrink-0 shadow-md`} />
                            <span className="text-xs font-bold truncate">{preset.name}</span>
                          </button>
                        ))}
                      </div>

                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                          Code/Classes Tailwind personnalisées
                        </label>
                        <input
                          type="text"
                          value={formData.bgGradient || ""}
                          onChange={(e) => setFormData({ ...formData, bgGradient: e.target.value })}
                          placeholder="from-cyan-500 to-blue-700"
                          className={`w-full px-4 py-3 rounded-xl text-xs font-mono focus:outline-none min-h-[48px] ${
                            isDarkAdmin ? "bg-[#1b1f28] border border-slate-700/60 text-white" : "bg-slate-50 border border-slate-300 text-slate-900"
                          }`}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB LOCATION & PRICING */}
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
                          },
                        });
                      }}
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-800">
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                          Prix Estimé ($)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={formData.pricePerNight ?? 0}
                          onChange={(e) => setFormData({ ...formData, pricePerNight: Number(e.target.value) })}
                          className={`w-full px-4 py-3 rounded-xl text-xs font-bold min-h-[48px] ${
                            isDarkAdmin ? "bg-[#1b1f28] border border-slate-700/60 text-white" : "bg-slate-50 border border-slate-300 text-slate-900"
                          }`}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                          Note (0 à 5)
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          min={0}
                          max={5}
                          value={formData.rating ?? 5}
                          onChange={(e) => setFormData({ ...formData, rating: Number(e.target.value) })}
                          className={`w-full px-4 py-3 rounded-xl text-xs font-bold min-h-[48px] ${
                            isDarkAdmin ? "bg-[#1b1f28] border border-slate-700/60 text-white" : "bg-slate-50 border border-slate-300 text-slate-900"
                          }`}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                          Nombre d'avis initial
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={formData.reviewCount ?? 0}
                          onChange={(e) => setFormData({ ...formData, reviewCount: Number(e.target.value) })}
                          className={`w-full px-4 py-3 rounded-xl text-xs font-bold min-h-[48px] ${
                            isDarkAdmin ? "bg-[#1b1f28] border border-slate-700/60 text-white" : "bg-slate-50 border border-slate-300 text-slate-900"
                          }`}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB AMENITIES */}
                {activeFormTab === "amenities" && (
                  <div className="space-y-6">
                    <div className={`p-4 rounded-2xl border space-y-4 ${isDarkAdmin ? "bg-[#161920] border-slate-800" : "bg-slate-50 border-slate-200"}`}>
                      <h4 className="font-bold text-xs uppercase tracking-wider">Services & Équipements</h4>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={amenityInput}
                          onChange={(e) => setAmenityInput(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addAmenity())}
                          placeholder="Ex: WiFi, Parking, Guide vocal..."
                          className={`flex-1 px-4 py-3 rounded-xl text-xs min-h-[48px] ${
                            isDarkAdmin ? "bg-[#1b1f28] border border-slate-700/60 text-white" : "bg-white border border-slate-300 text-slate-900"
                          }`}
                        />
                        <button
                          type="button"
                          onClick={addAmenity}
                          className="px-4 bg-cyan-600 text-white font-bold text-xs rounded-xl min-h-[48px] cursor-pointer"
                        >
                          Ajouter
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {(formData.amenities || []).map((tag, idx) => (
                          <span key={idx} className="inline-flex items-center gap-2 px-3 py-1.5 bg-cyan-500/10 text-cyan-500 border border-cyan-500/20 rounded-lg text-xs font-bold">
                            {tag}
                            <button type="button" onClick={() => removeAmenity(idx)} className="hover:text-cyan-300">
                              <X className="w-4 h-4" />
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB CONTACT & FAQ */}
                {activeFormTab === "contact_faq" && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-400 mb-2">Téléphone</label>
                        <input
                          type="text"
                          value={formData.contact?.phone || ""}
                          onChange={(e) => setFormData({ ...formData, contact: { ...formData.contact, phone: e.target.value } })}
                          placeholder="+243 81 234 5678"
                          className={`w-full px-4 py-3 rounded-xl text-xs min-h-[48px] ${
                            isDarkAdmin ? "bg-[#1b1f28] border border-slate-700/60 text-white" : "bg-slate-50 border border-slate-300 text-slate-900"
                          }`}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-400 mb-2">WhatsApp</label>
                        <input
                          type="text"
                          value={formData.contact?.whatsapp || ""}
                          onChange={(e) => setFormData({ ...formData, contact: { ...formData.contact, whatsapp: e.target.value } })}
                          placeholder="+243 81 234 5678"
                          className={`w-full px-4 py-3 rounded-xl text-xs min-h-[48px] ${
                            isDarkAdmin ? "bg-[#1b1f28] border border-slate-700/60 text-white" : "bg-slate-50 border border-slate-300 text-slate-900"
                          }`}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-400 mb-2">Heures d'ouverture</label>
                      <input
                        type="text"
                        value={formData.openingHours || ""}
                        onChange={(e) => setFormData({ ...formData, openingHours: e.target.value })}
                        placeholder="Ex: Lun - Dim : 08h00 - 22h00"
                        className={`w-full px-4 py-3 rounded-xl text-xs min-h-[48px] ${
                          isDarkAdmin ? "bg-[#1b1f28] border border-slate-700/60 text-white" : "bg-slate-50 border border-slate-300 text-slate-900"
                        }`}
                      />
                    </div>
                  </div>
                )}
              </form>

              {/* Modal Footer */}
              <div className={`p-4 sm:p-6 border-t flex justify-end gap-3 ${isDarkAdmin ? "bg-[#161920] border-slate-800" : "bg-slate-50 border-slate-200"}`}>
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-5 py-3 rounded-xl border border-slate-700 text-slate-400 font-bold text-xs min-h-[48px] cursor-pointer"
                >
                  Annuler
                </button>

                <button
                  type="button"
                  onClick={handleSave}
                  className="px-6 py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs shadow-md min-h-[48px] flex items-center gap-2 cursor-pointer"
                >
                  <CheckCircle className="w-5 h-5" />
                  Enregistrer
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* KILLER FEATURE: LIVE PREVIEW MODAL ("Aperçu en direct") */}
      <AnimatePresence>
        {previewDest && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-lg bg-[#0d0f12] border border-slate-800 rounded-3xl overflow-hidden shadow-2xl relative my-auto"
            >
              {/* Preview Header Bar with Theme Switcher */}
              <div className="p-4 bg-[#161920] border-b border-slate-800 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-cyan-500 animate-ping" />
                  <span className="font-bold text-xs text-white uppercase tracking-wider">
                    Aperçu Rendu Public
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {/* Public Light/Dark Theme Switcher */}
                  <button
                    onClick={() => setPreviewTheme(previewTheme === "dark" ? "light" : "dark")}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    {previewTheme === "dark" ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
                    <span>{previewTheme === "dark" ? "Vue Clair" : "Vue Sombre"}</span>
                  </button>

                  <button
                    onClick={() => setPreviewDest(null)}
                    className="p-1.5 rounded-xl text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* PUBLIC EXPERIENCE CARD MOCKUP */}
              <div
                className={`p-6 transition-colors ${
                  previewTheme === "dark" ? "bg-[#0d0f12] text-white" : "bg-slate-100 text-slate-900"
                }`}
              >
                {(() => {
                  const catStyle = getCategoryStyle(
                    CATEGORIES.find((c) => c.value === previewDest.category)?.label || previewDest.category
                  );
                  return (
                    <div
                      className={`rounded-2xl border overflow-hidden shadow-2xl relative flex flex-col justify-between min-h-[420px] bg-gradient-to-br ${
                        previewDest.bgGradient || "from-cyan-500 via-teal-600 to-blue-900"
                      }`}
                    >
                      {/* Image Hero Preview */}
                      <div className="relative h-52 overflow-hidden">
                        <img
                          src={
                            previewDest.images?.[previewImageIdx] ||
                            "https://images.unsplash.com/photo-1571896349842-33c89424de2d"
                          }
                          alt={previewDest.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30" />

                        {/* Top Line: Category Badge LEFT, Price Etiquette RIGHT */}
                        <div className="absolute top-4 left-4 right-4 flex justify-between items-center z-10">
                          <span
                            className={`px-3 py-1.5 rounded-full text-xs font-bold shadow-md backdrop-blur-md ${
                              previewTheme === "dark" ? catStyle.badgeDark : catStyle.badgeLight
                            }`}
                          >
                            {catStyle.label}
                          </span>

                          <div className="bg-black/70 backdrop-blur-md px-3.5 py-1.5 rounded-xl border border-[#F5A623]/30 text-[#F5A623] font-extrabold text-xs shadow-lg flex items-center gap-1">
                            {previewDest.pricePerNight === 0 ? (
                              <span className="text-emerald-400 font-bold">Gratuit</span>
                            ) : (
                              <>
                                <span className="text-[#F5A623]">$</span>
                                <span className="text-white text-sm font-bold">
                                  {previewDest.pricePerNight}
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        {/* Image gallery thumbnails */}
                        {(previewDest.images || []).length > 1 && (
                          <div className="absolute bottom-3 left-3 right-3 flex justify-center gap-1.5 z-10">
                            {previewDest.images.map((_, idx) => (
                              <button
                                key={idx}
                                onClick={() => setPreviewImageIdx(idx)}
                                className={`w-2.5 h-2.5 rounded-full transition-all ${
                                  previewImageIdx === idx ? "bg-cyan-400 scale-125" : "bg-white/50"
                                }`}
                              />
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Center: Title & Description */}
                      <div className="p-6 space-y-3 flex-1 flex flex-col justify-center text-white">
                        <h3 className="font-extrabold text-xl leading-snug tracking-tight">
                          {previewDest.name}
                        </h3>

                        {previewDest.shortDesc && (
                          <p className="text-xs text-cyan-200 font-medium italic">
                            "{previewDest.shortDesc}"
                          </p>
                        )}

                        <p className="text-xs text-slate-200 leading-relaxed line-clamp-3">
                          {previewDest.description}
                        </p>
                      </div>

                      {/* Bottom Line: Location LEFT, Rating RIGHT */}
                      <div className="p-6 pt-0 space-y-3">
                        <div className="pt-4 flex justify-between items-center border-t border-white/20 text-xs font-bold">
                          <span className="flex items-center gap-1.5 text-slate-100 font-light italic">
                            <MapPin className="w-4 h-4 text-cyan-400 flex-shrink-0 not-italic" />
                            <span className="truncate max-w-[180px]">
                              {getLocationString(previewDest.location)}
                            </span>
                          </span>

                          <div className="flex items-center gap-1 text-[#F5A623] font-extrabold text-sm bg-black/40 px-3 py-1 rounded-xl backdrop-blur-sm border border-[#F5A623]/20">
                            <span className="text-sm">★</span>
                            <span className="text-white">
                              {Number(previewDest.rating || 5).toFixed(
                                previewDest.rating % 1 === 0 ? 1 : 2
                              )}
                            </span>
                          </div>
                        </div>

                        {/* CTA button mockup */}
                        <button className="w-full py-3 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs rounded-xl shadow-lg cursor-pointer transition-all">
                          Réserver cette expérience
                        </button>
                      </div>
                    </div>
                  );
                })()}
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
              className={`max-w-md w-full p-6 rounded-2xl border text-center shadow-2xl relative transition-colors ${
                isDarkAdmin ? "bg-[#161920] border-slate-800 text-white" : "bg-white border-slate-200 text-slate-900"
              }`}
            >
              <div className="inline-flex p-3 bg-red-500/10 text-red-500 rounded-2xl mb-4">
                <AlertTriangle className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold mb-2">Confirmer la suppression</h3>
              <p className="text-xs text-slate-400 mb-6 leading-relaxed">
                Voulez-vous supprimer définitivement <strong>"{deletingDest.name}"</strong> ?
              </p>

              <div className="flex gap-3">
                <button
                  onClick={() => setDeletingDest(null)}
                  className="flex-1 py-3 rounded-xl border border-slate-700 text-slate-400 font-bold text-xs min-h-[48px] cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  onClick={handleDeleteConfirm}
                  className="flex-1 py-3 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-xl shadow-md min-h-[48px] cursor-pointer"
                >
                  Supprimer
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
