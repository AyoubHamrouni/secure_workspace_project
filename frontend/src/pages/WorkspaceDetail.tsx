import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { 
    ArrowLeft, Upload, FileText, Download, Trash2, 
    ShieldCheck, Database, Activity, Clock, HardDrive,
    Lock, Share2
} from 'lucide-react';
import Skeleton from '../components/Skeleton';

interface Document {
  id: number;
  filename: string;
  content_type: string;
  size: number;
  created_at: string;
}

interface Workspace {
  id: number;
  name: string;
  description: string;
}

const WorkspaceDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchWorkspaceData();
  }, [id]);

  const fetchWorkspaceData = async () => {
    try {
      const [wsRes, docsRes] = await Promise.all([
        api.get(`/workspaces/${id}`),
        api.get(`/workspaces/${id}/documents/`)
      ]);
      setWorkspace(wsRes.data);
      setDocuments(docsRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      await api.post(`/workspaces/${id}/documents/`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setFile(null);
      fetchWorkspaceData();
    } catch (error) {
      console.error('Error uploading file:', error);
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (docId: number, filename: string) => {
    try {
      const response = await api.get(`/workspaces/documents/${docId}/download`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Error downloading file:', error);
    }
  };

  const handleDeleteDoc = async (docId: number) => {
    if (!window.confirm('Confirm permanent deletion of this data packet?')) return;
    try {
      await api.delete(`/workspaces/documents/${docId}`);
      fetchWorkspaceData();
    } catch (error) {
      console.error('Error deleting document:', error);
    }
  };

  if (loading) return (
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
              {Array(4).fill(0).map((_, i) => (
                <div key={i} className="card-premium p-6 flex items-center justify-between">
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
                 <h1 className="text-3xl font-black text-white uppercase tracking-tight">{workspace?.name}</h1>
              </div>
              <p className="text-[13px] font-medium text-slate-500 max-w-xl line-clamp-1">Operational ID: <span className="text-cyan">{id}</span> &mdash; {workspace?.description}</p>
           </div>
        </div>

        <div className="flex items-center gap-4">
           <div className="hidden sm:flex items-center gap-6 pr-6 border-r border-white/[0.05]">
              <div className="text-right">
                 <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest leading-none mb-1">Protection Level</p>
                 <span className="text-xs font-black text-green-500 uppercase tracking-tight">Node Encrypted</span>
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
              <h2 className="text-sm font-black text-white uppercase tracking-[0.3em]">Data Manifest</h2>
              <span className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">{documents.length} Data Packets</span>
           </div>

           <div className="space-y-4">
             {documents.map((doc) => (
                <div key={doc.id} className="card-premium p-6 group card-hover flex items-center gap-6">
                   <div className="p-4 rounded-xl bg-obsidian-lighter border border-white/[0.05] text-slate-500 group-hover:text-cyan group-hover:border-cyan/10 transition-all shadow-inner-glow">
                      <FileText className="h-6 w-6" />
                   </div>
                   <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-black text-white uppercase tracking-tight truncate mb-1">{doc.filename}</h4>
                      <div className="flex items-center gap-4 text-[10px] font-bold text-slate-600 uppercase tracking-widest">
                         <span className="flex items-center gap-1.5"><HardDrive className="h-3 w-3" /> {(doc.size / 1024).toFixed(1)} KB</span>
                         <span className="flex items-center gap-1.5"><Clock className="h-3 w-3" /> {new Date(doc.created_at).toLocaleDateString()}</span>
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
                   <p className="text-[10px] font-black text-slate-600 uppercase tracking-[0.4em]">Sector Empty &mdash; Awaiting Uplink</p>
                </div>
             )}
           </div>
        </div>

        {/* Right Column: Uplink Console */}
        <div className="space-y-8">
           <h2 className="text-sm font-black text-white uppercase tracking-[0.3em] px-2">Uplink Console</h2>
           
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
                      <p className="text-[10px] font-bold text-slate-600 uppercase tracking-[0.2em]">Drag and drop or browse uplink</p>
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
           <div className="card-premium bg-gradient-to-br from-obsidian-card to-white/[0.01]">
              <div className="flex items-center gap-3 mb-6">
                 <Lock className="h-4 w-4 text-cyan" />
                 <h3 className="text-xs font-black text-white uppercase tracking-[0.2em]">Security Protocol</h3>
              </div>
              <div className="space-y-4">
                 {[
                   { label: 'Encryption', status: 'AES-256-GCM', active: true },
                   { label: 'Access Control', status: 'Identity Map', active: true },
                   { label: 'Auditing', status: 'Live Logs', active: false },
                 ].map((protocol, i) => (
                    <div key={i} className="flex items-center justify-between p-3 bg-white/[0.02] border border-white/[0.05] rounded-xl text-[10px] font-bold uppercase tracking-widest">
                       <span className="text-slate-500">{protocol.label}</span>
                       <span className={protocol.active ? "text-cyan" : "text-slate-700"}>{protocol.status}</span>
                    </div>
                 ))}
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};

export default WorkspaceDetail;
