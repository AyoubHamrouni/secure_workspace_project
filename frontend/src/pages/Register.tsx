import { useState } from 'react';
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
    } catch (err: any) {
        if (err.response?.data?.detail) {
            const detail = err.response.data.detail;
            setError(Array.isArray(detail) ? detail[0].msg : detail);
        } else {
            setError('Registration protocol failed.');
        }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center bg-obsidian overflow-hidden selection:bg-cyan/30 p-6">
      {/* Immersive Background */}
      <div className="absolute inset-0 grid-background z-0" />
      <div className="scanner-line" />
      <div className="orbital-glow bg-cyan/40 w-[700px] h-[700px] -top-[350px] -left-[100px]" />
      <div className="orbital-glow bg-cyan/20 w-[600px] h-[600px] -bottom-[200px] -right-[200px]" />

      {/* Header (Absolute Top) */}
      <div className="absolute top-[8%] left-1/2 -translate-x-1/2 w-full max-w-[540px] flex flex-col items-center z-20 animate-in fade-in slide-in-from-top-4 duration-1000">
        <div className="p-4 rounded-2xl bg-obsidian-card border border-white/[0.05] shadow-glow-cyan mb-6 group hover:scale-110 transition-transform duration-500">
           <UserPlus className="h-10 w-10 text-cyan animate-pulse-glow" />
        </div>
        <div className="text-center">
          <h1 className="text-4xl font-black text-white tracking-[-0.04em] mb-2 leading-none uppercase">
            Initialize<span className="text-cyan">Identity</span>
          </h1>
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-[0.4em] opacity-60">
            New Operator Enrollment
          </p>
        </div>
      </div>
      
      {/* Center Section: Register Card (FORCED CENTER) */}
      <div className="relative z-10 w-full max-w-[540px] animate-in fade-in zoom-in-95 duration-700">
        <div className="card-premium w-full !p-8 sm:!p-10 border-white/[0.08] shadow-2xl">
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* Username */}
              <div className="space-y-3 sm:col-span-2">
                <label className="label-caps">Username</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
                    <User className="h-4 w-4 text-slate-600" />
                  </div>
                  <input
                    name="username"
                    type="text"
                    required
                    autoFocus
                    className="input-primary w-full pl-14"
                    placeholder="Operator ID..."
                    value={formData.username}
                    onChange={handleChange}
                  />
                </div>
              </div>

              {/* Email Address */}
              <div className="space-y-3 sm:col-span-2">
                <label className="label-caps">Email Address</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
                    <Mail className="h-4 w-4 text-slate-600" />
                  </div>
                  <input
                    name="email"
                    type="email"
                    required
                    className="input-primary w-full pl-14"
                    placeholder="operator@secure.link"
                    value={formData.email}
                    onChange={handleChange}
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-3">
                <label className="label-caps">Password</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
                    <Lock className="h-4 w-4 text-slate-600" />
                  </div>
                  <input
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    className="input-primary w-full pl-14 pr-12 font-mono"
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
                </div>
              </div>

              {/* Confirm Password */}
              <div className="space-y-3">
                <label className="label-caps">Confirm Password</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
                    <ShieldCheck className="h-4 w-4 text-slate-600" />
                  </div>
                  <input
                    name="confirmPassword"
                    type="password"
                    required
                    className="input-primary w-full pl-14 font-mono"
                    placeholder="••••••••"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-4 bg-red-500/5 border border-red-500/20 rounded-xl animate-in zoom-in-95 duration-300">
                <p className="text-xs font-bold text-red-500 text-center uppercase tracking-widest leading-relaxed">
                  [ PROTOCOL_ERROR ]: {error}
                </p>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full justify-center py-5 group"
            >
              {loading ? (
                <div className="flex items-center gap-3">
                  <Activity className="h-4 w-4 animate-spin text-slate-950" />
                  <span>Configuring Node...</span>
                </div>
              ) : (
                "Authorize Registration"
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Footer (Absolute Bottom) */}
      <div className="absolute bottom-[8%] left-1/2 -translate-x-1/2 z-20 animate-in fade-in slide-in-from-bottom-4 duration-1000 delay-500">
        <Link 
          to="/login" 
          className="text-[10px] font-black text-slate-600 hover:text-cyan uppercase tracking-[0.2em] transition-all"
        >
          Sign In &mdash; Existing Identity
        </Link>
      </div>
    </div>
  );
};

export default Register;



