import { useState, useEffect } from "react";
import api from "../api/client";
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  Key,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { AxiosError } from "axios";

interface MFASetupData {
  secret: string;
  qr_code_uri: string;
}

const MFAControl = () => {
  const [mfaEnabled, setMfaEnabled] = useState<boolean>(false);
  const [setupData, setSetupData] = useState<MFASetupData | null>(null);
  const [code, setCode] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSetup, setShowSetup] = useState(false);

  useEffect(() => {
    fetchStatus();
  }, []);

  const fetchStatus = async () => {
    try {
      const response = await api.get("/auth/users/me"); // Assuming we have a /me endpoint or similar
      // If we don't have /me, we can use the user object from AuthContext
      // But for status we'll check the backend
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
    } catch (err: unknown) {
      const axiosError = err as AxiosError<{ detail: string }>;
      setError(
        axiosError.response?.data?.detail || "Failed to initiate MFA setup",
      );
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
      // Store recovery codes to show them once
      setRecoveryCodes(response.data);
    } catch (err: unknown) {
      const axiosError = err as AxiosError<{ detail: string }>;
      setError(
        axiosError.response?.data?.detail || "Invalid verification code",
      );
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
    } catch (err: unknown) {
      const axiosError = err as AxiosError<{ detail: string }>;
      setError(
        axiosError.response?.data?.detail ||
          "Failed to disable MFA. Check code.",
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);

  if (isLoading)
    return (
      <div className="flex justify-center p-8">
        <Loader2 className="animate-spin text-cyan h-8 w-8" />
      </div>
    );

  return (
    <div className="space-y-6">
      {recoveryCodes && (
        <div className="card-premium !bg-blue-500/10 !border-blue-500/20 p-8 animate-in zoom-in duration-500 relative overflow-hidden">
          {/* Background Decoration */}
          <div className="absolute top-0 right-0 p-4 opacity-5">
            <ShieldCheck className="h-32 w-32" />
          </div>

          <div className="relative z-10">
            <div className="flex items-center gap-4 mb-6">
              <div className="p-3 bg-blue-500/20 rounded-xl text-blue-400">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-xl font-black uppercase text-white tracking-tight">
                  MFA Protection Activated
                </h3>
                <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest">
                  Emergency Recovery Protocols Initialized
                </p>
              </div>
            </div>

            <div className="bg-slate-900/60 border border-white/5 p-6 rounded-2xl mb-6">
              <p className="text-xs text-slate-400 uppercase tracking-tight font-medium leading-relaxed mb-4">
                If you lose access to your tactical device, use these one-time
                recovery codes to bypass MFA.
                <span className="text-white font-black ml-1">
                  Store them offline in a secure physical vault!
                </span>{" "}
                They will not be shown again.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {recoveryCodes.map((c, i) => (
                  <div
                    key={i}
                    className="bg-white/5 border border-white/10 p-2 text-center rounded-lg font-data text-xs text-white selection:bg-blue-500/30"
                  >
                    {c}
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={() => setRecoveryCodes(null)}
              className="btn-primary w-full py-4 !bg-blue-500 !text-white hover:!bg-blue-600 transition-all font-black uppercase tracking-widest text-xs"
            >
              I Have Secured My Recovery Protocols
            </button>
          </div>
        </div>
      )}

      <div className="card-premium border-white/5 !p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div
              className={`p-3 rounded-xl ${mfaEnabled ? "bg-cyan/10 text-cyan" : "bg-slate-500/10 text-slate-500"} border border-current/10`}
            >
              {mfaEnabled ? (
                <ShieldCheck className="h-6 w-6" />
              ) : (
                <Shield className="h-6 w-6" />
              )}
            </div>
            <div>
              <h4 className="text-lg font-black uppercase tracking-tight">
                Two-Factor Authentication
              </h4>
              <p className="text-xs text-slate-500 uppercase tracking-widest font-bold">
                {mfaEnabled
                  ? "Status: Active & Protected"
                  : "Status: Vulnerable (Inactive)"}
              </p>
            </div>
          </div>

          {!mfaEnabled && !showSetup && (
            <button
              onClick={initiateSetup}
              disabled={isProcessing}
              className="btn-primary"
            >
              Initialize MFA
            </button>
          )}
        </div>

        {mfaEnabled && !showSetup && (
          <div className="mt-8 pt-8 border-t border-white/5 space-y-4">
            <div className="bg-red-500/5 border border-red-500/10 p-4 rounded-xl flex items-start gap-4">
              <ShieldAlert className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-black uppercase text-red-500 tracking-wider mb-1">
                  Danger Zone
                </p>
                <p className="text-[11px] text-slate-400 leading-relaxed uppercase tracking-tight font-medium">
                  Disabling MFA reduces your tactical security level. A
                  verification code is required to terminate MFA protection.
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <input
                type="text"
                maxLength={6}
                placeholder="6-DIGIT CODE"
                className="input-primary flex-1 text-center font-data tracking-[0.5em] text-xl"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              />
              <button
                onClick={disableMFA}
                disabled={isProcessing || code.length !== 6}
                className="btn-danger flex-[0.5]"
              >
                Terminate MFA
              </button>
            </div>
          </div>
        )}

        {showSetup && setupData && (
          <div className="mt-10 pt-10 border-t border-white/5 animate-in fade-in slide-in-from-top-4 duration-500">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
              <div className="space-y-6">
                <div className="space-y-2">
                  <span className="label-caps !mb-2">Scan Protocol</span>
                  <p className="text-[11px] text-slate-400 leading-relaxed uppercase tracking-tight">
                    Scan this matrix with your authentication uplink (Google
                    Authenticator, Authy, etc.) to establish a secure sync.
                  </p>
                </div>

                <div className="p-4 bg-white rounded-2xl inline-block shadow-[0_0_40px_rgba(255,255,255,0.1)]">
                  <QRCodeSVG
                    value={setupData.qr_code_uri}
                    size={180}
                    level="H"
                  />
                </div>

                <div className="space-y-2">
                  <span className="label-caps !mb-2">Manual Override</span>
                  <div className="flex items-center gap-3 p-3 bg-white/5 border border-white/10 rounded-xl font-data text-xs text-white selection:bg-cyan/30">
                    <Key className="h-4 w-4 text-cyan opacity-50" />
                    <span className="tracking-widest">{setupData.secret}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-8">
                <div className="space-y-4">
                  <span className="label-caps !mb-2">Verification Sync</span>
                  <p className="text-[11px] text-slate-400 leading-relaxed uppercase tracking-tight">
                    Enter the 6-digit sync code generated by your device to
                    finalize initialization.
                  </p>
                  <input
                    type="text"
                    maxLength={6}
                    placeholder="000000"
                    className="input-primary w-full text-center font-data tracking-[0.5em] text-2xl"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  />
                </div>

                {error && (
                  <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3 animate-in fade-in slide-in-from-left-4">
                    <ShieldAlert className="h-5 w-5 text-red-500" />
                    <span className="text-[10px] font-black uppercase text-red-500 tracking-widest">
                      {error}
                    </span>
                  </div>
                )}

                <div className="flex gap-4">
                  <button
                    onClick={() => {
                      setShowSetup(false);
                      setSetupData(null);
                      setCode("");
                    }}
                    className="btn-secondary flex-1"
                  >
                    Abort
                  </button>
                  <button
                    onClick={verifyAndEnable}
                    disabled={isProcessing || code.length !== 6}
                    className="btn-primary flex-1 justify-center shadow-glow-cyan-btn"
                  >
                    {isProcessing ? (
                      <RefreshCw className="h-4 w-4 animate-spin" />
                    ) : (
                      "Verify Sync"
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
