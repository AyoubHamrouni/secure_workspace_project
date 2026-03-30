import { useState, useEffect } from "react";
import {
  Settings,
  Shield,
  Activity,
  Cpu,
  HardDrive,
  Lock,
  Radio,
  Terminal,
  Save,
  RefreshCcw,
  Sliders,
  Monitor,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import api from "../api/client";
import clsx from "clsx";
import { useUI } from "../context/UIContext";
import Skeleton from "../components/Skeleton";

const SystemParams = () => {
  const { preferences, updatePreferences, isLoading: loading } = useUI();
  const [saving, setSaving] = useState(false);

  // Tactical Toggles (Local state for editing before commit)
  const [config, setConfig] = useState({
    scanlines: true,
    animations: true,
    encryptionLevel: "ULTRA",
    refreshRate: "500ms",
    stealthMode: false,
  });

  // Sync local config with global preferences when they load
  useEffect(() => {
    if (preferences) {
      setConfig({
        scanlines: preferences.scanlines,
        animations: preferences.animations,
        encryptionLevel: preferences.encryptionLevel,
        refreshRate: preferences.refreshRate,
        stealthMode: preferences.stealthMode,
      });
    }
  }, [preferences]);

  // Mock Diagnostic Data
  const [stats, setStats] = useState({
    cpu: 12,
    ram: 44,
    temp: 32,
    latency: 14,
  });

  useEffect(() => {
    // Dynamic telemetry updates
    const interval = setInterval(() => {
      setStats((prev) => ({
        cpu: Math.min(100, Math.max(0, prev.cpu + (Math.random() * 4 - 2))),
        ram: Math.min(100, Math.max(0, prev.ram + (Math.random() * 2 - 1))),
        temp: Math.min(
          100,
          Math.max(0, prev.temp + (Math.random() * 0.5 - 0.25)),
        ),
        latency: Math.min(
          100,
          Math.max(0, prev.latency + (Math.random() * 2 - 1)),
        ),
      }));
    }, 3000);

    return () => {
      clearInterval(interval);
    };
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await updatePreferences(config);
    } catch (error) {
      console.error("Error saving preferences:", error);
    } finally {
      setSaving(false);
    }
  };

  const handlePurgeLogs = async () => {
    if (
      !window.confirm(
        "PROTOCOL OVERRIDE: Permanently erase all security archives?",
      )
    )
      return;
    try {
      await api.delete("/monitoring/logs");
      alert("Archives Purged.");
    } catch (error) {
      console.error("Purge failed:", error);
    }
  };

  if (loading)
    return (
      <div className="space-y-12 animate-in fade-in duration-700">
        <div className="flex items-center gap-6">
          <Skeleton className="h-12 w-12 rounded-2xl" />
          <div className="space-y-2">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-40" />
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          <div className="lg:col-span-2 space-y-8">
            <Skeleton className="h-64 w-full rounded-2xl" />
            <Skeleton className="h-64 w-full rounded-2xl" />
          </div>
          <Skeleton className="h-full w-full rounded-2xl" />
        </div>
      </div>
    );

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-1000">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 text-center sm:text-left">
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="p-4 rounded-2xl bg-cyan/10 border border-cyan/20 text-cyan shadow-glow-cyan">
            <Settings className="h-8 w-8" />
          </div>
          <div>
            <h1 className="text-4xl font-black text-white uppercase tracking-tighter">
              System<span className="text-cyan ml-2">Params</span>
            </h1>
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-[0.3em] mt-1">
              Tactical Configuration & Telemetry
            </p>
          </div>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="btn-primary min-w-[200px] justify-center"
        >
          {saving ? (
            <RefreshCcw className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {saving ? "UPDATING CORE..." : "COMMIT CHANGES"}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* Configuration Column */}
        <div className="lg:col-span-2 space-y-12">
          {/* Tactical Overrides Section */}
          <section className="space-y-8">
            <div className="flex items-center gap-4 px-2">
              <Sliders className="h-4 w-4 text-cyan" />
              <h2 className="text-xs font-black text-white uppercase tracking-[0.4em]">
                Tactical Overrides
              </h2>
              <div className="h-[1px] flex-1 bg-white/[0.05]" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[
                {
                  id: "scanlines",
                  label: "Cathode Scanlines",
                  icon: Monitor,
                  desc: "Retro-tactical visual overlay",
                },
                {
                  id: "animations",
                  label: "Neural Transitions",
                  icon: Activity,
                  desc: "UI animation fluidity",
                },
                {
                  id: "stealthMode",
                  label: "Dark Uplink",
                  icon: Shield,
                  desc: "Minimize network signatures",
                },
              ].map((item) => (
                <div
                  key={item.id}
                  className="card-premium p-6 group hover:border-white/10 transition-colors"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-4">
                      <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.05] text-slate-500 group-hover:text-cyan group-hover:border-cyan/10 transition-all">
                        <item.icon className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-[13px] font-black text-white uppercase tracking-tight">
                          {item.label}
                        </p>
                        <p className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() =>
                        setConfig((prev) => ({
                          ...prev,
                          [item.id]: !prev[item.id as keyof typeof prev],
                        }))
                      }
                      className={clsx(
                        "w-12 h-6 rounded-full p-1 transition-all duration-300",
                        config[item.id as keyof typeof config]
                          ? "bg-cyan/20 border border-cyan/40"
                          : "bg-white/[0.05] border border-white/[0.1]",
                      )}
                    >
                      <div
                        className={clsx(
                          "w-4 h-4 rounded-full transition-all duration-300 shadow-glow-cyan",
                          config[item.id as keyof typeof config]
                            ? "translate-x-6 bg-cyan"
                            : "translate-x-0 bg-slate-700",
                        )}
                      />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Security Protocols */}
          <section className="space-y-8 text-center sm:text-left">
            <div className="flex items-center gap-4 px-2">
              <Lock className="h-4 w-4 text-cyan" />
              <h2 className="text-xs font-black text-white uppercase tracking-[0.4em]">
                Encryption Handshake
              </h2>
              <div className="h-[1px] flex-1 bg-white/[0.05]" />
            </div>

            <div className="card-premium p-10 bg-gradient-to-br from-obsidian-card to-white/[0.01]">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                <div className="space-y-3">
                  <label className="label-caps">Ciphersmith Grade</label>
                  <select
                    className="input-primary w-full appearance-none"
                    value={config.encryptionLevel}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        encryptionLevel: e.target.value,
                      }))
                    }
                  >
                    <option>STANDARD</option>
                    <option>ADVANCED</option>
                    <option>ULTRA</option>
                    <option>EXPERIMENTAL</option>
                  </select>
                </div>
                <div className="space-y-3">
                  <label className="label-caps">Sync Frequency</label>
                  <select
                    className="input-primary w-full appearance-none"
                    value={config.refreshRate}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        refreshRate: e.target.value,
                      }))
                    }
                  >
                    <option>100ms</option>
                    <option>500ms</option>
                    <option>2000ms</option>
                    <option>MANUAL</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <div className="w-full p-4 rounded-xl bg-cyan/5 border border-cyan/10 flex items-center justify-between">
                    <span className="text-[10px] font-black text-cyan uppercase tracking-widest leading-none">
                      Status: Secure
                    </span>
                    <Shield className="h-4 w-4 text-cyan animate-pulse" />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Maintenance Protocols */}
          <section className="space-y-8">
            <div className="flex items-center gap-4 px-2">
              <AlertTriangle className="h-4 w-4 text-red-500" />
              <h2 className="text-xs font-black text-white uppercase tracking-[0.4em]">
                Maintenance Protocols
              </h2>
              <div className="h-[1px] flex-1 bg-white/[0.05]" />
            </div>

            <div className="card-premium p-8 border-red-500/10 bg-red-500/0 hover:bg-red-500/[0.02] transition-colors">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-8">
                <div className="flex items-center gap-5">
                  <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500">
                    <Trash2 className="h-6 w-6" />
                  </div>
                  <div>
                    <h4 className="text-[14px] font-black text-white uppercase tracking-tight">
                      Purge Security Archives
                    </h4>
                    <p className="text-[10px] font-bold text-slate-600 uppercase tracking-widest mt-1">
                      Permanently erase audit logs from local storage
                    </p>
                  </div>
                </div>
                <button
                  onClick={handlePurgeLogs}
                  className="w-full sm:w-auto px-8 py-3 bg-red-500/10 border border-red-500/20 text-red-500 font-black text-[10px] uppercase tracking-[0.2em] rounded-xl hover:bg-red-500 hover:text-white transition-all shadow-[0_0_20px_rgba(239,44,44,0.1)]"
                >
                  Execute Erasure
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* Diagnostics Sidebar */}
        <div className="space-y-8">
          <h2 className="text-sm font-black text-white uppercase tracking-[0.3em] px-2 text-center lg:text-left">
            Static Diagnostic Feed
          </h2>

          <div className="card-premium h-[600px] flex flex-col p-8 space-y-10 group overflow-hidden relative">
            <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-20 transition-opacity">
              <Terminal className="h-32 w-32" />
            </div>

            {/* Radial Gauges (Represented as bars for cleaner UI) */}
            <div className="space-y-8">
              {[
                {
                  label: "Neural Load (CPU)",
                  value: stats.cpu,
                  color: "bg-cyan",
                  icon: Cpu,
                },
                {
                  label: "Short-term Bank (RAM)",
                  value: stats.ram,
                  color: "bg-blue-500",
                  icon: HardDrive,
                },
                {
                  label: "Core Temperature",
                  value: stats.temp,
                  color: "bg-orange-500",
                  icon: Activity,
                },
                {
                  label: "Neural Latency",
                  value: stats.latency,
                  color: "bg-purple-500",
                  icon: Radio,
                },
              ].map((stat, i) => (
                <div key={i} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <stat.icon className="h-4 w-4 text-slate-500" />
                      <span className="text-[10px] font-black text-white uppercase tracking-widest">
                        {stat.label}
                      </span>
                    </div>
                    <span className="font-data text-[11px] text-cyan">
                      {stat.value.toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-1 w-full bg-white/[0.03] rounded-full overflow-hidden border border-white/[0.05]">
                    <div
                      className={clsx(
                        "h-full transition-all duration-1000",
                        stat.color,
                      )}
                      style={{
                        width: `${stat.value}%`,
                        boxShadow: "0 0 10px currentColor",
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex-1 bg-obsidian-lighter/50 border border-white/[0.03] rounded-2xl p-6 font-data text-[11px] text-slate-500 leading-relaxed overflow-y-auto custom-scrollbar">
              <p className="text-cyan mb-4">[ SYSTEM LOG: THREADS ACTIVE ]</p>
              <p>&gt; Uplink synchronized with Node-7</p>
              <p>&gt; AES-256 entropy check: OK</p>
              <p>&gt; Background telemetry heartbeat active</p>
              <p className="animate-pulse">
                &gt; Monitoring incoming data packets...
              </p>
              <p>&gt; Security level set to {config.encryptionLevel}</p>
              <p>&gt; Thermal status nominal at {stats.temp.toFixed(1)}°C</p>
            </div>

            <div className="pt-2 flex items-center justify-center gap-4 text-[10px] font-black text-slate-700 uppercase tracking-[0.4em]">
              <span className="animate-pulse">Active</span>
              <div className="h-1 w-1 rounded-full bg-cyan" />
              <span>Stable</span>
              <div className="h-1 w-1 rounded-full bg-cyan" />
              <span>Verified</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SystemParams;
