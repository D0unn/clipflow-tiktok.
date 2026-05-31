import { useState } from "react";
import { Clip, SubtitleStyle, SubtitleItem } from "../types";
import { 
  Check, 
  ChevronLeft, 
  Type, 
  Sparkles, 
  Sliders, 
  Trash2, 
  Plus, 
  Globe, 
  Smile, 
  VolumeX, 
  Laptop 
} from "lucide-react";

interface SubtitlesEditorProps {
  clips: Clip[];
  selectedClipId: string | null;
  onUpdateClip: (clipId: string, updatedFields: Partial<Clip>) => Promise<any>;
  setTab: (tab: string) => void;
}

const DEFAULT_SUBTITLES: SubtitleItem[] = [
  { id: "s1", text: "CECI EST LE MEILLEUR FORMAT", startTime: 1, endTime: 3 },
  { id: "s2", text: "POUR CAPTURER L'ATTENTION DE L'ALGO", startTime: 3, endTime: 6 },
  { id: "s3", text: "SANS JAMAIS SE SOUCIER DU BUDGET !", startTime: 6, endTime: 9 }
];

export default function SubtitlesEditor({ clips, selectedClipId, onUpdateClip, setTab }: SubtitlesEditorProps) {
  const activeClip = clips.find(c => c.id === selectedClipId) || clips[0];

  const [subtitlesStyle, setSubtitlesStyle] = useState<SubtitleStyle>(activeClip?.subtitlesStyle || "Alex Hormozi Style");
  const [subtitles, setSubtitles] = useState<SubtitleItem[]>(activeClip?.subtitles || DEFAULT_SUBTITLES);
  const [newText, setNewText] = useState("");
  const [newStart, setNewStart] = useState("");
  const [newEnd, setNewEnd] = useState("");
  const [saving, setSaving] = useState(false);

  const stylePresets = [
    { id: "Alex Hormozi Style", label: "Alex Hormozi", desc: "Heavy bold yellow & green highlight", color: "text-yellow-400" },
    { id: "TikTok Bold", label: "TikTok Standard", desc: "White regular block rounded background", color: "text-white" },
    { id: "Minimal White", label: "Minimal Blanc", desc: "Simple typographic lower block", color: "text-zinc-200" },
    { id: "Yellow Highlight", label: "Surlignage Jaune", desc: "Black on bright yellow marker outline", color: "text-yellow-300" },
    { id: "Dark Premium", label: "Premium Sombre", desc: "Chic dark gray with neon highlights", color: "text-[#25F4EE]" },
    { id: "Karaoke Word by Word", label: "Karaoké Actif", desc: "Word-by-word rhythm tracker", color: "text-pink-500" }
  ];

  const handleAddSubtitle = () => {
    if (!newText.trim() || !newStart || !newEnd) return;
    const item: SubtitleItem = {
      id: "sub_" + Date.now(),
      text: newText.toUpperCase(),
      startTime: Number(newStart),
      endTime: Number(newEnd)
    };
    setSubtitles([...subtitles, item]);
    setNewText("");
    setNewStart("");
    setNewEnd("");
  };

  const handleDeleteSubtitle = (id: string) => {
    setSubtitles(subtitles.filter(s => s.id !== id));
  };

  const handleSaveSubtitles = async () => {
    if (!activeClip) return;
    setSaving(true);
    try {
      await onUpdateClip(activeClip.id, {
        subtitlesStyle,
        subtitles
      });
      alert("Style de sous-titre et timing sauvegardés !");
      setTab("pipeline");
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  if (!activeClip) {
    return (
      <div className="text-center py-20 text-zinc-500">
        <Laptop className="w-12 h-12 mx-auto text-zinc-750 mb-3" />
        <p className="text-sm">Veuillez d'abord sélectionner un clip.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-left">
      {/* Header and Back navigation */}
      <div className="flex items-center gap-4 border-b border-zinc-900 pb-4">
        <button 
          onClick={() => setTab("pipeline")}
          className="p-2 bg-zinc-90 w-9 h-9 flex items-center justify-center rounded-xl border border-zinc-805 text-zinc-400 hover:text-white transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            Styliste de Sous-titres
          </h2>
          <p className="text-xs text-zinc-500 mt-1">Générez des sous-titres animés uniques, modifiez le phrasé et ajustez le timing précis.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left column: Subtitle style picker (cols-4) */}
        <div className="lg:col-span-4 bg-zinc-900 p-5 rounded-2xl border border-zinc-800 space-y-4">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#FE2C55]" />
            Styles de Rétention
          </h3>

          <div className="space-y-2">
            {stylePresets.map((sp) => (
              <button
                key={sp.id}
                onClick={() => setSubtitlesStyle(sp.id as SubtitleStyle)}
                className={`w-full p-3 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                  subtitlesStyle === sp.id 
                    ? "bg-[#25F4EE]/10 border-[#25F4EE] text-white" 
                    : "bg-zinc-950 border-zinc-850 text-zinc-400 hover:text-white"
                }`}
              >
                <div className="flex justify-between items-center w-full">
                  <span className="text-xs font-bold">{sp.label}</span>
                  {subtitlesStyle === sp.id && <Check className="w-3.5 h-3.5 text-[#25F4EE]" />}
                </div>
                <span className="text-[10px] text-zinc-500 mt-1 leading-snug">{sp.desc}</span>
              </button>
            ))}
          </div>

          <div className="pt-2">
            <div className="p-3 bg-zinc-950 rounded-xl border border-zinc-850 space-y-2 text-center">
              <span className="text-[9px] font-bold text-[#FE2C55] uppercase tracking-wider block">Aperçu Live Style</span>
              {/* Box Preview depending on subtitlesStyle */}
              <div className="min-h-16 flex items-center justify-center border border-zinc-900 bg-black/40 rounded-lg p-2 font-black font-sans uppercase tracking-tight text-[11px] text-center">
                {subtitlesStyle === "Alex Hormozi Style" && (
                  <p className="text-white">DOUBLER <span className="text-yellow-400">L'AUDIENCE</span> AVEC <span className="text-emerald-400">L'IA</span> !</p>
                )}
                {subtitlesStyle === "TikTok Bold" && (
                  <p className="px-1.5 py-0.5 bg-white text-black rounded font-extrabold text-[10px]">Doubler l'audience avec l'IA</p>
                )}
                {subtitlesStyle === "Minimal White" && (
                  <p className="text-zinc-100 tracking-wide font-normal">doubler l'audience avec l'IA</p>
                )}
                {subtitlesStyle === "Yellow Highlight" && (
                  <p className="px-2 py-0.5 bg-yellow-400 text-black border border-black rounded shadow">DOUBLER L'AUDIENCE AVEC L'IA !</p>
                )}
                {subtitlesStyle === "Dark Premium" && (
                  <p className="text-[#25F4EE] border-b-2 border-[#25F4EE] pb-0.5">DOUBLER L'AUDIENCE AVEC L'IA</p>
                )}
                {subtitlesStyle === "Karaoke Word by Word" && (
                  <p className="text-zinc-400"><span className="text-pink-500 font-bold">DOUBLER</span> L'AUDIENCE AVEC L'IA</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right column: Interactive word-by-word timings editor (cols-8) */}
        <div className="lg:col-span-8 p-5 bg-zinc-900 rounded-2xl border border-zinc-800 space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center justify-between">
              Transcription & Timings
              <span className="text-[9px] text-[#25F4EE] bg-[#25F4EE]/10 px-2 py-0.5 rounded font-mono">CODE SRT / MANUAL EDIT</span>
            </h3>

            {/* List scrollbox */}
            <div className="space-y-2 max-h-[280px] overflow-y-auto custom-scrollbar pr-1">
              {subtitles.map((sub, sIdx) => (
                <div key={sub.id} className="p-3 bg-zinc-950 rounded-xl border border-zinc-850 flex items-center justify-between gap-4">
                  <div className="flex-1 flex gap-2 items-center min-w-0">
                    <span className="text-[10px] text-zinc-650 font-bold font-mono w-5">#{sIdx + 1}</span>
                    <input 
                      value={sub.text}
                      onChange={(e) => {
                        const copy = [...subtitles];
                        copy[sIdx].text = e.target.value.toUpperCase();
                        setSubtitles(copy);
                      }}
                      className="bg-transparent font-bold text-white text-xs border-b border-transparent focus:border-[#FE2C55] focus:outline-none flex-1 truncate"
                    />
                  </div>

                  {/* Timing bound edits */}
                  <div className="flex items-center gap-1 bg-zinc-900 p-1 px-2 rounded-lg border border-zinc-800 shrink-0 font-mono text-[10px] text-zinc-400">
                    <span>In:</span>
                    <input 
                      type="number" 
                      value={sub.startTime}
                      step={0.1}
                      onChange={(e) => {
                        const copy = [...subtitles];
                        copy[sIdx].startTime = Number(e.target.value);
                        setSubtitles(copy);
                      }}
                      className="w-8 bg-transparent text-white text-center focus:outline-none focus:text-[#FE2C55]"
                    />
                    <span>s</span>
                    <span className="opacity-30 px-1">|</span>
                    <span>Out:</span>
                    <input 
                      type="number" 
                      value={sub.endTime}
                      step={0.1}
                      onChange={(e) => {
                        const copy = [...subtitles];
                        copy[sIdx].endTime = Number(e.target.value);
                        setSubtitles(copy);
                      }}
                      className="w-8 bg-transparent text-white text-center focus:outline-none focus:text-[#FE2C55]"
                    />
                    <span>s</span>
                  </div>

                  <button 
                    onClick={() => handleDeleteSubtitle(sub.id)}
                    className="p-1.5 hover:bg-zinc-900 text-zinc-500 hover:text-[#FE2C55] rounded-md transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            {/* Inine manual transcription block */}
            <div className="p-3 bg-zinc-950 rounded-xl border border-zinc-850 space-y-3 text-left">
              <span className="text-[10px] font-bold text-zinc-400 block">Saisie rapide d'une phrase</span>
              <div className="flex flex-wrap md:flex-nowrap gap-2">
                <input 
                  value={newText}
                  onChange={(e) => setNewText(e.target.value)}
                  placeholder="SAISIR LA PHRASE EN MAJUSCULES..."
                  className="bg-zinc-900 text-white rounded-lg border border-zinc-800 p-2 text-xs flex-1 focus:outline-none focus:border-[#FE2C55]"
                />
                <input 
                  type="number"
                  placeholder="Début s"
                  value={newStart}
                  onChange={(e) => setNewStart(e.target.value)}
                  className="bg-zinc-900 text-white rounded-lg border border-zinc-800 p-2 text-xs w-20 focus:outline-none focus:border-[#FE2C55]"
                />
                <input 
                  type="number"
                  placeholder="Fin s"
                  value={newEnd}
                  onChange={(e) => setNewEnd(e.target.value)}
                  className="bg-zinc-900 text-white rounded-lg border border-zinc-800 p-2 text-xs w-20 focus:outline-none focus:border-[#FE2C55]"
                />
                <button 
                  onClick={handleAddSubtitle}
                  className="px-3 bg-[#25F4EE] hover:bg-[#1fd3cc] text-black font-bold h-9 rounded-lg text-xs cursor-pointer inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Ajouter
                </button>
              </div>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              onClick={handleSaveSubtitles}
              disabled={saving}
              className="py-3 px-8 text-xs font-bold bg-[#FE2C55] hover:bg-[#e02447] text-white shadow-md shadow-[#FE2C55]/20 rounded-xl cursor-pointer"
            >
              {saving ? "Sauvegarde en cours..." : "Sauvegarder les Sous-titres"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
