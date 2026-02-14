import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCcw, Home } from 'lucide-react';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
}

class CyberErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false
  };

  public static getDerivedStateFromError(_: Error): State {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[400px] flex items-center justify-center p-12">
          <div className="card-premium max-w-lg w-full p-12 text-center space-y-8 animate-in zoom-in-95 duration-500">
             <div className="relative mx-auto w-20 h-20">
                <div className="absolute inset-0 bg-red-500/20 blur-2xl rounded-full animate-pulse" />
                <div className="relative flex items-center justify-center w-20 h-20 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-500">
                   <AlertTriangle className="h-10 w-10" />
                </div>
             </div>
             <div>
                <h2 className="text-2xl font-black text-white uppercase tracking-tight mb-3">Critical Fault Detected</h2>
                <p className="text-sm text-slate-500 uppercase font-bold tracking-widest leading-relaxed">
                  The obsidian protocol encountered an unhandled exception. Tactical data flow interrupted.
                </p>
             </div>
             <div className="flex gap-4">
                <button 
                  onClick={() => window.location.reload()}
                  className="btn-secondary flex-1 justify-center gap-3"
                >
                  <RefreshCcw className="h-4 w-4" />
                  Reset Uplink
                </button>
                <a 
                  href="/dashboard"
                  className="btn-primary flex-1 justify-center gap-3 bg-red-500/10 border-red-500/20 text-red-500 hover:bg-red-500/20 shadow-none"
                >
                  <Home className="h-4 w-4" />
                  Base Camp
                </a>
             </div>
             <div className="pt-6 border-t border-white/[0.03]">
                <p className="text-[9px] font-black text-slate-800 uppercase tracking-[0.4em]">Error Reference: 0x833-VOID</p>
             </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default CyberErrorBoundary;
