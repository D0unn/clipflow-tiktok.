import { SourceVideo, Clip, TikTokAccount, ScheduledPost, VideoAnalytics } from "../types";
import { 
  Video, 
  Scissors, 
  CheckCircle, 
  Clock, 
  TrendingUp, 
  MessageSquare, 
  Heart, 
  Eye, 
  Share2,
  Calendar,
  Layers,
  Sparkles,
  AlertTriangle,
  Play
} from "lucide-react";

interface DashboardProps {
  videos: SourceVideo[];
  clips: Clip[];
  accounts: TikTokAccount[];
  scheduler: ScheduledPost[];
  analytics: VideoAnalytics[];
  setTab: (tab: string) => void;
  setSelectedVideoId: (id: string | null) => void;
  setSelectedClipId: (id: string | null) => void;
}

export default function Dashboard({ 
  videos, 
  clips, 
  accounts, 
  scheduler, 
  analytics, 
  setTab,
  setSelectedVideoId,
  setSelectedClipId
}: DashboardProps) {

  // Metrics calculations
  const totalViews = analytics.reduce((sum, a) => sum + a.views, 0);
  const totalLikes = analytics.reduce((sum, a) => sum + a.likes, 0);
  const totalComments = analytics.reduce((sum, a) => sum + a.comments, 0);
  const averageEngagement = analytics.length 
    ? parseFloat((analytics.reduce((sum, a) => sum + a.engagementRate, 0) / analytics.length).toFixed(1))
    : 0;

  // Clip statuses
  const readyClips = clips.filter(c => c.status === "READY").length;
  const scheduledClips = clips.filter(c => c.status === "SCHEDULED").length;
  const postedClips = clips.filter(c => c.status === "POSTED").length;
  const processingClips = clips.filter(c => c.status === "PROCESSING").length;

  // Warnings / Alerts of planning
  const conflicts = scheduler.filter(p => p.status === "SCHEDULED" && p.publishMode === "AUTO_PUBLISH_ENABLED" && !accounts.find(a => a.id === p.tiktokAccountId)?.apiConnected);
  const unexportedScheduled = scheduler.filter(p => {
    const clip = clips.find(c => c.id === p.clipId);
    return postScheduledAtFuture(p) && clip && clip.status === "DRAFT";
  });

  function postScheduledAtFuture(p: ScheduledPost) {
    return new Date(p.scheduledAt) > new Date();
  }

  // Best Clips sorted by Clip Score
  const bestClips = [...analytics]
    .sort((a, b) => b.clipScore - a.clipScore)
    .slice(0, 4)
    .map(an => {
      const clip = clips.find(c => c.id === an.clipId);
      const acc = accounts.find(a => a.id === an.tiktokAccountId);
      return { ...an, clip, acc };
    });

  // Next publications (sorted by date)
  const nextPublications = [...scheduler]
    .filter(p => p.status === "SCHEDULED")
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
    .slice(0, 4)
    .map(p => {
      const clip = clips.find(c => c.id === p.clipId);
      const acc = accounts.find(a => a.id === p.tiktokAccountId);
      return { ...p, clip, acc };
    });

  return (
    <div className="space-y-8 pb-12 text-left">
      {/* Upper Pitch Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-xl bg-[#18181b] border border-[#27272a] relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-40 bg-gradient-to-l from-[#FE2C55]/5 to-[#25F4EE]/5 blur-3xl pointer-events-none" />
        <div className="space-y-1.5 z-10">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            Ravi de vous revoir, Jean ! <Sparkles className="w-5 h-5 text-[#25F4EE] animate-pulse" />
          </h2>
          <p className="text-xs text-zinc-400 max-w-lg">
            ClipFlow a automatisé la création de vos clips cette semaine. Vous avez <span className="text-[#25F4EE] font-bold">{readyClips} clips prêts</span> pour TikTok.
          </p>
        </div>
        <div className="flex gap-3 z-10">
          <button 
            onClick={() => setTab("video-library")}
            className="px-4 py-2 text-xs font-medium rounded-md bg-[#09090b] text-zinc-200 border border-[#27272a] hover:bg-[#27272a]/40 hover:text-white transition-colors cursor-pointer"
          >
            Voir la bibliothèque
          </button>
          <button 
            onClick={() => setTab("clip-editor")}
            className="px-4 py-2 text-xs font-semibold rounded-full bg-[#fe2c55] text-white hover:opacity-90 transition-all shadow-lg shadow-[#fe2c55]/10 cursor-pointer"
          >
            Découper une vidéo
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Vidéos Sources", count: videos.length, info: "Importées ce mois-ci", color: "text-blue-400", icon: Video },
          { label: "Clips Créés", count: clips.length, info: `${readyClips} prêts, ${processingClips} en cours`, color: "text-amber-400", icon: Scissors },
          { label: "Publications Planifiées", count: scheduledClips, info: `${nextPublications.length} cette semaine`, color: "text-sky-400", icon: Calendar },
          { label: "Publications Effectuées", count: postedClips, info: "Publiés sur TikTok", color: "text-emerald-400", icon: CheckCircle },
        ].map((met, i) => {
          const Icon = met.icon;
          return (
            <div key={i} className="p-5 bg-[#18181b] border border-[#27272a] rounded-xl flex items-start justify-between">
              <div className="space-y-1.5">
                <p className="text-[#a1a1aa] text-xs font-medium uppercase tracking-wider">{met.label}</p>
                <p className="text-2xl font-bold text-white tracking-tight mt-1">{met.count}</p>
                <p className="text-[10px] text-zinc-500 font-medium">{met.info}</p>
              </div>
              <div className={`p-2 rounded-lg bg-[#09090b] border border-[#27272a] ${met.color}`}>
                <Icon className="w-3.5 h-3.5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Alerts / Warnings */}
      {(conflicts.length > 0 || unexportedScheduled.length > 0) && (
        <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/15 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
          <div className="text-xs text-zinc-300">
            <h4 className="font-bold text-white">Alertes de planification détectées</h4>
            <div className="mt-1 space-y-1">
              {conflicts.map((c, i) => (
                <p key={i}>• Le compte planifié n'a pas l'API connectée pour la publication automatique du post ({c.id}).</p>
              ))}
              {unexportedScheduled.map((ue, i) => (
                <p key={i}>• Un post planifié utilise un clip ({ue.clipId}) qui est encore à l'état DRAFT.</p>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Charts area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left weekly trend graph using lightweight high-quality SVG */}
        <div className="lg:col-span-2 bg-zinc-900/40 border border-zinc-805/80 p-5 rounded-2xl space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-white">Activité de Recyclage Hebdomadaire</h3>
              <p className="text-[10px] text-zinc-500">Nombre de Clips extraits par rapport aux vidéos de référence</p>
            </div>
            <span className="text-[10px] font-semibold text-[#25F4EE] bg-[#25F4EE]/10 px-2 py-0.5 rounded border border-[#25F4EE]/10">
              Mise à jour: Aujourd'hui
            </span>
          </div>

          {/* Clean Custom SVG Bar Chart */}
          <div className="h-44 w-full flex items-end justify-between px-2 pt-4 relative">
            {/* Horizontal Grid lines */}
            <div className="absolute inset-x-0 top-4 bottom-5 flex flex-col justify-between pointer-events-none">
              <div className="border-t border-zinc-800/50 w-full" />
              <div className="border-t border-zinc-800/50 w-full" />
              <div className="border-t border-zinc-800/50 w-full" />
            </div>

            {[
              { label: "Lun", clips: 3, vids: 1, valClips: "20%", valVids: "60%" },
              { label: "Mar", clips: 5, vids: 2, valClips: "35%", valVids: "50%" },
              { label: "Mer", clips: 7, vids: 1, valClips: "55%", valVids: "80%" },
              { label: "Jeu", clips: 4, vids: 1, valClips: "30%", valVids: "45%" },
              { label: "Ven", clips: 9, vids: 3, valClips: "75%", valVids: "95%" },
              { label: "Sam", clips: 11, vids: 2, valClips: "90%", valVids: "50%" },
              { label: "Dim", clips: 6, vids: 1, valClips: "45%", valVids: "40%" },
            ].map((day, dIdx) => (
              <div key={dIdx} className="flex-1 flex flex-col items-center gap-2 group relative z-10 h-full justify-end">
                {/* Visual tooltip */}
                <div className="absolute -top-7 opacity-0 group-hover:opacity-100 transition-opacity bg-zinc-950 text-[10px] text-white py-0.5 px-2 rounded border border-zinc-800 flex items-center gap-1.5 shadow-xl font-mono">
                  <span className="w-1.5 h-1.5 bg-[#FE2C55] rounded-full" /> {day.clips} Clips ({day.vids} Vidéos)
                </div>

                {/* Bars wrapper */}
                <div className="flex gap-1.5 items-end h-32 w-full justify-center">
                  {/* Clips generated bar */}
                  <div 
                    style={{ height: day.valClips }} 
                    className="w-3 rounded-t-sm bg-gradient-to-t from-[#FE2C55]/60 to-[#FE2C55] hover:brightness-110 transition-all shadow-sm shadow-[#FE2C55]/20"
                  />
                  {/* Source video bar */}
                  <div 
                    style={{ height: day.valVids }} 
                    className="w-3 rounded-t-sm bg-gradient-to-t from-[#25F4EE]/60 to-[#25F4EE] hover:brightness-110 transition-all shadow-sm shadow-[#25F4EE]/20"
                  />
                </div>

                <span className="text-[10px] text-zinc-500 font-medium">{day.label}</span>
              </div>
            ))}
          </div>

          {/* Legend indicator */}
          <div className="flex justify-center gap-6 pt-3 border-t border-zinc-800/30 text-[10px]">
            <span className="flex items-center gap-2 text-zinc-400">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#FE2C55]" />
              Clips TikTok Générés
            </span>
            <span className="flex items-center gap-2 text-zinc-400">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#25F4EE]" />
              Vidéos Importées
            </span>
          </div>
        </div>

        {/* Right Sidebar - Analytics summary */}
        <div className="bg-zinc-900/40 border border-zinc-800/80 p-5 rounded-2xl flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase text-zinc-500 tracking-wider">Cumul d'audience</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3.5 bg-zinc-900/60 rounded-xl border border-zinc-800">
                <div className="flex items-center gap-1 text-zinc-400 text-[10px] font-medium mb-1">
                  <Eye className="w-3 h-3 text-zinc-500Color" /> Vues TikTok
                </div>
                <p className="text-lg font-black text-white">{totalViews.toLocaleString()}</p>
                <p className="text-[9px] text-emerald-400 font-medium mt-0.5">🚀 +12.4% vs sem. passée</p>
              </div>
              <div className="p-3.5 bg-zinc-900/60 rounded-xl border border-zinc-800">
                <div className="flex items-center gap-1 text-zinc-400 text-[10px] font-medium mb-1">
                  <Heart className="w-3 h-3 text-zinc-500Color" /> Mentions J'aime
                </div>
                <p className="text-lg font-black text-white">{totalLikes.toLocaleString()}</p>
                <p className="text-[9px] text-[#25F4EE] font-medium mt-0.5">📈 Engagement fort</p>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <div className="flex justify-between items-center text-xs">
                <span className="text-zinc-500">Taux d'Engagement Moyen</span>
                <span className="font-bold text-white font-mono">{averageEngagement}%</span>
              </div>
              <div className="w-full h-1.5 bg-zinc-850 rounded-full overflow-hidden">
                <div style={{ width: `${averageEngagement * 3.5}%` }} className="h-full bg-gradient-to-r from-[#FE2C55] to-[#25F4EE] rounded-full" />
              </div>
            </div>
          </div>

          <div className="p-3 bg-[#FE2C55]/5 border border-[#FE2C55]/10 rounded-xl mt-4">
            <p className="text-[10px] text-[#FE2C55] font-bold uppercase tracking-wider">CONSEIL ALGO</p>
            <p className="text-[11px] text-zinc-400 mt-1 leading-relaxed">
              Vos clips d'échec sur acc3 ont souffert de légendes trop courtes. Ajoutez <strong>#dev</strong> ou <strong>#reels</strong> pour optimiser le SEO de recherche.
            </p>
          </div>
        </div>
      </div>

       {/* Lists of items: Next publications & Best Performing Clips */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Next publications */}
        <div className="bg-[#18181b] border border-[#27272a] p-5 rounded-xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-white">Publications Imminentes</h3>
              <p className="text-[10px] text-zinc-500">Flux de vos prochains posts TikTok programmés</p>
            </div>
            <button 
              onClick={() => setTab("calendar")}
              className="text-xs text-[#25F4EE] hover:underline cursor-pointer"
            >
              Calendrier complet
            </button>
          </div>

          <div className="space-y-3">
            {nextPublications.length === 0 ? (
              <div className="p-8 text-center text-zinc-500 text-xs">
                Aucun clip planifié. Utilisez le planificateur pour organiser votre feed !
              </div>
            ) : (
              nextPublications.map((pub) => (
                <div key={pub.id} className="p-3 bg-[#09090b] border border-[#27272a] rounded-xl flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-14 bg-zinc-950 rounded-lg overflow-hidden border border-[#27272a] shrink-0 relative flex items-center justify-center">
                      <img src={pub.clip?.thumbnail} className="absolute inset-x-0 inset-y-0 w-full h-full object-cover opacity-80" />
                      <Play className="w-3.5 h-3.5 text-white absolute" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white truncate max-w-[200px]">{pub.clip?.title}</p>
                      <p className="text-[11px] text-zinc-400 mt-0.5 flex items-center gap-1.5 whitespace-nowrap">
                        <img src={pub.acc?.avatar} className="w-3.5 h-3.5 rounded-full object-cover" />
                        @{pub.acc?.username}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-[10px] font-bold text-[#FE2C55] font-mono">
                      {new Date(pub.scheduledAt).toLocaleDateString("fr-FR", { day: 'numeric', month: 'short' })} • {new Date(pub.scheduledAt).toLocaleTimeString("fr-FR", { hour: '2-digit', minute: '2-digit' })}
                    </p>
                    <span className="inline-block mt-1 text-[9px] bg-zinc-800 text-zinc-400 px-1.5 py-0.5 rounded uppercase font-semibold">
                      {pub.publishMode === "AUTO_PUBLISH_ENABLED" ? "AUTO" : "RAPPEL"}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Best Clips Analytics */}
        <div className="bg-[#18181b] border border-[#27272a] p-5 rounded-xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-white">Top Performances Clips</h3>
              <p className="text-[10px] text-zinc-500">Clips avec les scores d'engagement les plus élevés</p>
            </div>
            <button 
              onClick={() => setTab("analytics")}
              className="text-xs text-[#25F4EE] hover:underline cursor-pointer"
            >
              Statistiques détaillées
            </button>
          </div>

          <div className="space-y-3">
            {bestClips.map((item, index) => (
              <div key={item.id} className="p-3 bg-[#09090b] border border-[#27272a] rounded-xl flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-xs font-mono font-bold text-zinc-500 w-3 text-center">#{index + 1}</span>
                  <div className="w-10 h-14 bg-zinc-950 rounded-lg overflow-hidden border border-[#27272a] shrink-0 relative">
                    <img src={item.clip?.thumbnail} className="absolute inset-0 w-full h-full object-cover" />
                  </div>
                  <div className="truncate">
                    <p className="text-xs font-bold text-white truncate max-w-[180px]">{item.clip?.title || "Sujet TikTok"}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="inline-flex items-center gap-1 text-[10px] text-zinc-400 font-medium">
                        <Eye className="w-2.5 h-2.5 text-zinc-500" />
                        {item.views >= 1000 ? `${(item.views/1000).toFixed(1)}k` : item.views}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] text-zinc-400 font-medium">
                        <Heart className="w-2.5 h-2.5 text-zinc-500" />
                        {item.likes >= 1000 ? `${(item.likes/1000).toFixed(1)}k` : item.likes}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-xs font-bold text-white font-mono">{item.engagementRate}%</p>
                  <span className="text-[9px] text-[#25F4EE] bg-[#25F4EE]/10 px-1 py-0.5 rounded font-black font-mono">
                    SCORE : {item.clipScore.toFixed(0)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
