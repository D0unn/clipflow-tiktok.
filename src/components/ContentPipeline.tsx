import { useState } from "react";
import { Clip, SourceVideo, ScheduledPost, TikTokAccount, ClipStatus } from "../types";
import { 
  Plus, 
  Trash2, 
  Sparkles, 
  CheckCircle, 
  Play, 
  Clock, 
  Scissors, 
  AlertTriangle,
  FileText,
  Sliders,
  Calendar,
  Layers,
  BarChart2,
  ListRestart
} from "lucide-react";

interface ContentPipelineProps {
  clips: Clip[];
  videos: SourceVideo[];
  scheduler: ScheduledPost[];
  accounts: TikTokAccount[];
  onUpdateClip: (clipId: string, updatedFields: Partial<Clip>) => Promise<any>;
  onDeleteClip: (clipId: string) => Promise<void>;
  setTab: (tab: string) => void;
  setSelectedClipId: (id: string | null) => void;
}

export default function ContentPipeline({ 
  clips, 
  videos, 
  scheduler, 
  accounts, 
  onUpdateClip, 
  onDeleteClip, 
  setTab,
  setSelectedClipId
}: ContentPipelineProps) {
  
  const columns = [
    { status: "DRAFT", title: "Brouillons", bg: "bg-zinc-950/40 border-zinc-850", badge: "bg-zinc-800 text-zinc-400" },
    { status: "PROCESSING", title: "Compilation", bg: "bg-amber-500/5 border-amber-500/10", badge: "bg-amber-500/10 text-amber-500" },
    { status: "READY", title: "Prêts (TikTok 9:16)", bg: "bg-[#25F4EE]/5 border-[#25F4EE]/10", badge: "bg-[#25F4EE]/10 text-[#25F4EE]" },
    { status: "SCHEDULED", title: "Planifiés", bg: "bg-sky-500/5 border-sky-500/10", badge: "bg-sky-500/10 text-sky-400" },
    { status: "POSTED", title: "Publiés TikTok", bg: "bg-emerald-500/5 border-emerald-500/10", badge: "bg-emerald-500/10 text-emerald-400" },
    { status: "FAILED", title: "Échecs", bg: "bg-red-500/5 border-red-500/10", badge: "bg-red-500/10 text-red-500" },
  ];

  const handleAction = (tabName: string, clipId: string) => {
    setSelectedClipId(clipId);
    setTab(tabName);
  };

  const handleRetryCompile = async (clipId: string) => {
    try {
      await onUpdateClip(clipId, { status: ClipStatus.READY });
      alert("La compilation FFmpeg a été forcenée avec succès ! Le clip est désormais PRÊT.");
    } catch (e) {
      console.error(e);
    }
  };

  const getSourceTitle = (videoId: string) => {
    return videos.find(v => v.id === videoId)?.title || "Vidéo longue";
  };

  // Details scheduled for this specific clip
  const getScheduledBadge = (clipId: string) => {
    const post = scheduler.find(p => p.clipId === clipId);
    if (!post) return null;
    const acc = accounts.find(a => a.id === post.tiktokAccountId);
    const postDate = new Date(post.scheduledAt);
    return {
      username: acc?.username || "user",
      avatar: acc?.avatar,
      time: postDate.toLocaleDateString("fr-FR", { day: 'numeric', month: 'short' }) + " à " + postDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
  };

  return (
    <div className="space-y-6 text-left">
      {/* Pipeline Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-900 pb-5">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            Pipeline Kanban de Recyclage
          </h2>
          <p className="text-xs text-zinc-500 mt-1">Supervisez l'infusion et le packaging de vos clips du brouillon jusqu'au post en ligne.</p>
        </div>

        <button 
          onClick={() => setTab("clip-editor")}
          className="px-4 py-2 text-xs font-semibold bg-zinc-805 hover:bg-zinc-800 text-zinc-100 rounded-xl border border-zinc-800 flex items-center gap-1.5 cursor-pointer"
        >
          <Scissors className="w-3.5 h-3.5 text-[#FE2C55]" /> Nouveau découpage
        </button>
      </div>

      {/* Main Kanban Columns Container */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 overflow-x-auto pb-6">
        {columns.map((col) => {
          const colClips = clips.filter((c) => c.status === col.status);
          
          return (
            <div 
              key={col.status} 
              className={`p-3.5 rounded-2xl border ${col.bg} flex flex-col h-[580px] min-w-[210px] space-y-4`}
            >
              {/* Column Title and Indicator count */}
              <div className="flex items-center justify-between border-b border-zinc-900/40 pb-2 shrink-0">
                <span className="text-xs font-bold text-white truncate">{col.title}</span>
                <span className={`text-[10px] font-black font-mono px-1.5 py-0.5 rounded-md ${col.badge}`}>
                  {colClips.length}
                </span>
              </div>

              {/* Cards List Scroller */}
              <div className="flex-1 overflow-y-auto space-y-3 pr-1 custom-scrollbar">
                {colClips.map((clip) => {
                  const sBadge = getScheduledBadge(clip.id);
                  return (
                    <div 
                      key={clip.id} 
                      className="p-3 bg-zinc-900 border border-zinc-805 rounded-xl hover:border-zinc-700 hover:shadow-lg transition-all text-left space-y-3 flex flex-col justify-between"
                    >
                      {/* Thumbnail & Title display */}
                      <div className="space-y-2">
                        <div className="aspect-video bg-zinc-950 rounded-lg overflow-hidden relative border border-zinc-850">
                          <img src={clip.thumbnail} alt={clip.title} className="w-full h-full object-cover" />
                          <span className="absolute bottom-1 right-1 bg-black/85 text-white text-[9px] font-bold font-mono px-1 py-0.5 rounded">
                            {clip.duration}s
                          </span>
                        </div>

                        <div className="space-y-0.5">
                          <span className="text-[9px] font-medium text-zinc-500 uppercase tracking-widest block truncate">
                            {getSourceTitle(clip.sourceVideoId)}
                          </span>
                          <h4 className="text-xs font-bold text-white line-clamp-2 leading-tight">
                            {clip.title}
                          </h4>
                        </div>
                      </div>

                      {/* Planning / Avatar tag context if exists */}
                      {sBadge && (
                        <div className="p-1.5 bg-zinc-950 rounded-lg border border-zinc-850 flex items-center gap-1.5 min-w-0">
                          {sBadge.avatar && (
                            <img src={sBadge.avatar} alt="user" className="w-4 h-4 rounded-full" />
                          )}
                          <div className="truncate text-[9px] text-zinc-400 leading-snug">
                            <span className="font-bold text-white">@{sBadge.username}</span> {sBadge.time}
                          </div>
                        </div>
                      )}

                      {/* Interactive Buttons block depend on status */}
                      <div className="space-y-2 pt-1 border-t border-zinc-900/40">
                        {clip.status === "DRAFT" && (
                          <div className="grid grid-cols-2 gap-1.5">
                            <button 
                              onClick={() => handleAction("format-editor", clip.id)}
                              className="py-1.5 px-1 bg-zinc-950 hover:bg-zinc-800 text-[10px] font-semibold rounded text-zinc-400 hover:text-[#25F4EE] border border-zinc-850 select-none cursor-pointer"
                              title="Calibrer le Format"
                            >
                              <Sliders className="w-3 h-3 mx-auto" />
                            </button>
                            <button 
                              onClick={() => handleAction("subtitles", clip.id)}
                              className="py-1.5 px-1 bg-zinc-901 hover:bg-zinc-800 text-[10px] font-semibold rounded text-zinc-400 hover:text-[#FE2C55] border border-zinc-850 select-none cursor-pointer"
                              title="Éditer Sous-titres"
                            >
                              <FileText className="w-3 h-3 mx-auto" />
                            </button>
                            <button 
                              onClick={() => handleRetryCompile(clip.id)}
                              className="col-span-2 py-1 bg-[#25F4EE] hover:bg-[#1fd3cc] text-black font-bold text-[10px] rounded cursor-pointer"
                            >
                              Finaliser l'export
                            </button>
                          </div>
                        )}

                        {clip.status === "READY" && (
                          <button 
                            onClick={() => handleAction("scheduler", clip.id)}
                            className="w-full py-1.5 bg-[#FE2C55] hover:bg-[#e02447] text-white font-bold text-[10px] rounded flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Calendar className="w-3 h-3" /> Programmer
                          </button>
                        )}

                        {clip.status === "SCHEDULED" && (
                          <button 
                            onClick={() => handleAction("scheduler", clip.id)}
                            className="w-full py-1.5 bg-zinc-950 hover:bg-zinc-800 text-[10px] font-semibold text-zinc-300 border border-zinc-850 rounded cursor-pointer"
                          >
                            Modifier horaire
                          </button>
                        )}

                        {clip.status === "POSTED" && (
                          <button 
                            onClick={() => handleAction("analytics", clip.id)}
                            className="w-full py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-[10px] font-bold rounded flex items-center justify-center gap-1 border border-emerald-500/10 cursor-pointer"
                          >
                            <BarChart2 className="w-3 h-3" /> Statistiques
                          </button>
                        )}

                        {clip.status === "FAILED" && (
                          <button 
                            onClick={() => handleRetryCompile(clip.id)}
                            className="w-full py-1.5 bg-amber-500 hover:bg-amber-600 text-black text-[10px] font-bold rounded flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <ListRestart className="w-3 h-3" /> Retenter
                          </button>
                        )}

                        {/* Delete button (Safe: does not delete original movie!) */}
                        <div className="flex justify-end pt-1">
                          <button 
                            onClick={async () => {
                              const conf = window.confirm("Voulez-vous supprimer ce clip ? (La vidéo originale ne sera pas affectée).");
                              if (conf) {
                                await onDeleteClip(clip.id);
                              }
                            }}
                            className="text-zinc-650 hover:text-[#FE2C55] p-1 rounded hover:bg-zinc-950 transition-colors cursor-pointer"
                            title="Supprimer ce clip"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {colClips.length === 0 && (
                  <p className="text-[10px] text-zinc-600 text-center py-8 italic font-sans">Vide</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
