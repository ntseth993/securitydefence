import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import {
  Shield, Eye, EyeOff, Scan, Lock, Mail,
  AlertTriangle, Camera, Activity, Wifi, Users,
  Cpu, Globe, Zap, Radio,
} from "lucide-react";
import { toast } from "sonner";
import { BiometricScanner } from "@/components/login/BiometricScanner";

/* ── Node graph data ─────────────────────────────────────── */
const NODES = [
  { x: 50, y: 50, id: "CORE", size: 4, type: "core" },
  { x: 20, y: 20, id: "CAM-04", size: 2.5, type: "active" },
  { x: 78, y: 25, id: "CAM-11", size: 2.5, type: "active" },
  { x: 15, y: 62, id: "CAM-02", size: 2.5, type: "warn" },
  { x: 82, y: 68, id: "CAM-07", size: 2.5, type: "active" },
  { x: 38, y: 80, id: "CAM-15", size: 2.5, type: "warn" },
  { x: 65, y: 78, id: "CAM-19", size: 2.5, type: "active" },
  { x: 30, y: 38, id: "NODE-A", size: 1.8, type: "relay" },
  { x: 68, y: 42, id: "NODE-B", size: 1.8, type: "relay" },
  { x: 50, y: 72, id: "NODE-C", size: 1.8, type: "relay" },
];

const EDGES = [
  [0, 7], [0, 8], [0, 9],
  [7, 1], [7, 2], [7, 5],
  [8, 2], [8, 3], [8, 6],
  [9, 4], [9, 5], [9, 6],
];

/* ── Live feed events ────────────────────────────────────── */
const EVENTS = [
  { time: "00:00:01", msg: "Motion detected · CAM-07 · Zone B", lvl: "warn"  },
  { time: "00:00:03", msg: "Face matched · ID #4821 · Watchlist", lvl: "alert" },
  { time: "00:00:06", msg: "Vehicle tracked · LP: XR-449-K",     lvl: "info"  },
  { time: "00:00:09", msg: "All nodes synced · Latency 12ms",     lvl: "ok"    },
  { time: "00:00:12", msg: "Perimeter breach attempt · Sector 3", lvl: "alert" },
  { time: "00:00:15", msg: "AI analysis complete · 99.2% conf",   lvl: "ok"    },
  { time: "00:00:18", msg: "Phone signal · +1 (***) ***-4491",    lvl: "warn"  },
  { time: "00:00:21", msg: "IMEI flagged · Device #88F2A",        lvl: "alert" },
];

const STATS = [
  { icon: Camera,   label: "Cameras",      value: "24 / 24",  sub: "100% online",   color: "text-primary"     },
  { icon: Users,    label: "Detections",   value: "138",      sub: "+12 this hour", color: "text-info"        },
  { icon: Activity, label: "Threat Level", value: "ELEVATED", sub: "Zone B active", color: "text-warning"     },
  { icon: Globe,    label: "Coverage",     value: "6 Zones",  sub: "32 km² active", color: "text-primary"     },
];

/* ── Waveform bars config ─────────────────────────────────── */
const BARS = Array.from({ length: 32 }, (_, i) => ({
  delay: `${(i * 0.07).toFixed(2)}s`,
  height: `${25 + Math.round(Math.sin(i * 0.6) * 30 + Math.random() * 20)}%`,
}));

