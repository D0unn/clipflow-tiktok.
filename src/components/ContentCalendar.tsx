import { useState } from "react";
import { ScheduledPost, Clip, TikTokAccount } from "../types";
import { 
  Calendar as CalIcon, 
  Clock, 
  ChevronLeft, 
  ChevronRight, 
  Plus, 
  Play, 
  CheckCircle,
  AlertTriangle 
} from "lucide-react";

interface ContentCalendarProps {
  scheduler: ScheduledPost[];
  clips: Clip[];
  accounts: TikTokAccount[];
  setTab: (tab: string) => void;
  onUpdatePostAt: (postId: string, newDate: string) => Promise<any>;
}

export default function ContentCalendar({ scheduler, clips, accounts, setTab, onUpdatePostAt }: ContentCalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(4); // May (0-indexed to 4 for simplicity)
  const [currentYear, setCurrentYear] = useState(2026);

  // Generate 35 calendar squares for May 2026 layout
  // May 1st 2026 is a Friday (starts offset on column 5)
  const offsetPrefix = 4; // empty slots
  const daysInMonth = 31;
  
  const cells = [];
  for (let i = 0; i < offsetPrefix; i++) {
    cells.push({ index: i, day: null });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ index: d + offsetPrefix, day: d });
  }

  const getPostsForDay = (day: number) => {
    return scheduler.filter(post => {
      const dt = new Date(post.scheduledAt);
      return dt.getFullYear() === currentYear && 
             dt.getMonth() === currentMonth && 
             dt.getDate() === day;
    });
  };

  const dayOfWeekNames = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

  const changePostDate = async (postId: string, day: number) => {
    try {
      const newDStr = `2026-05-${day.toString().padStart(2, '0')}T18:30:00`;
      await onUpdatePostAt(postId, newDStr);
      alert("Date de publication mise à jour dans le calendrier !");
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6 text-left">
      {/* Editorial calendar header tab */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-900 pb-5">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            Calendrier Éditorial
          </h2>
          <p className="text-xs text-zinc-500 mt-1">Supervisez l'enchaînement de vos publications TikTok sur un quadrillage mensuel complet.</p>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={() => setTab("scheduler")}
            className="px-3 py-1.5 text-xs font-semibold bg-[#FE2C55] hover:bg-[#e02447] text-white rounded-lg cursor-pointer flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Planifier un Post
          </button>
        </div>
      </div>

      {/* Grid Controller */}
      <div className="flex items-center justify-between p-4 bg-zinc-900 rounded-2xl border border-zinc-800">
        <div className="flex items-center gap-2 text-white font-bold text-sm">
          <CalIcon className="w-5 h-5 text-[#25F4EE]" />
          Mai 2026
        </div>

        <div className="flex gap-1">
          <button className="p-1 text-zinc-500 hover:text-white transition-colors cursor-pointer select-none">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button className="p-1 text-zinc-500 hover:text-white transition-colors cursor-pointer select-none">
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Actual Calendar Block */}
      <div className="bg-zinc-900/40 rounded-3xl border border-zinc-801/80 overflow-hidden shadow-xl">
        {/* Days Name header */}
        <div className="grid grid-cols-7 border-b border-zinc-805 bg-zinc-950/60">
          {dayOfWeekNames.map((name) => (
            <div key={name} className="py-2.5 text-center text-zinc-500 text-[10px] font-black uppercase tracking-wider">
              {name}
            </div>
          ))}
        </div>

        {/* Calendar days cells */}
        <div className="grid grid-cols-7 divide-x divide-y divide-zinc-805/50 border-b border-l border-zinc-800/20">
          {cells.map((cell, idx) => {
            const dayPosts = cell.day ? getPostsForDay(cell.day) : [];
            const isToday = cell.day === 26; // Highlight today's date

            return (
              <div 
                key={idx} 
                className={`min-h-24 p-2 text-left flex flex-col justify-between hover:bg-zinc-900/20 transition-colors ${
                  isToday ? "bg-zinc-900/10" : ""
                }`}
              >
                {/* Square Number */}
                <div className="flex items-center justify-between">
                  {cell.day ? (
                    <span className={`text-[10px] font-bold font-mono px-1.5 py-0.5 rounded-md ${
                      isToday ? "bg-[#FE2C55] text-white font-black" : "text-zinc-400"
                    }`}>
                      {cell.day}
                    </span>
                  ) : (
                    <span />
                  )}
                  {isToday && (
                    <span className="text-[9px] uppercase tracking-widest text-[#25F4EE] font-black font-sans">Auj</span>
                  )}
                </div>

                {/* Day Posts List */}
                <div className="mt-2 flex-1 space-y-1 overflow-y-auto max-h-20 custom-scrollbar">
                  {cell.day && dayPosts.map((post) => {
                    const clip = clips.find(c => c.id === post.clipId);
                    const acc = accounts.find(a => a.id === post.tiktokAccountId);
                    const postHour = new Date(post.scheduledAt).toLocaleTimeString("fr-FR", { hour: '2-digit', minute: '2-digit' });
                    
                    return (
                      <div 
                        key={post.id}
                        draggable
                        onClick={() => {
                          const conf = prompt(`Modifier l'heure ou reprogrammer ce post ? Saisir un nouveau jour de Mai (ex. 28) :`, cell.day?.toString());
                          if (conf && Number(conf) > 0 && Number(conf) <= 31) {
                            changePostDate(post.id, Number(conf));
                          }
                        }}
                        className={`p-1 text-[9px] rounded border text-left flex items-center justify-between gap-1 transition-all cursor-pointer ${
                          post.status === "POSTED" 
                            ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" 
                            : post.status === "FAILED" 
                              ? "bg-red-500/10 border-red-500/20 text-red-400" 
                              : "bg-zinc-950 border-zinc-800 hover:border-[#FE2C55] text-zinc-300"
                        }`}
                        title={`${clip?.title || "TikTok Clip"} scheduled for ${acc?.username} at ${postHour}`}
                      >
                        <div className="truncate flex-1 flex items-center gap-1">
                          {acc && (
                            <img src={acc?.avatar} alt={acc.name} className="w-3 h-3 rounded-full shrink-0" />
                          )}
                          <span className="truncate font-semibold">{clip?.title || "Sujet Court"}</span>
                        </div>
                        <span className="shrink-0 font-bold font-mono scale-90">{postHour}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
