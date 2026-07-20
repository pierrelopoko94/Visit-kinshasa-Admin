import React, { useState, useRef } from "react";
import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from "firebase/storage";
import { storage } from "../lib/firebase";
import { Upload, X, Link, Image as ImageIcon, Loader2, Plus, AlertCircle, ArrowLeft, ArrowRight, Star, Trash2 } from "lucide-react";
import { motion } from "motion/react";

interface ImageUploaderProps {
  destinationId: string;
  images: string[];
  onChange: (images: string[]) => void;
}

export default function ImageUploader({ destinationId, images, onChange }: ImageUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [externalUrl, setExternalUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  const handleUpload = async (file: File) => {
    if (!destinationId) {
      setError("ID de destination invalide pour le stockage des images.");
      return;
    }
    setUploading(true);
    setProgress(0);
    setError(null);

    // Create unique filename
    const cleanFileName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9.]/g, "_")}`;
    const storagePath = `destinations/${destinationId}/${cleanFileName}`;
    const storageRef = ref(storage, storagePath);

    const uploadTask = uploadBytesResumable(storageRef, file);

    uploadTask.on(
      "state_changed",
      (snapshot) => {
        const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
        setProgress(pct);
      },
      (err) => {
        console.error("Storage upload error:", err);
        setError("Erreur d'upload vers Firebase Storage. Veuillez vérifier vos permissions.");
        setUploading(false);
      },
      async () => {
        try {
          const downloadUrl = await getDownloadURL(uploadTask.snapshot.ref);
          onChange([...images, downloadUrl]);
          setError(null);
        } catch (getUrlErr) {
          console.error("Error getting download URL:", getUrlErr);
          setError("Impossible de récupérer l'URL de l'image uploadée.");
        } finally {
          setUploading(false);
          setProgress(0);
        }
      }
    );
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleUpload(e.target.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleUpload(e.dataTransfer.files[0]);
    }
  };

  const addExternalUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!externalUrl) return;
    if (!externalUrl.startsWith("http://") && !externalUrl.startsWith("https://")) {
      setError("L'URL doit commencer par http:// ou https://");
      return;
    }
    onChange([...images, externalUrl]);
    setExternalUrl("");
    setError(null);
  };

  const removeImage = async (index: number, url: string) => {
    const updatedImages = images.filter((_, idx) => idx !== index);
    onChange(updatedImages);

    // If it is a Firebase Storage URL, we try to delete it from storage
    if (url.includes("firebasestorage.googleapis.com")) {
      try {
        // Decode the URL to extract the path
        const decodedUrl = decodeURIComponent(url);
        const pathPart = decodedUrl.split("/o/")[1]?.split("?")[0];
        if (pathPart) {
          const fileRef = ref(storage, pathPart);
          await deleteObject(fileRef);
          console.log("Deleted file from storage:", pathPart);
        }
      } catch (err) {
        console.warn("Could not delete file from Firebase Storage (it might have already been deleted):", err);
      }
    }
  };

  // Reordering functions
  const moveLeft = (e: React.MouseEvent, index: number) => {
    e.stopPropagation();
    if (index === 0) return;
    const reordered = [...images];
    const temp = reordered[index];
    reordered[index] = reordered[index - 1];
    reordered[index - 1] = temp;
    onChange(reordered);
  };

  const moveRight = (e: React.MouseEvent, index: number) => {
    e.stopPropagation();
    if (index === images.length - 1) return;
    const reordered = [...images];
    const temp = reordered[index];
    reordered[index] = reordered[index + 1];
    reordered[index + 1] = temp;
    onChange(reordered);
  };

  const setAsPrincipal = (e: React.MouseEvent, index: number) => {
    e.stopPropagation();
    if (index === 0) return;
    const reordered = [...images];
    const [removed] = reordered.splice(index, 1);
    reordered.unshift(removed);
    onChange(reordered);
  };

  // Drag & Drop items reordering
  const handleItemDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleItemDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
  };

  const handleItemDrop = (targetIndex: number) => {
    if (draggedIndex === null || draggedIndex === targetIndex) return;
    const reordered = [...images];
    const [removed] = reordered.splice(draggedIndex, 1);
    reordered.splice(targetIndex, 0, removed);
    onChange(reordered);
    setDraggedIndex(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
            Galerie d'Images ({images.length})
          </label>
          <p className="text-[10px] text-slate-500 mt-0.5">
            Glissez-déposez pour réordonner. L'image ⭐ est l'image principale.
          </p>
        </div>
        <span className="text-xs text-slate-500 hidden sm:inline">
          Chemin: destinations/{destinationId || "id"}/*
        </span>
      </div>

      {error && (
        <div className="p-3 bg-red-950/40 border border-red-900/40 text-red-200 text-xs rounded-lg flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Grid of uploaded images */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {images.map((url, idx) => (
          <div
            key={idx}
            draggable
            onDragStart={() => handleItemDragStart(idx)}
            onDragOver={(e) => handleItemDragOver(e, idx)}
            onDrop={() => handleItemDrop(idx)}
            onDragEnd={() => setDraggedIndex(null)}
            className={`group relative aspect-video bg-[#111318] border rounded-lg overflow-hidden transition-all cursor-move select-none ${
              draggedIndex === idx
                ? "border-cyan-500/80 opacity-50 scale-95"
                : idx === 0
                ? "border-cyan-500 shadow-lg shadow-cyan-500/10"
                : "border-slate-850 hover:border-slate-700"
            }`}
          >
            <img
              src={url}
              alt={`Destination detail ${idx + 1}`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover pointer-events-none"
            />

            {/* Badges */}
            <div className="absolute top-1.5 left-1.5 flex gap-1 z-10 pointer-events-none">
              {idx === 0 ? (
                <span className="bg-cyan-500 text-black text-[9px] font-bold px-1.5 py-0.5 rounded shadow flex items-center gap-0.5">
                  <Star className="w-2.5 h-2.5 fill-black" /> Principale
                </span>
              ) : (
                <span className="bg-slate-900/80 text-slate-300 text-[9px] font-medium px-1.5 py-0.5 rounded backdrop-blur-xs">
                  Image {idx + 1}
                </span>
              )}
            </div>

            {/* Hover Actions Controls */}
            <div className="absolute inset-0 bg-black/75 opacity-0 group-hover:opacity-100 transition-opacity duration-150 flex flex-col justify-between p-2">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => removeImage(idx, url)}
                  className="p-1 rounded bg-red-600/90 hover:bg-red-500 text-white transition-colors cursor-pointer"
                  title="Supprimer l'image"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Navigation and Order controls */}
              <div className="flex items-center justify-between gap-1 mt-auto">
                <div className="flex gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={(e) => moveLeft(e, idx)}
                    className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:hover:bg-slate-800 text-slate-200 transition-colors cursor-pointer"
                    title="Déplacer à gauche"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === images.length - 1}
                    onClick={(e) => moveRight(e, idx)}
                    className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:hover:bg-slate-800 text-slate-200 transition-colors cursor-pointer"
                    title="Déplacer à droite"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {idx !== 0 && (
                  <button
                    type="button"
                    onClick={(e) => setAsPrincipal(e, idx)}
                    className="px-1.5 py-1 rounded bg-cyan-600 hover:bg-cyan-500 text-black text-[9px] font-semibold flex items-center gap-0.5 transition-colors cursor-pointer"
                    title="Définir comme image principale"
                  >
                    <Star className="w-2.5 h-2.5 fill-current" /> Principale
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}

        {/* Upload box */}
        <div
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className="aspect-video bg-[#1a1e26] hover:bg-[#1f242e] border border-dashed border-slate-700 hover:border-cyan-500/50 rounded-lg flex flex-col items-center justify-center p-3 cursor-pointer transition-all duration-200"
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/*"
            className="hidden"
            disabled={uploading}
          />
          {uploading ? (
            <div className="flex flex-col items-center gap-2 text-slate-400">
              <Loader2 className="w-5 h-5 animate-spin text-cyan-400" />
              <span className="text-xs text-center">{progress}%</span>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-1.5 text-slate-400 text-center">
              <Upload className="w-5 h-5 text-slate-500 group-hover:text-cyan-400" />
              <span className="text-[11px] font-medium text-slate-300">Uploader une image</span>
              <span className="text-[9px] text-slate-500">Glisser-déposer</span>
            </div>
          )}
        </div>
      </div>

      {/* Progress Bar (Backup visual indicator) */}
      {uploading && (
        <div className="w-full bg-[#111318] rounded-full h-1 overflow-hidden">
          <div className="bg-cyan-500 h-full transition-all duration-150" style={{ width: `${progress}%` }} />
        </div>
      )}

      {/* Alternative URL Input */}
      <div className="bg-[#161920] border border-slate-800 p-3 rounded-lg">
        <form onSubmit={addExternalUrl} className="flex gap-2">
          <div className="relative flex-1">
            <span className="absolute inset-y-0 left-0 flex items-center pl-2.5 text-slate-500">
              <Link className="w-3.5 h-3.5" />
            </span>
            <input
              type="text"
              value={externalUrl}
              onChange={(e) => setExternalUrl(e.target.value)}
              placeholder="Saisir une URL d'image externe (alternative)..."
              className="w-full pl-8 pr-3 py-1.5 bg-[#1b1f28] border border-slate-700/60 rounded text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
            />
          </div>
          <button
            type="submit"
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 rounded text-xs font-medium flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Ajouter
          </button>
        </form>
      </div>
    </div>
  );
}