/* ══════════════════════════════════════════════════════════ */
const Login = () => {
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [step,     setStep]     = useState<"credentials" | "biometric">("credentials");
  const [tick,     setTick]     = useState(0);
  const [visibleEvents, setVisibleEvents] = useState<typeof EVENTS>([]);
  const eventRef = useRef(0);

  const { signIn, signUp, signOut } = useAuth();
  const navigate = useNavigate();

  /* ── Clock tick ────────────────────────────────────────── */
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  /* ── Rolling event feed ─────────────────────────────────── */
  useEffect(() => {
    const id = setInterval(() => {
      const next = EVENTS[eventRef.current % EVENTS.length];
      eventRef.current += 1;
      setVisibleEvents(prev => [next, ...prev].slice(0, 5));
    }, 2800);
    return () => clearInterval(id);
  }, []);

  const hh = String(Math.floor(tick / 3600)).padStart(2, "0");
  const mm = String(Math.floor((tick % 3600) / 60)).padStart(2, "0");
  const ss = String(tick % 60).padStart(2, "0");

  /* ── Auth ──────────────────────────────────────────────── */
  const handleCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setConfirmationSent(false);
    if (isSignUp) {
      const { error, requiresConfirmation } = await signUp(email, password);
      setLoading(false);
      if (error) {
        toast.error(error.message);
      } else if (requiresConfirmation) {
        setConfirmationSent(true);
        setPassword("");
      } else {
        navigate("/");
      }
      return;
    }
    const { error } = await signIn(email, password);
    setLoading(false);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Access granted. Welcome, Operator.");
      navigate("/");
    }
  };

  const handleBiometricSuccess = () => {
    toast.success("Access granted. Welcome, Operator.");
    navigate("/");
  };

  const handleBiometricFail = async () => {
    await signOut();
    toast.error("Biometric verification failed.");
    setEmail(""); setPassword(""); setStep("credentials");
  };

  /* ── Node colour helper ─────────────────────────────────── */
  const nodeColor = (type: string) => {
    if (type === "core")   return "#00ff80";
    if (type === "active") return "#00ff80";
    if (type === "warn")   return "#f59e0b";
    return "#38bdf8";
  };

  /* ── Render ─────────────────────────────────────────────── */
  return (
    <div className="flex min-h-screen bg-[#050809]">

      {/* ══ LEFT — Advanced HUD ══════════════════════════════ */}
      <div className="relative hidden lg:flex lg:w-[58%] flex-col overflow-hidden"
           style={{ background: "linear-gradient(135deg, #050c0a 0%, #050810 50%, #06090c 100%)" }}>

        {/* Hex dot grid */}
        <div className="absolute inset-0 hex-grid opacity-70 pointer-events-none" />

        {/* Radial vignette */}
        <div className="absolute inset-0 pointer-events-none"
             style={{ background: "radial-gradient(ellipse 80% 80% at 50% 50%, transparent 40%, rgba(5,8,9,0.85) 100%)" }} />

        {/* Horizontal scan sweep */}
        <div className="absolute inset-x-0 top-0 h-px pointer-events-none animate-h-scan"
             style={{ background: "linear-gradient(90deg, transparent, hsl(142 72% 48% / 0.6), transparent)", zIndex: 5 }} />

        {/* ── Top HUD bar ──────────────────────────────────── */}
        <div className="relative z-10 flex items-center justify-between px-8 pt-7 pb-4">
          <div className="flex items-center gap-3">
            {/* Logo mark */}
            <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-primary/40 bg-primary/10"
                 style={{ boxShadow: "0 0 20px hsl(142 72% 48% / 0.3), inset 0 0 12px hsl(142 72% 48% / 0.05)" }}>
              <Shield className="h-5 w-5 text-primary" />
              <div className="absolute -top-px -left-px h-2 w-2 border-t border-l border-primary/80 rounded-tl" />
              <div className="absolute -top-px -right-px h-2 w-2 border-t border-r border-primary/80 rounded-tr" />
              <div className="absolute -bottom-px -left-px h-2 w-2 border-b border-l border-primary/80 rounded-bl" />
              <div className="absolute -bottom-px -right-px h-2 w-2 border-b border-r border-primary/80 rounded-br" />
            </div>
            <div>
              <p className="font-black text-sm uppercase tracking-[0.2em] text-white leading-none">SentinelVision</p>
              <p className="font-mono text-[9px] text-primary/60 uppercase tracking-wider mt-0.5">
                AI Surveillance Platform v4.2
              </p>
            </div>
          </div>

          {/* Right HUD chips */}
          <div className="flex items-center gap-2">
            {/* Clock */}
            <div className="flex items-center gap-1.5 rounded-lg border border-primary/20 bg-black/40 backdrop-blur px-3 py-1.5">
              <Radio className="h-3 w-3 text-primary animate-pulse" />
              <span className="font-mono text-[10px] text-primary tracking-widest">
                {hh}:{mm}:{ss}
              </span>
            </div>
            {/* Live badge */}
            <div className="flex items-center gap-1.5 rounded-lg border border-primary/20 bg-primary/8 px-3 py-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
              <span className="font-mono text-[9px] text-primary uppercase tracking-widest">LIVE</span>
            </div>
          </div>
        </div>

        {/* ── Main content area ─────────────────────────────── */}
        <div className="relative z-10 flex flex-1 flex-col px-8 pb-0 gap-3" style={{ minHeight: 0 }}>

          {/* ── Node graph + waveform row ──────────────────── */}
          <div className="flex gap-4 flex-1 min-h-0" style={{ maxHeight: "calc(100vh - 320px)" }}>

            {/* Node graph */}
            <div className="relative flex-1 rounded-2xl border border-primary/10 bg-black/30 backdrop-blur overflow-hidden p-1">
              {/* Corner brackets */}
              <div className="absolute top-2 left-2 h-4 w-4 border-t border-l border-primary/50 rounded-tl animate-flicker" />
              <div className="absolute top-2 right-2 h-4 w-4 border-t border-r border-primary/50 rounded-tr animate-flicker" />
              <div className="absolute bottom-2 left-2 h-4 w-4 border-b border-l border-primary/50 rounded-bl animate-flicker" />
              <div className="absolute bottom-2 right-2 h-4 w-4 border-b border-r border-primary/50 rounded-br animate-flicker" />

              {/* Label */}
              <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10">
                <span className="font-mono text-[8px] text-primary/40 uppercase tracking-widest">
                  NODE MESH · {NODES.length} ENDPOINTS
                </span>
              </div>

              {/* SVG graph */}
              <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet">
                {/* Edge lines */}
                {EDGES.map(([a, b], i) => (
                  <line
                    key={i}
                    x1={NODES[a].x} y1={NODES[a].y}
                    x2={NODES[b].x} y2={NODES[b].y}
                    stroke="hsl(142 72% 48% / 0.15)"
                    strokeWidth="0.3"
                    strokeDasharray="1 1"
                  />
                ))}

                {/* Data pulse along edges */}
                {EDGES.slice(0, 6).map(([a, b], i) => (
                  <circle key={`pulse-${i}`} r="0.6" fill={nodeColor("active")} opacity="0.8">
                    <animateMotion
                      dur={`${2.5 + i * 0.4}s`}
                      repeatCount="indefinite"
                      path={`M${NODES[a].x},${NODES[a].y} L${NODES[b].x},${NODES[b].y}`}
                    />
                  </circle>
                ))}

                {/* Nodes */}
                {NODES.map((n) => (
                  <g key={n.id}>
                    {/* Glow ring */}
                    <circle
                      cx={n.x} cy={n.y} r={n.size * 1.8}
                      fill={nodeColor(n.type)}
                      opacity="0.06"
                    />
                    {/* Node */}
                    <circle
                      cx={n.x} cy={n.y} r={n.size * 0.7}
                      fill={nodeColor(n.type)}
                      opacity="0.9"
                    />
                    {/* Label */}
                    {n.type !== "relay" && (
                      <text
                        x={n.x} y={n.y + n.size * 1.8}
                        textAnchor="middle"
                        fontSize="2.8"
                        fill={nodeColor(n.type)}
                        opacity="0.5"
                        fontFamily="monospace"
                      >
                        {n.id}
                      </text>
                    )}
                  </g>
                ))}
              </svg>
            </div>

            {/* Right column — waveform + zones */}
            <div className="flex flex-col gap-3 w-40">

              {/* Audio/signal waveform */}
              <div className="rounded-2xl border border-primary/10 bg-black/30 backdrop-blur p-3 flex flex-col gap-2">
                <span className="font-mono text-[8px] text-primary/40 uppercase tracking-widest">Signal</span>
                <div className="flex items-end gap-0.5 h-10">
                  {BARS.map((b, i) => (
                    <div
                      key={i}
                      className="flex-1 rounded-sm origin-bottom"
                      style={{
                        height: b.height,
                        background: i % 5 === 0
                          ? "hsl(142 72% 55%)"
                          : "hsl(142 72% 48% / 0.5)",
                        animation: `bar-wave ${0.6 + (i % 4) * 0.15}s ease-in-out infinite alternate`,
                        animationDelay: b.delay,
                      }}
                    />
                  ))}
                </div>
                <div className="flex justify-between">
                  <span className="font-mono text-[7px] text-primary/30">12 MHz</span>
                  <span className="font-mono text-[7px] text-primary/60">ACTIVE</span>
                </div>
              </div>

              {/* Coverage zones */}
              <div className="rounded-2xl border border-primary/10 bg-black/30 backdrop-blur p-3 flex-1 flex flex-col gap-2">
                <span className="font-mono text-[8px] text-primary/40 uppercase tracking-widest">Zones</span>
                {[
                  { label: "Alpha", pct: 100, color: "bg-primary" },
                  { label: "Beta",  pct: 87,  color: "bg-primary" },
                  { label: "Gamma", pct: 62,  color: "bg-warning" },
                  { label: "Delta", pct: 44,  color: "bg-warning" },
                  { label: "Sigma", pct: 100, color: "bg-primary" },
                  { label: "Omega", pct: 0,   color: "bg-destructive" },
                ].map(z => (
                  <div key={z.label} className="flex items-center gap-2">
                    <span className="font-mono text-[7px] text-muted-foreground w-8">{z.label}</span>
                    <div className="flex-1 h-1 rounded-full bg-white/5 overflow-hidden">
                      <div className={`h-full rounded-full ${z.color} transition-all`}
                           style={{ width: `${z.pct}%` }} />
                    </div>
                    <span className="font-mono text-[7px] text-muted-foreground w-6 text-right">
                      {z.pct}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ── Live event feed ───────────────────────────────── */}
          <div className="rounded-2xl border border-primary/10 bg-black/30 backdrop-blur p-3 h-[120px] overflow-hidden">
            <div className="flex items-center gap-2 mb-2">
              <Zap className="h-3 w-3 text-primary/50" />
              <span className="font-mono text-[8px] text-primary/40 uppercase tracking-widest">Live Intelligence Feed</span>
              <div className="flex-1" />
              <span className="font-mono text-[7px] text-muted-foreground">{visibleEvents.length} events</span>
            </div>
            <div className="space-y-1">
              {visibleEvents.map((ev, i) => {
                const col =
                  ev.lvl === "alert" ? "text-destructive" :
                  ev.lvl === "warn"  ? "text-warning" :
                  ev.lvl === "ok"    ? "text-primary" : "text-info";
                return (
                  <div key={i}
                       className="flex items-center gap-2 transition-all"
                       style={{ opacity: 1 - i * 0.18 }}>
                    <span className="font-mono text-[7px] text-muted-foreground/60 w-14 flex-shrink-0">
                      {ev.time}
                    </span>
                    <div className={`h-1 w-1 rounded-full flex-shrink-0 ${
                      ev.lvl === "alert" ? "bg-destructive" :
                      ev.lvl === "warn"  ? "bg-warning" :
                      ev.lvl === "ok"    ? "bg-primary" : "bg-info"
                    }`} />
                    <span className={`font-mono text-[8px] truncate ${col}`}>{ev.msg}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── Bottom stats strip ────────────────────────────── */}
        <div className="relative z-10 px-8 py-4 mt-3">
          <div className="grid grid-cols-4 gap-3">
            {STATS.map(({ icon: Icon, label, value, sub, color }) => (
              <div key={label}
                   className="rounded-xl border border-primary/10 bg-black/40 backdrop-blur px-3 py-2.5"
                   style={{ boxShadow: "inset 0 1px 0 hsl(142 72% 48% / 0.05)" }}>
                <div className="flex items-center gap-1.5 mb-1.5">
                  <Icon className="h-3 w-3 text-primary/40" />
                  <span className="font-mono text-[7px] text-muted-foreground uppercase tracking-wider">{label}</span>
                </div>
                <div className={`font-bold text-sm font-mono ${color}`}>{value}</div>
                <div className="font-mono text-[7px] text-muted-foreground/50 mt-0.5">{sub}</div>
              </div>
            ))}
          </div>

          {/* Status bar */}
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-primary/10 bg-black/40 backdrop-blur px-4 py-2">
            <Wifi className="h-3 w-3 text-primary/40 flex-shrink-0" />
            <span className="font-mono text-[8px] text-muted-foreground/70">
              All nodes operational · Encrypted TLS 1.3 · AES-256 · Last sync {hh}:{mm}:{ss}
            </span>
            <div className="flex-1" />
            <div className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
              <span className="font-mono text-[7px] text-primary/60 uppercase">Secure</span>
            </div>
          </div>
        </div>

        {/* Bottom edge fade */}
        <div className="absolute inset-x-0 bottom-0 h-16 pointer-events-none"
             style={{ background: "linear-gradient(to top, rgba(5,8,9,0.6), transparent)" }} />
      </div>

      {/* ══ RIGHT — Auth panel ═══════════════════════════════ */}
      <div className="relative flex flex-1 flex-col items-center justify-center px-6 py-10 lg:px-12"
           style={{ background: "linear-gradient(160deg, #06090e 0%, #050a08 100%)" }}>

        {/* Ambient glow blobs */}
        <div className="pointer-events-none absolute left-1/4 top-1/3 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/4 blur-[80px]" />
        <div className="pointer-events-none absolute right-1/4 bottom-1/3 h-48 w-48 rounded-full bg-info/4 blur-[60px]" />

        {/* Corner brackets on panel */}
        <div className="absolute top-6 left-6 h-5 w-5 border-t-2 border-l-2 border-primary/20 rounded-tl" />
        <div className="absolute top-6 right-6 h-5 w-5 border-t-2 border-r-2 border-primary/20 rounded-tr" />
        <div className="absolute bottom-6 left-6 h-5 w-5 border-b-2 border-l-2 border-primary/20 rounded-bl" />
        <div className="absolute bottom-6 right-6 h-5 w-5 border-b-2 border-r-2 border-primary/20 rounded-br" />

        <div className="relative z-10 w-full max-w-sm">

          {/* Mobile logo */}
          <div className="mb-8 flex flex-col items-center lg:hidden">
            <div className="mb-3 relative flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10">
              <Shield className="h-7 w-7 text-primary" />
            </div>
            <h1 className="text-xl font-black uppercase tracking-widest text-foreground">SentinelVision</h1>
            <p className="font-mono text-[10px] text-muted-foreground">AI Surveillance Platform</p>
          </div>

          {/* Heading */}
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-1">
              <div className="h-px flex-1 bg-gradient-to-r from-transparent to-primary/20" />
              <span className="font-mono text-[8px] text-primary/40 uppercase tracking-[0.2em]">
                {step === "credentials" ? "Operator Auth" : "Biometric Auth"}
              </span>
              <div className="h-px flex-1 bg-gradient-to-l from-transparent to-primary/20" />
            </div>
            <h2 className="text-3xl font-black text-foreground mt-3">
              {step === "credentials" ? (isSignUp ? "Create your account" : "Welcome back") : "Identity Check"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {step === "credentials"
                ? (isSignUp ? "Register with your email and confirm it to sign in" : "Sign in with your registered email and password")
                : "Please scan your fingerprint to continue"}
            </p>
          </div>

          {/* Step indicator */}
          <div className="mb-5 flex items-center gap-3">
            {(["credentials", "biometric"] as const).map((s, i) => (
              <div key={s} className="flex items-center gap-3">
                <div className={`flex h-6 w-6 items-center justify-center rounded-full border text-[10px] font-bold transition-all ${
                  step === s
                    ? "border-primary bg-primary/20 text-primary shadow-[0_0_8px_hsl(142_72%_48%/0.4)]"
                    : i < (step === "biometric" ? 1 : 0)
                    ? "border-primary/40 bg-primary/10 text-primary/60"
                    : "border-border bg-muted text-muted-foreground"
                }`}>
                  {i + 1}
                </div>
                <span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
                  {s === "credentials" ? "Credentials" : "Biometric"}
                </span>
                {i < 1 && <div className="h-px w-8 bg-gradient-to-r from-primary/30 to-border" />}
              </div>
            ))}
          </div>

          {/* Secure badge */}
          <div className="mb-5 flex items-center gap-2 rounded-xl border border-primary/15 bg-primary/5 px-4 py-2.5"
               style={{ boxShadow: "inset 0 1px 0 hsl(142 72% 48% / 0.06)" }}>
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/15">
              <Scan className="h-3 w-3 text-primary" />
            </div>
            <span className="font-mono text-[9px] text-primary uppercase tracking-wider">
              Secure Access — Authorized Personnel Only
            </span>
            <div className="flex-1" />
            <Cpu className="h-3 w-3 text-primary/30" />
          </div>

          {/* ── Card ─────────────────────────────────────────── */}
          <div className="rounded-2xl p-6"
               style={{
                 background: "linear-gradient(160deg, rgba(255,255,255,0.04), rgba(255,255,255,0.02))",
                 border: "1px solid rgba(255,255,255,0.07)",
                 backdropFilter: "blur(20px)",
                 boxShadow: "0 24px 64px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.06)",
               }}>

            {step === "credentials" ? (
              <form onSubmit={handleCredentials} className="space-y-4">

                {/* Operator ID */}
                <div>
                  <label htmlFor="login-email" className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <span className="h-px w-3 bg-primary/40" />
                    Email address
                  </label>
                  <div className="relative group">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 border border-primary/15 group-focus-within:bg-primary/15 transition-all">
                      <Mail className="h-3.5 w-3.5 text-primary/70" />
                    </div>
                    <input
                      id="login-email"
                      type={isSignUp ? "email" : "text"}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={isSignUp ? "Enter your email address" : "Enter email or username"}
                      required
                      autoComplete="username"
                      className="h-12 w-full rounded-xl border border-border bg-black/40 pl-12 pr-4 text-sm text-foreground placeholder:text-muted-foreground/40 focus:border-primary/50 focus:outline-none focus:ring-1 focus:ring-primary/30 transition-all"
                    />
                  </div>
                </div>

                {/* Access code */}
                <div>
                  <label htmlFor="login-password" className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <span className="h-px w-3 bg-primary/40" />
                    Password
                  </label>
                  <div className="relative group">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 border border-primary/15 group-focus-within:bg-primary/15 transition-all">
                      <Lock className="h-3.5 w-3.5 text-primary/70" />
                    </div>
                    <input
                      id="login-password"
                      type={showPass ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••"
                      required
                      minLength={isSignUp ? 8 : undefined}
                      autoComplete={isSignUp ? "new-password" : "current-password"}
                      className="h-12 w-full rounded-xl border border-border bg-black/40 pl-12 pr-12 text-sm text-foreground placeholder:text-muted-foreground/40 focus:border-primary/50 focus:outline-none focus:ring-1 focus:ring-primary/30 transition-all"
                    />
                    <button
                      type="button"
                      aria-label={showPass ? "Hide password" : "Show password"}
                      onClick={() => setShowPass(!showPass)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5 transition-all"
                    >
                      {showPass ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>

                {/* Submit */}
                <button
                  type="submit"
                  disabled={loading}
                  className="relative mt-2 flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl font-bold text-sm uppercase tracking-wider text-primary-foreground transition-all hover:opacity-90 hover:scale-[1.01] disabled:opacity-50 disabled:scale-100"
                  style={{
                    background: "linear-gradient(135deg, hsl(142 72% 44%), hsl(160 72% 38%))",
                    boxShadow: "0 0 20px hsl(142 72% 48% / 0.35), 0 4px 16px rgba(0,0,0,0.4)",
                  }}
                >
                  {/* Shimmer */}
                  <div className="absolute inset-0 opacity-20"
                       style={{ background: "linear-gradient(90deg, transparent 0%, white 50%, transparent 100%)", backgroundSize: "200% 100%", animation: "shimmer 3s ease-in-out infinite" }} />
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <span className="h-4 w-4 rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground animate-spin" />
                      Verifying…
                    </span>
                  ) : (
                    <>
                      <Scan className="h-4 w-4" />
                      {isSignUp ? "Create account" : "Authenticate"}
                    </>
                  )}
                </button>
                {confirmationSent && (
                  <p role="status" className="text-sm text-primary">
                    Check your email for a confirmation link. Confirm your email, then sign in with your new password.
                  </p>
                )}
                <button type="button" disabled={loading}
                  onClick={() => { setIsSignUp(!isSignUp); setConfirmationSent(false); setPassword(""); }}
                  className="w-full text-sm font-semibold text-primary disabled:opacity-50">
                  {isSignUp ? "Already registered? Sign in" : "New here? Create an account"}
                </button>
                <p className="text-xs text-muted-foreground">
                  Sign in with your account or create a new one above.
                </p>
              </form>
            ) : (
              <BiometricScanner
                onComplete={handleBiometricSuccess}
                onFail={handleBiometricFail}
              />
            )}
          </div>

          {/* Warning footer */}
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-warning/15 bg-warning/4 px-4 py-3">
            <AlertTriangle className="h-4 w-4 text-warning/70 flex-shrink-0" />
            <p className="font-mono text-[9px] text-warning/60 uppercase tracking-wide leading-relaxed">
              Unauthorized access is prohibited and subject to criminal prosecution
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
