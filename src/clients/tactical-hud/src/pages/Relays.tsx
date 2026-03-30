import { useState, useEffect } from "react";
import {
  Share2,
  UserPlus,
  Shield,
  User,
  Trash2,
  Search,
  ChevronRight,
  ChevronDown,
  Cpu,
  Activity,
  Info,
} from "lucide-react";
import api from "../api/client";
import clsx from "clsx";
import Skeleton from "../components/Skeleton";

interface Member {
  id: number;
  user_id: number;
  username: string;
  role: string;
  added_at: string;
}

interface Workspace {
  id: number;
  name: string;
  owner_id: number;
}

interface UserSummary {
  id: number;
  username: string;
}

const Relays = () => {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [selectedWs, setSelectedWs] = useState<number | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [wsLoading, setWsLoading] = useState(false);

  const [userSearch, setUserSearch] = useState("");
  const [searchResults, setSearchResults] = useState<UserSummary[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    fetchWorkspaces();
  }, []);

  const fetchWorkspaces = async () => {
    try {
      const response = await api.get("/workspaces/");
      setWorkspaces(response.data);
    } catch (error) {
      console.error("Error fetching sectors:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMembers = async (wsId: number) => {
    setWsLoading(true);
    try {
      const response = await api.get(`/workspaces/${wsId}/users`);
      setMembers(response.data);
      setSelectedWs(wsId);
    } catch (error) {
      console.error("Error fetching operatives:", error);
    } finally {
      setWsLoading(false);
    }
  };

  const handleUserSearch = async (val: string) => {
    setUserSearch(val);
    if (val.length < 2) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    try {
      const response = await api.get(`/auth/users?search=${val}`);
      setSearchResults(response.data);
    } catch (error) {
      console.error("Directory search failed:", error);
    } finally {
      setSearching(false);
    }
  };

  const addMember = async (userId: number) => {
    if (!selectedWs) return;
    try {
      await api.post(`/workspaces/${selectedWs}/users`, {
        user_id: userId,
        role: "member",
      });
      fetchMembers(selectedWs);
      setUserSearch("");
      setSearchResults([]);
    } catch (error) {
      console.error("Failed to link operative:", error);
      alert(
        "Security Exception: Identity already linked or insufficient clearance.",
      );
    }
  };

  const removeMember = async (userId: number) => {
    if (!selectedWs) return;
    if (!window.confirm("Protocol Override: Sever operative uplink?")) return;
    try {
      await api.delete(`/workspaces/${selectedWs}/users/${userId}`);
      fetchMembers(selectedWs);
    } catch (error) {
      console.error("Garrison removal failed:", error);
    }
  };

  const changeRole = async (userId: number, newRole: string) => {
    if (!selectedWs) return;
    try {
      await api.put(`/workspaces/${selectedWs}/users/${userId}`, {
        role: newRole,
      });
      fetchMembers(selectedWs);
    } catch (error) {
      console.error("Role re-assignment failed:", error);
    }
  };

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-1000">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
        <div className="flex items-center gap-6">
          <div className="p-4 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-purple-400 shadow-[0_0_30px_rgba(168,85,247,0.1)]">
            <Share2 className="h-8 w-8" />
          </div>
          <div>
            <h1 className="text-4xl font-black text-white uppercase tracking-tighter">
              Data<span className="text-purple-500 ml-2">Relays</span>
            </h1>
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-[0.3em] mt-1">
              Multi-Node Operative Management
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-12 items-start">
        {/* Workspace List Sidebar */}
        <div className="space-y-6">
          <h2 className="text-xs font-black text-white uppercase tracking-[0.4em] px-2">
            Active Sectors
          </h2>
          <div className="space-y-3">
            {loading
              ? Array(4)
                  .fill(0)
                  .map((_, i) => (
                    <Skeleton key={i} className="h-16 w-full rounded-2xl" />
                  ))
              : workspaces.map((ws) => (
                  <button
                    key={ws.id}
                    onClick={() => fetchMembers(ws.id)}
                    className={clsx(
                      "w-full flex items-center justify-between p-5 rounded-2xl border transition-all duration-300 group",
                      selectedWs === ws.id
                        ? "bg-purple-500/10 border-purple-500/30 text-white shadow-glow-cyan"
                        : "bg-white/[0.02] border-white/[0.05] text-slate-500 hover:bg-white/[0.04] hover:border-white/10",
                    )}
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className={clsx(
                          "p-2 rounded-lg transition-colors",
                          selectedWs === ws.id
                            ? "bg-purple-500/20 text-purple-400"
                            : "bg-white/[0.03] text-slate-600 group-hover:text-slate-400",
                        )}
                      >
                        <Cpu className="h-4 w-4" />
                      </div>
                      <span className="text-[13px] font-black uppercase tracking-tight">
                        {ws.name}
                      </span>
                    </div>
                    {selectedWs === ws.id ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4 opacity-40" />
                    )}
                  </button>
                ))}
          </div>
        </div>

        {/* Members Management Section */}
        <div className="xl:col-span-2 space-y-8">
          {selectedWs ? (
            <div className="space-y-8 animate-in fade-in duration-500">
              {/* Search / Add Operative */}
              <div className="card-premium p-8 bg-gradient-to-br from-obsidian-card to-purple-500/5">
                <div className="flex items-center gap-4 mb-6">
                  <UserPlus className="h-5 w-5 text-purple-400" />
                  <h3 className="text-sm font-black text-white uppercase tracking-widest">
                    Link New Operative
                  </h3>
                </div>

                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-600" />
                  <input
                    type="text"
                    placeholder="SEARCH OPERATIVE DIRECTORY..."
                    value={userSearch}
                    onChange={(e) => handleUserSearch(e.target.value)}
                    className="input-primary w-full pl-12 text-xs font-black tracking-widest uppercase placeholder:text-slate-800"
                  />

                  {/* Search Dropdown */}
                  {(searchResults.length > 0 || searching) && (
                    <div className="absolute top-full left-0 w-full mt-2 bg-obsidian-card border border-white/10 rounded-xl shadow-2xl z-50 overflow-hidden divide-y divide-white/[0.05]">
                      {searching ? (
                        <div className="p-4 text-center text-[10px] font-bold text-slate-500 uppercase animate-pulse">
                          Scanning Neural Network...
                        </div>
                      ) : (
                        searchResults.map((user) => (
                          <button
                            key={user.id}
                            onClick={() => addMember(user.id)}
                            className="w-full p-4 flex items-center justify-between hover:bg-purple-500/10 transition-colors group"
                          >
                            <div className="flex items-center gap-3">
                              <div className="h-8 w-8 rounded-lg bg-white/[0.03] flex items-center justify-center text-slate-500 group-hover:text-purple-400">
                                <User className="h-4 w-4" />
                              </div>
                              <span className="text-[12px] font-black text-white uppercase">
                                {user.username}
                              </span>
                            </div>
                            <span className="text-[9px] font-black text-purple-500 uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity">
                              Request Uplink
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Current Operatives List */}
              <div className="space-y-6">
                <div className="flex items-center justify-between px-2">
                  <div className="flex items-center gap-3">
                    <Activity className="h-4 w-4 text-purple-400" />
                    <h2 className="text-xs font-black text-white uppercase tracking-[0.4em]">
                      Active Operatives
                    </h2>
                  </div>
                  <span className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">
                    {members.length} Identifiers Logged
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {wsLoading
                    ? Array(4)
                        .fill(0)
                        .map((_, i) => (
                          <Skeleton
                            key={i}
                            className="h-32 w-full rounded-2xl"
                          />
                        ))
                    : members.map((member) => (
                        <div
                          key={member.id}
                          className="card-premium group hover:border-purple-500/20 transition-all"
                        >
                          <div className="flex items-start justify-between mb-6">
                            <div className="flex items-center gap-4">
                              <div className="h-12 w-12 rounded-xl bg-obsidian-lighter border border-white/[0.05] flex items-center justify-center text-slate-500 group-hover:text-purple-400 group-hover:border-purple-500/20 transition-all">
                                <Shield className="h-6 w-6" />
                              </div>
                              <div>
                                <h4 className="text-[15px] font-black text-white uppercase tracking-tight">
                                  {member.username}
                                </h4>
                                <p className="text-[9px] font-bold text-slate-600 uppercase tracking-[0.2em]">
                                  S-Link:{" "}
                                  {new Date(
                                    member.added_at,
                                  ).toLocaleDateString()}
                                </p>
                              </div>
                            </div>
                            <button
                              onClick={() => removeMember(member.user_id)}
                              className="p-2 text-slate-800 hover:text-red-500 transition-colors"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          <div className="flex items-center justify-between gap-4">
                            <div className="flex-1">
                              <select
                                value={member.role}
                                onChange={(e) =>
                                  changeRole(member.user_id, e.target.value)
                                }
                                className="w-full bg-white/[0.02] border border-white/[0.05] text-[10px] font-black text-slate-400 uppercase tracking-widest rounded-lg px-3 py-2 focus:outline-none focus:border-purple-500/30 transition-all cursor-pointer"
                              >
                                <option value="owner">OWNER / PROTOTYPE</option>
                                <option value="admin">ADMIN / OVERSEER</option>
                                <option value="member">
                                  MEMBER / OPERATIVE
                                </option>
                                <option value="viewer">VIEWER / SPECTRE</option>
                              </select>
                            </div>
                            <div className="h-8 w-8 rounded-lg bg-green-500/5 border border-green-500/10 flex items-center justify-center">
                              <div className="h-1.5 w-1.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.4)]" />
                            </div>
                          </div>
                        </div>
                      ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center opacity-30 py-32 card-premium">
              <div className="p-6 rounded-full bg-white/[0.02] border border-white/[0.05] mb-8">
                <Info className="h-12 w-12 text-slate-600" />
              </div>
              <h3 className="text-2xl font-black text-white uppercase tracking-tighter mb-2">
                No Sector Synchronized
              </h3>
              <p className="text-xs font-bold text-slate-600 uppercase tracking-[0.3em] max-w-sm">
                Select a sector from the sidebar to manage operational
                operatives and uplinks.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Relays;
