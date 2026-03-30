import { useState, useEffect } from "react";
import api from "../api/client";
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  Key,
  RefreshCw,
  Copy,
  CheckCircle2,
  Terminal,
  Activity,
  ChevronRight,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { AxiosError } from "axios";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../context/AuthContext";
import clsx from "clsx";

interface MFASetupData {
  secret: string;
  qr_code_uri: string;
}

const MFAControl = () => {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [mfaEnabled, setMfaEnabled] = useState<boolean>(false);
  const [setupData, setSetupData] = useState<MFASetupData | null>(null);
  const [code, setCode] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSetup, setShowSetup] = useState(false);
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchStatus();
  }, []);

  const fetchStatus = async () => {
    try {
      const response = await api.get("/auth/users/me");
      setMfaEnabled(response.data.mfa_enabled);
    } catch (err) {
      console.error("Failed to fetch MFA status", err);
    } finally {
      setIsLoading(false);
    }
  };

  const initiateSetup = async () => {
    setIsProcessing(true);
    setError(null);
    try {
      const response = await api.post("/auth/mfa/setup");
      setSetupData(response.data);
      setShowSetup(true);
      addToast("MFA Security Sync Initialized", "security");
    } catch (err: unknown) {
      const axiosError = err as AxiosError<{ detail: string }>;
      const msg =
        axiosError.response?.data?.detail || "Setup initialization failed";
      setError(msg);
      addToast(msg, "error");
    } finally {
      setIsProcessing(false);
    }
  };

  const verifyAndEnable = async () => {
    if (code.length !== 6) return;
    setIsProcessing(true);
    setError(null);
    try {
      const response = await api.post("/auth/mfa/verify", { code });
      setMfaEnabled(true);
      setShowSetup(false);
      setSetupData(null);
      setCode("");
      setRecoveryCodes(response.data);
      addToast("MFA Uplink Established Successfully", "success");
    } catch (err: unknown) {
      const axiosError = err as AxiosError<{ detail: string }>;
      const msg =
        axiosError.response?.data?.detail ||
        "Synchronicity error: invalid code";
      setError(msg);
      addToast(msg, "error");
    } finally {
      setIsProcessing(false);
    }
  };

  const disableMFA = async () => {
    if (code.length !== 6) return;
    setIsProcessing(true);
    setError(null);
    try {
      await api.post("/auth/mfa/disable", { code });
      setMfaEnabled(false);
      setCode("");
      addToast("MFA Protection Terminated", "warning");
    } catch (err: unknown) {
      const axiosError = err as AxiosError<{ detail: string }>;
      const msg =
        axiosError.response?.data?.detail ||
        "Termination failed: Auth Exception";
      setError(msg);
      addToast(msg, "error");
    } finally {
      setIsProcessing(false);
    }
  };

  const copySecret = () => {
    if (setupData?.secret) {
      navigator.clipboard.writeText(setupData.secret);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      addToast("Secret Key Copied to Buffer", "info");
    }
  };

  if (isLoading)
    return (
      <div className="flex flex-col items-center justify-center p-20 space-y-4 animate-pulse">
        <Activity className="text-cyan h-10 w-10 animate-spin" />
        <p className="text-[10px] font-black text-cyan uppercase tracking-[0.4em]">
          Synchronizing Security State...
        </p>
      </div>
    );

  return (
    <div className="space-y-4">
      {/* Emergency Recovery UI */}
      {recoveryCodes && (
        <div className="card-premium !bg-cyan/5 !border-cyan/20 p-8 animate-in zoom-in duration-700 relative overflow-hidden shadow-glow-cyan/5">
          <div className="absolute top-0 right-0 p-8 opacity-5">
            <ShieldCheck className="h-48 w-48 text-cyan" />
          </div>

          <div className="relative z-10">
            <div className="flex items-center gap-6 mb-8">
              <div className="p-4 bg-cyan/10 rounded-2xl text-cyan border border-cyan/20 shadow-inner-glow">
                <ShieldCheck className="h-8 w-8" />
              </div>
              <div>
                <h3 className="text-2xl font-black uppercase text-white tracking-tight leading-none mb-2">
                  Protocols Active
                </h3>
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-cyan animate-pulse" />
                  <p className="text-[10px] font-black text-cyan uppercase tracking-[0.3em]">
                    High-Assurance Identity Map Online
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-obsidian-lighter/40 border border-white/[0.05] p-8 rounded-3xl mb-8 shadow-inner">
              <div className="flex items-center gap-2 mb-6">
                <Terminal className="h-4 w-4 text-cyan opacity-40" />
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                  Emergency Recovery Data Vault
                </p>
              </div>
              <p className="text-xs text-slate-400 uppercase tracking-tight font-medium leading-relaxed mb-6 max-w-2xl">
                In the event of secondary device failure, use these one-time
                entropy kernels to bypass MFA.
                <span className="text-white font-black ml-1">
                  OFFLINE STORAGE MANDATORY.
                </span>{" "}
                This manifest will self-destruct upon dismissal.
              </p>
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                {recoveryCodes.map((c, i) => (
                  <div
                    key={i}
                    className="bg-white/[0.02] border border-white/[0.05] p-3 text-center rounded-xl font-mono text-[11px] text-white hover:border-cyan/30 transition-colors selection:bg-cyan/20"
                  >
                    {c}
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={() => setRecoveryCodes(null)}
              className="btn-primary w-full py-5 text-slate-950 font-black uppercase tracking-[0.2em] text-xs shadow-glow-cyan-btn"
            >
              I Have Secured My Recovery Kernels
            </button>
          </div>
        </div>
      )}

      {/* Main Control Card */}
      <div
        className={clsx(
          "card-premium transition-all duration-700",
          mfaEnabled ? "border-cyan/10 shadow-glow-cyan/5" : "border-white/5",
        )}
      >
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-6">
            <div
              className={clsx(
                "p-4 rounded-2xl border transition-all duration-500 shadow-inner-glow",
                mfaEnabled
                  ? "bg-cyan/5 text-cyan border-cyan/20"
                  : "bg-slate-500/5 text-slate-700 border-white/5 opacity-50",
              )}
            >
              {mfaEnabled ? (
                <ShieldCheck className="h-8 w-8" />
              ) : (
                <Shield className="h-8 w-8" />
              )}
            </div>
            <div>
              <h4 className="text-xl font-black uppercase text-white tracking-tight leading-none mb-2">
                Multi-Factor Uplink
              </h4>
              <div className="flex items-center gap-3">
                <span
                  className={clsx(
                    "text-[10px] font-black uppercase tracking-[0.2em] px-2 py-0.5 rounded",
                    mfaEnabled
                      ? "bg-cyan/10 text-cyan border border-cyan/20"
                      : "bg-red-500/10 text-red-500 border border-red-500/20",
                  )}
                >
                  {mfaEnabled ? "Status: Secure" : "Status: At Risk"}
                </span>
                <span className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">
                  {user?.sub} @ node.security
                </span>
              </div>
            </div>
          </div>

          {!mfaEnabled && !showSetup && (
            <button
              onClick={initiateSetup}
              disabled={isProcessing}
              className="btn-primary py-4 px-8 text-[10px] font-black uppercase tracking-widest shadow-glow-cyan-btn"
            >
              Initialize MFA Sync
            </button>
          )}
        </div>

        {/* Status indicator line */}
        <div className="mt-8 h-px w-full bg-gradient-to-r from-transparent via-white/[0.05] to-transparent" />

        {mfaEnabled && !showSetup && (
          <div className="mt-8 space-y-6 animate-in slide-in-from-top-4 duration-500">
            <div className="bg-red-500/5 border border-red-500/10 p-6 rounded-2xl flex items-start gap-5">
              <div className="p-2 bg-red-500/10 rounded-lg">
                <ShieldAlert className="h-5 w-5 text-red-500" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-black uppercase text-red-500 tracking-wider">
                  Security De-Escalation Zone
                </p>
                <p className="text-[11px] text-slate-500 leading-relaxed uppercase tracking-tight font-medium">
                  Terminating MFA protection will downgrade your node's identity
                  assurance tier. A valid 6-digit sync code is required for
                  decommissioning.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <input
                type="text"
                maxLength={6}
                placeholder="SYNC CODE"
                className="input-primary flex-1 py-4 text-center font-mono tracking-[0.8em] text-2xl"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              />
              <button
                onClick={disableMFA}
                disabled={isProcessing || code.length !== 6}
                className="btn-danger sm:w-64 py-4 text-[10px] uppercase font-black tracking-[0.3em]"
              >
                {isProcessing ? (
                  <RefreshCw className="h-4 w-4 animate-spin mx-auto" />
                ) : (
                  "Decommission MFA"
                )}
              </button>
            </div>
          </div>
        )}

        {showSetup && setupData && (
          <div className="mt-10 animate-in fade-in slide-in-from-top-6 duration-700">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
              {/* QR Section */}
              <div className="space-y-8 bg-white/[0.02] border border-white/5 p-8 rounded-3xl">
                <div className="flex items-center gap-3">
                  <Activity className="h-4 w-4 text-cyan" />
                  <h5 className="text-[10px] font-black text-white uppercase tracking-[0.3em]">
                    Establish Sync Matrix
                  </h5>
                </div>

                <div className="flex flex-col items-center">
                  <div className="p-6 bg-white rounded-3xl shadow-[0_0_60px_rgba(34,211,238,0.15)] mb-6 transition-transform hover:scale-[1.02]">
                    <QRCodeSVG
                      value={setupData.qr_code_uri}
                      size={200}
                      level="H"
                    />
                  </div>
                  <p className="text-[10px] text-center text-slate-500 uppercase tracking-widest font-bold max-w-xs leaing-relaxed">
                    Scan with your tactical auth device to link identities.
                  </p>
                </div>

                <div className="pt-6 border-t border-white/5 space-y-4">
                  <span className="text-[9px] font-black text-slate-600 uppercase tracking-[0.2em] ml-1">
                    Manual Override Key
                  </span>
                  <div className="flex items-center gap-4 p-4 bg-obsidian-lighter/60 border border-white/[0.05] rounded-2xl group">
                    <Key className="h-4 w-4 text-cyan opacity-40 group-hover:opacity-100 transition-opacity" />
                    <span className="flex-1 font-mono text-xs text-white selection:bg-cyan/20 tracking-widest truncate">
                      {setupData.secret}
                    </span>
                    <button
                      onClick={copySecret}
                      className="p-2 hover:bg-cyan/10 rounded-lg transition-colors text-slate-600 hover:text-cyan"
                    >
                      {copied ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Verify Section */}
              <div className="flex flex-col justify-between py-4">
                <div className="space-y-8">
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <ChevronRight className="h-4 w-4 text-cyan" />
                      <h5 className="text-[10px] font-black text-white uppercase tracking-[0.3em]">
                        Finalize Authorization
                      </h5>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed uppercase tracking-tight font-medium max-w-sm">
                      Enter the transient 6-digit sync code from your device to
                      confirm identity link.
                    </p>
                    <input
                      type="text"
                      maxLength={6}
                      placeholder="000 000"
                      className="input-primary w-full py-6 text-center font-mono tracking-[1.2em] text-4xl"
                      value={code}
                      onChange={(e) =>
                        setCode(e.target.value.replace(/\D/g, ""))
                      }
                    />
                  </div>

                  {error && (
                    <div className="p-5 bg-red-500/5 border border-red-500/20 rounded-2xl flex items-center gap-4 animate-in shake duration-500">
                      <ShieldAlert className="h-5 w-5 text-red-500" />
                      <span className="text-[10px] font-black uppercase text-red-500 tracking-widest">
                        Protocol Error: {error}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex gap-4 pt-12">
                  <button
                    onClick={() => {
                      setShowSetup(false);
                      setSetupData(null);
                      setCode("");
                      setError(null);
                    }}
                    className="btn-secondary flex-1 py-5 text-[10px] uppercase font-black tracking-widest"
                  >
                    Abort Sync
                  </button>
                  <button
                    onClick={verifyAndEnable}
                    disabled={isProcessing || code.length !== 6}
                    className="btn-primary flex-1 py-5 text-[10px] uppercase font-black tracking-widest shadow-glow-cyan-btn justify-center"
                  >
                    {isProcessing ? (
                      <RefreshCw className="h-4 w-4 animate-spin" />
                    ) : (
                      "Establish Link"
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MFAControl;
