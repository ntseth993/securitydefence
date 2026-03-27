import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import { Shield, Eye, EyeOff, Scan, Lock, Mail, Camera, Activity, Users, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { BiometricScanner } from "@/components/login/BiometricScanner";

const KCC_MEDIA = [
  {
    type: "image" as const,
    url: "https://i.pinimg.com/736x/98/3d/41/983d418bf26709d74f949483771be6cf.jpg",
    caption: "Kigali Convention Centre — Exterior",
  },
  {
    type: "image" as const,
    url: "https://i.pinimg.com/736x/7e/b6/a6/7eb6a6d97d0ac17d9a2e34e8365c0afe.jpg",
    caption: "Kigali Convention Centre — Dome",
  },
  {
    type: "image" as const,
    url: "https://i.pinimg.com/1200x/0f/57/e2/0f57e2d47b1049f1d45cba921718a931.jpg",
    caption: "Kigali Convention Centre — Interior",
  },
  {
    type: "video" as const,
    url: "https://v1.pinimg.com/videos/mc/720p/aa/f1/11/aaf111cb767d1c69be7bb0802b1f7913.mp4",
    caption: "Kigali Convention Centre — Live View",
  },
];

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showBiometric, setShowBiometric] = useState(true);
  const [slideIndex, setSlideIndex] = useState(0);
  const [fading, setFading] = useState(false);
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setInterval(() => {
      setFading(true);
      setTimeout(() => {
        setSlideIndex(i => (i + 1) % KCC_MEDIA.length);
        setFading(false);
      }, 600);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = isSignUp ? await signUp(email, password) : await signIn(email, password);
    setLoading(false);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success(isSignUp ? "Account created!" : "Welcome back!");
      navigate("/");
    }
  };

  return (
    <div className="flex min-h-screen">
      {/* Left Panel — Hero Slideshow */}
      <div className="relative hidden lg:flex lg:w-[55%] flex-col">
        {/* Slideshow background */}
        <div className="absolute inset-0 overflow-hidden">
          {KCC_MEDIA.map((item, i) => {
            const isActive = i === slideIndex;
            const opacity = isActive ? (fading ? 0 : 1) : 0;
            return item.type === "video" ? (
              <video
                key={item.url}
                src={item.url}
                autoPlay
                muted
                loop
                playsInline
                className="absolute inset-0 h-full w-full object-cover"
                style={{ opacity, transition: "opacity 0.6s ease-in-out" }}
              />
            ) : (
              <img
                key={item.url}
                src={item.url}
                alt={item.caption}
                className="absolute inset-0 h-full w-full object-cover"
                style={{ opacity, transition: "opacity 0.6s ease-in-out" }}
              />
            );
          })}
          <div className="absolute inset-0 bg-gradient-to-br from-background/95 via-background/70 to-background/40" />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" />
        </div>

        {/* Slide indicators */}
        <div className="absolute bottom-16 left-1/2 z-20 -translate-x-1/2 flex items-center gap-2">
          {KCC_MEDIA.map((item, i) => (
            <button
              key={i}
              onClick={() => { setFading(true); setTimeout(() => { setSlideIndex(i); setFading(false); }, 300); }}
              className="group flex flex-col items-center gap-1"
            >
              <div
                className="h-0.5 rounded-full transition-all duration-500"
                style={{
                  width: i === slideIndex ? 28 : 16,
                  backgroundColor: i === slideIndex ? "hsl(var(--primary))" : "rgba(255,255,255,0.35)",
                }}
              />
            </button>
          ))}
        </div>

        {/* Caption */}
        <div
          className="absolute bottom-20 left-10 z-20 flex items-center gap-2"
          style={{ opacity: fading ? 0 : 1, transition: "opacity 0.6s ease-in-out" }}
        >
          <div className="h-1 w-1 rounded-full bg-primary animate-pulse" />
          <span className="font-mono text-[9px] uppercase tracking-widest text-white/60">
            {KCC_MEDIA[slideIndex].caption}
          </span>
        </div>

        {/* Animated grid overlay */}
        <div className="absolute inset-0 opacity-10" style={{
          backgroundImage: 'linear-gradient(hsl(142 72% 48% / 0.2) 1px, transparent 1px), linear-gradient(90deg, hsl(142 72% 48% / 0.2) 1px, transparent 1px)',
          backgroundSize: '60px 60px'
        }} />

        {/* Scanline effect */}
        <div className="scanline pointer-events-none absolute inset-0 opacity-20" />

        {/* Content */}
        <div className="relative z-10 flex flex-1 flex-col p-10">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary/40 bg-primary/15 glow-green">
              <Shield className="h-5 w-5 text-primary" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-widest text-foreground uppercase">SentinelVision</span>
              <p className="font-mono text-[9px] text-primary/70 uppercase tracking-wider">AI Surveillance Platform</p>
            </div>
          </div>

          {/* Main hero text */}
          <div className="mt-auto mb-12">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-4 py-1.5">
              <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
              <span className="font-mono text-[10px] uppercase tracking-widest text-primary">Live Monitoring Active</span>
            </div>

            <h1 className="mb-4 text-5xl font-black leading-tight text-foreground">
              Next-Gen
              <br />
              <span className="text-gradient">AI Surveillance</span>
              <br />
              Intelligence
            </h1>
            <p className="max-w-md text-base text-muted-foreground leading-relaxed">
              Real-time facial recognition, vehicle tracking, and threat assessment across your entire camera network — powered by advanced AI.
            </p>

            {/* Stats row */}
            <div className="mt-8 grid grid-cols-3 gap-4">
              {[
                { icon: Camera, label: "Cameras", value: "500+", color: "text-primary" },
                { icon: Activity, label: "Accuracy", value: "99.2%", color: "text-info" },
                { icon: Users, label: "Profiles", value: "50K+", color: "text-warning" },
              ].map((s) => (
                <div key={s.label} className="glass-card rounded-xl p-4">
                  <s.icon className={`h-5 w-5 ${s.color} mb-2`} />
                  <p className={`text-2xl font-black ${s.color}`}>{s.value}</p>
                  <p className="font-mono text-[10px] text-muted-foreground uppercase tracking-wider mt-0.5">{s.label}</p>
                </div>
              ))}
            </div>

            {/* Feature tags */}
            <div className="mt-6 flex flex-wrap gap-2">
              {["Facial Recognition", "License Plate AI", "Threat Assessment", "Real-Time Alerts", "Multi-Camera"].map((tag) => (
                <span key={tag} className="rounded-full border border-border bg-secondary/50 px-3 py-1 text-xs text-muted-foreground">
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom classification bar */}
        <div className="relative z-10 border-t border-border/30 bg-background/40 backdrop-blur-sm px-10 py-3">
          <p className="font-mono text-[9px] text-muted-foreground/60 uppercase tracking-widest">
            Classification: Top Secret // SCI // NOFORN — Authorized Personnel Only
          </p>
        </div>
      </div>

      {/* Right Panel — Login Form */}
      <div className="relative flex flex-1 flex-col items-center justify-center bg-background px-6 py-10 lg:px-12">
        {/* Subtle background glow */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/5 blur-[100px]" />

        <div className="relative z-10 w-full max-w-sm">
          {/* Mobile logo */}
          <div className="mb-8 flex flex-col items-center lg:hidden">
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 glow-green animate-float">
              <Shield className="h-7 w-7 text-primary" />
            </div>
            <h1 className="text-xl font-black uppercase tracking-widest text-foreground">SentinelVision</h1>
            <p className="font-mono text-[10px] text-muted-foreground">AI Surveillance Platform</p>
          </div>

          {/* Desktop greeting */}
          <div className="mb-8 hidden lg:block">
            <h2 className="text-3xl font-black text-foreground">
              {isSignUp ? "Create Account" : "Welcome back"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {isSignUp ? "Set up your operator credentials" : "Sign in to your operator console"}
            </p>
          </div>

          {/* Secure access badge */}
          <div className="mb-6 flex items-center gap-2 rounded-xl border border-primary/20 bg-primary/8 px-4 py-2.5">
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/20">
              <Scan className="h-3 w-3 text-primary" />
            </div>
            <span className="font-mono text-[10px] text-primary uppercase tracking-wider">
              Secure Access — Authorized Personnel Only
            </span>
          </div>

          {/* Login Card */}
          <div className="glass-card rounded-2xl p-6">
            {showBiometric && !isSignUp ? (
              <BiometricScanner
                onComplete={() => setShowBiometric(false)}
                onSkip={() => setShowBiometric(false)}
              />
            ) : (
              <>
                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Email */}
                  <div>
                    <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Email Address
                    </label>
                    <div className="relative">
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-lg bg-muted">
                        <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                      </div>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="operator@sentinel.gov"
                        required
                        className="h-12 w-full rounded-xl border border-border bg-muted/60 pl-12 pr-4 text-sm text-foreground placeholder:text-muted-foreground/50 focus:border-primary/60 focus:outline-none focus:ring-1 focus:ring-primary/40 transition-all"
                      />
                    </div>
                  </div>

                  {/* Password */}
                  <div>
                    <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Password
                    </label>
                    <div className="relative">
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-lg bg-muted">
                        <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                      </div>
                      <input
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••••"
                        required
                        minLength={6}
                        className="h-12 w-full rounded-xl border border-border bg-muted/60 pl-12 pr-12 text-sm text-foreground placeholder:text-muted-foreground/50 focus:border-primary/60 focus:outline-none focus:ring-1 focus:ring-primary/40 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
                      >
                        {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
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
                        Authenticating...
                      </span>
                    ) : (
                      <>
                        <Scan className="h-4 w-4" />
                        {isSignUp ? "Create Account" : "Access System"}
                      </>
                    )}
                  </button>
                </form>

                <div className="mt-4 flex items-center gap-3">
                  <div className="h-px flex-1 bg-border" />
                  <span className="text-xs text-muted-foreground">or</span>
                  <div className="h-px flex-1 bg-border" />
                </div>

                <div className="mt-4 text-center">
                  <button
                    onClick={() => { setIsSignUp(!isSignUp); setShowBiometric(!isSignUp ? false : true); }}
                    className="text-sm text-muted-foreground transition-colors hover:text-primary"
                  >
                    {isSignUp ? "Already have access? " : "Need access credentials? "}
                    <span className="font-semibold text-primary">
                      {isSignUp ? "Sign in" : "Register"}
                    </span>
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Alert badge */}
          <div className="mt-6 flex items-center gap-2 rounded-xl border border-warning/20 bg-warning/5 px-4 py-3">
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
