import { useState } from "react";
import { Outlet, Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  LogOut,
  LayoutDashboard,
  Database,
  Share2,
  Settings,
  Shield,
  User,
  Bell,
  Menu,
  X,
} from "lucide-react";
import { clsx } from "clsx";
import { useUI } from "../context/UIContext";

const Layout = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { logout, user } = useAuth();
  const { preferences } = useUI();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const navGroups = [
    {
      label: "Operations",
      items: [
        { path: "/dashboard", label: "Node Network", icon: LayoutDashboard },
        { path: "/vaults", label: "Secure Vaults", icon: Database },
        { path: "/relays", label: "Data Relays", icon: Share2 },
      ],
    },
    {
      label: "Configuration",
      items: [
        { path: "/security", label: "Security Protocol", icon: Shield },
        { path: "/params", label: "System Params", icon: Settings },
      ],
    },
    // Admin Only Group
    ...(user?.role === "admin"
      ? [
          {
            label: "Administration",
            items: [{ path: "/nexus", label: "Nexus Core", icon: Database }],
          },
        ]
      : []),
  ];

  return (
    <div className="h-screen flex bg-obsidian text-slate-300 font-cyber selection:bg-cyan/20 overflow-hidden">
      {/* Background Grid - Consistent with Login */}
      <div className="fixed inset-0 grid-background z-0 pointer-events-none" />
      <div className="scanner-line h-[2px] opacity-10" />

      {/* Immersive Background Layers */}
      <div className="orbital-glow w-[600px] h-[600px] bg-cyan/20 -top-48 -left-48" />
      <div className="orbital-glow w-[500px] h-[500px] bg-purple-500/20 -bottom-24 -right-24" />
      <div className="scanlines-overlay" />

      {/* Mobile Overlay */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-obsidian/80 backdrop-blur-sm z-40 lg:hidden animate-in fade-in duration-300"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={clsx(
          "fixed inset-y-0 left-0 w-72 glass-panel border-r border-white/[0.05] flex flex-col z-50 transition-all duration-500 shrink-0 lg:static lg:translate-x-0",
          isSidebarOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        {/* Logo Section */}
        <div className="p-8 lg:p-10 flex items-center justify-between group">
          <div className="flex items-center gap-4">
            <div className="flex items-center justify-center p-3 rounded-2xl bg-cyan/10 border border-cyan/20 shadow-glow-cyan group-hover:scale-110 transition-transform duration-500">
              <Shield className="h-6 w-6 text-cyan animate-pulse-glow" />
            </div>
            <div className="flex flex-col">
              <span className="text-lg font-black tracking-[-0.02em] text-white uppercase leading-tight">
                Secure<span className="text-cyan">WS</span>
              </span>
              <span className="text-[10px] font-bold text-slate-600 uppercase tracking-[0.2em]">
                Node Terminal
              </span>
            </div>
          </div>
          <button
            onClick={() => setIsSidebarOpen(false)}
            className="p-2 text-slate-600 hover:text-white lg:hidden"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 px-6 space-y-10 mt-2 overflow-y-auto custom-scrollbar">
          {navGroups.map(
            (group) =>
              group.items.length > 0 && (
                <div key={group.label} className="space-y-4">
                  <p className="px-4 text-[10px] font-black text-slate-600 uppercase tracking-[0.3em]">
                    {group.label}
                  </p>
                  <div className="space-y-1">
                    {group.items.map((item) => (
                      <Link
                        key={item.label}
                        to={item.path}
                        onClick={() => setIsSidebarOpen(false)}
                        className={clsx(
                          "sidebar-link group",
                          location.pathname === item.path &&
                            "sidebar-link-active",
                        )}
                      >
                        <item.icon
                          className={clsx(
                            "h-4 w-4 transition-colors",
                            location.pathname === item.path
                              ? "text-cyan"
                              : "text-slate-600 group-hover:text-slate-300",
                          )}
                        />
                        <span className="text-[13px] font-bold tracking-tight">
                          {item.label}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              ),
          )}
        </nav>

        {/* User Profile Footer */}
        <div className="p-8 border-t border-white/[0.03] bg-white/[0.01]">
          <div className="flex items-center gap-4 mb-6 p-1">
            <div className="relative">
              <div
                className={clsx(
                  "w-12 h-12 rounded-2xl bg-obsidian-card border border-white/[0.05] flex items-center justify-center text-cyan shadow-inner-glow group",
                  preferences.stealthMode &&
                    "text-slate-600 shadow-none border-white/[0.02]",
                )}
              >
                <User className="h-6 w-6 group-hover:scale-110 transition-transform" />
              </div>
              <div
                className={clsx(
                  "absolute -bottom-1 -right-1 w-4 h-4 border-2 border-obsidian rounded-full",
                  preferences.stealthMode
                    ? "bg-slate-800 shadow-none"
                    : "bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.4)]",
                )}
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-black text-white truncate uppercase tracking-tight">
                {user?.sub || "Operator"}
              </p>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em]">
                Identity: Verified
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full btn-secondary py-3 flex items-center justify-center gap-2 group overflow-hidden relative"
          >
            <div className="absolute inset-0 bg-red-500/0 group-hover:bg-red-500/5 transition-colors duration-300" />
            <LogOut className="h-3.5 w-3.5 group-hover:rotate-12 transition-transform" />
            <span className="relative z-10">Terminal Exit</span>
          </button>
        </div>
      </aside>

      {/* Main Content Component */}
      <main className="flex-1 overflow-y-auto flex flex-col relative z-10 custom-scrollbar">
        {/* Top Header */}
        <header className="h-24 border-b border-white/[0.03] flex items-center justify-between px-6 lg:px-14 sticky top-0 bg-obsidian/60 backdrop-blur-md z-30 shrink-0">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="p-2.5 text-slate-500 hover:text-cyan transition-colors bg-white/[0.02] rounded-xl border border-white/[0.05] lg:hidden"
            >
              <Menu className="h-6 w-6" />
            </button>
            <div
              className={clsx(
                "h-2 w-2 rounded-full animate-pulse",
                preferences.stealthMode
                  ? "bg-slate-700 shadow-none"
                  : "bg-cyan shadow-[0_0_8px_rgba(0,224,255,0.6)]",
              )}
            />
            <span className="text-[11px] font-black text-slate-500 uppercase tracking-[0.3em] hidden sm:inline">
              {preferences.stealthMode
                ? "Stealth Link Established"
                : "System Online — Local Node"}
            </span>
            <span className="text-[11px] font-black text-slate-500 uppercase tracking-[0.3em] sm:hidden">
              Online
            </span>
          </div>
          <div className="flex items-center gap-6">
            <button className="p-2.5 text-slate-500 hover:text-cyan transition-colors bg-white/[0.02] rounded-xl border border-white/[0.05]">
              <Bell className="h-5 w-5" />
            </button>
            <div className="h-10 w-[1px] bg-white/[0.05]" />
            <div className="flex items-center gap-4">
              <div className="text-right hidden sm:block">
                <p className="text-[11px] font-black text-white uppercase tracking-tight leading-none mb-1">
                  {user?.sub || "Operator"}
                </p>
                <p className="text-[9px] font-bold text-slate-600 uppercase tracking-widest">
                  Identity Confirmed
                </p>
              </div>
            </div>
          </div>
        </header>

        <div className="content-container p-10 lg:p-14 max-w-[1400px] w-full mx-auto flex-1">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default Layout;
