import { useState, useEffect } from 'react';
import api from '../api/client';
import { Plus, Share2, HardDrive, Activity, ShieldCheck, Database, Layout, ArrowRight, Terminal, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import Skeleton from '../components/Skeleton';

interface Workspace {
  id: number;
  name: string;
  description: string;
  is_public: boolean;
  owner_id: number;
}

const Dashboard = () => {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchWorkspaces();
  }, []);

  const fetchWorkspaces = async () => {
    try {
      const response = await api.get('/workspaces/');
      setWorkspaces(response.data);
    } catch (error) {
      console.error('Error fetching workspaces:', error);
    } finally {
      setLoading(false);
    }
  };

  const createWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/workspaces/', {
        name: newName,
        description: newDesc,
      });
      setNewName('');
      setNewDesc('');
      setShowModal(false);
      fetchWorkspaces();
    } catch (error) {
      console.error('Error creating workspace:', error);
    }
  };

  return (
    <div className="space-y-12 animate-in fade-in duration-1000">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
        <div>
           <h1 className="text-5xl font-black text-white leading-none tracking-tighter uppercase">
            Control<span className="text-cyan ml-3">Center</span>
          </h1>
          <div className="mt-4 flex items-center gap-4 text-slate-500">
             <div className="flex items-center gap-2 px-3 py-1 bg-white/[0.03] border border-white/[0.05] rounded-full">
                <div className="h-1.5 w-1.5 rounded-full bg-cyan shadow-[0_0_8px_rgba(0,224,255,0.4)] animate-pulse" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Node Sync Active</span>
             </div>
             <div className="h-4 w-[1px] bg-white/[0.05]" />
             <span className="text-[11px] font-bold uppercase tracking-[0.2em] opacity-40">Obsidian Protocol 2.1a</span>
          </div>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="btn-primary"
        >
          <Plus className="h-4 w-4" />
          Initialize Node
        </button>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: 'Active Sectors', value: workspaces.length, icon: Database, color: 'text-cyan' },
          { label: 'Network Relays', value: '12', icon: Share2, color: 'text-blue-500' },
          { label: 'Sector Density', value: '84%', icon: HardDrive, color: 'text-purple-500' },
          { label: 'Encryption Level', value: 'ULTRA', icon: ShieldCheck, color: 'text-green-500' },
        ].map((stat, i) => (
          <div key={i} className="card-premium group hover:border-white/[0.08] transition-all duration-300">
            <div className="flex items-center justify-between mb-4">
               <div className={`p-2.5 rounded-xl bg-obsidian-lighter border border-white/[0.05] ${stat.color} group-hover:scale-110 transition-transform`}>
                  <stat.icon className="h-5 w-5" />
               </div>
               <Activity className="h-4 w-4 text-slate-800" />
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-600 uppercase tracking-[0.2em] mb-1">{stat.label}</p>
              <h3 className="text-2xl font-black text-white tracking-tight">{stat.value}</h3>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-12">
        {/* Nodes Section */}
        <div className="xl:col-span-2 space-y-8">
           <div className="flex items-center justify-between px-2">
              <h2 className="text-sm font-black text-white uppercase tracking-[0.3em]">Node Network</h2>
              <span className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">{workspaces.length} Sectors Established</span>
           </div>
           
           <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
             {loading ? (
               Array(4).fill(0).map((_, i) => (
                 <div key={i} className="card-premium p-6 space-y-6">
                    <div className="flex justify-between">
                       <Skeleton className="h-14 w-14 rounded-2xl" />
                       <Skeleton className="h-5 w-5 rounded-lg" />
                    </div>
                    <div className="space-y-3">
                       <Skeleton className="h-6 w-3/4" />
                       <Skeleton className="h-4 w-full" />
                    </div>
                    <div className="pt-6 border-t border-white/[0.03] flex justify-between items-center">
                       <Skeleton className="h-3 w-24" />
                       <Skeleton className="h-3 w-12" />
                    </div>
                 </div>
               ))
             ) : (
               workspaces.map((ws) => (
                 <Link
                   key={ws.id}
                   to={`/workspace/${ws.id}`}
                   className="card-premium group card-hover flex flex-col h-full"
                 >
                   <div className="flex items-start justify-between mb-8">
                     <div className="p-4 rounded-2xl bg-cyan/5 border border-cyan/10 text-cyan shadow-inner-glow group-hover:shadow-[0_0_30px_rgba(34,211,238,0.1)] transition-all">
                       <Layout className="h-6 w-6" />
                     </div>
                     <ArrowRight className="h-5 w-5 text-slate-800 group-hover:text-cyan group-hover:translate-x-1 transition-all" />
                   </div>
                   
                   <div className="flex-1">
                     <h3 className="text-xl font-black text-white mb-2 uppercase tracking-tight group-hover:text-cyan transition-colors">{ws.name}</h3>
                     <p className="text-[13px] font-medium text-slate-500 leading-relaxed line-clamp-2 mb-6">
                       {ws.description || "Sector parameters not defined for this node."}
                     </p>
                   </div>

                   <div className="pt-6 border-t border-white/[0.03] flex items-center justify-between">
                      <div className="flex items-center gap-2">
                         <div className="h-1.5 w-1.5 rounded-full bg-cyan shadow-[0_0_5px_rgba(0,224,255,0.5)]" />
                         <span className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">Sector Protected</span>
                      </div>
                      <span className="text-[9px] font-black text-slate-700 uppercase">Packets: {ws.id * 12}</span>
                   </div>
                 </Link>
               ))
             )}
             
             {workspaces.length === 0 && !loading && (
               <div className="col-span-full py-20 card-premium flex flex-col items-center justify-center text-center">
                 <div className="h-16 w-16 bg-white/[0.02] border border-white/[0.05] rounded-full flex items-center justify-center mb-6 opacity-40">
                    <Database className="h-8 w-8 text-slate-500" />
                 </div>
                 <h3 className="text-lg font-black text-white uppercase tracking-tight mb-2">0 Sectors Established</h3>
                 <p className="text-sm text-slate-600 max-w-xs uppercase font-bold tracking-widest text-[10px]">Initialize your first sector to begin secure operations.</p>
               </div>
             )}
           </div>
        </div>

        {/* Tactical Feed Sidebar */}
        <div className="space-y-8">
           <h2 className="text-sm font-black text-white uppercase tracking-[0.3em] px-2 text-center">Tactical Feed</h2>
           <div className="card-premium h-[500px] flex flex-col p-0 overflow-hidden">
              <div className="p-4 border-b border-white/[0.03] flex items-center gap-3 bg-white/[0.01]">
                 <Terminal className="h-4 w-4 text-cyan" />
                 <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Live Node Logs</span>
              </div>
              <div className="flex-1 overflow-y-auto p-6 space-y-4 font-data text-[11px] custom-scrollbar">
                 {[
                   { time: '12:45:01', msg: 'Identity Handshake Confirmed', type: 'system' },
                   { time: '12:45:04', msg: 'Sector-01 Uplink Stable', type: 'success' },
                   { time: '12:47:22', msg: 'AES-256 Rotation Complete', type: 'system' },
                   { time: '12:48:10', msg: 'Node Cluster Synced', type: 'system' },
                   { time: '12:50:05', msg: 'Scanning for Data Packets...', type: 'process' },
                 ].map((log, i) => (
                   <div key={i} className="flex gap-4 opacity-60 hover:opacity-100 transition-opacity">
                      <span className="text-slate-700 shrink-0">[{log.time}]</span>
                      <span className={clsx(
                        "text-slate-400",
                        log.type === 'success' && "text-cyan",
                        log.type === 'process' && "animate-pulse"
                      )}>{log.msg}</span>
                   </div>
                 ))}
              </div>
              <div className="bg-cyan/5 border-t border-cyan/10 p-3 px-6 flex items-center justify-between">
                 <span className="text-[9px] font-black text-cyan uppercase tracking-[0.3em] animate-pulse">Monitoring...</span>
                 <div className="flex gap-1">
                    <div className="h-1 w-1 rounded-full bg-cyan/40" />
                    <div className="h-1 w-1 rounded-full bg-cyan/40 shadow-glow-cyan" />
                    <div className="h-1 w-1 rounded-full bg-cyan/40" />
                 </div>
              </div>
           </div>
        </div>
      </div>

      {/* Initialization Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 sm:p-0">
          <div className="absolute inset-0 bg-obsidian/80 backdrop-blur-xl animate-in fade-in duration-300" onClick={() => setShowModal(false)} />
          <div className="relative w-full max-w-xl animate-in fade-in slide-in-from-bottom-8 duration-500">
            <div className="card-premium !bg-obsidian-card p-10 border-white/10 shadow-[0_0_100px_rgba(0,0,0,0.5)]">
               <div className="flex items-center justify-between mb-10">
                  <div className="flex items-center gap-4">
                     <div className="p-3 rounded-xl bg-cyan/10 border border-cyan/20 text-cyan">
                        <Plus className="h-5 w-5" />
                     </div>
                     <h3 className="text-2xl font-black text-white uppercase tracking-tight">Establish Node</h3>
                  </div>
                  <button onClick={() => setShowModal(false)} className="text-slate-600 hover:text-white p-2">
                     <X className="h-6 w-6" />
                  </button>
               </div>

               <form onSubmit={createWorkspace} className="space-y-8">
                  <div className="space-y-3">
                     <label className="label-caps">Node Identity</label>
                     <input
                        autoFocus
                        type="text"
                        placeholder="e.g. ALPHA-SECTOR-09"
                        className="input-primary w-full"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        required
                     />
                  </div>
                  <div className="space-y-3">
                     <label className="label-caps">Sector Parameters</label>
                     <textarea
                        placeholder="Define operational boundaries and security protocols..."
                        rows={4}
                        className="input-primary w-full resize-none"
                        value={newDesc}
                        onChange={(e) => setNewDesc(e.target.value)}
                     />
                  </div>
                  <div className="flex gap-4 pt-4">
                    <button
                      type="button"
                      onClick={() => setShowModal(false)}
                      className="btn-secondary flex-1"
                    >
                      Terminate
                    </button>
                    <button
                      type="submit"
                      className="btn-primary flex-1 justify-center shadow-glow-cyan-btn"
                    >
                      Initialize Sector
                    </button>
                  </div>
               </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
