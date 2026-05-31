import { useState } from "react";
import { VideoAnalytics, Clip, TikTokAccount } from "../types";
import { 
  Eye, 
  Heart, 
  MessageSquare, 
  Share2, 
  TrendingUp, 
  Flame, 
  Search, 
  Sparkles, 
  Calendar, 
  ChevronRight,
  UserCheck
} from "lucide-react";

interface AnalyticsProps {
  analytics: VideoAnalytics[];
  clips: Clip[];
  accounts: TikTokAccount[];
}

export default function Analytics({ analytics, clips, accounts }: AnalyticsProps) {
  const [activeMetric, setActiveMetric] = useState<"views" | "likes" | "comments" | "shares">("views");
  const [searchTerm, setSearchTerm] = useState("");

  // Sum Metrics
  const calculatedStats = {
    views: analytics.reduce((sum, a) => sum + a.views, 0),
    likes: analytics.reduce((sum, a) => sum + a.likes, 0),
    comments: analytics.reduce((sum, a) => sum + a.comments, 0),
    shares: analytics.reduce((sum, a) => sum + a.shares, 0),
    avgEngagement: parseFloat((analytics.reduce((sum, a) => sum + a.engagementRate, 0) / (analytics.length || 1)).toFixed(1)),
    avgClipScore: parseFloat((analytics.reduce((sum, a) => sum + a.clipScore, 0) / (analytics.length || 1)).toFixed(0))
  };

  // Switch helper for graph rendering
  const getGraphPoints = () => {
    // Retrives individual data items for custom polyline SVG plotting
    // Normalizes between 10% and 90% space inside a 100px vertical envelope
    const values = analytics.map(a => a[activeMetric]);
    const maxVal = Math.max(...values, 100);
    const minVal = Math.min(...values, 0);
    const range = maxVal - minVal || 1;

    return analytics.map((a, idx) => {
      const percentageY = 90 - ((a[activeMetric] - minVal) / range) * 70; // Map Y values between 20 and 90
      const X = 15 + idx * 12; // Spread points evenly across horizontal path
      return { x: X, y: percentageY, label: a.clipId.slice(-3), value: a[activeMetric] };
    });
  };

  const graphPoints = getGraphPoints();

  // Draw smooth cubic/straight helper string for SVG path
  const pathString = graphPoints.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`).join(" ");
  const areaString = `${pathString} L ${graphPoints[graphPoints.length - 1]?.x || 0} 100 L 15 100 Z`;

  const mergedDataList = analytics.map(an => {
    const clip = clips.find(c => c.id === an.clipId);
    const acc = accounts.find(a => a.id === an.tiktokAccountId);
    return { ...an, clip, acc };
  }).filter(item => 
    item.clip?.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
    item.acc?.username.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 text-left">
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-900 pb-5">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            Tableau d'Audience & Statistiques
          </h2>
          <p className="text-xs text-zinc-500 mt-1">Évaluez l'efficacité SEO, la viralité organique de vos clips et analysez votre retention.</p>
        </div>

        <span className="text-xs text-zinc-400 font-mono bg-zinc-900 p-2.5 rounded-xl border border-zinc-800">
          PERFORMANCE GLOBALE : <strong className="text-[#25F4EE]">{calculatedStats.avgClipScore}/100 Score</strong>
        </span>
      </div>

      {/* Numerical Indicators panel (4 metrics) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { id: "views", label: "Vues TikTok", value: calculatedStats.views, icon: Eye, color: "text-blue-400" },
          { id: "likes", label: "Mentions J'aime", value: calculatedStats.likes, icon: Heart, color: "text-[#FE2C55]" },
          { id: "comments", label: "Commentaires", value: calculatedStats.comments, icon: MessageSquare, color: "text-amber-500" },
          { id: "shares", label: "Partages", value: calculatedStats.shares, icon: Share2, color: "text-sky-400" },
        ].map((item) => {
          const Icon = item.icon;
          const isSelected = activeMetric === item.id;
          return (
            <div 
              key={item.id}
              onClick={() => setActiveMetric(item.id as any)}
              className={`p-4 rounded-2xl border text-left cursor-pointer transition-all ${
                isSelected 
                  ? "bg-[#25F4EE]/5 border-[#25F4EE]" 
                  : "bg-zinc-905 bg-zinc-900/40 border-zinc-850 hover:border-zinc-700"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-black">{item.label}</p>
                <Icon className={`w-4 h-4 ${item.color}`} />
              </div>
              <p className="text-xl font-black text-white mt-1.5 font-mono">{item.value.toLocaleString()}</p>
              <p className="text-[9px] text-[#25F4EE] font-medium mt-0.5">Cliquez pour tracer la courbe</p>
            </div>
          );
        })}
      </div>

      {/* Growth Trend area chart using custom native high contrast responsive SVGs */}
      <div className="p-5 bg-zinc-900/60 rounded-2xl border border-zinc-805 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">Évolution analytique temporelle</h3>
            <p className="text-[10px] text-zinc-500">Parcours individuel des clips postés (valeur: {activeMetric})</p>
          </div>

          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse" />
            <span className="text-[10px] text-zinc-400 font-medium">Synchronisé en temps réel</span>
          </div>
        </div>

        {/* Dynamic Area SVG */}
        <div className="h-56 w-full relative pt-4">
          <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            {/* Grid background markers */}
            <line x1="0" y1="20" x2="100" y2="20" stroke="#27272a" strokeWidth="0.1" />
            <line x1="0" y1="50" x2="100" y2="50" stroke="#27272a" strokeWidth="0.1" />
            <line x1="0" y1="80" x2="100" y2="80" stroke="#27272a" strokeWidth="0.1" />

            {/* Gradient definition for graph area */}
            <defs>
              <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FE2C55" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#FE2C55" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Area block under path */}
            {graphPoints.length > 0 && (
              <path d={areaString} fill="url(#areaGrad)" />
            )}

            {/* Straight plotting path color */}
            {graphPoints.length > 0 && (
              <path d={pathString} fill="none" stroke="#FE2C55" strokeWidth="0.65" strokeLinecap="round" />
            )}

            {/* Interaction points */}
            {graphPoints.map((pt, i) => (
              <circle 
                key={i} 
                cx={pt.x} 
                cy={pt.y} 
                r="0.85" 
                fill="#25F4EE" 
                stroke="#09090b" 
                strokeWidth="0.3" 
              />
            ))}
          </svg>

          {/* Interactive Tooltips overlays absolute inside container */}
          <div className="absolute inset-x-8 top-1 justify-between flex text-[9px] text-zinc-500 font-mono font-black pointer-events-none select-none">
            {graphPoints.map((pt, i) => (
              <div key={i} className="flex flex-col items-center">
                <span className="text-white">
                  {pt.value >= 1000 ? `${(pt.value/1000).toFixed(0)}k` : pt.value}
                </span>
                <span className="text-zinc-650 mt-1">C-{pt.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Publications Table tracking SEO & Clip scores */}
      <div className="p-5 bg-zinc-900/40 border border-zinc-800 rounded-3xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-white">Publications Indexées & Trackées</h3>
            <p className="text-[10px] text-zinc-500">Flux de vos publications en ligne et leur taux d'engagement organique</p>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-2 w-3.5 h-3.5 text-zinc-500" />
            <input 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filtrer par titre ou compte..."
              className="bg-zinc-950 text-white rounded-lg pl-9 pr-3 py-1.5 text-xs border border-zinc-805 w-52 focus:outline-none"
            />
          </div>
        </div>

        {/* Responsive metrics table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-805 text-zinc-500 text-[10px] uppercase font-bold">
                <th className="pb-3 font-semibold">Clip court</th>
                <th className="pb-3 font-semibold">Canal de diffusion</th>
                <th className="pb-3 font-semibold text-center">Vues</th>
                <th className="pb-3 font-semibold text-center">Likes</th>
                <th className="pb-3 font-semibold text-center">Taux Engagement</th>
                <th className="pb-3 font-semibold text-center">Clip Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-805/40 text-xs">
              {mergedDataList.map((an) => (
                <tr key={an.id} className="hover:bg-zinc-900/10 text-zinc-300">
                  <td className="py-3 font-bold text-white max-w-[180px] truncate">
                    {an.clip?.title || `Clip #${an.clipId.slice(-4)}`}
                  </td>
                  <td className="py-3 font-medium">
                    <div className="flex items-center gap-1.5">
                      <img src={an.acc?.avatar} className="w-4.5 h-4.5 rounded-full object-cover" />
                      @{an.acc?.username || "user"}
                    </div>
                  </td>
                  <td className="py-3 text-center font-mono font-bold text-white">
                    {an.views.toLocaleString()}
                  </td>
                  <td className="py-3 text-center font-mono text-zinc-400">
                    {an.likes.toLocaleString()}
                  </td>
                  <td className="py-3 text-center font-bold text-emerald-400">
                    {an.engagementRate}%
                  </td>
                  <td className="py-3 text-center">
                    <span className="inline-block text-[10px] bg-sky-500/10 text-sky-400 border border-sky-500/20 px-2 py-0.5 rounded font-bold font-mono">
                      {an.clipScore.toFixed(0)} / 100
                    </span>
                  </td>
                </tr>
              ))}

              {mergedDataList.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-zinc-500 italic">Aucune publication trouvée.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
