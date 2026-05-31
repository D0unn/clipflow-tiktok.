import { useState, useRef, useEffect } from "react";
import { SourceVideo, Clip, AutoClipSuggestion, ClipStatus } from "../types";
import { 
  Play, 
  Pause, 
  Scissors, 
  Sparkles, 
  Clock, 
  CheckCircle, 
  AlertTriangle, 
  RefreshCw, 
  Sliders, 
  ChevronRight, 
  Download,
  Flame,
  FileText
} from "lucide-react";

interface ClipEditorProps {
  videos: SourceVideo[];
  clips: Clip[];
  selectedVideoId: string | null;
  setSelectedVideoId: (id: string | null) => void;
  onCreateClip: (clipData: any) => Promise<Clip>;
  onExportClip: (clipId: string) => Promise<void>;
  setTab: (tab: string) => void;
  setSelectedClipId: (id: string | null) => void;
}

export default function ClipEditor({ 
  videos, 
  clips, 
  selectedVideoId, 
  setSelectedVideoId, 
  onCreateClip, 
  onExportClip,
  setTab,
  setSelectedClipId
}: ClipEditorProps) {
  
  // Active video configuration
  const currentVideo = videos.find(v => v.id === selectedVideoId) || videos[0];

  if (!currentVideo) {
    return (
      <div className="text-center py-20 space-y-4 max-w-md mx-auto animate-in fade-in duration-300">
        <div className="p-4 bg-zinc-900 rounded-full inline-block text-[#FE2C55]">
          <Scissors className="w-10 h-10" />
        </div>
        <h3 className="text-base font-bold text-white">Aucune vidéo disponible</h3>
        <p className="text-xs text-zinc-500 leading-relaxed">
          Veuillez d'abord importer ou téléverser une vidéo longue dans la bibliothèque pour commencer le découpage de clips.
        </p>
        <button
          onClick={() => setTab("video-library")}
          className="px-4 py-2 bg-[#FE2C55] hover:bg-[#e0244d] text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
        >
          Aller à la bibliothèque
        </button>
      </div>
    );
  }
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [startTime, setStartTime] = useState(15);
  const [endTime, setEndTime] = useState(45);
  const [clipTitle, setClipTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [hashtags, setHashtags] = useState("#podcast #viral #growthhacking");

  // AI suggestions list
  const [suggestions, setSuggestions] = useState<AutoClipSuggestion[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [errorSuggestions, setErrorSuggestions] = useState("");

  // Export progress tracker
  const [exportingClipId, setExportingClipId] = useState<string | null>(null);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportStage, setExportStage] = useState("");

  const videoRef = useRef<HTMLVideoElement>(null);
  
  // Calculate active durations & checks
  const clipDuration = Math.abs(endTime - startTime);
  const isTooShort = clipDuration < 15;
  const isTooLong = clipDuration > 60;
  const isTikTokReady = clipDuration >= 15 && clipDuration <= 60;

  useEffect(() => {
    // Synchronize timing slider if needed, avoid exceeding video limits
    if (currentVideo) {
      if (endTime > currentVideo.duration) {
        setEndTime(currentVideo.duration);
      }
    }
  }, [currentVideo]);

  // Handle Play Pause seeker
  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  const setTimeStartActual = () => {
    if (videoRef.current) {
      const rounded = Math.floor(videoRef.current.currentTime);
      setStartTime(rounded);
    }
  };

  const setTimeEndActual = () => {
    if (videoRef.current) {
      const rounded = Math.floor(videoRef.current.currentTime);
      if (rounded > startTime) {
        setEndTime(rounded);
      }
    }
  };

  const handleSeek = (time: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  // Trigger Gemini API based Momentes Forts
  const fetchAISuggestions = async () => {
    if (!currentVideo) return;
    setLoadingSuggestions(true);
    setErrorSuggestions("");
    try {
      const resp = await fetch("/api/clips/auto-suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoId: currentVideo.id })
      });
      const data = await resp.json();
      if (data.success) {
        setSuggestions(data.suggestions);
      } else {
        setErrorSuggestions("Échec du chargement des remarques de l'IA.");
      }
    } catch (err) {
      setErrorSuggestions("Le service de suggestion est déconnecté temporairement.");
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const applyAISuggestion = (sug: AutoClipSuggestion) => {
    setStartTime(sug.startTime);
    setEndTime(sug.endTime);
    setClipTitle(sug.title);
    setCaption(sug.transcript);
    handleSeek(sug.startTime);
  };

  // Submit Draft Clip & Trigger real compilation (progress animation of 4 seconds)
  const handleCreateAndGenerate = async () => {
    if (!clipTitle.trim()) {
      alert("Veuillez saisir un titre pour votre clip.");
      return;
    }

    try {
      // Create Clip Document
      const created = await onCreateClip({
        sourceVideoId: currentVideo.id,
        title: clipTitle,
        startTime,
        endTime,
        format: "TikTok 9:16",
        caption,
        hashtags
      });

      // Clear fields
      setClipTitle("");
      setCaption("");

      // Start simulated export with progress blocks
      setExportingClipId(created.id);
      setExportProgress(10);
      setExportStage("Extraction de l'audio haute qualité...");

      const stages = [
        { progress: 25, label: "Calcul de l'adaptation verticale 9:16..." },
        { progress: 50, label: "Application des filtres de découpage (FFmpeg)..." },
        { progress: 75, label: "Génération de la miniature et normalisation audio..." },
        { progress: 95, label: "Compilation finale et écriture MP4..." },
        { progress: 100, label: "Génération réussie !" }
      ];

      for (let idx = 0; idx < stages.length; idx++) {
        await new Promise(r => setTimeout(r, 800));
        setExportProgress(stages[idx].progress);
        setExportStage(stages[idx].label);
      }

      // Finalize on backend
      await onExportClip(created.id);
      setExportingClipId(null);

    } catch (err) {
      console.error(err);
      setExportingClipId(null);
    }
  };

  const currentVideoClips = clips.filter(c => c.sourceVideoId === currentVideo.id);

  return (
    <div className="space-y-6 text-left">
      {/* Selector of Source Video */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-900 pb-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            Établi de Découpage de Clips
          </h2>
          <p className="text-xs text-zinc-500 mt-1">Créez des bijoux viraux prêts à l'export à partir de vos fichiers sources.</p>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-xs text-zinc-400 font-medium whitespace-nowrap">Source active :</span>
          <select 
            value={currentVideo.id}
            onChange={(e) => setSelectedVideoId(e.target.value)}
            className="bg-zinc-900 text-white rounded-xl border border-zinc-805 text-xs p-2 focus:outline-none focus:border-[#FE2C55] font-semibold"
          >
            {videos.map(v => (
              <option key={v.id} value={v.id}>{v.title}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:cols-3 xl:grid-cols-3 gap-6">
        {/* Left Side: Video Player, Chrono Slider, Trimming Ruler */}
        <div className="xl:col-span-2 space-y-4">
          <div className="aspect-video bg-black rounded-2xl border border-zinc-800 overflow-hidden relative group">
            <video 
              ref={videoRef}
              src={currentVideo.videoUrl} 
              onTimeUpdate={handleTimeUpdate}
              className="w-full h-full object-contain"
            />
            {/* Absolute Play Button hover */}
            <div className="absolute inset-0 bg-black/10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <button 
                onClick={togglePlay}
                className="w-14 h-14 bg-black/60 rounded-full flex items-center justify-center text-white border border-zinc-700/50 hover:scale-105 transition-transform"
              >
                {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-1" />}
              </button>
            </div>
          </div>

          {/* Time timeline controls */}
          <div className="p-4 bg-zinc-900/60 rounded-2xl border border-zinc-805 space-y-4">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-zinc-500">Tête de lecture: <span className="text-[#25F4EE]">{currentTime.toFixed(1)}s</span></span>
              <span className="text-zinc-500">Durée totale: {currentVideo.duration}s</span>
            </div>

            {/* Custom timeline bar seeker */}
            <div className="relative">
              <input 
                type="range"
                min={0}
                max={currentVideo.duration}
                value={currentTime}
                step={0.1}
                onChange={(e) => handleSeek(Number(e.target.value))}
                className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-[#FE2C55]"
              />
              {/* Highlight trimmed zone visual bounds */}
              <div 
                style={{ 
                  left: `${(startTime / currentVideo.duration) * 100}%`,
                  width: `${((endTime - startTime) / currentVideo.duration) * 100}%`
                }}
                className="absolute top-1/2 -translate-y-1/2 h-2 bg-[#FE2C55]/25 border-l-2 border-r-2 border-[#FE2C55] rounded-lg pointer-events-none"
              />
            </div>

            {/* Slicing setting buttons */}
            <div className="flex flex-wrap gap-2 justify-between">
              <div className="flex items-center gap-2">
                <button 
                  onClick={setTimeStartActual}
                  className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-750 text-zinc-300 rounded-lg text-[11px] font-bold border border-zinc-700/60 cursor-pointer"
                >
                  Définir Début ({startTime}s)
                </button>
                <button 
                  onClick={setTimeEndActual}
                  className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-750 text-zinc-300 rounded-lg text-[11px] font-bold border border-zinc-700/60 cursor-pointer"
                >
                  Définir Fin ({endTime}s)
                </button>
              </div>

              {/* Exact time input fields */}
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 bg-zinc-950 px-2 py-1 rounded-lg border border-zinc-805">
                  <span className="text-[10px] uppercase text-zinc-600 font-bold">In:</span>
                  <input 
                    type="number" 
                    value={startTime}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (v >= 0 && v < endTime) setStartTime(v);
                    }}
                    className="w-10 bg-transparent text-white text-xs font-mono font-bold focus:outline-none"
                  />
                  <span className="text-[10px] text-zinc-600">s</span>
                </div>
                <div className="flex items-center gap-1 bg-zinc-950 px-2 py-1 rounded-lg border border-zinc-805">
                  <span className="text-[10px] uppercase text-zinc-600 font-bold">Out:</span>
                  <input 
                    type="number" 
                    value={endTime}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (v > startTime && v <= currentVideo.duration) setEndTime(v);
                    }}
                    className="w-10 bg-transparent text-white text-xs font-mono font-bold focus:outline-none"
                  />
                  <span className="text-[10px] text-zinc-600">s</span>
                </div>
              </div>
            </div>
          </div>

          {/* AI Suggestions Box (moments forts) */}
          <div className="p-5 bg-zinc-900/60 rounded-2xl border border-zinc-805 space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#25F4EE]" />
                  Moments Forts Détectés par l'IA (Gemini)
                </h3>
                <p className="text-[10px] text-zinc-500">Coupez automatiquement les segments de haute intention d'écoute de votre vidéo.</p>
              </div>
              
              <button 
                onClick={fetchAISuggestions}
                disabled={loadingSuggestions}
                className="px-3 py-1.5 text-[10px] font-bold rounded-lg bg-[#25F4EE]/10 hover:bg-[#25F4EE]/20 text-[#25F4EE] border border-[#25F4EE]/20 transition-all cursor-pointer flex items-center gap-1"
              >
                {loadingSuggestions ? (
                  <>
                    <RefreshCw className="w-3 h-3 animate-spin" />
                    Analyse en cours...
                  </>
                ) : (
                  <>
                    <Sliders className="w-3 h-3" />
                    Auto Clip IA
                  </>
                )}
              </button>
            </div>

            {errorSuggestions && <p className="text-xs text-amber-500">{errorSuggestions}</p>}

            {suggestions.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                {suggestions.map((sug, i) => (
                  <div 
                    key={sug.id || i}
                    onClick={() => applyAISuggestion(sug)}
                    className="p-3 bg-zinc-950 hover:bg-zinc-900 border border-zinc-850 hover:border-zinc-700 rounded-xl transition-all cursor-pointer text-left space-y-2 relative group"
                  >
                    <div className="flex justify-between items-start">
                      <span className="text-[10px] bg-red-500/10 text-red-500 border border-red-500/20 px-1.5 py-0.5 rounded-full font-bold flex items-center gap-1 font-mono">
                        <Flame className="w-3 h-3 text-red-500" /> {sug.score}% Score Viral
                      </span>
                      <span className="text-[10px] text-zinc-500 font-mono">
                        {sug.startTime}s - {sug.endTime}s
                      </span>
                    </div>
                    <p className="text-xs font-bold text-white group-hover:text-[#FE2C55] transition-colors truncate">{sug.title}</p>
                    <p className="text-[10px] text-zinc-400 line-clamp-2">{sug.reason}</p>
                    <div className="p-1 px-2 bg-zinc-900 rounded border border-zinc-800 text-[9px] text-zinc-500 font-serif italic truncate">
                      "{sug.transcript}"
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              !loadingSuggestions && (
                <div className="text-center py-6 text-zinc-500 text-xs border border-dashed border-zinc-800 rounded-xl">
                  Démarrez l'intelligence artificielle pour obtenir des propositions avec transcription et score de viralité.
                </div>
              )
            )}
          </div>
        </div>

        {/* Right Side: Metadata / Configuration Drawer */}
        <div className="space-y-4">
          <div className="p-5 bg-zinc-900 rounded-2xl border border-zinc-800 space-y-4">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">Réglage du Clip Court</h3>
            
            {/* Range Duration Checker */}
            <div className="p-3 bg-zinc-950 rounded-xl border border-zinc-850 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] text-zinc-400">Durée du segment selectionné</p>
                <p className="text-lg font-mono font-black text-white">{clipDuration} <span className="text-xs font-medium text-zinc-500">secondes</span></p>
              </div>

              {isTikTokReady ? (
                <span className="text-[10px] font-bold text-[#25F4EE] bg-[#25F4EE]/10 border border-[#25F4EE]/15 px-2.5 py-1 rounded-full flex items-center gap-1 font-mono">
                  <CheckCircle className="w-3.5 h-3.5 text-[#25F4EE]" /> TIKTOK READY
                </span>
              ) : (
                <span className="text-[10px] font-bold text-amber-500 bg-amber-500/10 border border-amber-500/15 px-2.5 py-1 rounded-full flex items-center gap-1 font-mono">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500" /> INADAPTÉ
                </span>
              )}
            </div>

            {/* Warnings context */}
            {(isTooShort || isTooLong) && (
              <div className="p-2.5 rounded-lg bg-amber-500/5 border border-amber-500/10 text-[10px] text-amber-500 flex items-start gap-1.5 leading-relaxed">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>
                  {isTooShort && "L'algorithme TikTok pénalise fortement les vidéos de moins de 15 sec (faible taux d'engagement)."}
                  {isTooLong && "Au-dessus de 60 sec, la complétion du média chute dramatiquement. Conservez un format court."}
                </span>
              </div>
            )}

            {/* Title & Metadata inputs */}
            <div className="space-y-3 pt-2">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Titre Accrocheur *</label>
                <input 
                  value={clipTitle}
                  onChange={(e) => setClipTitle(e.target.value)}
                  placeholder="Ex. La Règle Magique des 3s"
                  className="w-full bg-zinc-950 text-white border border-zinc-805 rounded-xl p-2.5 text-xs focus:outline-none focus:border-[#FE2C55]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Légende Caption TikTok</label>
                <textarea 
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Légende persuasive qui stoppe le scrolling..."
                  className="w-full h-16 bg-zinc-950 text-white border border-zinc-805 rounded-xl p-2.5 text-xs focus:outline-none focus:border-[#FE2C55] resize-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Hashtags recommandés</label>
                <input 
                  value={hashtags}
                  onChange={(e) => setHashtags(e.target.value)}
                  placeholder="#podcast #foryou #growth"
                  className="w-full bg-zinc-950 text-white border border-zinc-805 rounded-xl p-2.5 text-xs focus:outline-none focus:border-[#FE2C55]"
                />
              </div>
            </div>

            {/* Slicing Actions & Spinner exports */}
            <div className="pt-3 border-t border-zinc-850">
              {exportingClipId ? (
                <div className="p-4 bg-zinc-950 rounded-xl border border-zinc-850 text-center space-y-2.5">
                  <div className="flex items-center justify-between text-[10px] text-zinc-400">
                    <span className="font-bold uppercase text-zinc-500">Flux FFmpeg</span>
                    <span className="font-mono text-[#FE2C55]">{exportProgress}%</span>
                  </div>
                  {/* Progress Line */}
                  <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                    <div style={{ width: `${exportProgress}%` }} className="h-full bg-gradient-to-r from-[#FE2C55] to-[#25F4EE] transition-all duration-300" />
                  </div>
                  <p className="text-[10px] text-zinc-400 italic">"{exportStage}"</p>
                </div>
              ) : (
                <button 
                  onClick={handleCreateAndGenerate}
                  className="w-full py-3 flex items-center justify-center gap-2 text-xs font-bold text-black bg-[#25F4EE] hover:bg-[#1fd3cc] shadow-md shadow-[#25F4EE]/10 rounded-xl transition-all cursor-pointer"
                >
                  <Scissors className="w-4 h-4" />
                  Générer le Clip Vertical
                </button>
              )}
            </div>
          </div>

          {/* List of clips created from this video source */}
          <div className="p-4 bg-zinc-900 rounded-2xl border border-zinc-800 space-y-3">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">Clips déjà générés ({currentVideoClips.length})</h3>
            <div className="space-y-2 max-h-48 overflow-y-auto custom-scrollbar">
              {currentVideoClips.map((c) => (
                <div 
                  key={c.id} 
                  className="p-2 bg-zinc-950 rounded-xl border border-zinc-850 flex items-center justify-between gap-1.5 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-10 bg-zinc-900 rounded overflow-hidden relative border border-zinc-800 shrink-0">
                      <img src={c.thumbnail} alt={c.title} className="w-full h-full object-cover" />
                    </div>
                    <div className="truncate">
                      <p className="font-bold text-white truncate max-w-[140px]">{c.title}</p>
                      <p className="text-[9px] text-[#25F4EE] font-mono mt-0.5">{c.duration}s</p>
                    </div>
                  </div>

                  <button 
                    onClick={() => {
                      setSelectedClipId(c.id);
                      setTab("pipeline");
                    }}
                    className="p-1 text-zinc-400 hover:text-white hover:bg-zinc-900 rounded cursor-pointer transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              ))}

              {currentVideoClips.length === 0 && (
                <p className="text-[11px] text-zinc-500 text-center py-4">Aucun clip découpé pour le moment.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
