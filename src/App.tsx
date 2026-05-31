import { useState, useEffect } from "react";
import AppSidebar from "./components/AppSidebar";
import Topbar from "./components/Topbar";
import Dashboard from "./components/Dashboard";
import VideoLibrary from "./components/VideoLibrary";
import ClipEditor from "./components/ClipEditor";
import FormatEditor from "./components/FormatEditor";
import SubtitlesEditor from "./components/SubtitlesEditor";
import Scheduler from "./components/Scheduler";
import ContentCalendar from "./components/ContentCalendar";
import ContentPipeline from "./components/ContentPipeline";
import TikTokAccounts from "./components/TikTokAccounts";
import Analytics from "./components/Analytics";

import { 
  SourceVideo, 
  Clip, 
  TikTokAccount, 
  ScheduledPost, 
  VideoAnalytics, 
  AppNotification, 
  VideoStatus, 
  ClipStatus, 
  CalendarStatus 
} from "./types";

import { 
  INITIAL_VIDEOS, 
  INITIAL_CLIPS, 
  INITIAL_ACCOUNTS, 
  INITIAL_SCHEDULED_POSTS, 
  INITIAL_ANALYTICS, 
  INITIAL_NOTIFICATIONS 
} from "./data";

export default function App() {
  // Navigation / Custom state selectors
  const [tab, setTab] = useState<string>("dashboard");
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);

  // State Containers initialized with empty arrays, refreshed from backend API
  const [videos, setVideos] = useState<SourceVideo[]>([]);
  const [clips, setClips] = useState<Clip[]>([]);
  const [accounts, setAccounts] = useState<TikTokAccount[]>([]);
  const [scheduler, setScheduler] = useState<ScheduledPost[]>([]);
  const [analytics, setAnalytics] = useState<VideoAnalytics[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Load data from Backend APIs on start
  const fetchAllData = async () => {
    try {
      const [resV, resC, resA, resS, resAn, resN] = await Promise.all([
        fetch("/api/videos").then(r => r.json()),
        fetch("/api/clips").then(r => r.json()),
        fetch("/api/accounts").then(r => r.json()),
        fetch("/api/scheduler").then(r => r.json()),
        fetch("/api/analytics").then(r => r.json()),
        fetch("/api/notifications").then(r => r.json()),
      ]);

      setVideos(resV || []);
      setClips(resC || []);
      setAccounts(resA || []);
      setScheduler(resS || []);
      setAnalytics(resAn || []);
      setNotifications(resN || []);

      if (resV && resV.length > 0) {
        setSelectedVideoId(resV[0].id);
      }
      if (resC && resC.length > 0) {
        setSelectedClipId(resC[0].id);
      }
    } catch (err) {
      console.error("Erreur de chargement des données API:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // Synchronise simulated background scheduler checks every 20 seconds
  useEffect(() => {
    const checkCronJob = async () => {
      try {
        const resScheduler = await fetch("/api/scheduler").then(r => r.json());
        const resNotifications = await fetch("/api/notifications").then(r => r.json());
        const resClips = await fetch("/api/clips").then(r => r.json());
        const resAnalytics = await fetch("/api/analytics").then(r => r.json());

        setScheduler(resScheduler || []);
        setNotifications(resNotifications || []);
        setClips(resClips || []);
        setAnalytics(resAnalytics || []);
      } catch (e) {
        console.error("Cron check sync failed:", e);
      }
    };

    const interval = setInterval(checkCronJob, 20000);
    return () => clearInterval(interval);
  }, []);

  // Handle Video Long Action upload
  const handleUploadVideo = async (newVid: any) => {
    try {
      const resp = await fetch("/api/videos/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newVid)
      });
      const readyVid = await resp.json();
      if (readyVid.error) throw new Error(readyVid.error);

      setVideos(prev => [readyVid, ...prev]);
      setSelectedVideoId(readyVid.id);
      
      // Refresh notifications & clips
      const [resN, resC] = await Promise.all([
        fetch("/api/notifications").then(r => r.json()),
        fetch("/api/clips").then(r => r.json())
      ]);
      setNotifications(resN || []);
      setClips(resC || []);
    } catch (err) {
      console.error("Error uploading video:", err);
    }
  };

  // Import link custom handler
  const handleImportVideoByLink = async (url: string, customTitle?: string) => {
    try {
      const resp = await fetch("/api/videos/import-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, title: customTitle })
      });
      const data = await resp.json();
      if (data.success) {
        await fetchAllData(); // Reload everything since custom clips are generated!
        setSelectedVideoId(data.video.id);
        setTab("clip-editor");
        return { success: true, video: data.video };
      } else {
        throw new Error(data.error || "Une erreur est survenue lors de l'analyse.");
      }
    } catch (err: any) {
      console.error("Error importing video by link:", err);
      alert("Erreur de traitement: " + err.message);
      return { success: false, error: err.message };
    }
  };

  // Handle account connections
  const handleConnectAccount = async (newAcc: any) => {
    try {
      const resp = await fetch("/api/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newAcc)
      });
      const readyAcc = await resp.json();
      setAccounts(prev => [...prev, readyAcc]);
      const resN = await fetch("/api/notifications").then(r => r.json());
      setNotifications(resN || []);
    } catch (err) {
      console.error("Error connecting account:", err);
    }
  };

  // Handle Clip Generation drafting
  const handleCreateClip = async (clipData: any): Promise<Clip> => {
    try {
      const resp = await fetch("/api/clips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(clipData)
      });
      const readyClip = await resp.json();
      setClips(prev => [readyClip, ...prev]);
      setSelectedClipId(readyClip.id);
      
      // Update clipsCount on correct video parent
      setVideos(prev => prev.map(v => v.id === readyClip.sourceVideoId ? { ...v, clipsCount: (v.clipsCount || 0) + 1 } : v));
      return readyClip;
    } catch (err) {
      console.error("Error creating clip:", err);
      throw err;
    }
  };

  // Finalize simulation FFmpeg export to READY status
  const handleExportClip = async (clipId: string) => {
    try {
      const resp = await fetch(`/api/clips/${clipId}/generate`, {
        method: "POST"
      });
      const data = await resp.json();
      if (data.success) {
        setClips(prev => prev.map(c => c.id === clipId ? { ...c, status: ClipStatus.PROCESSING } : c));
        
        // Polling update check
        setTimeout(async () => {
          const resC = await fetch("/api/clips").then(r => r.json());
          const resN = await fetch("/api/notifications").then(r => r.json());
          setClips(resC || []);
          setNotifications(resN || []);
        }, 4500);
      }
    } catch (err) {
      console.error("Error exporting clip:", err);
    }
  };

  // Handle clip deletions cleanly (Safe: leaves source video untouched!)
  const handleDeleteClip = async (clipId: string) => {
    try {
      const resp = await fetch(`/api/clips/${clipId}`, {
        method: "DELETE"
      });
      const data = await resp.json();
      if (data.success) {
        setClips(prev => prev.filter(c => c.id !== clipId));
        setScheduler(prev => prev.filter(s => s.clipId !== clipId));
        if (selectedClipId === clipId) {
          setSelectedClipId(null);
        }
      }
    } catch (err) {
      console.error("Error deleting clip:", err);
    }
  };

  // Handle Clip modifications (Format settings & Subtitles)
  const handleUpdateClip = async (clipId: string, updatedFields: Partial<Clip>) => {
    try {
      const resp = await fetch(`/api/clips/${clipId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedFields)
      });
      const updated = await resp.json();
      setClips(prev => prev.map(c => c.id === clipId ? updated : c));
    } catch (err) {
      console.error("Error updating clip:", err);
    }
  };

  // Planning Scheduler submissions
  const handleSchedulePost = async (pData: any) => {
    try {
      const resp = await fetch("/api/scheduler", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pData)
      });
      const resData = await resp.json();
      if (resData.success) {
        const [resC, resS, resN] = await Promise.all([
          fetch("/api/clips").then(r => r.json()),
          fetch("/api/scheduler").then(r => r.json()),
          fetch("/api/notifications").then(r => r.json()),
        ]);
        setClips(resC || []);
        setScheduler(resS || []);
        setNotifications(resN || []);
        return { success: true, conflict: resData.conflict, post: resData.post };
      } else {
        throw new Error(resData.error || "Erreur lors de la programmation");
      }
    } catch (err) {
      console.error("Error scheduling post:", err);
      return { success: false, conflict: false };
    }
  };

  const handleUpdatePostAt = async (postId: string, newDateStr: string) => {
    try {
      const resp = await fetch(`/api/scheduler/${postId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scheduledAt: newDateStr })
      });
      const updated = await resp.json();
      setScheduler(prev => prev.map(p => p.id === postId ? updated : p));
      
      const resC = await fetch("/api/clips").then(r => r.json());
      setClips(resC || []);
    } catch (err) {
      console.error("Error updating scheduled date:", err);
    }
  };

  const handleResetDatabase = async () => {
    if (!confirm("Voulez-vous vraiment supprimer TOUTES les données (vidéos, clips, plannings, comptes reliés) ? Cette action videra complètement les mock-up de démonstration.")) {
      return;
    }
    try {
      setLoading(true);
      const resp = await fetch("/api/database/clear", { method: "POST" });
      const data = await resp.json();
      if (data.success) {
        await fetchAllData();
        setTab("video-library");
      }
    } catch (e) {
      console.error("Reset database err:", e);
    } finally {
      setLoading(false);
    }
  };

  const handleSeedDatabase = async () => {
    try {
      setLoading(true);
      const resp = await fetch("/api/database/seed", { method: "POST" });
      const data = await resp.json();
      if (data.success) {
        await fetchAllData();
        setTab("dashboard");
      }
    } catch (e) {
      console.error("Seed database err:", e);
    } finally {
      setLoading(false);
    }
  };

  const markNotificationsAsRead = async () => {
    try {
      await fetch("/api/notifications/read-all", { method: "POST" });
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    } catch (e) {
      console.error(e);
    }
  };

  const clearNotifications = async () => {
    try {
      await fetch("/api/notifications/clear", { method: "POST" });
      setNotifications([]);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="flex bg-[#09090b] min-h-screen text-[#fafafa] font-sans custom-scrollbar antialiased">
      {/* Sidebar Layout */}
      <AppSidebar 
        currentTab={tab} 
        setTab={setTab} 
        accounts={accounts} 
      />

      {/* Main page view wrap */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#09090b]">
        {/* Top Header layout */}
        <Topbar 
          notifications={notifications} 
          markNotificationsAsRead={markNotificationsAsRead}
          clearNotifications={clearNotifications}
          setTab={setTab}
        />

        {/* Scrollable View body */}
        <main className="flex-1 p-8 overflow-y-auto max-h-[calc(100vh-64px)] custom-scrollbar">
          {tab === "dashboard" && (
            <Dashboard 
              videos={videos}
              clips={clips}
              accounts={accounts}
              scheduler={scheduler}
              analytics={analytics}
              setTab={setTab}
              setSelectedVideoId={setSelectedVideoId}
              setSelectedClipId={setSelectedClipId}
            />
          )}

          {tab === "video-library" && (
            <VideoLibrary 
              videos={videos}
              onUpload={handleUploadVideo}
              onImportLink={handleImportVideoByLink}
              setTab={setTab}
              setSelectedVideoId={setSelectedVideoId}
            />
          )}

          {tab === "clip-editor" && (
            <ClipEditor 
              videos={videos}
              clips={clips}
              selectedVideoId={selectedVideoId}
              setSelectedVideoId={setSelectedVideoId}
              onCreateClip={handleCreateClip}
              onExportClip={handleExportClip}
              setTab={setTab}
              setSelectedClipId={setSelectedClipId}
            />
          )}

          {tab === "format-editor" && (
            <FormatEditor 
              clips={clips}
              selectedClipId={selectedClipId}
              onUpdateClip={handleUpdateClip}
              setTab={setTab}
            />
          )}

          {tab === "subtitles" && (
            <SubtitlesEditor 
              clips={clips}
              selectedClipId={selectedClipId}
              onUpdateClip={handleUpdateClip}
              setTab={setTab}
            />
          )}

          {tab === "scheduler" && (
            <Scheduler 
              clips={clips}
              accounts={accounts}
              scheduler={scheduler}
              onSchedulePost={handleSchedulePost}
              setTab={setTab}
              selectedClipId={selectedClipId}
              setSelectedClipId={setSelectedClipId}
            />
          )}

          {tab === "calendar" && (
            <ContentCalendar 
              scheduler={scheduler}
              clips={clips}
              accounts={accounts}
              setTab={setTab}
              onUpdatePostAt={handleUpdatePostAt}
            />
          )}

          {tab === "pipeline" && (
            <ContentPipeline 
              clips={clips}
              videos={videos}
              scheduler={scheduler}
              accounts={accounts}
              onUpdateClip={handleUpdateClip}
              onDeleteClip={handleDeleteClip}
              setTab={setTab}
              setSelectedClipId={setSelectedClipId}
            />
          )}

          {tab === "accounts" && (
            <TikTokAccounts 
              accounts={accounts}
              onConnectAccount={handleConnectAccount}
              setTab={setTab}
            />
          )}

          {tab === "analytics" && (
            <Analytics 
              analytics={analytics}
              clips={clips}
              accounts={accounts}
            />
          )}

          {/* Fallback parameter settings card visual panel */}
          {tab === "settings" && (
            <div className="space-y-6 max-w-2xl mx-auto text-left animate-in fade-in duration-300">
              <h2 className="text-xl font-bold text-white border-b border-[#27272a] pb-4 font-display">Paramètres du SaaS</h2>
              <div className="p-6 bg-[#18181b] rounded-xl border border-[#27272a] space-y-4">
                <h3 className="text-xs font-bold text-[#fafafa] uppercase tracking-wider">Abonnement ClipFlow Pro</h3>
                <div className="p-4 bg-[#09090b] rounded-lg border border-[#27272a] flex justify-between items-center">
                  <div>
                    <p className="text-sm font-bold text-white">Jean Dupont (Jean S.A.S)</p>
                    <p className="text-[11px] text-[#25F4EE] mt-0.5">Mode Pro Actif • 448 crédits IA restants</p>
                  </div>
                  <span className="text-[11px] font-black uppercase text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
                    SÉCURISÉ
                  </span>
                </div>
                
                <div className="space-y-2 pt-2 text-xs text-zinc-400">
                  <p className="font-semibold text-zinc-300">Intégration Clé API Gemini</p>
                  <p className="text-[11px] text-zinc-500">ClipFlow synchronise automatiquement les requêtes de résumés de moments forts en utilisant le proxy secret de votre console sans exposer de clé côté client.</p>
                </div>
              </div>

              {/* Reset database section */}
              <div className="p-6 bg-[#18181b] rounded-xl border border-[#27272a] space-y-3">
                <h3 className="text-xs font-bold text-[#fafafa] uppercase tracking-wider">Données de Démo</h3>
                <p className="text-[11px] text-zinc-400">Si votre studio est vide ou que vous souhaitez explorer les fonctionnalités avec un jeu complet de données réalistes (vidéos, clips, plannings, analytics, comptes liés), chargez-les ci-dessous :</p>
                <button 
                  onClick={handleSeedDatabase}
                  className="px-4 py-2 bg-[#25F4EE]/10 hover:bg-[#25F4EE]/20 border border-[#25F4EE]/30 text-[#25F4EE] rounded-xl text-xs font-bold transition-all cursor-pointer mr-3"
                >
                  Charger les données de démo (Seed)
                </button>
                <button 
                  onClick={handleResetDatabase}
                  className="px-4 py-2 bg-red-600/10 hover:bg-red-600/20 border border-red-500/20 text-red-400 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  Tout effacer (Start Fresh)
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
