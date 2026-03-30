import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import api from "../api/client";
import {
  ArrowLeft,
  Upload,
  FileText,
  Download,
  Trash2,
  ShieldCheck,
  Database,
  Activity,
  Clock,
  HardDrive,
  Lock,
  Share2,
} from "lucide-react";
import clsx from "clsx";
import Skeleton from "../components/Skeleton";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../context/AuthContext";

interface Document {
  id: number;
  filename: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
  checksum?: string;
}

interface Workspace {
  id: number;
  name: string;
  description: string;
  owner_id: number;
}

interface Member {
  id: number;
  user_id: number;
  username: string;
  role: string;
  added_at: string;
}

const WorkspaceDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);

  const { user } = useAuth();
  const { addToast } = useToast();
  const [members, setMembers] = useState<Member[]>([]);
  const [inviteUsername, setInviteUsername] = useState("");
  const [inviteRole, setInviteRole] = useState("member");
  const [isInviting, setIsInviting] = useState(false);

  useEffect(() => {
    fetchWorkspaceData();
    fetchMembers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const fetchWorkspaceData = async () => {
    try {
      const [wsRes, docsRes] = await Promise.all([
        api.get(`/workspaces/${id}`),
        api.get(`/workspaces/${id}/documents/`),
      ]);
      setWorkspace(wsRes.data);
      setDocuments(docsRes.data);
    } catch (error) {
      console.error("Error fetching data:", error);
      addToast("Failed to synchronize workspace node", "error");
      navigate("/dashboard");
    } finally {
      setLoading(false);
    }
  };

  const fetchMembers = async () => {
    try {
      const response = await api.get(`/workspaces/${id}/users`);
      setMembers(response.data);
    } catch (error) {
      console.error("Error fetching members:", error);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteUsername) return;

    setIsInviting(true);
    try {
      await api.post(`/workspaces/${id}/users`, {
        username: inviteUsername,
        role: inviteRole,
      });
      setInviteUsername("");
      fetchMembers();
      addToast(`Identity ${inviteUsername} linked to workspace`, "success");
    } catch (error: any) {
      console.error("Error adding member:", error);
      const detail =
        error.response?.data?.detail || "Link establishment failed";
      addToast(detail, "error");
    } finally {
      setIsInviting(false);
    }
  };

  const handleRemoveMember = async (userId: number, username: string) => {
    if (
      !window.confirm(
        `Protocol Override: Sever access for identity ${username}?`,
      )
    )
      return;
    try {
      await api.delete(`/workspaces/${id}/users/${userId}`);
      setMembers((prev) => prev.filter((m) => m.user_id !== userId));
      addToast(`Identity ${username} access revoked`, "security");
    } catch (error) {
      console.error("Error removing member:", error);
      addToast("Revocation failed: Authorization Exception", "error");
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      await api.post(`/workspaces/${id}/documents/`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setFile(null);
      fetchWorkspaceData();
    } catch (error) {
      console.error("Error uploading file:", error);
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (docId: number, filename: string) => {
    try {
      const response = await api.get(
        `/workspaces/documents/${docId}/download`,
        {
          responseType: "blob",
        },
      );
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error("Error downloading file:", error);
    }
  };

  const handleDeleteDoc = async (docId: number) => {
    if (!window.confirm("Confirm permanent deletion of this data packet?"))
      return;
    try {
      await api.delete(`/workspaces/documents/${docId}`);
      setDocuments((prev) => prev.filter((d) => d.id !== docId));
      setSelectedIds((prev) => prev.filter((id) => id !== docId));
    } catch (error) {
      console.error("Error deleting document:", error);
    }
  };

  const handleBulkDelete = async () => {
    if (
      !window.confirm(
        `Protocol Override: Permanently delete ${selectedIds.length} archives?`,
      )
    )
      return;

    setIsBulkDeleting(true);
    try {
      await Promise.all(
        selectedIds.map((id) => api.delete(`/workspaces/documents/${id}`)),
      );
      setDocuments((prev) =>
        prev.filter((doc) => !selectedIds.includes(doc.id)),
      );
      setSelectedIds([]);
    } catch (error) {
      console.error("Bulk deletion failed:", error);
    } finally {
      setIsBulkDeleting(false);
    }
  };

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === documents.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(documents.map((doc) => doc.id));
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  if (loading)
    return (
      <div className="space-y-12 animate-in fade-in duration-700">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="flex items-center gap-6">
            <Skeleton className="h-12 w-12 rounded-2xl" />
            <div className="space-y-2">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-4 w-32" />
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Skeleton className="h-12 w-32 rounded-xl" />
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          <div className="lg:col-span-2 space-y-8">
            <div className="flex justify-between px-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-24" />
            </div>
            <div className="space-y-4">
              {Array(4)
                .fill(0)
                .map((_, i) => (
                  <div
                    key={i}
                    className="card-premium p-6 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-4 flex-1">
                      <Skeleton className="h-10 w-10 rounded-xl" />
                      <div className="space-y-2 flex-1">
                        <Skeleton className="h-5 w-1/3" />
                        <Skeleton className="h-3 w-1/4" />
                      </div>
                    </div>
                    <Skeleton className="h-8 w-24 rounded-lg" />
                  </div>
                ))}
            </div>
          </div>
          <div className="space-y-8">
            <Skeleton className="h-4 w-32 px-2" />
            <Skeleton className="h-[400px] w-full rounded-2xl" />
          </div>
        </div>
      </div>
    );

  return (
    <div className="space-y-12 animate-in fade-in duration-700">
      {/* Tactical Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
        <div className="flex items-center gap-6">
          <Link
            to="/dashboard"
            className="p-3 bg-white/[0.02] border border-white/[0.05] rounded-2xl text-slate-500 hover:text-cyan hover:border-cyan/20 transition-all"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <div className="flex items-center gap-3 mb-2">
              <Database className="h-5 w-5 text-cyan" />
              <h1 className="text-3xl font-black text-white uppercase tracking-tight">
                {workspace?.name}
              </h1>
            </div>
            <p className="text-[13px] font-medium text-slate-500 max-w-xl line-clamp-1">
              Operational ID: <span className="text-cyan">{id}</span> &mdash;{" "}
              {workspace?.description}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-6 pr-6 border-r border-white/[0.05]">
            <div className="text-right">
              <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest leading-none mb-1">
                Protection Level
              </p>
              <span className="text-xs font-black text-green-500 uppercase tracking-tight">
                Node Encrypted
              </span>
            </div>
            <ShieldCheck className="h-6 w-6 text-green-500" />
          </div>
          <button className="btn-secondary">
            <Share2 className="h-4 w-4" />
            Relay Access
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* Left Column: Document Manifest */}
        <div className="lg:col-span-2 space-y-8">
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-4">
              <input
                type="checkbox"
                className="w-4 h-4 rounded border-white/10 bg-white/5 checked:bg-cyan focus:ring-0 focus:ring-offset-0 transition-all cursor-pointer"
                checked={
                  selectedIds.length === documents.length &&
                  documents.length > 0
                }
                onChange={toggleSelectAll}
              />
              <h2 className="text-sm font-black text-white uppercase tracking-[0.3em]">
                Data Manifest
              </h2>
            </div>
            <span className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">
              {documents.length} Data Packets
            </span>
          </div>

          {/* Bulk Actions Bar */}
          {selectedIds.length > 0 && (
            <div className="card-premium !bg-cyan/10 !border-cyan/20 py-4 px-8 flex items-center justify-between animate-in slide-in-from-top-4 duration-500">
              <div className="flex items-center gap-6">
                <span className="text-[10px] font-black text-cyan uppercase tracking-[0.2em]">
                  Selection: {selectedIds.length} Items
                </span>
                <button
                  className="text-[10px] font-black text-white uppercase tracking-widest hover:text-cyan transition-colors"
                  onClick={() => setSelectedIds([])}
                >
                  Cancel
                </button>
              </div>
              <button
                onClick={handleBulkDelete}
                disabled={isBulkDeleting}
                className="px-6 py-2 bg-red-500/10 border border-red-500/20 text-red-500 text-[10px] font-black uppercase tracking-widest hover:bg-red-500/20 transition-all flex items-center gap-2 rounded-xl"
              >
                {isBulkDeleting ? (
                  <Activity className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
                Purge Selected
              </button>
            </div>
          )}

          <div className="space-y-4">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className={clsx(
                  "card-premium p-6 group transition-all flex items-center gap-6",
                  selectedIds.includes(doc.id)
                    ? "bg-cyan/[0.03] border-cyan/30 shadow-glow-cyan/5"
                    : "card-hover",
                )}
              >
                <div className="flex items-center gap-4">
                  <input
                    type="checkbox"
                    className="w-4 h-4 rounded border-white/10 bg-white/5 checked:bg-cyan focus:ring-0 focus:ring-offset-0 transition-all cursor-pointer"
                    checked={selectedIds.includes(doc.id)}
                    onChange={() => toggleSelect(doc.id)}
                  />
                  <div
                    className={clsx(
                      "p-4 rounded-xl bg-obsidian-lighter border border-white/[0.05] transition-all shadow-inner-glow",
                      selectedIds.includes(doc.id)
                        ? "text-cyan border-cyan/20"
                        : "text-slate-500 group-hover:text-cyan group-hover:border-cyan/10",
                    )}
                  >
                    <FileText className="h-6 w-6" />
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-1">
                    <h4 className="text-sm font-black text-white uppercase tracking-tight truncate">
                      {doc.filename}
                    </h4>
                    {doc.checksum ? (
                      <div className="flex items-center gap-1 px-2 py-0.5 rounded bg-green-500/10 border border-green-500/20 text-[8px] font-black text-green-500 uppercase tracking-widest">
                        <ShieldCheck className="h-2.5 w-2.5" />
                        Verified
                      </div>
                    ) : (
                      <div className="flex items-center gap-1 px-2 py-0.5 rounded bg-red-500/10 border border-red-500/20 text-[8px] font-black text-red-500 uppercase tracking-widest">
                        <Activity className="h-2.5 w-2.5" />
                        Untrusted
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-4 text-[10px] font-bold text-slate-600 uppercase tracking-widest">
                    <span className="flex items-center gap-1.5">
                      <HardDrive className="h-3 w-3" />{" "}
                      {formatSize(doc.size_bytes)}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Clock className="h-3 w-3" />{" "}
                      {new Date(doc.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => handleDownload(doc.id, doc.filename)}
                    className="p-3 text-slate-700 hover:text-cyan hover:bg-cyan/5 rounded-xl transition-all"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteDoc(doc.id)}
                    className="p-3 text-slate-700 hover:text-red-500 hover:bg-red-500/5 rounded-xl transition-all"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}

            {documents.length === 0 && (
              <div className="py-20 card-premium flex flex-col items-center justify-center text-center opacity-40">
                <FileText className="h-12 w-12 text-slate-500 mb-4" />
                <p className="text-[10px] font-black text-slate-600 uppercase tracking-[0.4em]">
                  Sector Empty &mdash; Awaiting Uplink
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Uplink Console */}
        <div className="space-y-8">
          <h2 className="text-sm font-black text-white uppercase tracking-[0.3em] px-2">
            Uplink Console
          </h2>

          <div className="card-premium border-dashed border-white/[0.08] hover:border-cyan/20 transition-all">
            <form onSubmit={handleUpload} className="space-y-6">
              <div className="relative group/upload">
                <input
                  type="file"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
                <div className="p-10 border-2 border-dashed border-white/[0.05] rounded-2xl flex flex-col items-center justify-center text-center group-hover/upload:bg-cyan/5 transition-all">
                  <div className="p-4 rounded-full bg-cyan/5 border border-cyan/10 text-cyan mb-6 group-hover/upload:scale-110 transition-transform">
                    <Upload className="h-8 w-8" />
                  </div>
                  <p className="text-xs font-black text-white uppercase tracking-tight mb-2">
                    {file ? file.name : "Select Tactical Data"}
                  </p>
                  <p className="text-[10px] font-bold text-slate-600 uppercase tracking-[0.2em]">
                    Drag and drop or browse uplink
                  </p>
                </div>
              </div>

              <button
                type="submit"
                disabled={!file || uploading}
                className="btn-primary w-full justify-center py-5 disabled:opacity-30 disabled:hover:shadow-none"
              >
                {uploading ? (
                  <div className="flex items-center gap-3">
                    <Activity className="h-4 w-4 animate-spin text-slate-950" />
                    <span>Transmitting Data...</span>
                  </div>
                ) : (
                  <span className="flex items-center gap-2">
                    <Upload className="h-4 w-4" />
                    Initiate Upload
                  </span>
                )}
              </button>
            </form>
          </div>

          {/* Security Console */}
          <div className="card-premium mb-8 bg-gradient-to-br from-obsidian-card to-white/[0.01]">
            <div className="flex items-center gap-3 mb-6">
              <Lock className="h-4 w-4 text-cyan" />
              <h3 className="text-xs font-black text-white uppercase tracking-[0.2em]">
                Security Protocol
              </h3>
            </div>
            <div className="space-y-4">
              {[
                { label: "Encryption", status: "AES-256-GCM", active: true },
                {
                  label: "Access Control",
                  status: "Identity Map",
                  active: true,
                },
                { label: "Auditing", status: "Live Logs", active: false },
              ].map((protocol, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-3 bg-white/[0.02] border border-white/[0.05] rounded-xl text-[10px] font-bold uppercase tracking-widest"
                >
                  <span className="text-slate-500">{protocol.label}</span>
                  <span
                    className={protocol.active ? "text-cyan" : "text-slate-700"}
                  >
                    {protocol.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Member Management - Gated by RBAC */}
          {(user?.role === "admin" ||
            members.find((m) => m.username === user?.sub)?.role === "owner" ||
            members.find((m) => m.username === user?.sub)?.role ===
              "admin") && (
            <div className="space-y-8 animate-in slide-in-from-bottom-8 duration-700 delay-150">
              <h2 className="text-sm font-black text-white uppercase tracking-[0.3em] px-2">
                Personnel Manifest
              </h2>

              <div className="card-premium">
                <form onSubmit={handleAddMember} className="space-y-4 mb-8">
                  <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1 ml-1">
                    Uplink Authorization
                  </p>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="text"
                      placeholder="USERNAME"
                      className="input-primary flex-1 py-3 text-xs"
                      value={inviteUsername}
                      onChange={(e) => setInviteUsername(e.target.value)}
                    />
                    <select
                      className="input-primary py-3 text-xs min-w-[120px] appearance-none"
                      value={inviteRole}
                      onChange={(e) => setInviteRole(e.target.value)}
                    >
                      <option value="member">MEMBER</option>
                      <option value="viewer">VIEWER</option>
                      <option value="admin">ADMIN</option>
                    </select>
                    <button
                      type="submit"
                      disabled={isInviting || !inviteUsername}
                      className="btn-primary py-3 px-6 text-[9px] min-w-[120px] justify-center"
                    >
                      {isInviting ? "AUTHORIZING..." : "LINK IDENTITY"}
                    </button>
                  </div>
                </form>

                <div className="space-y-3">
                  <p className="text-[9px] font-black text-slate-600 uppercase tracking-widest mb-4 ml-1">
                    Verified Personnel
                  </p>
                  {members.map((member) => (
                    <div
                      key={member.id}
                      className="flex items-center justify-between p-4 bg-white/[0.02] border border-white/[0.05] rounded-2xl group hover:bg-white/[0.04] transition-all"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-8 h-8 rounded-lg bg-obsidian-lighter border border-white/[0.05] flex items-center justify-center text-cyan shadow-inner-glow">
                          <Activity className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-xs font-black text-white uppercase tracking-tight leading-none mb-1">
                            {member.username}
                          </p>
                          <p className="text-[9px] font-bold text-slate-600 uppercase tracking-widest">
                            Clearance:{" "}
                            <span className="text-cyan/80">{member.role}</span>
                          </p>
                        </div>
                      </div>
                      {member.role !== "owner" && (
                        <button
                          onClick={() =>
                            handleRemoveMember(member.user_id, member.username)
                          }
                          className="p-2 text-slate-700 hover:text-red-500 hover:bg-red-500/5 rounded-lg transition-all"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default WorkspaceDetail;
