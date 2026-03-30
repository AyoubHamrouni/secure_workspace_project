import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate, Link } from "react-router-dom";
import api from "../api/client";
import { Shield, Eye, EyeOff, Lock, User, Key } from "lucide-react";

const Login = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [mfaCode, setMfaCode] = useState("");
  const { login, mfaRequired, setMfaRequired } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await api.post("/auth/login", {
        username,
        password,
        mfa_code: mfaRequired ? mfaCode : undefined,
      });

      if (response.data.mfa_required) {
        setMfaRequired(true);
        setLoading(false);
        return;
      }

      const { access_token, refresh_token } = response.data;
      login(access_token, refresh_token);
      navigate("/dashboard");
    } catch (err: unknown) {
      let errorMsg = "Invalid credentials. Access denied.";
      if (err && typeof err === "object" && "response" in err) {
        const axiosError = err as { response?: { data?: { detail?: string } } };
        errorMsg = axiosError.response?.data?.detail || errorMsg;
      }
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative flex flex-col items-center justify-center bg-obsidian overflow-hidden selection:bg-cyan/30 p-6 sm:p-12">
      {/* Immersive Background Layer */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        <div className="absolute inset-0 grid-background opacity-20" />
        <div className="scanner-line h-[1px] opacity-10" />
        <div className="orbital-glow bg-cyan w-[1000px] h-[1000px] -top-[500px] left-1/2 -translate-x-1/2 opacity-10" />
        <div className="orbital-glow bg-cyan/20 w-[800px] h-[800px] -bottom-[400px] -right-[200px]" />
        <div className="orbital-glow bg-purple-500/10 w-[600px] h-[600px] top-[20%] -left-[100px]" />
      </div>

      <div className="relative z-10 w-full max-w-[480px] flex flex-col items-center space-y-10 animate-in fade-in zoom-in-95 duration-1000">
        {/* Header Section */}
        <div className="flex flex-col items-center text-center space-y-6">
          <div className="p-5 rounded-3xl bg-obsidian-card/40 backdrop-blur-md border border-white/[0.08] shadow-glow-cyan group hover:scale-105 transition-all duration-700">
            <Shield className="h-10 w-10 text-cyan animate-pulse-glow" />
          </div>
          <div>
            <h1 className="text-5xl font-black text-white tracking-tighter uppercase leading-none">
              Secure
              <span className="text-cyan drop-shadow-[0_0_15px_rgba(0,224,255,0.4)]">
                Workspace
              </span>
            </h1>
            <div className="mt-4 flex items-center justify-center gap-3">
              <div className="h-[1px] w-8 bg-gradient-to-r from-transparent to-slate-700" />
              <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.5em] whitespace-nowrap">
                {mfaRequired
                  ? "MFA Verification Required"
                  : "Authentication Required"}
              </p>
              <div className="h-[1px] w-8 bg-gradient-to-l from-transparent to-slate-700" />
            </div>
          </div>
        </div>

        {/* Login Card */}
        <div className="card-premium w-full !p-10 border-white/[0.1] shadow-[0_0_100px_rgba(0,0,0,0.5)]">
          {!mfaRequired ? (
            <form className="space-y-10" onSubmit={handleSubmit}>
              <div className="space-y-8">
                {/* Username Input */}
                <div className="group space-y-4">
                  <label className="label-caps !mb-0 transition-colors group-focus-within:text-cyan">
                    Identification Code
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none transition-colors group-focus-within:text-cyan">
                      <User className="h-4 w-4 text-slate-600" />
                    </div>
                    <input
                      type="text"
                      required
                      autoFocus
                      className="input-primary w-full pl-16 pr-6 bg-white/[0.02]"
                      placeholder="Operator Username..."
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                    />
                    <div className="absolute bottom-0 left-6 right-6 h-[1px] bg-gradient-to-r from-transparent via-cyan/20 to-transparent scale-x-0 group-focus-within:scale-x-100 transition-transform duration-500" />
                  </div>
                </div>

                {/* Password Input */}
                <div className="group space-y-4">
                  <label className="label-caps !mb-0 transition-colors group-focus-within:text-cyan">
                    Encryption Key
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none transition-colors group-focus-within:text-cyan">
                      <Lock className="h-4 w-4 text-slate-600" />
                    </div>
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      className="input-primary w-full pl-16 pr-16 font-mono bg-white/[0.02]"
                      placeholder="••••••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-6 flex items-center text-slate-600 hover:text-cyan transition-colors"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                    <div className="absolute bottom-0 left-6 right-6 h-[1px] bg-gradient-to-r from-transparent via-cyan/20 to-transparent scale-x-0 group-focus-within:scale-x-100 transition-transform duration-500" />
                  </div>
                </div>
              </div>

              {/* Error Message */}
              {error && (
                <div className="p-5 bg-red-500/5 border border-red-500/20 rounded-2xl animate-in zoom-in-95 duration-500">
                  <p className="text-[10px] font-black text-red-500 text-center uppercase tracking-[0.2em] leading-relaxed">
                    [ PROTOCOL_VIOLATION ]: {error}
                  </p>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full justify-center py-6 group relative"
              >
                <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                {loading ? (
                  <div className="flex items-center gap-4">
                    <div className="w-5 h-5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                    <span className="font-extrabold uppercase tracking-widest text-[11px]">
                      Syncing Uplink...
                    </span>
                  </div>
                ) : (
                  <span className="flex items-center gap-3 font-extrabold uppercase tracking-[0.3em] text-[11px]">
                    Establish Secure Connection
                  </span>
                )}
              </button>
            </form>
          ) : (
            <form className="space-y-10" onSubmit={handleSubmit}>
              <div className="space-y-6 text-center">
                <p className="text-xs text-slate-400 uppercase tracking-widest font-bold">
                  Multi-Factor Identity Validation
                </p>
                <div className="space-y-4">
                  <div className="relative group">
                    <Key className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-600 group-focus-within:text-blue-400 transition-colors" />
                    <input
                      type="text"
                      placeholder="ENTER SYNC CODE OR RECOVERY CODE"
                      value={mfaCode}
                      onChange={(e) => setMfaCode(e.target.value.toUpperCase())}
                      className="input-primary w-full pl-12 text-center font-black tracking-[0.3em] uppercase placeholder:text-slate-800 placeholder:tracking-normal"
                      required
                    />
                  </div>
                  <p className="text-[9px] text-center font-bold text-slate-600 uppercase tracking-widest">
                    Authentication Uplink Required
                  </p>
                </div>
              </div>

              {error && (
                <div className="p-5 bg-red-500/5 border border-red-500/20 rounded-2xl animate-in zoom-in-95 duration-500">
                  <p className="text-[10px] font-black text-red-500 text-center uppercase tracking-[0.2em] leading-relaxed">
                    [ MFA_FAILURE ]: {error}
                  </p>
                </div>
              )}

              <div className="flex flex-col gap-4">
                <button
                  type="submit"
                  disabled={loading || mfaCode.length < 6}
                  className="btn-primary w-full justify-center py-6"
                >
                  {loading ? (
                    <div className="w-5 h-5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                  ) : (
                    "Authorize Identity"
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setMfaRequired(false)}
                  className="btn-ghost w-full justify-center py-2 text-slate-500 hover:text-white"
                >
                  Return to Cipher Entry
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Action Link */}
        <Link
          to="/register"
          className="text-[10px] font-black text-slate-600 hover:text-cyan uppercase tracking-[0.3em] transition-all duration-300 hover:tracking-[0.4em] pt-4"
        >
          Initialize New Identity Node &mdash; Sign Up
        </Link>
      </div>

      {/* Decorative Corner Details */}
      <div className="absolute bottom-12 left-12 hidden lg:block animate-in fade-in duration-1000 delay-1000">
        <div className="h-10 w-10 border-l-2 border-b-2 border-white/5" />
      </div>
      <div className="absolute top-12 right-12 hidden lg:block animate-in fade-in duration-1000 delay-1000">
        <div className="h-10 w-10 border-t-2 border-r-2 border-white/5" />
      </div>
    </div>
  );
};

export default Login;
