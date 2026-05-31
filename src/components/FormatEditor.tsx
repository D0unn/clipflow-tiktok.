import { useState } from "react";
import { Clip, ClipFormat } from "../types";
import { 
  Check, 
  Settings, 
  Smartphone, 
  Grid, 
  Plus, 
  Image, 
  Type, 
  Sparkles, 
  Paintbrush, 
  Sliders,
  ChevronLeft,
  Calendar
} from "lucide-react";

interface FormatEditorProps {
  clips: Clip[];
  selectedClipId: string | null;
  onUpdateClip: (clipId: string, updatedFields: Partial<Clip>) => Promise<any>;
  setTab: (tab: string) => void;
}

export default function FormatEditor({ clips, selectedClipId, onUpdateClip, setTab }: FormatEditorProps) {
  const activeClip = clips.find(c => c.id === selectedClipId) || clips[0];

  const [preset, setPreset] = useState(activeClip?.preset || "Podcast Clip");
  const [cropMode, setCropMode] = useState(activeClip?.cropMode || "background-blur");
  const [textTop, setTextTop] = useState(activeClip?.textTop || "CONSEILS PODCAST");
  const [fontTitle, setFontTitle] = useState(activeClip?.fontTitle || "Inter");
  const [fontColor, setFontColor] = useState(activeClip?.fontColor || "#FFFFFF");
  const [textPosition, setTextPosition] = useState(activeClip?.textPosition || "top");
  const [watermark, setWatermark] = useState(activeClip?.watermark || "CLIPFLOW");
  const [progressBar, setProgressBar] = useState(activeClip?.progressBar !== false);
  const [submitting, setSubmitting] = useState(false);

  // Pre-configured style presets
  const selectPreset = (pName: string) => {
    setPreset(pName);
    switch (pName) {
      case "Podcast Clip":
        setCropMode("background-blur");
        setFontTitle("Inter");
        setFontColor("#FFFFFF");
        setTextPosition("top");
        break;
      case "Gaming Clip":
        setCropMode("crop-center");
        setFontTitle("Impact");
        setFontColor("#25F4EE");
        setTextPosition("bottom");
        break;
      case "Motivation Clip":
        setCropMode("background-blur");
        setFontTitle("Arial");
        setFontColor("#FDBA74");
        setTextPosition("middle");
        break;
      case "Dark Aesthetic Clip":
        setCropMode("background-blur");
        setFontTitle("Georgia");
        setFontColor("#E4E4E7");
        setTextPosition("top");
        break;
    }
  };

  const handleSave = async () => {
    if (!activeClip) return;
    setSubmitting(true);
    try {
      await onUpdateClip(activeClip.id, {
        preset,
        cropMode,
        textTop,
        fontColor,
        textPosition,
        watermark,
        progressBar
      });
      alert("Format sauvegardé avec succès ! Appliqué à toutes les versions du clip.");
      setTab("pipeline");
    } catch (e) {
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  };

  if (!activeClip) {
    return (
      <div className="text-center py-20 text-zinc-500">
        <Smartphone className="w-12 h-12 mx-auto text-zinc-750 mb-3" />
        <p className="text-sm">Veuillez sélectionner un clip à formater depuis le Kanban ou la Vidéothèque.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-left">
      {/* Visual Navigation header */}
      <div className="flex items-center gap-4 border-b border-zinc-900 pb-4">
        <button 
          onClick={() => setTab("pipeline")}
          className="p-2 bg-zinc-90 w-9 h-9 flex items-center justify-center rounded-xl border border-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            Mise au Format TikTok Vertical
          </h2>
          <p className="text-xs text-zinc-500 mt-1">Configurez le crop, le flou d'arrière-plan, les en-têtes et les watermarks de votre clip.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Grid: Smartphone mockup live render (cols-5) */}
        <div className="lg:col-span-4 flex justify-center">
          <div className="w-[280px] h-[500px] bg-black rounded-[40px] border-[10px] border-zinc-900 shadow-2xl relative overflow-hidden flex flex-col justify-between">
            {/* Camera sensor notch */}
            <div className="absolute top-2 left-1/2 -translate-x-1/2 w-24 h-5 bg-black rounded-full z-50 flex items-center justify-center">
              <span className="w-2.5 h-2.5 rounded-full bg-zinc-800" />
            </div>

            {/* Simulated Live Frame Background Video/Canvas rendering */}
            <div className="absolute inset-0 z-0 flex items-center justify-center bg-zinc-950 overflow-hidden">
              {cropMode === "background-blur" ? (
                // Double layout blur
                <div className="w-full h-full relative">
                  {/* Blurry Background layer */}
                  <img src={activeClip.thumbnail} className="absolute inset-0 w-full h-full object-cover blur-2xl scale-125 opacity-40" />
                  {/* Aspect center frame */}
                  <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 aspect-video bg-black flex items-center justify-center overflow-hidden border-y border-zinc-800/30">
                    <img src={activeClip.thumbnail} className="w-full h-full object-cover" />
                  </div>
                </div>
              ) : cropMode === "crop-center" ? (
                // Full screen cover
                <img src={activeClip.thumbnail} className="w-full h-full object-cover scale-110" />
              ) : (
                // Fit original borders
                <img src={activeClip.thumbnail} className="w-full h-auto object-contain max-h-[85%]" />
              )}
            </div>

            {/* Front Overlays (Text overlay positions) */}
            <div className="absolute inset-x-3 inset-y-8 z-10 flex flex-col justify-between pointer-events-none select-none">
              {/* Header Title Overlay */}
              {textPosition === "top" && textTop && (
                <div className="w-full p-2.5 bg-zinc-950/80 rounded-xl border border-zinc-800/20 shadow-lg text-center backdrop-blur-sm self-start">
                  <span style={{ color: fontColor }} className="text-[11px] font-black uppercase tracking-wider block">
                    {textTop}
                  </span>
                </div>
              )}

              {/* Subtitles Placeholder (Middle / Center placement option) */}
              <div className="flex-1 flex items-center justify-center">
                {textPosition === "middle" && textTop && (
                  <div className="px-3 py-1.5 bg-black/90 text-[10px] font-bold uppercase rounded-lg border border-zinc-800 text-center">
                    <span style={{ color: fontColor }}>{textTop}</span>
                  </div>
                )}
              </div>

              {/* Subtitles styling preview (Alex Hormozi Yellow look) */}
              <div className="w-full space-y-3 self-end">
                <div className="flex flex-col items-center gap-1.5">
                  <span className="bg-black/85 text-[11px] font-black px-2 py-1 text-white uppercase rounded border border-zinc-800/30">
                    C'EST LA <span className="text-yellow-400">RÈGLE</span> ABSOLUE !
                  </span>
                </div>

                {textPosition === "bottom" && textTop && (
                  <div className="w-full p-2 bg-zinc-950/85 rounded-xl border border-zinc-800/20 text-center">
                    <span style={{ color: fontColor }} className="text-[10px] uppercase font-bold block">
                      {textTop}
                    </span>
                  </div>
                )}

                {/* Progress bar overlay indicator */}
                {progressBar && (
                  <div className="w-full h-1 bg-zinc-850 rounded-full overflow-hidden">
                    <div className="h-full w-2/3 bg-gradient-to-r from-[#FE2C55] to-[#25F4EE]" />
                  </div>
                )}
              </div>
            </div>

            {/* Right overlay utility buttons representing actual TikTok layout */}
            <div className="absolute right-2.5 bottom-20 z-20 flex flex-col items-center gap-3.5 pointer-events-none text-white opacity-90 scale-90">
              <div className="flex flex-col items-center">
                <div className="w-8 h-8 rounded-full bg-zinc-800/80 border border-white/20 flex items-center justify-center text-[10px] font-black">@</div>
              </div>
              <div className="flex flex-col items-center gap-0.5"><span className="text-[8px] font-bold font-mono">1.2M</span></div>
              <div className="flex flex-col items-center gap-0.5"><span className="text-[8px] font-bold font-mono">124k</span></div>
              <div className="flex flex-col items-center gap-0.5"><span className="text-[8px] font-bold font-mono">82k</span></div>
            </div>

            {/* Bottom active caption simulated */}
            <div className="absolute bottom-4 left-3 right-12 z-20 pointer-events-none scale-90 origin-bottom-left">
              <p className="text-[9px] font-bold text-white">@{watermark || "user"}</p>
              <p className="text-[9px] text-zinc-300 mt-0.5">La vérité choc démasquée... {activeClip.hashtags.split(" ").slice(0, 3).join(" ")}</p>
            </div>
          </div>
        </div>

        {/* Right Grid: Configuration Panel settings (cols-8) */}
        <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Preset Styles */}
          <div className="p-5 bg-zinc-900 rounded-2xl border border-zinc-800 space-y-3.5">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#25F4EE]" />
              Presets de Style
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                "Podcast Clip",
                "Gaming Clip",
                "Motivation Clip",
                "Dark Aesthetic Clip"
              ].map((pName) => (
                <button
                  key={pName}
                  type="button"
                  onClick={() => selectPreset(pName)}
                  className={`p-3 text-xs font-semibold rounded-xl text-left border flex flex-col justify-between transition-all cursor-pointer ${
                    preset === pName 
                      ? "bg-[#FE2C55]/10 border-[#FE2C55] text-white" 
                      : "bg-zinc-950 border-zinc-850 text-zinc-400 hover:text-white"
                  }`}
                >
                  {pName}
                  <span className="text-[9px] text-zinc-500 font-normal mt-1">
                    {pName === "Podcast Clip" && "Background-blur, Inter typography"}
                    {pName === "Gaming Clip" && "Center crop, neon cyan title, heavy impact typography"}
                    {pName === "Motivation Clip" && "Slow crop, clean warm center positions"}
                    {pName === "Dark Aesthetic Clip" && "Minimalist grayish tone, stylish serif"}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Sizing & Crop Options */}
          <div className="p-5 bg-zinc-900 rounded-2xl border border-zinc-800 space-y-3.5 text-left">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <Grid className="w-4 h-4 text-[#FE2C55]" />
              Ajustement du Format
            </h3>
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-zinc-500">Mode de cropping d'image</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "background-blur", label: "Flou Fond" },
                    { id: "crop-center", label: "Crop Center" },
                    { id: "fit-borders", label: "Fit original" }
                  ].map((cm) => (
                    <button
                      key={cm.id}
                      type="button"
                      onClick={() => setCropMode(cm.id)}
                      className={`py-2 px-1 text-center font-bold text-xs rounded-lg transition-colors cursor-pointer ${
                        cropMode === cm.id 
                          ? "bg-zinc-800 text-white border border-zinc-700" 
                          : "bg-zinc-950 text-zinc-400 border border-zinc-850 hover:text-white"
                      }`}
                    >
                      {cm.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Progress bar toggle */}
              <div className="flex items-center justify-between p-2 bg-zinc-950 rounded-xl border border-zinc-850">
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-white">Barre de Progression</p>
                  <p className="text-[10px] text-zinc-500">Ajoute un marqueur de complétion visuel en bas</p>
                </div>
                <input 
                  type="checkbox" 
                  checked={progressBar}
                  onChange={(e) => setProgressBar(e.target.checked)}
                  className="w-4 h-4 accent-[#FE2C55]"
                />
              </div>
            </div>
          </div>

          {/* Visual Title Configuration Overlay */}
          <div className="p-5 bg-zinc-900 rounded-2xl border border-zinc-800 space-y-4 text-left md:col-span-2">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <Type className="w-4 h-4 text-[#25F4EE]" />
              Superposition textuelle & Watermark
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-zinc-500">Texte de l'En-tête</label>
                <input 
                  value={textTop}
                  onChange={(e) => setTextTop(e.target.value)}
                  placeholder="EX. CONSEIL STORYTELLING"
                  className="w-full bg-zinc-950 text-white border border-zinc-805 rounded-lg p-2 text-xs focus:outline-none focus:border-[#FE2C55]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-zinc-500">Police & Couleur</label>
                <input 
                  type="color" 
                  value={fontColor}
                  onChange={(e) => setFontColor(e.target.value)}
                  className="w-full h-8 bg-zinc-950 rounded-lg p-1 border border-zinc-850 cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-zinc-500">Placement</label>
                <div className="grid grid-cols-3 bg-zinc-950 rounded-lg p-1 border border-zinc-850">
                  {["top", "middle", "bottom"].map((posStr) => (
                    <button
                      key={posStr}
                      type="button"
                      onClick={() => setTextPosition(posStr as any)}
                      className={`text-[10px] py-1 select-none font-bold uppercase rounded transition-colors ${
                        textPosition === posStr ? 'bg-zinc-800 text-[#FE2C55]' : 'text-zinc-500'
                      }`}
                    >
                      {posStr === 'top' ? 'Haut' : posStr === 'middle' ? 'Milieu' : 'Bas'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-zinc-500">Watermark / Tag de Marque</label>
                <input 
                  value={watermark}
                  onChange={(e) => setWatermark(e.target.value)}
                  placeholder="CLIPFLOW"
                  className="w-full bg-zinc-950 text-white border border-zinc-805 rounded-lg p-2 text-xs focus:outline-none focus:border-[#FE2C55]"
                />
              </div>

              <div className="col-span-2 flex items-end">
                <button 
                  onClick={handleSave}
                  disabled={submitting}
                  className="w-full py-2.5 bg-gradient-to-r from-[#FE2C55] to-[#f42555] text-white hover:opacity-95 shadow-md shadow-[#FE2C55]/20 text-xs font-bold rounded-xl cursor-pointer"
                >
                  {submitting ? "Mise à jour du style..." : "Sauvegarder et Re-compiler le format"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
