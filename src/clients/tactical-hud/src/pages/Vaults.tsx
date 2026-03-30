import { useState, useEffect } from "react";
import {
  Database,
  Search,
  Download,
  Trash2,
  Filter,
  FileText,
  HardDrive,
  Shield,
  Package,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import api from "../api/client";
import clsx from "clsx";
import Skeleton from "../components/Skeleton";

interface Document {
  id: number;
  filename: string;
  workspace_id: number;
  size_bytes: number;
  mime_type: string;
  created_at: string;
  checksum?: string;
}

const Vaults = () => {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      const response = await api.get("/documents");
      setDocuments(response.data);
    } catch (error) {
      console.error("Error fetching global archives:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (docId: number) => {
    if (
      !window.confirm("Protocol Override: Confirm permanent archival deletion?")
    )
      return;
    try {
      await api.delete(`/documents/${docId}`);
      setDocuments((docs) => docs.filter((d) => d.id !== docId));
      setSelectedIds((prev) => prev.filter((id) => id !== docId));
    } catch (error) {
      console.error("Deletion failed:", error);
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
        selectedIds.map((id) => api.delete(`/documents/${id}`)),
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
    if (selectedIds.length === filteredDocs.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredDocs.map((doc) => doc.id));
    }
  };

  const handleDownload = async (docId: number, filename: string) => {
    try {
      const response = await api.get(`/documents/${docId}/download`, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error("Download failed:", error);
    }
  };

  const filteredDocs = documents.filter((doc) =>
    doc.filename.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const formatSize = (bytes: number) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-1000">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
        <div className="flex items-center gap-6">
          <div className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-400 shadow-[0_0_30px_rgba(59,130,246,0.1)]">
            <Database className="h-8 w-8" />
          </div>
          <div>
            <h1 className="text-4xl font-black text-white uppercase tracking-tighter">
              Secure<span className="text-blue-500 ml-2">Vaults</span>
            </h1>
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-[0.3em] mt-1">
              Cross-Sector Data Archives
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative group min-w-[300px]">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-600 group-focus-within:text-blue-400 transition-colors" />
            <input
              type="text"
              placeholder="SEARCH DATA PACKETS..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-primary w-full pl-12 text-xs font-black tracking-widest uppercase placeholder:text-slate-800"
            />
          </div>
          <button className="btn-secondary !bg-blue-500/5 !border-blue-500/10 !text-blue-500 hover:!bg-blue-500/10">
            <Filter className="h-4 w-4" />
            Filter
          </button>
        </div>
      </div>

      {/* Global Stat Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          {
            label: "Total Packets",
            value: documents.length,
            icon: Package,
            color: "text-blue-400",
          },
          {
            label: "Global Volume",
            value: formatSize(
              documents.reduce((acc, d) => acc + d.size_bytes, 0),
            ),
            icon: HardDrive,
            color: "text-purple-400",
          },
          {
            label: "Encryption Grade",
            value: "ULTRA-AES",
            icon: Shield,
            color: "text-cyan",
          },
        ].map((stat, i) => (
          <div
            key={i}
            className="card-premium py-6 flex items-center gap-6 group hover:border-white/10 transition-colors"
          >
            <div
              className={clsx(
                "p-3 rounded-xl bg-white/[0.02] border border-white/[0.05]",
                stat.color,
              )}
            >
              <stat.icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[9px] font-black text-slate-600 uppercase tracking-widest">
                {stat.label}
              </p>
              <p className="text-xl font-black text-white">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Bulk Actions Bar */}
      {selectedIds.length > 0 && (
        <div className="card-premium !bg-blue-500/10 !border-blue-500/20 py-4 px-8 flex items-center justify-between animate-in slide-in-from-top-4 duration-500 sticky top-28 z-20 backdrop-blur-md">
          <div className="flex items-center gap-6">
            <span className="text-[10px] font-black text-blue-400 uppercase tracking-[0.2em]">
              Selected Packets: {selectedIds.length}
            </span>
            <div className="h-4 w-[1px] bg-blue-500/20" />
            <button
              className="text-[10px] font-black text-white uppercase tracking-widest hover:text-blue-400 transition-colors"
              onClick={() => setSelectedIds([])}
            >
              Cancel
            </button>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={handleBulkDelete}
              disabled={isBulkDeleting}
              className="btn-secondary !px-6 !py-2 !bg-red-500/10 !border-red-500/20 !text-red-500 hover:!bg-red-500/20 transition-all flex items-center gap-2"
            >
              {isBulkDeleting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
              Purge Archives
            </button>
          </div>
        </div>
      )}

      {/* Main Archives List */}
      <div className="card-premium !p-0 overflow-hidden relative">
        <div className="hidden lg:grid grid-cols-12 gap-4 p-6 border-b border-white/[0.03] bg-white/[0.01] items-center">
          <div className="col-span-1 flex justify-center">
            <input
              type="checkbox"
              className="w-4 h-4 rounded border-white/10 bg-white/5 checked:bg-blue-500 focus:ring-0 focus:ring-offset-0 transition-all cursor-pointer"
              checked={
                selectedIds.length === filteredDocs.length &&
                filteredDocs.length > 0
              }
              onChange={toggleSelectAll}
            />
          </div>
          <div className="col-span-4 text-[10px] font-black text-slate-600 uppercase tracking-[0.3em]">
            Identity / Name
          </div>
          <div className="col-span-2 text-[10px] font-black text-slate-600 uppercase tracking-[0.3em]">
            Integrity
          </div>
          <div className="col-span-2 text-[10px] font-black text-slate-600 uppercase tracking-[0.3em]">
            Density
          </div>
          <div className="col-span-3 text-right text-[10px] font-black text-slate-600 uppercase tracking-[0.3em]">
            Operational Actions
          </div>
        </div>

        <div className="divide-y divide-white/[0.02]">
          {loading ? (
            Array(6)
              .fill(0)
              .map((_, i) => (
                <div key={i} className="p-6 grid grid-cols-12 gap-4">
                  <div className="col-span-6 flex items-center gap-4 pl-12">
                    <Skeleton className="h-10 w-10 rounded-xl" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-48" />
                      <Skeleton className="h-3 w-32" />
                    </div>
                  </div>
                  <div className="col-span-2 flex items-center">
                    <Skeleton className="h-4 w-20" />
                  </div>
                  <div className="col-span-1 flex items-center">
                    <Skeleton className="h-4 w-12" />
                  </div>
                  <div className="col-span-3 flex justify-end gap-2">
                    <Skeleton className="h-10 w-32" />
                  </div>
                </div>
              ))
          ) : filteredDocs.length > 0 ? (
            filteredDocs.map((doc) => (
              <div
                key={doc.id}
                className={clsx(
                  "group transition-colors p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-4 items-center",
                  selectedIds.includes(doc.id)
                    ? "bg-blue-500/[0.03]"
                    : "hover:bg-white/[0.01]",
                )}
              >
                {/* Checkbox */}
                <div className="hidden lg:flex lg:col-span-1 justify-center">
                  <input
                    type="checkbox"
                    className="w-4 h-4 rounded border-white/10 bg-white/5 checked:bg-blue-500 focus:ring-0 focus:ring-offset-0 transition-all cursor-pointer"
                    checked={selectedIds.includes(doc.id)}
                    onChange={() => toggleSelect(doc.id)}
                  />
                </div>

                {/* Name & Type */}
                <div className="lg:col-span-4 flex items-center gap-4">
                  <div
                    className={clsx(
                      "p-3 rounded-xl bg-obsidian-lighter border border-white/[0.05] transition-all",
                      selectedIds.includes(doc.id)
                        ? "text-blue-400 border-blue-500/30"
                        : "text-slate-500 group-hover:text-blue-400 group-hover:border-blue-500/20",
                    )}
                  >
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h4
                      className={clsx(
                        "text-[15px] font-bold text-white truncate uppercase tracking-tight transition-colors",
                        selectedIds.includes(doc.id)
                          ? "text-blue-400"
                          : "group-hover:text-blue-400",
                      )}
                    >
                      {doc.filename}
                    </h4>
                    <p className="text-[10px] font-bold text-slate-600 uppercase tracking-[0.2em] mt-1">
                      {doc.mime_type || "Unknown Type"} &bull;{" "}
                      {new Date(doc.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                {/* Integrity Status */}
                <div className="lg:col-span-2">
                  {doc.checksum ? (
                    <div className="flex items-center gap-2 group/integrity">
                      <div className="w-6 h-6 rounded-lg bg-green-500/10 border border-green-500/20 flex items-center justify-center text-green-500 shadow-[0_0_10px_rgba(34,197,94,0.1)]">
                        <Shield className="h-3 w-3" />
                      </div>
                      <span className="text-[10px] font-black text-green-500 uppercase tracking-[0.2em]">
                        Verified
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-500">
                        <AlertTriangle className="h-3 w-3" />
                      </div>
                      <span className="text-[10px] font-black text-red-500 uppercase tracking-[0.2em]">
                        Unverified
                      </span>
                    </div>
                  )}
                </div>

                {/* Size */}
                <div className="lg:col-span-2">
                  <span className="font-data text-xs text-slate-500 tracking-tighter">
                    {formatSize(doc.size_bytes)}
                  </span>
                </div>

                {/* Actions */}
                <div className="lg:col-span-3 flex items-center justify-end gap-3">
                  <button
                    onClick={() => handleDownload(doc.id, doc.filename)}
                    className="btn-secondary !px-4 !py-2 hover:!text-cyan hover:!border-cyan/30"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Extract
                  </button>
                  <button
                    onClick={() => handleDelete(doc.id)}
                    className="p-2.5 rounded-xl bg-red-500/5 border border-red-500/10 text-red-900 group-hover:text-red-500 hover:bg-red-500/10 transition-all"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="py-24 flex flex-col items-center justify-center text-center opacity-40">
              <Package className="h-16 w-16 text-slate-700 mb-6" />
              <h3 className="text-xl font-black text-white uppercase tracking-tighter mb-2">
                Central Archives Empty
              </h3>
              <p className="text-[11px] font-bold text-slate-600 uppercase tracking-[0.3em]">
                No data packets detected across all sectors.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Footer Notice */}
      <div className="flex items-center justify-center gap-4 text-slate-700">
        <div className="h-[1px] w-12 bg-white/[0.03]" />
        <span className="text-[9px] font-black uppercase tracking-[0.5em]">
          Obsidian Vault Protocol v4.0
        </span>
        <div className="h-[1px] w-12 bg-white/[0.03]" />
      </div>
    </div>
  );
};

export default Vaults;
