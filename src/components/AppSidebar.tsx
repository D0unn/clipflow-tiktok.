import { useState } from "react";
import { 
  LayoutDashboard, 
  Video, 
  Scissors, 
  Film, 
  Layers, 
  Calendar, 
  BarChart2, 
  Users, 
  Settings, 
  Bell, 
  Type, 
  Activity, 
  Clock,
  Sparkles
} from "lucide-react";
import { TikTokAccount } from "../types";

interface SidebarProps {
  currentTab: string;
  setTab: (tab: string) => void;
  accounts: TikTokAccount[];
}

export default function AppSidebar({ currentTab, setTab, accounts }: SidebarProps) {
  const menuItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "video-library", label: "Vidéothèque", icon: Video },
    { id: "clip-editor", label: "Éditeur de Clips", icon: Scissors },
    { id: "pipeline", label: "Pipeline Kanban", icon: Layers },
    { id: "scheduler", label: "Planificateur", icon: Clock },
    { id: "calendar", label: "Calendrier", icon: Calendar },
    { id: "analytics", label: "Statistiques", icon: BarChart2 },
    { id: "accounts", label: "Comptes TikTok", icon: Users },
  ];

  return (
    <aside className="w-64 bg-[#09090b] border-r border-[#27272a] flex flex-col h-screen sticky top-0 text-zinc-350 select-none">
      {/* Brand Header */}
      <div className="p-6 flex items-center gap-3 border-b border-[#27272a]">
        <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-zinc-900 border border-zinc-800 overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-tr from-[#FE2C55] to-[#25F4EE] opacity-10 group-hover:opacity-20 transition-opacity" />
          <Scissors className="w-5 h-5 text-white absolute transform group-hover:scale-110 transition-transform" />
          <div className="absolute -left-1 w-1 h-3 bg-[#25F4EE] rounded-r-md" />
          <div className="absolute -right-1 w-1 h-3 bg-[#FE2C55] rounded-l-md" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-white tracking-wider flex items-center gap-1">
            ClipFlow <span className="text-[10px] uppercase font-semibold text-[#FE2C55] px-1 bg-[#FE2C55]/10 rounded border border-[#FE2C55]/20">TikTok</span>
          </h1>
          <p className="text-[11px] text-zinc-500 font-medium">SaaS Repurposing IA</p>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto custom-scrollbar">
        <p className="text-[10px] uppercase tracking-wider text-zinc-600 font-bold px-3 mb-2">Navigation</p>
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id || 
                           (item.id === "video-library" && currentTab.startsWith("video-library-")) ||
                           (item.id === "clip-editor" && currentTab.startsWith("clip-editor-")) ||
                           (item.id === "subtitles" && currentTab.startsWith("subtitles-"));
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-md font-medium text-sm transition-all duration-200 cursor-pointer ${
                isActive 
                  ? "bg-[#18181b] text-white border border-[#27272a] font-medium" 
                  : "text-[#a1a1aa] hover:text-white hover:bg-[#18181b]/50"
              }`}
            >
              <Icon className={`w-4 h-4 transition-colors ${isActive ? "text-[#FE2C55]" : "text-zinc-500Group group-hover:text-zinc-300"}`} />
              {item.label}
              {item.id === "pipeline" && (
                <span className="ml-auto text-[10px] bg-sky-500/10 text-sky-400 border border-sky-500/25 px-1.5 py-0.5 rounded-full font-semibold">
                  Kanban
                </span>
              )}
            </button>
          );
        })}

        {/* Channels Section */}
        <div className="pt-8">
          <div className="flex items-center justify-between px-3 mb-2">
            <p className="text-[10px] uppercase tracking-wider text-zinc-600 font-bold">Comptes Liés</p>
            <span className="text-[10px] text-[#25F4EE] font-semibold bg-[#25F4EE]/10 px-1.5 rounded">{accounts.filter(a => a.apiConnected).length}</span>
          </div>
          <div className="space-y-1">
            {accounts.map((acc) => (
              <div 
                key={acc.id} 
                onClick={() => setTab("accounts")}
                className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-zinc-900/40 cursor-pointer text-xs text-zinc-400 hover:text-zinc-200 transition-colors"
              >
                <div className="relative">
                  <img src={acc.avatar} alt={acc.name} className="w-5 h-5 rounded-full object-cover border border-zinc-800" />
                  <span className={`absolute bottom-0 right-0 w-1.5 h-1.5 rounded-full ${acc.apiConnected ? 'bg-[#25F4EE]' : 'bg-amber-500'}`} />
                </div>
                <div className="truncate flex-1">
                  <p className="font-medium truncate text-zinc-300">@{acc.username}</p>
                  <p className="text-[9px] text-zinc-500 truncate">{acc.niche}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </nav>

      {/* Footer User Info */}
      <div className="p-4 border-t border-[#27272a] bg-[#09090b] flex items-center gap-3 mt-auto">
        <div className="relative">
          <div className="w-8 h-8 rounded-full bg-[#FE2C55]/10 border border-[#FE2C55]/20 flex items-center justify-center font-bold text-[#FE2C55] text-xs">
            JD
          </div>
          <span className="absolute bottom-0 right-0 w-2 h-2 bg-emerald-500 rounded-full border border-black" />
        </div>
        <div className="truncate flex-1">
          <p className="text-xs font-semibold text-white">Jean Dupont</p>
          <p className="text-[10px] text-zinc-500 truncate">Manager • Pro Plan</p>
        </div>
        <button onClick={() => setTab("settings")} className="text-zinc-500 hover:text-white transition-colors cursor-pointer">
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
}
