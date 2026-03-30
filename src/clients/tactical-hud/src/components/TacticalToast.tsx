import React from "react";
import { useToast } from "../context/ToastContext";
import { type Toast as ToastType } from "../types/toast";
import { AlertCircle, CheckCircle2, Info, X, ShieldCheck } from "lucide-react";
import clsx from "clsx";

const TacticalToastItem: React.FC<{ toast: ToastType }> = ({ toast }) => {
  const { removeToast } = useToast();

  const icons = {
    info: <Info className="h-4 w-4 text-blue-400" />,
    success: <CheckCircle2 className="h-4 w-4 text-green-500" />,
    warning: <AlertCircle className="h-4 w-4 text-amber-500" />,
    error: <X className="h-4 w-4 text-red-500" />,
    security: <ShieldCheck className="h-4 w-4 text-cyan" />,
  };

  const styles = {
    info: "border-blue-500/20 bg-blue-500/5 shadow-blue-500/5",
    success: "border-green-500/20 bg-green-500/5 shadow-green-500/5",
    warning: "border-amber-500/20 bg-amber-500/5 shadow-amber-500/5",
    error: "border-red-500/20 bg-red-500/5 shadow-red-500/5",
    security: "border-cyan/30 bg-cyan/5 shadow-cyan/10 ring-1 ring-cyan/20",
  };

  return (
    <div
      className={clsx(
        "group relative flex items-center gap-4 p-4 rounded-xl border backdrop-blur-xl animate-in slide-in-from-right-full duration-500 shadow-2xl min-w-[320px] max-w-md",
        styles[toast.type],
      )}
    >
      <div className="flex-shrink-0 p-2 rounded-lg bg-white/[0.03] border border-white/[0.05]">
        {icons[toast.type]}
      </div>
      <div className="flex-1">
        <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-0.5">
          {toast.type === "security" ? "SECURITY_UPLINK" : "SYSTEM_NOTICE"}
        </p>
        <p className="text-xs font-bold text-white tracking-tight uppercase">
          {toast.message}
        </p>
      </div>
      <button
        onClick={() => removeToast(toast.id)}
        className="p-1 hover:bg-white/5 rounded-lg transition-colors text-slate-600 hover:text-white"
      >
        <X className="h-3.5 w-3.5" />
      </button>

      {/* Progress Bar */}
      <div className="absolute bottom-0 left-0 h-[2px] bg-white/10 w-full overflow-hidden rounded-b-xl">
        <div
          className={clsx(
            "h-full transition-all duration-linear",
            toast.type === "security" ? "bg-cyan" : "bg-white/20",
          )}
          style={{
            animation: `shrink ${toast.duration || 5000}ms linear forwards`,
          }}
        />
      </div>
    </div>
  );
};

const TacticalToast: React.FC = () => {
  const { toasts } = useToast();

  return (
    <div className="fixed bottom-8 right-8 z-[100] flex flex-col gap-4 pointer-events-none items-end">
      {toasts.map((toast) => (
        <div key={toast.id} className="pointer-events-auto">
          <TacticalToastItem toast={toast} />
        </div>
      ))}
    </div>
  );
};

export default TacticalToast;
