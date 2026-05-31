import React, { useState } from "react";
import { Clip, TikTokAccount, ScheduledPost } from "../types";
import { 
  Clock, 
  Sparkles, 
  Smile, 
  Plus, 
  BookOpen, 
  AlertCircle, 
  Calendar, 
  Trash2, 
  Layers, 
  Users, 
  Globe, 
  VolumeX, 
  CheckCircle,
  Copy
} from "lucide-react";

interface SchedulerProps {
  clips: Clip[];
  accounts: TikTokAccount[];
  scheduler: ScheduledPost[];
  onSchedulePost: (postData: any) => Promise<any>;
  setTab: (tab: string) => void;
  selectedClipId: string | null;
  setSelectedClipId: (id: string | null) => void;
}

export default function Scheduler({ 
  clips, 
  accounts, 
  scheduler, 
  onSchedulePost, 
  setTab,
  selectedClipId,
  setSelectedClipId
}: SchedulerProps) {

  // Active clip state
  const activeClip = clips.find(c => c.id === selectedClipId) || clips.filter(c => c.status === "READY")[0];

  const [selectedAccountIds, setSelectedAccountIds] = useState<string[]>([]);
  const [caption, setCaption] = useState("");
  const [hashtags, setHashtags] = useState("");
  const [scheduledDate, setScheduledDate] = useState("2026-05-27");
  const [scheduledTIme, setScheduledTime] = useState("18:30");
  const [timezone, setTimezone] = useState("Europe/Paris");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Sync state with active clip automatically when changing selection
  React.useEffect(() => {
    if (activeClip) {
      setCaption(activeClip.caption || "");
      setHashtags(activeClip.hashtags || "");
    }
  }, [activeClip]);

  // AI Assistant states
  const [niche, setNiche] = useState("Podcasts & Tech");
  const [tone, setTone] = useState("viral");
  const [goal, setGoal] = useState("Engagement et partages");
  const [loadingAI, setLoadingAI] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<{
    hook: string;
    caption: string;
    hashtags: string;
    callToAction: string;
  } | null>(null);

  const toggleAccount = (accId: string) => {
    if (selectedAccountIds.includes(accId)) {
      setSelectedAccountIds(selectedAccountIds.filter(id => id !== accId));
    } else {
      setSelectedAccountIds([...selectedAccountIds, accId]);
    }
  };

  // Rewrite caption with Gemini API
  const handleGenerateAICaption = async () => {
    if (!activeClip) return;
    setLoadingAI(true);
    setAiSuggestions(null);
    try {
      const p = await fetch("/api/clips/generate-caption", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: activeClip.title,
          niche,
          tone,
          goal,
          type: activeClip.preset || "Podcast"
        })
      });
      const data = await p.json();
      if (data.success) {
        setAiSuggestions({
          hook: data.hook || "",
          caption: data.caption || "",
          hashtags: data.hashtags || "",
          callToAction: data.callToAction || ""
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingAI(false);
    }
  };

  const applyAICaption = () => {
    if (!aiSuggestions) return;
    const bodyText = `${aiSuggestions.hook}\n\n${aiSuggestions.caption}\n\n${aiSuggestions.callToAction}`;
    setCaption(bodyText);
    setHashtags(aiSuggestions.hashtags);
  };

  const handlePublishNow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClip) return;
    if (selectedAccountIds.length === 0) {
      alert("Veuillez sélectionner au moins un compte TikTok.");
      return;
    }

    setSubmitting(true);
    try {
      let registeredCount = 0;
      let conflictWarning = false;

      // Program same clip across selected accounts
      for (const accId of selectedAccountIds) {
        const mergedScheduledTime = `${scheduledDate}T${scheduledTIme}:00`;
        const resp = await onSchedulePost({
          clipId: activeClip.id,
          tiktokAccountId: accId,
          caption,
          hashtags,
          scheduledAt: mergedScheduledTime,
          timezone,
          notes
        });

        if (resp && resp.conflict) {
          conflictWarning = true;
        }
        registeredCount++;
      }

      alert(`Succès ! Le clip a été planifié sur ${registeredCount} comptes TikTok parfaits.`);
      setTab("calendar");
    } catch (err) {
      console.error("Scheduler planning error:", err);
    } finally {
      setSubmitting(false);
    }
  };

  if (!activeClip) {
    return (
      <div className="text-center py-24 text-zinc-500">
        <Clock className="w-12 h-12 mx-auto text-zinc-750 mb-3" />
        <p className="text-sm">Aucun clip à planifier. Découpez d'abord une vidéo longue et exportez-la.</p>
        <button 
          onClick={() => setTab("video-library")}
          className="mt-4 px-4 py-2 text-xs font-bold text-white bg-[#FE2C55] rounded-xl cursor-pointer"
        >
          Aller à la Vidéothèque
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-left">
      {/* Selector and header block */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-900 pb-5">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            Planificateur & Multi-comptes
          </h2>
          <p className="text-xs text-zinc-500 mt-1">Sélectionnez vos profils de marque, ajustez les fuseaux horaires et programmez vos posts.</p>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-xs text-zinc-400 font-medium whitespace-nowrap">Clip selectionné:</span>
          <select 
            value={activeClip.id}
            onChange={(e) => setSelectedClipId(e.target.value)}
            className="bg-zinc-900 text-white rounded-xl border border-zinc-805 text-xs p-2 focus:outline-none focus:border-[#FE2C55] font-semibold"
          >
            {clips.map(c => (
              <option key={c.id} value={c.id}>{c.title} ({c.duration}s) [{c.status}]</option>
            ))}
          </select>
        </div>
      </div>

      <form onSubmit={handlePublishNow} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left column: Accounts picker, Scheduling times, Options (cols-7) */}
        <div className="lg:col-span-7 space-y-5">
          {/* Pick accounts */}
          <div className="p-5 bg-zinc-900/60 rounded-2xl border border-zinc-805 space-y-3.5">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#25F4EE]" />
              1. Sélectionner les comptes TikTok
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {accounts.map((acc) => {
                const isSelected = selectedAccountIds.includes(acc.id);
                return (
                  <div 
                    key={acc.id}
                    onClick={() => toggleAccount(acc.id)}
                    className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                      isSelected 
                        ? "bg-[#FE2C55]/10 border-[#FE2C55]" 
                        : "bg-zinc-950 border-zinc-850 hover:bg-zinc-900"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative shrink-0">
                        <img src={acc.avatar} alt={acc.name} className="w-8 h-8 rounded-full object-cover" />
                        <span className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border border-black ${acc.apiConnected ? 'bg-[#25F4EE]' : 'bg-amber-500'}`} />
                      </div>
                      <div className="truncate">
                        <p className="text-xs font-bold text-white truncate">@{acc.username}</p>
                        <p className="text-[10px] text-zinc-500 truncate">{acc.niche} • {acc.bestPostTime}</p>
                      </div>
                    </div>

                    <div className="shrink-0 pl-1.5">
                      <div className={`w-4 h-4 rounded-md border flex items-center justify-center transition-colors ${
                        isSelected ? "bg-[#FE2C55] border-[#FE2C55]" : "border-zinc-700 bg-transparent"
                      }`}>
                        {isSelected && <span className="text-black text-[9px] font-black">✔</span>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Sched dates */}
          <div className="p-5 bg-zinc-900/60 rounded-2xl border border-zinc-805 space-y-4">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#FE2C55]" />
              2. Date et Heure de Diffusion
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-zinc-500">Date Prévue</label>
                <input 
                  type="date" 
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full bg-zinc-950 text-white rounded-lg border border-zinc-855 p-2.5 text-xs focus:outline-none focus:border-[#FE2C55]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-zinc-500">Horaire</label>
                <input 
                  type="time" 
                  value={scheduledTIme}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  className="w-full bg-zinc-950 text-white rounded-lg border border-zinc-855 p-2.5 text-xs focus:outline-none focus:border-[#FE2C55]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-zinc-500">Fuseau Horaire</label>
                <select 
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full bg-zinc-950 text-white rounded-lg border border-zinc-855 p-2.5 text-xs focus:outline-none"
                >
                  <option value="Europe/Paris">Europe/Paris (UTC+2)</option>
                  <option value="Europe/London">Europe/London (UTC+1)</option>
                  <option value="America/New_York">America/New_York (EST)</option>
                  <option value="America/Los_Angeles">America/Los_Angeles (PST)</option>
                </select>
              </div>
            </div>

            <div className="space-y-1 pt-1">
              <label className="text-[10px] uppercase font-bold text-zinc-500">Notes Internes / Tâches</label>
              <input 
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ex. Collaborateur Jean à notifier ou rappel spécial..."
                className="w-full bg-zinc-950 text-white rounded-lg border border-zinc-855 p-2.5 text-xs focus:outline-none focus:border-[#FE2C55]"
              />
            </div>
          </div>

          {/* Post and copy previews */}
          <div className="p-5 bg-zinc-900/60 rounded-2xl border border-zinc-850/60 space-y-4">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">3. Légende et Description du Média</h3>
            
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-zinc-500">Texte principal de la caption</label>
                <textarea 
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  className="w-full h-24 bg-zinc-950 text-zinc-200 rounded-xl border border-zinc-805 p-3 text-xs focus:outline-none focus:border-[#FE2C55] resize-none leading-relaxed"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-zinc-500">Hashtags TikTok (séparés par un espace)</label>
                <input 
                  value={hashtags}
                  onChange={(e) => setHashtags(e.target.value)}
                  className="w-full bg-zinc-950 text-[#25F4EE] rounded-lg border border-zinc-805 p-2.5 text-xs focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-2">
              <button 
                type="submit"
                disabled={submitting}
                className="w-full py-3 bg-gradient-to-r from-[#FE2C55] to-[#f42555] text-white hover:opacity-95 font-bold text-sm rounded-xl cursor-pointer shadow-md shadow-[#FE2C55]/25"
              >
                {submitting ? "Programmation active..." : "Confirmer la planification du post"}
              </button>
            </div>
          </div>
        </div>

        {/* Right column: Gemini Caption writer (cols-5) */}
        <div className="lg:col-span-5 bg-zinc-900 p-5 rounded-2xl border border-zinc-800 space-y-4">
          <div className="space-y-0.5 text-left border-b border-zinc-850 pb-3">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#25F4EE] animate-bounce" />
              Rédacteur de Captions IA
            </h3>
            <p className="text-[10px] text-zinc-500">Générez des accroches émotionnelles choc, des CTAs et des mots clés.</p>
          </div>

          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-[10px] uppercase font-bold text-zinc-500">Niche Thématique</label>
              <input 
                value={niche}
                onChange={(e) => setNiche(e.target.value)}
                placeholder="Ex. Podcasts & Business, Gaming"
                className="w-full bg-zinc-950 text-white rounded-lg border border-zinc-850 p-2 text-xs focus:outline-none focus:border-[#FE2C55]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-zinc-500">Ton Global</label>
                <select 
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className="w-full bg-zinc-950 text-white rounded-lg border border-zinc-851 p-2 text-xs focus:outline-none"
                >
                  <option value="viral">Viral / Choc</option>
                  <option value="drôle">Humoristique</option>
                  <option value="sérieux">Analytique / Sérieux</option>
                  <option value="éducatif">Tutoriel / Éducatif</option>
                  <option value="motivation">Mindset / Motivation</option>
                  <option value="storytelling">Storytelling Intime</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-zinc-500">Objectif</label>
                <select 
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  className="w-full bg-zinc-950 text-white rounded-lg border border-zinc-851 p-2 text-xs focus:outline-none"
                >
                  <option value="Engagement et partages">Engagement / Partages</option>
                  <option value="Clics sur le lien">Clics profil link</option>
                  <option value="Réponses en commentaire">Stimuler les commentaires</option>
                  <option value="Visionnage complet">Rétention maximum</option>
                </select>
              </div>
            </div>

            <button 
              type="button"
              onClick={handleGenerateAICaption}
              disabled={loadingAI}
              className="w-full py-2 bg-[#25F4EE]/10 border border-[#25F4EE]/30 text-[#25F4EE] text-xs font-bold rounded-xl hover:bg-[#25F4EE]/20 transition-all cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 animate-pulse" />
              {loadingAI ? "Génération par Gemini..." : "Rédiger une légende IA"}
            </button>
          </div>

          {/* Suggested output overlay */}
          {aiSuggestions && (
            <div className="p-4 bg-zinc-950 border border-zinc-850 rounded-xl space-y-3.5 text-left transform transition-all duration-300">
              <div className="flex justify-between items-center bg-zinc-900/60 p-2 rounded-lg">
                <span className="text-[10px] font-black uppercase text-[#25F4EE] tracking-widest font-mono">Légenge Générée</span>
                <button 
                  type="button"
                  onClick={applyAICaption}
                  className="px-2 py-1 text-[9px] font-bold uppercase rounded bg-[#FE2C55]/10 text-[#FE2C55] border border-[#FE2C55]/20 hover:bg-[#FE2C55]/20 cursor-pointer flex items-center gap-1"
                >
                  <CheckCircle className="w-3 h-3" /> Appliquer
                </button>
              </div>

              <div className="space-y-2.5 text-xs">
                <div>
                  <p className="text-[10px] uppercase font-black text-zinc-650">Accroche (Hook)</p>
                  <p className="font-bold text-white mt-0.5 border-l-2 border-[#FE2C55] pl-2">{aiSuggestions.hook}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-black text-zinc-650">Corps de Texte</p>
                  <p className="text-zinc-300 mt-0.5 leading-relaxed bg-zinc-900/40 p-2 rounded">{aiSuggestions.caption}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-black text-zinc-650">Appel à l'action (CTA)</p>
                  <p className="text-[#25F4EE] font-medium mt-0.5">{aiSuggestions.callToAction}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-black text-zinc-650">Hashtags recommandés</p>
                  <p className="text-zinc-400 font-mono text-[11px] mt-0.5">{aiSuggestions.hashtags}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
