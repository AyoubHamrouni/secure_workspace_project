import { useState, useEffect } from "react";
import api from "../api/client";
import {
  Shield,
  Users,
  Layers,
  FileText,
  Activity,
  Terminal,
  Zap,
  Cpu,
} from "lucide-react";
import clsx from "clsx";

interface SystemStats {
  total_users: number;
  total_workspaces: number;
  total_documents: number;
  health: string;
}

interface UserProfile {
  id: number;
  username: string;
  role: string;
}

interface AuditLogEntry {
  timestamp: string;
  event_type: string;
  username?: string;
  result: string;
}

const NexusCore = () => {
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, usersRes, logsRes] = await Promise.all([
          api.get("/admin/stats"),
          api.get("/admin/users"),
          api.get("/admin/audit-logs?limit=20"),
        ]);
        setStats(statsRes.data);
        setUsers(usersRes.data);
        setLogs(logsRes.data);
      } catch {
        setError("Failed to establish secure uplink to Nexus Core.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-obsidian">
        <div className="flex flex-col items-center space-y-6">
          <Activity className="h-12 w-12 text-cyan animate-spin" />
          <p className="text-[10px] font-black text-cyan uppercase tracking-[0.5em]">
            Synchronizing Nexus Core...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-obsidian selection:bg-cyan/30">
      <div className="max-w-7xl mx-auto space-y-12 animate-in fade-in slide-in-from-bottom-10 duration-1000">
        {/* Unified Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 border-b border-white/5 pb-12">
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-red-500/10 rounded-xl border border-red-500/20 shadow-[0_0_30px_rgba(239,44,44,0.1)]">
                <Shield className="h-6 w-6 text-red-500" />
              </div>
              <h1 className="text-4xl font-black text-white tracking-tighter uppercase leading-none">
                Nexus<span className="text-red-500 ml-2">Core</span>
              </h1>
            </div>
            <p className="text-slate-500 text-sm font-medium tracking-tight uppercase">
              System Administration & Global Oversight
            </p>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex flex-col items-end">
              <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest">
                Uplink Status
              </span>
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
                <span className="text-xs font-bold text-white uppercase tracking-tighter">
                  Operational
                </span>
              </div>
            </div>
            <div className="h-10 w-[1px] bg-white/5" />
            <div className="flex flex-col items-end">
              <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest">
                Environment
              </span>
              <span className="text-xs font-bold text-cyan uppercase tracking-tighter">
                Tactical Cluster 01
              </span>
            </div>
          </div>
        </div>

        {/* Tactical Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <MetricCard
            icon={<Users className="h-5 w-5" />}
            label="Identity Nodes"
            value={stats?.total_users || 0}
            color="blue"
          />
          <MetricCard
            icon={<Layers className="h-5 w-5" />}
            label="Active Sectors"
            value={stats?.total_workspaces || 0}
            color="purple"
          />
          <MetricCard
            icon={<FileText className="h-5 w-5" />}
            label="Data Clusters"
            value={stats?.total_documents || 0}
            color="cyan"
          />
          <MetricCard
            icon={<Zap className="h-5 w-5" />}
            label="System Integrity"
            value={stats?.health === "healthy" ? "100%" : "FAULT"}
            color="emerald"
          />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-12">
          {/* User Registry Section */}
          <div className="xl:col-span-2 space-y-8">
            <div className="flex items-center justify-between px-2">
              <h2 className="text-sm font-black text-white uppercase tracking-[0.3em]">
                Identity Registry
              </h2>
              <span className="text-[10px] font-bold text-slate-600 uppercase tracking-widest tabular-nums">
                {users.length} Active Profiles
              </span>
            </div>
            <div className="card-premium p-0 overflow-hidden border-white/[0.05]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-white/[0.02] border-b border-white/[0.05]">
                    <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                      Operator
                    </th>
                    <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                      Role
                    </th>
                    <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                      Vital Signs
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr
                      key={user.id}
                      className="border-b border-white/[0.02] hover:bg-white/[0.01] transition-colors"
                    >
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-xl bg-obsidian-lighter border border-white/5 flex items-center justify-center text-cyan shadow-inner">
                            <Users className="h-5 w-5" />
                          </div>
                          <span className="text-sm font-bold text-white uppercase tracking-tight">
                            {user.username}
                          </span>
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <span
                          className={clsx(
                            "text-[10px] font-black px-3 py-1 rounded-full border uppercase tracking-widest",
                            user.role === "admin"
                              ? "text-red-500 border-red-500/20 bg-red-500/5"
                              : "text-blue-500 border-blue-500/20 bg-blue-500/5",
                          )}
                        >
                          {user.role}
                        </span>
                      </td>
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-1.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.4)]" />
                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                            Stable
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Tactical Audit Stream */}
          <div className="space-y-8">
            <h2 className="text-sm font-black text-white uppercase tracking-[0.3em] px-2">
              High-Assurance Log
            </h2>
            <div className="card-premium h-[600px] flex flex-col p-0 overflow-hidden border-red-500/10">
              <div className="p-4 border-b border-white/[0.03] flex items-center gap-3 bg-red-500/[0.02]">
                <Terminal className="h-4 w-4 text-red-500" />
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                  Real-time Telemetry
                </span>
              </div>
              <div className="flex-1 overflow-y-auto p-6 space-y-4 font-mono text-[10px] custom-scrollbar">
                {logs.map((log, i) => {
                  const time = new Date(log.timestamp).toLocaleTimeString([], {
                    hour12: false,
                  });
                  return (
                    <div
                      key={i}
                      className="flex gap-4 opacity-70 hover:opacity-100 transition-all border-l border-white/5 pl-3 hover:border-red-500/30"
                    >
                      <span className="text-slate-700 shrink-0 font-bold tabular-nums">
                        [{time}]
                      </span>
                      <span
                        className={clsx(
                          "truncate uppercase tracking-tighter",
                          log.result === "failure"
                            ? "text-red-500"
                            : "text-slate-400",
                        )}
                      >
                        {log.event_type}{" "}
                        <span className="mx-1 opacity-30">&mdash;</span>{" "}
                        {log.username || "SYSTEM"}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="p-4 bg-red-950/20 border-t border-red-500/10 text-center">
                <span className="text-[9px] font-black text-red-500/60 uppercase tracking-[0.4em] animate-pulse">
                  Monitoring Global Security Grid
                </span>
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div className="fixed bottom-12 right-12 p-6 bg-red-500/10 border border-red-500/20 rounded-2xl backdrop-blur-xl animate-in slide-in-from-right-10 duration-500 shadow-2xl">
            <div className="flex items-center gap-4">
              <Shield className="h-5 w-5 text-red-500" />
              <p className="text-[10px] font-black text-red-500 uppercase tracking-widest">
                {error}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface MetricCardProps {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  color: "blue" | "purple" | "cyan" | "emerald";
}

const MetricCard = ({ icon, label, value, color }: MetricCardProps) => {
  const colorMap: Record<string, string> = {
    blue: "text-blue-500 bg-blue-500/5 border-blue-500/10",
    purple: "text-purple-400 bg-purple-500/5 border-purple-500/10",
    cyan: "text-cyan bg-cyan/5 border-cyan/10",
    emerald: "text-emerald-400 bg-emerald-500/5 border-emerald-500/10",
  };

  return (
    <div className="card-premium flex flex-col space-y-6 group hover:scale-[1.02] transition-all duration-500 border-white/[0.03]">
      <div className="flex items-center justify-between">
        <div className={clsx("p-2 rounded-lg border", colorMap[color])}>
          {icon}
        </div>
        <Cpu className="h-4 w-4 text-slate-800" />
      </div>
      <div className="space-y-1">
        <h4 className="text-3xl font-black text-white tabular-nums tracking-tighter">
          {value}
        </h4>
        <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">
          {label}
        </p>
      </div>
    </div>
  );
};

export default NexusCore;
