ffffimport { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api/client';
import { UserPlus, Eye, EyeOff, User, Mail, Lock, ShieldCheck, Activity } from 'lucide-react';

const Register = () => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
        return setError("Passwords do not match");
    }

    setLoading(true);

    try {
      await api.post('/auth/register', {
        username: formData.username,
        email: formData.email,
        password: formData.password,
        role: "user" // Hardcoded to strictly non-privileged account
      });

      navigate('/login');
    } catch (err: unknown) {
        if ((err as any).response?.data?.detail) {
            const detail = (err as any).response.data.detail;
            setError(Array.isArray(detail) ? detail[0].msg : detail);
        } else {
            setError('Registration protocol failed.');
        }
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
        <div className="orbital-glow bg-cyan w-[1000px] h-[1000px] -bottom-[500px] left-1/2 -translate-x-1/2 opacity-10" />
        <div className="orbital-glow bg-purple-500/10 w-[800px] h-[800px] -top-[400px] -left-[200px]" />
      </div>

      <div className="relative z-10 w-full max-w-[580px] flex flex-col items-center space-y-10 animate-in fade-in zoom-in-95 duration-1000">
        {/* Header Section */}
        <div className="flex flex-col items-center text-center space-y-6">
          <div className="p-5 rounded-3xl bg-obsidian-card/40 backdrop-blur-md border border-white/[0.08] shadow-glow-cyan group hover:scale-105 transition-all duration-700">
            <UserPlus className="h-10 w-10 text-cyan animate-pulse-glow" />
          </div>
          <div>
            <h1 className="text-5xl font-black text-white tracking-tighter uppercase leading-none">
              Initialize<span className="text-cyan drop-shadow-[0_0_15px_rgba(0,224,255,0.4)]">Identity</span>
            </h1>
            <div className="mt-4 flex items-center justify-center gap-4">
              <div className="h-[1px] w-12 bg-gradient-to-r from-transparent to-slate-700" />
              <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.5em] whitespace-nowrap opacity-60">
                New Operator Enrollment
              </p>
              <div className="h-[1px] w-12 bg-gradient-to-l from-transparent to-slate-700" />
            </div>
          </div>
        </div>
        
        {/* Register Card */}
        <div className="card-premium w-full !p-10 border-white/[0.1] shadow-[0_0_100px_rgba(0,0,0,0.5)]">
          <form className="space-y-10" onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-8">
              {/* Username Input - Span 2 */}
              <div className="group space-y-4 sm:col-span-2">
                <label className="label-caps !mb-0 transition-colors group-focus-within:text-cyan">Operator Alias</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none transition-colors group-focus-within:text-cyan">
                    <User className="h-4 w-4 text-slate-600" />
                  </div>
                  <input
                    name="username"
                    type="text"
                    required
                    autoFocus
                    className="input-primary w-full pl-16 pr-6 bg-white/[0.02]"
                    placeholder="Identification Code..."
                    value={formData.username}
                    onChange={handleChange}
                  />
                  <div className="absolute bottom-0 left-6 right-6 h-[1px] bg-gradient-to-r from-transparent via-cyan/20 to-transparent scale-x-0 group-focus-within:scale-x-100 transition-transform duration-500" />
                </div>
              </div>

              {/* Email Input - Span 2 */}
              <div className="group space-y-4 sm:col-span-2">
                <label className="label-caps !mb-0 transition-colors group-focus-within:text-cyan">Neural Link Relay</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none transition-colors group-focus-within:text-cyan">
                    <Mail className="h-4 w-4 text-slate-600" />
                  </div>
                  <input
                    name="email"
                    type="email"
                    required
                    className="input-primary w-full pl-16 pr-6 bg-white/[0.02]"
                    placeholder="operator@secure.link"
                    value={formData.email}
                    onChange={handleChange}
                  />
                  <div className="absolute bottom-0 left-6 right-6 h-[1px] bg-gradient-to-r from-transparent via-cyan/20 to-transparent scale-x-0 group-focus-within:scale-x-100 transition-transform duration-500" />
                </div>
              </div>

              {/* Password Input */}
              <div className="group space-y-4">
                <label className="label-caps !mb-0 transition-colors group-focus-within:text-cyan">Access Key</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none transition-colors group-focus-within:text-cyan">
                    <Lock className="h-4 w-4 text-slate-600" />
                  </div>
                  <input
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    className="input-primary w-full pl-16 pr-12 font-mono bg-white/[0.02]"
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={handleChange}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-600 hover:text-cyan transition-colors"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                  <div className="absolute bottom-0 left-6 right-6 h-[1px] bg-gradient-to-r from-transparent via-cyan/20 to-transparent scale-x-0 group-focus-within:scale-x-100 transition-transform duration-500" />
                </div>
              </div>

              {/* Confirm Password Input */}
              <div className="group space-y-4">
                <label className="label-caps !mb-0 transition-colors group-focus-within:text-cyan">Confirm Key</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none transition-colors group-focus-within:text-cyan">
                    <ShieldCheck className="h-4 w-4 text-slate-600" />
                  </div>
                  <input
                    name="confirmPassword"
                    type="password"
                    required
                    className="input-primary w-full pl-16 font-mono bg-white/[0.02]"
                    placeholder="••••••••"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                  />
                  <div className="absolute bottom-0 left-6 right-6 h-[1px] bg-gradient-to-r from-transparent via-cyan/20 to-transparent scale-x-0 group-focus-within:scale-x-100 transition-transform duration-500" />
                </div>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-5 bg-red-500/5 border border-red-500/20 rounded-2xl animate-in zoom-in-95 duration-500">
                <p className="text-[10px] font-black text-red-500 text-center uppercase tracking-[0.2em] leading-relaxed">
                  [ PROMISSION_DENIED ]: {error}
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
                  <Activity className="h-5 w-5 animate-spin text-slate-950" />
                  <span className="font-extrabold uppercase tracking-widest text-[11px]">Deploying Identity...</span>
                </div>
              ) : (
                <span className="font-extrabold uppercase tracking-[0.3em] text-[11px]">Authorize Registration</span>
              )}
            </button>
          </form>
        </div>

        {/* Action Link */}
        <Link 
          to="/login" 
          className="text-[10px] font-black text-slate-600 hover:text-cyan uppercase tracking-[0.3em] transition-all duration-300 hover:tracking-[0.4em] pt-4"
        >
          Established Link? &mdash; Return to Portal
        </Link>
      </div>

      {/* Decorative Corner Details */}
      <div className="absolute top-12 left-12 hidden lg:block animate-in fade-in duration-1000 delay-1000">
        <div className="h-10 w-10 border-t-2 border-l-2 border-white/5" />
      </div>
      <div className="absolute bottom-12 right-12 hidden lg:block animate-in fade-in duration-1000 delay-1000">
        <div className="h-10 w-10 border-b-2 border-r-2 border-white/5" />
      </div>
    </div>
  );
};

export default Register;



