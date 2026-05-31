import React, { useState } from "react";
import { TikTokAccount } from "../types";
import { 
  Users, 
  Plus, 
  Radio, 
  Sparkles, 
  TrendingUp, 
  Heart, 
  Eye, 
  Smile, 
  Settings, 
  Link2,
  AlertTriangle,
  RefreshCw,
  ShieldCheck
} from "lucide-react";

interface TikTokAccountsProps {
  accounts: TikTokAccount[];
  onConnectAccount: (accData: any) => Promise<any>;
  setTab: (tab: string) => void;
}

export default function TikTokAccounts({ accounts, onConnectAccount, setTab }: TikTokAccountsProps) {
  const [showConnectForm, setShowConnectForm] = useState(false);
  const [username, setUsername] = useState("");
  const [niche, setNiche] = useState("Divertissement & Podcast");
  const [bestPostTime, setBestPostTime] = useState("18:30");
  const [apiConnected, setApiConnected] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) return;

    setSubmitting(true);
    try {
      await onConnectAccount({
        username: username.replace("@", ""),
        name: username,
        avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
        followers: 1200,
        niche,
        bestPostTime,
        apiConnected
      });

      setUsername("");
      setShowConnectForm(false);
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 text-left">
      {/* Header and connected info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-900 pb-5">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            Comptes TikTok Connectés
          </h2>
          <p className="text-xs text-zinc-500 mt-1">Liez vos flux, configurez l'API officielle TikTok de publication automatique ou optez pour le rappel manuel.</p>
        </div>

        <button 
          onClick={() => setShowConnectForm(!showConnectForm)}
          className="px-4 py-2 text-xs font-bold rounded-xl bg-gradient-to-r from-[#FE2C55] to-[#f42555] text-white hover:opacity-95 shadow-md shadow-[#FE2C55]/15 cursor-pointer flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Relier un Compte
        </button>
      </div>

      {/* Expandable Connect Modal / Box */}
      {showConnectForm && (
        <form onSubmit={handleSubmit} className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4 max-w-xl">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Link2 className="w-4 h-4 text-[#25F4EE]" />
            Relier un nouveau canal de diffusion
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-zinc-400">Nom d'utilisateur TikTok *</label>
              <input 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Ex. @podcast_choc"
                className="w-full bg-zinc-950 text-white rounded-lg border border-zinc-805 p-2 text-xs focus:outline-none focus:border-[#FE2C55]"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-zinc-400">Niche thématique</label>
              <input 
                value={niche}
                onChange={(e) => setNiche(e.target.value)}
                placeholder="Ex. Business, Gaming"
                className="w-full bg-zinc-950 text-white rounded-lg border border-zinc-805 p-2 text-xs focus:outline-none focus:border-[#FE2C55]"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-zinc-400">Heure préférencielle de post</label>
              <input 
                value={bestPostTime}
                onChange={(e) => setBestPostTime(e.target.value)}
                placeholder="Ex. 18:30"
                className="w-full bg-zinc-950 text-white rounded-lg border border-zinc-805 p-2 text-xs focus:outline-none focus:border-[#FE2C55]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-zinc-400">Mode d'API</label>
              <select 
                value={apiConnected ? "true" : "false"}
                onChange={(e) => setApiConnected(e.target.value === "true")}
                className="w-full bg-zinc-950 text-white rounded-lg border border-zinc-805 p-2 text-xs focus:outline-none"
              >
                <option value="true">API TikTok Officielle (Auto-Publish)</option>
                <option value="false">Rappels Manuels par Notifications</option>
              </select>
            </div>
          </div>

          <div className="p-3 bg-zinc-950 rounded-lg border border-zinc-850 flex items-start gap-2 text-[10px] text-zinc-400">
            <ShieldCheck className="w-4 h-4 text-[#25F4EE] shrink-0 mt-0.5" />
            <span>Le protocole de sécurité OAuth2 sécurise la liaison à votre flux sans stocker d'identifiants de connexion sensibles.</span>
          </div>

          <div className="flex gap-3 justify-end pt-1">
            <button 
              type="button" 
              onClick={() => setShowConnectForm(false)}
              className="px-4 py-2 text-xs font-semibold bg-zinc-800 hover:bg-zinc-750 text-zinc-300 rounded-lg cursor-pointer"
            >
              Annuler
            </button>
            <button 
              type="submit" 
              disabled={submitting}
              className="px-4 py-2 text-xs font-semibold bg-[#25F4EE] hover:bg-[#1fd3cc] text-black font-semibold rounded-lg cursor-pointer flex items-center gap-1.5"
            >
              {submitting ? "Liaison active..." : "Finaliser la connexion"}
            </button>
          </div>
        </form>
      )}

      {/* Grid of Accounts Connected */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {accounts.map((acc) => (
          <div 
            key={acc.id} 
            className="p-5 bg-zinc-900/50 border border-zinc-805 rounded-2xl flex flex-col justify-between space-y-4 hover:border-zinc-700 transition-all shadow-lg"
          >
            {/* Upper profile information layout */}
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <img src={acc.avatar} alt={acc.name} className="w-12 h-12 rounded-full object-cover border border-zinc-800" />
                  <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-zinc-950 ${
                    acc.apiConnected ? 'bg-[#25F4EE]' : 'bg-amber-500'
                  }`} />
                </div>
                <div>
                  <h3 className="text-xs font-black text-white">@{acc.username}</h3>
                  <p className="text-[10px] text-zinc-500 uppercase tracking-widest mt-0.5 font-semibold">{acc.niche}</p>
                </div>
              </div>

              {/* API Status badge tag */}
              <span className={`text-[9px] font-black uppercase text-center px-2 py-0.5 rounded ${
                acc.apiConnected 
                  ? "bg-[#25F4EE]/10 text-[#25F4EE] border border-[#25F4EE]/20" 
                  : "bg-amber-500/10 text-amber-500 border border-amber-500/20"
              }`}>
                {acc.apiConnected ? "AUTO API" : "RAPPELS"}
              </span>
            </div>

            {/* Metrics analysis */}
            <div className="grid grid-cols-2 gap-2 bg-zinc-950/60 p-3 rounded-xl border border-zinc-850">
              <div className="text-left">
                <p className="text-[9px] text-zinc-500 font-bold uppercase">Abonnés</p>
                <p className="text-sm font-black text-white font-mono mt-0.5">{((acc.followers || 0) / 1000).toFixed(1)}k</p>
              </div>
              <div className="text-left">
                <p className="text-[9px] text-zinc-500 font-bold uppercase">Post idéal</p>
                <p className="text-sm font-black text-white/90 font-mono mt-0.5">{acc.bestPostTime}</p>
              </div>
            </div>

            {/* Warnings or actions */}
            {!acc.apiConnected && (
              <div className="p-2 bg-amber-500/5 border border-amber-500/10 rounded-lg text-[9px] text-amber-500 flex items-start gap-1 leading-relaxed">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>Nécessite des permissions manuelles pour copier-coller les vidéos au moment de la publication.</span>
              </div>
            )}

            <div className="pt-2 border-t border-zinc-850 flex gap-2">
              <button className="flex-1 py-1.5 text-center font-bold text-[10px] bg-zinc-800 hover:bg-zinc-750 text-zinc-300 rounded-lg border border-zinc-751 transition-colors cursor-pointer">
                Configuration
              </button>
              {acc.apiConnected ? (
                <span className="p-1 px-1.5 bg-[#25F4EE]/10 text-[#25F4EE] rounded-lg border border-[#25F4EE]/10 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </span>
              ) : (
                <button 
                  onClick={() => alert("Authentification de l'API TikTok activée...")}
                  className="px-2 font-bold text-[10px] bg-[#25F4EE] hover:bg-[#1fd3cc] text-black rounded-lg cursor-pointer"
                >
                  Activer Auto
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
