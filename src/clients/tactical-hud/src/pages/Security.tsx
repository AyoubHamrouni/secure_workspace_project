import { useState, useEffect } from "react";
import api from "../api/client";
import {
  Shield,
  Key,
  Smartphone,
  Globe,
  Trash2,
  Loader2,
  Clock,
  AlertTriangle,
  X,
} from "lucide-react";
import MFAControl from "../components/MFAControl";
import { useToast } from "../context/ToastContext";

interface Session {
  id: number;
  token_prefix: string;
  created_at: string;
  expires_at: string;
  revoked: boolean;
  is_current: boolean;
}

const Security = () => {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [revokingId, setRevokingId] = useState<number | null>(null);

  const { addToast } = useToast();
  const [revokingAll, setRevokingAll] = useState(false);

  useEffect(() => {
    fetchSessions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchSessions = async () => {
    try {
      const response = await api.get("/auth/sessions");
      setSessions(response.data);
    } catch (err) {
      console.error("Failed to fetch sessions", err);
      addToast("Failed to synchronize session nodes", "error");
    } finally {
      setLoading(false);
    }
  };

  const revokeSession = async (id: number) => {
    setRevokingId(id);
    try {
      await api.delete(`/auth/sessions/${id}`);
      setSessions(sessions.filter((s) => s.id !== id));
      addToast("Session node terminated successfully", "success");
    } catch (err) {
      console.error("Failed to revoke session", err);
      addToast("Node termination failed: Security Exception", "error");
    } finally {
      setRevokingId(null);
    }
  };

  const terminateAllOtherSessions = async () => {
    if (
      !window.confirm(
        "Protocol Override: Terminate ALL other established uplinks?",
      )
    )
      return;
    setRevokingAll(true);
    try {
      await api.delete("/auth/sessions");
      // Current session is saved in the backend logic (matching prefix)
      // but simpler UI for now: just filter current node
      setSessions(sessions.filter((s) => s.is_current));
      addToast("Global session revocation completed", "security");
    } catch (err) {
      console.error("Global revocation failed", err);
      addToast("Critical Failure: Session sync loss", "error");
    } finally {
      setRevokingAll(false);
    }
  };

  return (
    <div className="space-y-12 animate-in fade-in duration-700">
      {/* Header */}
      <div className="flex items-center gap-6">
        <div className="p-5 rounded-2xl bg-cyan/10 border border-cyan/20 text-cyan shadow-glow-cyan">
          <Shield className="h-10 w-10 animate-pulse-glow" />
        </div>
        <div>
          <h1 className="text-5xl font-black text-white uppercase tracking-tighter">
            Security<span className="text-cyan ml-4">Protocol</span>
          </h1>
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-[0.4em] mt-2">
            Identity Protection & Access Management
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-12">
        {/* MFA Section */}
        <div className="space-y-8">
          <div className="flex items-center gap-3 px-2">
            <Smartphone className="h-5 w-5 text-cyan" />
            <h2 className="text-sm font-black text-white uppercase tracking-[0.3em]">
              Multi-Factor Authentication
            </h2>
          </div>
          <MFAControl />

          <div className="card-premium border-amber-500/10 !p-6 bg-amber-500/[0.02]">
            <div className="flex gap-4">
              <AlertTriangle className="h-6 w-6 text-amber-500 shrink-0" />
              <div>
                <h4 className="text-[11px] font-black text-amber-500 uppercase tracking-widest mb-1">
                  Backup Protocol
                </h4>
                <p className="text-[10px] text-slate-400 leading-relaxed uppercase tracking-tight font-medium">
                  If you lose access to your sync device, contact the Nexus Core
                  administrator immediately to initiate a manual identity state
                  reset.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Sessions Section */}
        <div className="space-y-8">
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-3">
              <Globe className="h-5 w-5 text-cyan" />
              <h2 className="text-sm font-black text-white uppercase tracking-[0.3em]">
                Active Access Nodes
              </h2>
            </div>
            <span className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">
              {sessions.length} Established Links
            </span>
          </div>

          <div className="card-premium p-0 overflow-hidden">
            {loading ? (
              <div className="p-20 flex justify-center">
                <Loader2 className="animate-spin text-cyan h-10 w-10" />
              </div>
            ) : sessions.length === 0 ? (
              <div className="p-20 text-center space-y-4">
                <Globe className="h-12 w-12 text-slate-800 mx-auto" />
                <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest">
                  No active sessions found
                </p>
              </div>
            ) : (
              <div className="divide-y divide-white/5">
                {sessions.map((session) => (
                  <div
                    key={session.id}
                    className="p-6 hover:bg-white/[0.01] transition-colors flex items-center justify-between group"
                  >
                    <div className="flex items-center gap-5">
                      <div className="w-12 h-12 rounded-xl bg-obsidian-lighter border border-white/5 flex items-center justify-center text-slate-500 group-hover:text-cyan transition-colors">
                        <Key className="h-6 w-6" />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-bold text-white uppercase tracking-tight">
                            TERMINAL_{session.token_prefix}
                          </span>
                          {session.is_current && (
                            <span className="data-badge data-badge-success">
                              Current Node
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-4 text-[10px] font-bold text-slate-600 uppercase tracking-widest">
                          <span className="flex items-center gap-1.5">
                            <Clock className="h-3 w-3" />
                            Initialized:{" "}
                            {new Date(session.created_at).toLocaleDateString()}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <Trash2 className="h-3 w-3" />
                            Expires:{" "}
                            {new Date(session.expires_at).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => revokeSession(session.id)}
                      disabled={revokingId === session.id}
                      className="p-3 text-slate-600 hover:text-red-500 hover:bg-red-500/5 rounded-xl border border-transparent hover:border-red-500/20 transition-all group-hover:scale-105"
                      title="Terminate Session"
                    >
                      {revokingId === session.id ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                      ) : (
                        <X className="h-5 w-5" />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="px-2 pt-4">
            <button
              onClick={terminateAllOtherSessions}
              disabled={revokingAll || sessions.length <= 1}
              className="text-[10px] font-black text-slate-600 hover:text-red-500 uppercase tracking-[0.3em] transition-all disabled:opacity-30 disabled:hover:text-slate-600"
            >
              {revokingAll
                ? "> EXECUTING GLOBAL REVOCATION..."
                : "> TERMINATE ALL OTHER SESSIONS"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Security;
