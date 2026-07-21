import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import {
  Shield, Eye, EyeOff, Scan, Lock, Mail,
  AlertTriangle, Camera, Activity, Wifi, Users,
} from "lucide-react";
import { toast } from "sonner";
import { BiometricScanner } from "@/components/login/BiometricScanner";

/* ── Radar detection markers ─────────────────────────────── */
const MARKERS = [
  { x: 28, y: 22, id: "CAM-04", hot: true },
  { x: 68, y: 38, id: "CAM-11", hot: true },
  { x: 18, y: 67, id: "CAM-02", hot: false },
  { x: 76, y: 72, id: "CAM-07", hot: true },
  { x: 51, y: 53, id: "CAM-09", hot: true },
  { x: 40, y: 82, id: "CAM-15", hot: false },
];

/* ── Bottom stat cards ───────────────────────────────────── */
const STATS = [
  { icon: Camera,   label: "Cameras",      value: "24 / 24",  ok: true  },
  { icon: Users,    label: "Detections",   value: "138",      ok: true  },
  { icon: Activity, label: "Threat Level", value: "ELEVATED", ok: false },
];

/* ══════════════════════════════════════════════════════════ */
const Login = () => {
  const [email,       setEmail]       = useState("");
  const [password,    setPassword]    = useState("");
  const [showPass,    setShowPass]    = useState(false);
  const [loading,     setLoading]     = useState(false);
  const [step,        setStep]        = useState<"credentials" | "biometric">("credentials");
  const { signIn, signOut } = useAuth();
  const navigate = useNavigate();

  /* ── Step 1 – credentials ─────────────────────────────── */
  const handleCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await signIn(email, password);
    setLoading(false);
    if (error) {
      toast.error("Access denied — invalid credentials.");
    } else {
      toast.success("Access granted. Welcome, Operator.");
      navigate("/");
    }
  };

  /* ── Step 2 – biometric result ────────────────────────── */
  const handleBiometricSuccess = () => {
    toast.success("Access granted. Welcome, Operator.");
    navigate("/");
  };

  const handleBiometricFail = async () => {
    await signOut();
    toast.error("Biometric verification failed. Please try again.");
    setEmail("");
    setPassword("");
    setStep("credentials");
  };

  /* ── Render ───────────────────────────────────────────── */
  return (
    <div className="flex min-h-screen bg-[#060a09]">

      {/* ══ LEFT — Surveillance HUD ══════════════════════════ */}
      <div className="relative hidden lg:flex lg:w-[55%] flex-col overflow-hidden bg-[#060a09]">

        {/* Grid overlay */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: [
              "linear-gradient(rgba(0,255,128,0.035) 1px, transparent 1px)",
              "linear-gradient(90deg, rgba(0,255,128,0.035) 1px, transparent 1px)",
            ].join(","),
            backgroundSize: "50px 50px",
          }}
        />

        {/* Top HUD bar */}
        <div className="relative z-10 flex items-center justify-between px-8 pt-7 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-primary/30 bg-primary/10">
              <Shield className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="font-black text-sm uppercase tracking-widest text-foreground leading-none">SentinelVision</p>
              <p className="font-mono text-[9px] text-primary/50 uppercase tracking-wider mt-0.5">
                AI Surveillance Platform v4.2
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/8 px-3 py-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
            <span className="font-mono text-[9px] text-primary uppercase tracking-widest">LIVE</span>
          </div>
        </div>

        {/* ── Radar ─────────────────────────────────────── */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="relative w-[420px] h-[420px]">

            {/* Concentric rings */}
            {[1, 0.75, 0.5, 0.25].map((s, i) => (
              <div
                key={i}
                className="absolute rounded-full border border-primary/10"
                style={{
                  width:  `${s * 100}%`,
                  height: `${s * 100}%`,
                  top:    `${(1 - s) * 50}%`,
                  left:   `${(1 - s) * 50}%`,
                }}
              />
            ))}

            {/* Cross-hairs */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="absolute w-full h-px bg-primary/8" />
              <div className="absolute h-full w-px bg-primary/8" />
            </div>

            {/* Sweep */}
            <div
              className="absolute inset-0 animate-spin"
              style={{ animationDuration: "5s", animationTimingFunction: "linear" }}
            >
              <div
                className="absolute inset-0 rounded-full"
                style={{
                  background:
                    "conic-gradient(from 0deg, transparent 0deg, rgba(0,255,128,0.18) 25deg, transparent 80deg)",
                }}
              />
            </div>

            {/* Detection markers */}
            {MARKERS.map((m) => (
              <div
                key={m.id}
                className="absolute flex flex-col items-center gap-0.5"
                style={{ left: `${m.x}%`, top: `${m.y}%`, transform: "translate(-50%,-50%)" }}
              >
                <div
                  className={`h-2 w-2 rounded-full ${
                    m.hot ? "bg-primary animate-pulse shadow-[0_0_6px_rgba(0,255,128,0.7)]" : "bg-warning/70"
                  }`}
                />
                <span className="font-mono text-[7px] text-primary/50">{m.id}</span>
              </div>
            ))}

            {/* Centre dot */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-3 w-3 rounded-full bg-primary shadow-[0_0_14px_rgba(0,255,128,0.9)]" />
          </div>
        </div>

        {/* ── Bottom stats ──────────────────────────────── */}
        <div className="absolute bottom-0 inset-x-0 z-10 px-8 py-6 space-y-3">
          <div className="grid grid-cols-3 gap-3">
            {STATS.map(({ icon: Icon, label, value, ok }) => (
              <div
                key={label}
                className="rounded-xl border border-primary/10 bg-primary/5 px-4 py-3"
              >
                <div className="flex items-center gap-1.5 mb-1">
                  <Icon className="h-3 w-3 text-primary/50" />
                  <span className="font-mono text-[8px] text-muted-foreground uppercase tracking-wider">
                    {label}
                  </span>
                </div>
                <div className={`font-bold text-sm ${ok ? "text-primary" : "text-warning"}`}>
                  {value}
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-primary/10 bg-primary/5 px-4 py-2.5">
            <Wifi className="h-3 w-3 text-primary/40 flex-shrink-0" />
            <span className="font-mono text-[9px] text-muted-foreground">
              All nodes operational · Encrypted channel active · Last sync&nbsp;00:00:03
            </span>
          </div>
        </div>

        {/* Edge vignette */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse at center, transparent 45%, rgba(6,10,9,0.75) 100%)",
          }}
        />
      </div>

      {/* ══ RIGHT — Auth panel ═══════════════════════════════ */}
      <div className="relative flex flex-1 flex-col items-center justify-center bg-background px-6 py-10 lg:px-12">
        {/* Ambient glow */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/5 blur-[90px]" />

        <div className="relative z-10 w-full max-w-sm">

          {/* Mobile logo */}
          <div className="mb-8 flex flex-col items-center lg:hidden">
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 glow-green">
              <Shield className="h-7 w-7 text-primary" />
            </div>
            <h1 className="text-xl font-black uppercase tracking-widest text-foreground">SentinelVision</h1>
            <p className="font-mono text-[10px] text-muted-foreground">AI Surveillance Platform</p>
          </div>

          {/* Heading */}
          <div className="mb-6">
            <h2 className="text-3xl font-black text-foreground">
              {step === "credentials" ? "Welcome back" : "Identity Check"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {step === "credentials"
                ? "Sign in to your operator console"
                : "Please scan your fingerprint to continue"}
            </p>
          </div>

          {/* Step indicator */}
          <div className="mb-6 flex items-center gap-3">
            {(["credentials", "biometric"] as const).map((s, i) => (
              <div key={s} className="flex items-center gap-3">
                <div className={`flex h-6 w-6 items-center justify-center rounded-full border text-[10px] font-bold transition-all ${
                  step === s
                    ? "border-primary bg-primary/20 text-primary"
                    : i < (step === "biometric" ? 1 : 0)
                    ? "border-primary/40 bg-primary/10 text-primary/60"
                    : "border-border bg-muted text-muted-foreground"
                }`}>
                  {i + 1}
                </div>
                <span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
                  {s === "credentials" ? "Credentials" : "Biometric"}
                </span>
                {i < 1 && <div className="h-px w-6 bg-border" />}
              </div>
            ))}
          </div>

          {/* Secure badge */}
          <div className="mb-5 flex items-center gap-2 rounded-xl border border-primary/20 bg-primary/8 px-4 py-2.5">
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/20">
              <Scan className="h-3 w-3 text-primary" />
            </div>
            <span className="font-mono text-[10px] text-primary uppercase tracking-wider">
              Secure Access — Authorized Personnel Only
            </span>
          </div>

          {/* ── Card ───────────────────────────────────── */}
          <div className="glass-card rounded-2xl p-6">

            {step === "credentials" ? (
              <form onSubmit={handleCredentials} className="space-y-4">

                {/* Operator ID */}
                <div>
                  <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Operator ID
                  </label>
                  <div className="relative">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-lg bg-muted">
                      <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                    </div>
                    <input
                      type="text"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter operator ID"
                      required
                      autoComplete="username"
                      className="h-12 w-full rounded-xl border border-border bg-muted/60 pl-12 pr-4 text-sm text-foreground placeholder:text-muted-foreground/50 focus:border-primary/60 focus:outline-none focus:ring-1 focus:ring-primary/40 transition-all"
                    />
                  </div>
                </div>

                {/* Access code */}
                <div>
                  <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Access Code
                  </label>
                  <div className="relative">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-lg bg-muted">
                      <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                    </div>
                    <input
                      type={showPass ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••"
                      required
                      autoComplete="current-password"
                      className="h-12 w-full rounded-xl border border-border bg-muted/60 pl-12 pr-12 text-sm text-foreground placeholder:text-muted-foreground/50 focus:border-primary/60 focus:outline-none focus:ring-1 focus:ring-primary/40 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass(!showPass)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
                    >
                      {showPass ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>

                {/* Submit */}
                <button
                  type="submit"
                  disabled={loading}
                  className="relative mt-2 flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-primary font-bold text-sm uppercase tracking-wider text-primary-foreground transition-all hover:opacity-90 hover:scale-[1.01] disabled:opacity-50 disabled:scale-100 glow-green"
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <span className="h-4 w-4 rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground animate-spin" />
                      Verifying...
                    </span>
                  ) : (
                    <>
                      <Scan className="h-4 w-4" />
                      Authenticate
                    </>
                  )}
                </button>
              </form>
            ) : (
              <BiometricScanner
                onComplete={handleBiometricSuccess}
                onFail={handleBiometricFail}
              />
            )}
          </div>

          {/* Warning footer */}
          <div className="mt-5 flex items-center gap-2 rounded-xl border border-warning/20 bg-warning/5 px-4 py-3">
            <AlertTriangle className="h-4 w-4 text-warning flex-shrink-0" />
            <p className="font-mono text-[9px] text-warning/80 uppercase tracking-wide leading-relaxed">
              Unauthorized access is prohibited and subject to criminal prosecution
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
