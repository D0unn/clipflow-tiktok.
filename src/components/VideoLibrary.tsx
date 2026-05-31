import React, { useState } from "react";
import { SourceVideo, VideoStatus } from "../types";
import { 
  Plus, 
  Upload, 
  Video, 
  Search, 
  Calendar, 
  HardDrive, 
  Layers, 
  Clock, 
  Play, 
  Youtube, 
  Disc, 
  ExternalLink,
  Sparkles,
  RefreshCw
} from "lucide-react";

interface VideoLibraryProps {
  videos: SourceVideo[];
  onUpload: (videoData: any) => Promise<void>;
  onImportLink?: (url: string, customTitle?: string) => Promise<any>;
  setTab: (tab: string) => void;
  setSelectedVideoId: (id: string | null) => void;
}

export default function VideoLibrary({ 
  videos, 
  onUpload, 
  onImportLink, 
  setTab, 
  setSelectedVideoId 
}: VideoLibraryProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  
  // Link import states
  const [pastedLink, setPastedLink] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [linkError, setLinkError] = useState("");

  // New Video Form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [sourceAndLink, setSourceAndLink] = useState("");
  const [sourceType, setSourceType] = useState("Upload local");
  const [duration, setDuration] = useState("520");
  const [fileSize, setFileSize] = useState("142 MB");

  const filteredVideos = videos.filter(v => 
    v.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
    v.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setSubmitting(true);
    try {
      let resolvedUrl = "https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4";
      if (sourceType === "YouTube" && sourceAndLink.includes("youtube.com")) {
        resolvedUrl = "https://storage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4";
      }

      await onUpload({
        title,
        description,
        source: sourceType,
        duration: Number(duration) || 240,
        fileSize,
        format: "MP4",
        resolution: "1920x1080",
        videoUrl: resolvedUrl
      });

      // Reset
      setTitle("");
      setDescription("");
      setSourceAndLink("");
      setShowUploadForm(false);
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenVideoEditor = (id: string) => {
    setSelectedVideoId(id);
    setTab(`clip-editor`);
  };

  const handleLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pastedLink.trim()) return;
    if (!onImportLink) return;

    setAnalyzing(true);
    setLinkError("");
    try {
      const resp = await onImportLink(pastedLink);
      if (resp && resp.success) {
        setPastedLink("");
      } else if (resp && resp.error) {
        setLinkError(resp.error);
      }
    } catch (err: any) {
      setLinkError(err.message || "Erreur lors de l'analyse du lien.");
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6 text-left">
      {/* Page Header */}
      <div className="flex items-center justify-between flex-wrap gap-4 border-b border-zinc-900 pb-5">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            Vidéothèque Source
          </h2>
          <p className="text-xs text-zinc-500 mt-1">Gérez vos longs podcasts, livestreams et vlogs prêts à repasser à la moulinette.</p>
        </div>
        
        <button 
          onClick={() => setShowUploadForm(!showUploadForm)}
          className="flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl bg-gradient-to-r from-[#FE2C55] to-[#f42555] text-white hover:opacity-95 shadow-md shadow-[#FE2C55]/15 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Importer une vidéo longue
        </button>
      </div>

      {/* Upload Dialog / Expandable Form */}
      {showUploadForm && (
        <form onSubmit={handleSubmit} className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4 max-w-2xl transform transition-all animate-in fade-in slide-in-from-top-4 duration-300">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Upload className="w-4 h-4 text-[#25F4EE]" />
            Importer un nouveau média source
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5 col-span-1 md:col-span-2">
              <label className="text-xs font-semibold text-zinc-400">Titre de la vidéo longue *</label>
              <input 
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex. Podcast Episode 48 - Comment scaler sa startup"
                className="w-full bg-zinc-950 text-white rounded-lg border border-zinc-805 p-2 text-xs focus:outline-none focus:border-[#FE2C55]"
                required
              />
            </div>

            <div className="space-y-1.5 col-span-1 md:col-span-2">
              <label className="text-xs font-semibold text-zinc-400">Description</label>
              <textarea 
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ex. Passage clé à 12:40 sur les métriques SaaS..."
                className="w-full bg-zinc-950 text-white rounded-lg border border-zinc-805 p-2 text-xs h-16 focus:outline-none focus:border-[#FE2C55] resize-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-400">Source d'acquisition</label>
              <select 
                value={sourceType}
                onChange={(e) => setSourceType(e.target.value)}
                className="w-full bg-zinc-950 text-white rounded-lg border border-zinc-805 p-2 text-xs focus:outline-none focus:border-[#FE2C55]"
              >
                <option value="Upload local">Fichier Local (MP4, MOV)</option>
                <option value="YouTube">Lien YouTube Video</option>
                <option value="Google Drive">Lien Google Drive</option>
                <option value="TikTok Link">Lien TikTok Originel</option>
                <option value="Dropbox">Dropbox / OneDrive</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-400">Lien ou nom du fichier</label>
              <input 
                value={sourceAndLink}
                onChange={(e) => setSourceAndLink(e.target.value)}
                placeholder="Coller l'URL du fichier ou de la vidéo..."
                className="w-full bg-zinc-950 text-white rounded-lg border border-zinc-805 p-2 text-xs focus:outline-none focus:border-[#FE2C55]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-400">Durée (secondes)</label>
              <input 
                type="number" 
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full bg-zinc-950 text-white rounded-lg border border-zinc-805 p-2 text-xs focus:outline-none focus:border-[#FE2C55]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-400">Taille de fichier estimée</label>
              <input 
                value={fileSize}
                onChange={(e) => setFileSize(e.target.value)}
                placeholder="Ex. 140 MB"
                className="w-full bg-zinc-950 text-white rounded-lg border border-zinc-805 p-2 text-xs focus:outline-none focus:border-[#FE2C55]"
              />
            </div>
          </div>

          <div className="flex gap-3 justify-end pt-2">
            <button 
              type="button" 
              onClick={() => setShowUploadForm(false)}
              className="px-4 py-2 text-xs font-semibold bg-zinc-800 hover:bg-zinc-750 text-zinc-300 rounded-lg cursor-pointer"
            >
              Annuler
            </button>
            <button 
              type="submit" 
              disabled={submitting}
              className="px-4 py-2 text-xs font-semibold bg-[#25F4EE] hover:bg-[#1fd3cc] text-black font-semibold rounded-lg cursor-pointer flex items-center gap-1.5"
            >
              {submitting ? "Traitement..." : "Démarrer l'indexation"}
            </button>
          </div>
        </form>
      )}

      {/* Link URL Import Card */}
      <div className="p-6 rounded-2xl bg-zinc-900/40 border border-zinc-805 space-y-4">
        <div className="flex items-center gap-2">
          <span className="p-2 rounded-xl bg-[#FE2C55]/10 text-[#FE2C55]">
            <Sparkles className="w-5 h-5 text-[#FE2C55]" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-white leading-normal">
              Analyse de lien vidéo par IA
            </h3>
            <p className="text-[11px] text-zinc-400">
              Copiez-collez un lien de vidéo longue (YouTube, TikTok, Instagram ou MP4 direct) pour extraire de magnifiques clips courts avec sous-titres et légendes en français automatiquement !
            </p>
          </div>
        </div>

        <form onSubmit={handleLinkSubmit} className="flex gap-2">
          <input 
            type="text"
            value={pastedLink}
            onChange={(e) => setPastedLink(e.target.value)}
            placeholder="Collez le lien URL d'une vidéo longue ici (ex: https://youtube.com/...)"
            className="flex-1 bg-zinc-950 text-white rounded-xl border border-zinc-800 px-4 py-2.5 text-xs focus:outline-none focus:border-[#FE2C55]"
            required
            disabled={analyzing}
          />
          <button
            type="submit"
            disabled={analyzing}
            className="px-5 py-2.5 text-xs font-bold rounded-xl bg-[#25F4EE] hover:bg-[#1fd3cc] text-black transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            {analyzing ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                Analyse IA...
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                Extraire les clips
              </>
            )}
          </button>
        </form>
        {linkError && <span className="text-[11px] text-amber-500 block">{linkError}</span>}
      </div>

      {/* Filter and search bar */}
      <div className="relative">
        <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-zinc-500" />
        <input 
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Rechercher une vidéo longue importée..."
          className="w-full pl-10 pr-4 py-2.5 bg-zinc-900/60 text-white rounded-xl border border-zinc-805 text-xs focus:outline-none focus:border-[#FE2C55]"
        />
      </div>

      {/* Videos Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredVideos.map((vid) => (
          <div 
            key={vid.id} 
            className="flex flex-col bg-zinc-900/50 border border-zinc-805 rounded-2xl overflow-hidden hover:border-zinc-700/80 transition-all duration-300 group shadow-lg"
          >
            {/* Thumbnail Overlay */}
            <div className="aspect-video w-full bg-zinc-950 overflow-hidden relative border-b border-zinc-850">
              <img 
                src={vid.thumbnail} 
                alt={vid.title} 
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-60" />
              
              <span className="absolute bottom-2 right-2 bg-black/70 text-white text-[10px] font-mono px-1.5 py-0.5 rounded font-bold">
                {Math.floor(vid.duration / 60)}:{(vid.duration % 60).toString().padStart(2, '0')}
              </span>

              {/* Source Icon tag */}
              <span className="absolute top-2 left-2 flex items-center gap-1 bg-zinc-950/80 text-zinc-300 border border-zinc-800 text-[9px] font-sans font-semibold px-2 py-0.5 rounded-full uppercase">
                {vid.source.includes("YouTube") ? (
                  <Youtube className="w-2.5 h-2.5 text-red-500" />
                ) : (
                  <Disc className="w-2.5 h-2.5 text-[#25F4EE]" />
                )}
                {vid.source}
              </span>
            </div>

            {/* Content info */}
            <div className="p-4 flex-1 flex flex-col justify-between space-y-3 text-left">
              <div className="space-y-1">
                <h3 className="text-xs font-bold text-white leading-snug truncate group-hover:text-[#FE2C55] transition-colors">
                  {vid.title}
                </h3>
                <p className="text-[11px] text-zinc-400 line-clamp-2 leading-relaxed">
                  {vid.description}
                </p>
              </div>

              {/* Technical indicators */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-zinc-805/50">
                <div className="flex items-center gap-1.5 text-[10px] text-zinc-500 font-medium">
                  <HardDrive className="w-3.5 h-3.5" />
                  {vid.fileSize}
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-zinc-500 font-medium">
                  <Layers className="w-3.5 h-3.5 text-[#25F4EE]" />
                  {vid.clipsCount} clips extraits
                </div>
                <div className="col-span-2 flex items-center gap-1.5 text-[9px] text-zinc-500 font-medium pt-1">
                  <Calendar className="w-3 h-3" />
                  Importé le {new Date(vid.dateImported).toLocaleDateString("fr-FR")}
                </div>
              </div>

              {/* Call to action panel */}
              <div className="pt-2">
                <button 
                  onClick={() => handleOpenVideoEditor(vid.id)}
                  className="w-full py-2 flex items-center justify-center gap-2 text-xs font-semibold bg-zinc-800 text-zinc-200 border border-zinc-754 hover:bg-zinc-700 hover:text-white rounded-xl transition-all cursor-pointer"
                >
                  <Play className="w-3 h-3 text-[#25F4EE]" />
                  Découper des extraits
                </button>
              </div>
            </div>
          </div>
        ))}

        {filteredVideos.length === 0 && (
          <div className="col-span-full text-center py-16 bg-zinc-900/10 border border-dashed border-zinc-800 rounded-3xl text-zinc-500">
            <Video className="w-8 h-8 mx-auto text-zinc-650 mb-2" />
            <p className="text-xs">Aucune vidéo source ne correspond à votre recherche.</p>
          </div>
        )}
      </div>
    </div>
  );
}
