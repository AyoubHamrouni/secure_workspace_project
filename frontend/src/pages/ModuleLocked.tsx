import { Link } from 'react-router-dom';
import { Lock, ShieldAlert, ArrowLeft, Terminal } from 'lucide-react';

interface ModuleLockedProps {
  moduleName?: string;
}

const ModuleLocked = ({ moduleName = 'Tactical Module' }: ModuleLockedProps) => {
  return (
    <div className="h-full flex flex-col items-center justify-center space-y-12 animate-in fade-in zoom-in duration-700">
      {/* Visual Indicator */}
      <div className="relative">
        <div className="absolute inset-0 bg-cyan/20 blur-3xl rounded-full scale-150 animate-pulse-glow" />
        <div className="relative p-8 rounded-3xl bg-obsidian-card border border-cyan/20 shadow-glow-cyan flex items-center justify-center">
           <Lock className="h-16 w-16 text-cyan animate-pulse" />
        </div>
        <div className="absolute -top-4 -right-4 p-3 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-500">
           <ShieldAlert className="h-6 w-6" />
        </div>
      </div>

      {/* Content */}
      <div className="text-center space-y-6 max-w-xl">
        <div className="space-y-2">
           <div className="flex items-center justify-center gap-3">
              <div className="h-[1px] w-12 bg-red-500/30" />
              <span className="text-[11px] font-black text-red-500 uppercase tracking-[0.4em]">Tactical Restriction</span>
              <div className="h-[1px] w-12 bg-red-500/30" />
           </div>
           <h1 className="text-4xl font-black text-white uppercase tracking-tighter">
             {moduleName} <span className="text-cyan">Offline</span>
           </h1>
        </div>
        
        <p className="text-slate-500 font-medium leading-relaxed uppercase tracking-widest text-[10px]">
          Access to this sector is currently offline. High-level encryption key required for decryption. 
          Please consult your network operator for authentication clearance.
        </p>

        <div className="pt-8 flex flex-col items-center gap-6">
           <Link 
             to="/dashboard" 
             className="btn-primary group !px-12"
           >
             <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
             Return to Control Center
           </Link>

           <div className="flex items-center gap-3 py-3 px-6 rounded-xl bg-white/[0.02] border border-white/[0.05]">
              <Terminal className="h-3.5 w-3.5 text-slate-700" />
              <span className="text-[9px] font-bold text-slate-600 uppercase tracking-[0.3em]">Protocol Error: ACCESS_LAYER_RESTRICTED</span>
           </div>
        </div>
      </div>
    </div>
  );
};

export default ModuleLocked;
