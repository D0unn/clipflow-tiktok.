import { useState, useRef, useEffect } from "react";
import { Bell, Sparkles, Upload, Key, Plus, ChevronRight, Check } from "lucide-react";
import { AppNotification } from "../types";

interface TopbarProps {
  notifications: AppNotification[];
  markNotificationsAsRead: () => void;
  clearNotifications: () => void;
  setTab: (tab: string) => void;
}

export default function Topbar({ notifications, markNotificationsAsRead, clearNotifications, setTab }: TopbarProps) {
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  
  const unreadCount = notifications.filter(n => !n.read).length;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowNotifDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleNotificationClick = (url?: string) => {
    setShowNotifDropdown(false);
    markNotificationsAsRead();
    if (url) {
      if (url.startsWith("/video-library/")) {
        setTab(`video-library-${url.split("/").pop()}`);
      } else if (url.startsWith("/clips/")) {
        setTab(`clip-editor-${url.split("/").pop()}`);
      } else if (url === "/calendar") {
        setTab("calendar");
      } else if (url === "/scheduler") {
        setTab("scheduler");
      } else if (url === "/accounts") {
        setTab("accounts");
      } else if (url === "/analytics") {
        setTab("analytics");
      }
    }
  };

  return (
    <header className="h-16 border-b border-[#27272a] bg-[#09090b] flex items-center justify-between px-8 sticky top-0 z-40">
      {/* Search Bar / Greetings */}
      <div className="flex items-center gap-3">
        <Sparkles className="w-4 h-4 text-[#25F4EE]" />
        <span className="text-zinc-400 text-xs font-semibold tracking-wider font-mono uppercase bg-[#18181b] px-2.5 py-1 rounded-md border border-[#27272a]">
          STUDIO DE CRÉATION • LIVE
        </span>
      </div>

      {/* Quick Actions & Notifications */}
      <div className="flex items-center gap-4">
        {/* Quick action buttons */}
        <button 
          onClick={() => setTab("video-library")}
          className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#fe2c55] hover:opacity-90 text-white text-xs font-semibold transition-all shadow-lg shadow-[#fe2c55]/10 cursor-pointer"
        >
          <Upload className="w-3.5 h-3.5" />
          Importer Vidéo
        </button>

        <button 
          onClick={() => setTab("clip-editor")}
          className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#18181b] hover:bg-[#27272a]/40 text-[#fafafa] text-xs font-semibold border border-[#27272a] transition-all cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 text-[#25F4EE]" />
          Nouveau Clip
        </button>

        {/* Notif Bell */}
        <div className="relative" ref={dropdownRef}>
          <button 
            onClick={() => {
              setShowNotifDropdown(!showNotifDropdown);
              if (unreadCount > 0) {
                markNotificationsAsRead();
              }
            }}
            className="w-9 h-9 flex items-center justify-center rounded-full bg-[#18181b] hover:bg-[#27272a]/40 border border-[#27272a] text-[#fafafa] transition-colors cursor-pointer relative"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#FE2C55] text-white text-[9px] font-black rounded-full flex items-center justify-center border-2 border-zinc-950 animate-pulse">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifDropdown && (
            <div className="absolute right-0 mt-2 w-80 bg-[#18181b] border border-[#27272a] rounded-xl shadow-xl overflow-hidden z-50">
              <div className="p-3 bg-[#09090b] border-b border-[#27272a] flex items-center justify-between">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5 text-[#FE2C55]" />
                  Notifications ({notifications.length})
                </span>
                <button 
                  onClick={clearNotifications}
                  className="text-[10px] text-zinc-500 hover:text-zinc-300 transition-colors uppercase font-bold cursor-pointer"
                >
                  Supprimer tout
                </button>
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-[#27272a]/50 custom-scrollbar">
                {notifications.length === 0 ? (
                  <div className="p-8 text-center text-zinc-500 text-xs">
                    Aucune notification pour le moment.
                  </div>
                ) : (
                  notifications.map((notif) => (
                    <div 
                      key={notif.id}
                      onClick={() => handleNotificationClick(notif.url)}
                      className={`p-3 hover:bg-[#09090b]/80 transition-colors cursor-pointer text-left ${!notif.read ? 'bg-[#09090b]' : ''}`}
                    >
                      <div className="flex items-start gap-2.5">
                        <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                          notif.type === 'success' ? 'bg-[#25F4EE]' :
                          notif.type === 'warning' ? 'bg-amber-500' :
                          notif.type === 'error' ? 'bg-[#FE2C55]' : 'bg-sky-500'
                        }`} />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-zinc-200 truncate">{notif.title}</p>
                          <p className="text-[11px] text-zinc-400 mt-0.5 leading-relaxed">{notif.message}</p>
                          <p className="text-[9px] text-zinc-500 mt-1 font-mono">
                            {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                        <ChevronRight className="w-3 h-3 text-zinc-600 mt-1" />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
