import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api/client';
import { Shield, Eye, EyeOff, Lock, User } from 'lucide-react';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await api.post('/auth/login', {
        username,
        password,
      });

      const { access_token, refresh_token } = response.data;
      login(access_token, refresh_token);
      navigate('/dashboard');
    } catch (err: any) {
      setError('Invalid credentials. Access denied.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center bg-obsidian overflow-hidden selection:bg-cyan/30 p-6">
      {/* Immersive Background */}
      <div className="absolute inset-0 grid-background z-0" />
      <div className="scanner-line" />
      <div className="orbital-glow bg-cyan w-[800px] h-[800px] -top-[400px] left-1/2 -translate-x-1/2 opacity-20" />
      <div className="orbital-glow bg-cyan/30 w-[600px] h-[600px] -bottom-[300px] -right-[100px]" />

      {/* Header (Absolute Top) */}
      <div className="absolute top-[8%] left-1/2 -translate-x-1/2 w-full max-w-[440px] flex flex-col items-center z-20 animate-in fade-in slide-in-from-top-4 duration-1000">
        <div className="p-4 rounded-2xl bg-obsidian-card border border-white/[0.05] shadow-glow-cyan mb-6 group hover:scale-110 transition-transform duration-500">
           <Shield className="h-10 w-10 text-cyan animate-pulse-glow" />
        </div>
        <div className="text-center">
          <h1 className="text-4xl font-black text-white tracking-[-0.04em] mb-2 leading-none uppercase">
            Secure<span className="text-cyan">Workspace</span>
          </h1>
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-[0.4em] opacity-60">
            Authentication Required
          </p>
        </div>
      </div>
      
      {/* Center Section: Login Card (FORCED CENTER) */}
      <div className="relative z-10 w-full max-w-[440px] animate-in fade-in zoom-in-95 duration-700">
        <div className="card-premium w-full !p-10 border-white/[0.08] shadow-2xl">
          <form className="space-y-8" onSubmit={handleSubmit}>
            <div className="space-y-6">
              {/* Username Input */}
              <div className="space-y-3">
                <label className="label-caps">Username</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
                    <User className="h-4 w-4 text-slate-600" />
                  </div>
                  <input
                    type="text"
                    required
                    autoFocus
                    className="input-primary w-full pl-14"
                    placeholder="Enter username..."
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                  />
                </div>
              </div>

              {/* Password Input */}
              <div className="space-y-3">
                <label className="label-caps">Password</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
                    <Lock className="h-4 w-4 text-slate-600" />
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    className="input-primary w-full pl-14 pr-14 font-mono"
                    placeholder="••••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button 
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-5 flex items-center text-slate-600 hover:text-cyan transition-colors"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-4 bg-red-500/5 border border-red-500/20 rounded-xl animate-in zoom-in-95 duration-300">
                <p className="text-xs font-bold text-red-500 text-center uppercase tracking-widest">
                  {error}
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
                  <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                  <span>Establishing Link...</span>
                </div>
              ) : (
                <span className="flex items-center gap-2">
                  Authorize Access
                </span>
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Footer (Absolute Bottom) */}
      <div className="absolute bottom-[8%] left-1/2 -translate-x-1/2 z-20 animate-in fade-in slide-in-from-bottom-4 duration-1000 delay-500">
        <Link 
          to="/register" 
          className="text-[10px] font-black text-slate-600 hover:text-cyan uppercase tracking-[0.2em] transition-all"
        >
          Create Account &mdash; New Operator
        </Link>
      </div>
    </div>
  );
};

export default Login;





