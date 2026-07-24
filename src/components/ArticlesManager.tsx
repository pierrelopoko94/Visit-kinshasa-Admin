import React, { useState, useEffect } from "react";
import { collection, getDocs, doc, setDoc, deleteDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage, handleFirestoreError, OperationType } from "../lib/firebase";
import { Article, ArticleStatus, Destination, AdminTheme } from "../types";
import {
  Plus,
  Search,
  BookOpen,
  Edit2,
  Trash2,
  X,
  FileText,
  DollarSign,
  Calendar,
  Layers,
  MapPin,
  Link as LinkIcon,
  Upload,
  Loader2,
  AlertTriangle,
  CheckCircle,
  Eye,
  EyeOff
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface ArticlesManagerProps {
  theme?: AdminTheme;
}

export default function ArticlesManager({ theme = "dark" }: ArticlesManagerProps) {
  const isDark = theme === "dark";
  const [articles, setArticles] = useState<Article[]>([]);
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [error, setError] = useState<string | null>(null);

  // Form State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formData, setFormData] = useState<Partial<Article>>({});
  const [uploading, setUploading] = useState(false);

  // Delete State
  const [deletingArticle, setDeletingArticle] = useState<Article | null>(null);

  // Load articles and destinations
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const artSnap = await getDocs(collection(db, "articles"));
      const articlesList: Article[] = [];
      artSnap.forEach((doc) => {
        articlesList.push({ id: doc.id, ...doc.data() } as Article);
      });
      setArticles(articlesList);

      const destSnap = await getDocs(collection(db, "destinations"));
      const destsList: Destination[] = [];
      destSnap.forEach((doc) => {
        destsList.push({ id: doc.id, ...doc.data() } as Destination);
      });
      setDestinations(destsList);
    } catch (err) {
      console.error("Error fetching data:", err);
      setError("Erreur lors de la récupération des articles ou des destinations.");
      handleFirestoreError(err, OperationType.LIST, "articles_or_destinations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateNew = () => {
    const newId = doc(collection(db, "articles")).id;
    setFormData({
      id: newId,
      title: "",
      hook: "",
      content: "",
      budget: "Modéré",
      bestSeason: "Saison sèche (Juin - Septembre)",
      image: "https://images.unsplash.com/photo-1488646953014-85cb44e25828",
      status: "draft",
      assocFilter: { query: "", category: "" },
      destinationId: ""
    });
    setIsFormOpen(true);
  };

  const handleEdit = (article: Article) => {
    setFormData({
      ...article,
      assocFilter: article.assocFilter || { query: "", category: "" },
      destinationId: article.destinationId || ""
    });
    setIsFormOpen(true);
  };

  const handleStatusToggle = async (article: Article) => {
    try {
      const newStatus: ArticleStatus = article.status === "published" ? "draft" : "published";
      const docRef = doc(db, "articles", article.id);
      await setDoc(docRef, { ...article, status: newStatus });
      // Update local state quickly
      setArticles(articles.map(art => art.id === article.id ? { ...art, status: newStatus } : art));
    } catch (err) {
      console.error("Status toggle error:", err);
      handleFirestoreError(err, OperationType.WRITE, `articles/${article.id}`);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.id || !formData.title || !formData.content || !formData.hook) {
      setError("Veuillez remplir tous les champs obligatoires.");
      return;
    }

    try {
      const finalData: Article = {
        id: formData.id,
        title: formData.title,
        hook: formData.hook,
        content: formData.content,
        budget: formData.budget || "Modéré",
        bestSeason: formData.bestSeason || "Toute l'année",
        image: formData.image || "",
        status: (formData.status as ArticleStatus) || "draft",
        assocFilter: {
          query: formData.assocFilter?.query || "",
          category: formData.assocFilter?.category || ""
        },
        destinationId: formData.destinationId || ""
      };

      await setDoc(doc(db, "articles", finalData.id), finalData);
      setIsFormOpen(false);
      setFormData({});
      loadData();
    } catch (err) {
      console.error("Save article error:", err);
      handleFirestoreError(err, OperationType.WRITE, `articles/${formData.id}`);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingArticle) return;
    try {
      await deleteDoc(doc(db, "articles", deletingArticle.id));
      setDeletingArticle(null);
      loadData();
    } catch (err) {
      console.error("Delete article error:", err);
      handleFirestoreError(err, OperationType.DELETE, `articles/${deletingArticle.id}`);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0] && formData.id) {
      const file = e.target.files[0];
      setUploading(true);
      try {
        const fileRef = ref(storage, `articles/${formData.id}/cover_${Date.now()}_${file.name}`);
        const snap = await uploadBytes(fileRef, file);
        const url = await getDownloadURL(snap.ref);
        setFormData({ ...formData, image: url });
      } catch (err) {
        console.error("Cover image upload error:", err);
        setError("Erreur d'upload de la couverture. Vérifiez votre stockage Firebase.");
      } finally {
        setUploading(false);
      }
    }
  };

  // Filtered list
  const filteredArticles = articles.filter((art) => {
    const matchesSearch =
      art.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      art.hook.toLowerCase().includes(searchQuery.toLowerCase()) ||
      art.content.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || art.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="p-8 space-y-6 bg-[#0d0f12] min-h-screen text-slate-100 flex-1">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Gestion des Articles & Guides</h1>
          <p className="text-xs text-slate-400">
            Rédigez et publiez des guides touristiques, conseils et récits de voyage sur Kinshasa.
          </p>
        </div>
        <button
          onClick={handleCreateNew}
          className="px-4 py-2 bg-gradient-to-r from-cyan-600 to-cyan-700 hover:from-cyan-500 hover:to-cyan-600 text-white font-medium text-xs rounded-lg flex items-center gap-2 shadow-lg transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Rédiger un Article
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-950/40 border border-red-900/40 text-red-200 text-xs rounded-lg flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4 items-center bg-[#161920] border border-slate-800 p-4 rounded-xl">
        {/* Search */}
        <div className="relative flex-1 w-full">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Rechercher un article par titre ou contenu..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-[#1b1f28] border border-slate-700/60 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
          />
        </div>

        {/* Status filter */}
        <div className="flex items-center gap-2 w-full md:w-auto">
          <Layers className="w-4 h-4 text-slate-500" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full md:w-48 px-3 py-2 bg-[#1b1f28] border border-slate-700/60 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500 transition-colors"
          >
            <option value="all">Tous les statuts</option>
            <option value="published">Publiés uniquement</option>
            <option value="draft">Brouillons uniquement</option>
          </select>
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="h-64 flex flex-col items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
          <span className="text-xs text-slate-400 mt-2">Chargement des récits...</span>
        </div>
      ) : filteredArticles.length === 0 ? (
        <div className="bg-[#161920] border border-slate-800 rounded-xl p-12 text-center text-slate-500 text-xs">
          Aucun article rédigé correspondant.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredArticles.map((art) => {
            const linkedDest = destinations.find(d => d.id === art.destinationId);
            return (
              <div key={art.id} className="bg-[#161920] border border-slate-800 rounded-xl overflow-hidden shadow-md flex flex-col justify-between group">
                <div>
                  <div className="relative aspect-video bg-[#111318] border-b border-slate-800 overflow-hidden">
                    <img
                      src={art.image || "https://images.unsplash.com/photo-1488646953014-85cb44e25828"}
                      alt={art.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    />
                    <div className="absolute top-3 left-3 flex gap-2">
                      <span
                        className={`text-[10px] font-bold px-2.5 py-1 rounded-full border shadow-md flex items-center gap-1 cursor-pointer ${
                          art.status === "published"
                            ? "bg-emerald-950/80 text-emerald-400 border-emerald-800/40"
                            : "bg-yellow-950/80 text-yellow-500 border-yellow-800/40"
                        }`}
                        onClick={() => handleStatusToggle(art)}
                        title="Cliquer pour changer le statut"
                      >
                        {art.status === "published" ? (
                          <>
                            <Eye className="w-3.5 h-3.5" /> Publié
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3.5 h-3.5" /> Brouillon
                          </>
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="p-5 space-y-3">
                    <div className="flex items-center gap-2 text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                      <span className="flex items-center gap-1 text-cyan-400">
                        <DollarSign className="w-3.5 h-3.5" /> Budget: {art.budget}
                      </span>
                      <span>·</span>
                      <span className="flex items-center gap-1 text-emerald-400">
                        <Calendar className="w-3.5 h-3.5" /> {art.bestSeason}
                      </span>
                    </div>

                    <h3 className="font-bold text-sm text-white leading-snug line-clamp-2">{art.title}</h3>
                    <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">{art.hook}</p>

                    {linkedDest && (
                      <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#1c2230] border border-cyan-900/20 text-cyan-400 text-[10px] font-semibold">
                        <MapPin className="w-3 h-3" />
                        Destination liée: {linkedDest.name}
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-5 pt-0 border-t border-slate-800/40 flex justify-between items-center bg-[#14171d]/30">
                  <span className="text-[10px] font-mono text-slate-500">ID: {art.id}</span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleEdit(art)}
                      className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
                      title="Modifier l'article"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setDeletingArticle(art)}
                      className="p-1.5 rounded bg-red-950/40 hover:bg-red-900/60 text-red-400 border border-red-900/10 transition-colors cursor-pointer"
                      title="Supprimer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* EDITOR FORM MODAL */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#111318] border border-slate-800 rounded-xl max-w-2xl w-full h-[90vh] flex flex-col shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-800 flex justify-between items-center">
                <div>
                  <h2 className="text-lg font-bold text-white">Éditeur de Guide Touristique</h2>
                  <span className="text-xs text-slate-500">ID de l'article : {formData.id}</span>
                </div>
                <button
                  onClick={() => setIsFormOpen(false)}
                  className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800/50 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-5">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Titre du guide *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.title || ""}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="Ex: Top 10 des activités insolites à Gombe"
                    className="w-full px-3 py-2.5 bg-[#1b1f28] border border-slate-700/60 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Accroche / Chapô (Hook) *
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={formData.hook || ""}
                    onChange={(e) => setFormData({ ...formData, hook: e.target.value })}
                    placeholder="Une courte introduction accrocheuse pour attirer l'attention des lecteurs..."
                    className="w-full px-3 py-2.5 bg-[#1b1f28] border border-slate-700/60 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500 transition-colors resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                      Budget indicatif
                    </label>
                    <input
                      type="text"
                      value={formData.budget || "Modéré"}
                      onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                      placeholder="Ex: Économique, Modéré, Premium"
                      className="w-full px-3 py-2.5 bg-[#1b1f28] border border-slate-700/60 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                      Meilleure Saison
                    </label>
                    <input
                      type="text"
                      value={formData.bestSeason || ""}
                      onChange={(e) => setFormData({ ...formData, bestSeason: e.target.value })}
                      placeholder="Ex: De Juin à Septembre"
                      className="w-full px-3 py-2.5 bg-[#1b1f28] border border-slate-700/60 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                      Liaison Destination (Optionnel)
                    </label>
                    <div className="relative">
                      <select
                        value={formData.destinationId || ""}
                        onChange={(e) => setFormData({ ...formData, destinationId: e.target.value })}
                        className="w-full px-3 py-2.5 bg-[#1b1f28] border border-slate-700/60 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500 transition-colors"
                      >
                        <option value="">-- Aucune destination liée --</option>
                        {destinations.map((dest) => (
                          <option key={dest.id} value={dest.id}>
                            {dest.name} ({typeof dest.location === "string" ? dest.location : (dest.location?.address || dest.location?.city || "")})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                      Statut de publication
                    </label>
                    <select
                      value={formData.status || "draft"}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value as ArticleStatus })}
                      className="w-full px-3 py-2.5 bg-[#1b1f28] border border-slate-700/60 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500"
                    >
                      <option value="draft">Brouillon (Non visible aux utilisateurs)</option>
                      <option value="published">Publié (En ligne immédiatement)</option>
                    </select>
                  </div>
                </div>

                {/* Cover Image Upload */}
                <div className="p-4 bg-[#161920] border border-slate-800 rounded-xl space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-semibold text-white uppercase tracking-wider">Image de Couverture</span>
                    {uploading && <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />}
                  </div>

                  {formData.image && (
                    <div className="aspect-video bg-[#111318] border border-slate-800 rounded-lg overflow-hidden relative group max-w-sm">
                      <img src={formData.image} alt="Cover preview" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    </div>
                  )}

                  <div className="flex gap-3">
                    <div className="flex-1 relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                        <LinkIcon className="w-3.5 h-3.5" />
                      </span>
                      <input
                        type="text"
                        value={formData.image || ""}
                        onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                        placeholder="Insérer l'URL de l'image ou utiliser l'upload..."
                        className="w-full pl-9 pr-3 py-2 bg-[#1b1f28] border border-slate-700/60 rounded-lg text-xs text-white placeholder-slate-500"
                      />
                    </div>
                    <label className="px-3 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs text-slate-300 font-medium cursor-pointer flex items-center gap-1">
                      <Upload className="w-3.5 h-3.5" />
                      Uploader
                      <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" disabled={uploading} />
                    </label>
                  </div>
                </div>

                {/* Associated filters structure (for user queries matching) */}
                <div className="p-4 bg-[#161920] border border-slate-800 rounded-xl space-y-3">
                  <h4 className="text-xs font-semibold text-white uppercase tracking-wider">Filtre Associé (Liaison requête utilisateur)</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-2">Requête textuelle associée (assocFilter.query)</label>
                      <input
                        type="text"
                        value={formData.assocFilter?.query || ""}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            assocFilter: {
                              query: e.target.value,
                              category: formData.assocFilter?.category || ""
                            }
                          })
                        }
                        placeholder="Ex: piscine, fleuve, gombe"
                        className="w-full px-3 py-2 bg-[#1b1f28] border border-slate-700/60 rounded text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-2">Catégorie associée (assocFilter.category)</label>
                      <input
                        type="text"
                        value={formData.assocFilter?.category || ""}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            assocFilter: {
                              query: formData.assocFilter?.query || "",
                              category: e.target.value
                            }
                          })
                        }
                        placeholder="Ex: hotel, restaurant, activity"
                        className="w-full px-3 py-2 bg-[#1b1f28] border border-slate-700/60 rounded text-xs text-white"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Contenu du guide (Support Markdown / HTML brut possible) *
                  </label>
                  <textarea
                    required
                    rows={12}
                    value={formData.content || ""}
                    onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                    placeholder="Saisissez l'intégralité de l'article ici..."
                    className="w-full px-4 py-3 bg-[#1b1f28] border border-slate-700/60 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500 transition-colors"
                  />
                </div>
              </form>

              <div className="p-6 border-t border-slate-800 bg-[#161920] flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 bg-[#1b1f28] hover:bg-slate-800 text-slate-400 font-medium text-xs rounded-lg border border-slate-700/80 cursor-pointer"
                >
                  Fermer
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  className="px-4 py-2 bg-gradient-to-r from-cyan-600 to-cyan-700 hover:from-cyan-500 hover:to-cyan-600 text-white font-medium text-xs rounded-lg flex items-center gap-1.5 shadow-md cursor-pointer"
                >
                  <CheckCircle className="w-4 h-4" />
                  Enregistrer l'Article
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DELETE CONFIRMATION */}
      <AnimatePresence>
        {deletingArticle && (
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
                Êtes-vous sûr de vouloir supprimer définitivement le guide{" "}
                <span className="text-white font-semibold">"{deletingArticle.title}"</span> ?<br />
                Cette action supprimera l'article de la bibliothèque utilisateur.
              </p>
              <div className="flex gap-3 justify-center">
                <button
                  onClick={() => setDeletingArticle(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  onClick={handleDeleteConfirm}
                  className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-xs font-semibold cursor-pointer"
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
