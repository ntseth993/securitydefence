import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import { Shield, Eye, EyeOff, Scan, Lock, Mail } from "lucide-react";
import { toast } from "sonner";
import { BiometricScanner } from "@/components/login/BiometricScanner";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showBiometric, setShowBiometric] = useState(true);
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();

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
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background">
      {/* Scanline overlay */}
      <div className="scanline pointer-events-none absolute inset-0 opacity-30" />

      {/* Animated grid background */}
      <div className="pointer-events-none absolute inset-0 opacity-10" style={{
        backgroundImage: 'linear-gradient(hsl(142 70% 45% / 0.15) 1px, transparent 1px), linear-gradient(90deg, hsl(142 70% 45% / 0.15) 1px, transparent 1px)',
        backgroundSize: '40px 40px'
      }} />

      {/* Glowing orb */}
      <div className="pointer-events-none absolute left-1/2 top-1/3 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/5 blur-[120px]" />

      <div className="relative z-10 w-full max-w-md px-4">
        {/* Logo / Header */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 glow-green">
            <Shield className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-2xl font-bold uppercase tracking-wider text-foreground">
            SentinelVision
          </h1>
          <p className="mt-1 font-mono text-xs text-muted-foreground">
            Face Recognition Surveillance System
          </p>
        </div>

        {/* Login Card */}
        <div className="rounded-xl border border-border bg-card/80 p-6 backdrop-blur-xl">
          <div className="mb-5 flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2">
            <Scan className="h-4 w-4 text-primary" />
            <span className="font-mono text-[11px] text-primary">
              SECURE ACCESS — AUTHORIZED PERSONNEL ONLY
            </span>
          </div>

          {showBiometric && !isSignUp ? (
            <BiometricScanner
              onComplete={() => setShowBiometric(false)}
              onSkip={() => setShowBiometric(false)}
            />
          ) : (
            <>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="operator@sentinel.gov"
                      required
                      className="h-11 w-full rounded-lg border border-border bg-muted pl-10 pr-4 font-mono text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                      minLength={6}
                      className="h-11 w-full rounded-lg border border-border bg-muted pl-10 pr-10 font-mono text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary font-mono text-sm font-bold uppercase tracking-wider text-primary-foreground transition-all hover:opacity-90 disabled:opacity-50 glow-green"
                >
                  {loading ? (
                    <span className="animate-pulse">AUTHENTICATING...</span>
                  ) : (
                    <>
                      <Scan className="h-4 w-4" />
                      {isSignUp ? "CREATE ACCOUNT" : "ACCESS SYSTEM"}
                    </>
                  )}
                </button>
              </form>

              <div className="mt-4 text-center">
                <button
                  onClick={() => { setIsSignUp(!isSignUp); setShowBiometric(!isSignUp ? false : true); }}
                  className="font-mono text-[11px] text-muted-foreground transition-colors hover:text-primary"
                >
                  {isSignUp ? "Already have access? Sign in" : "Request new access credentials"}
                </button>
              </div>
            </>
          )}
        </div>

        <p className="mt-6 text-center font-mono text-[10px] text-muted-foreground">
          CLASSIFICATION: TOP SECRET // SCI // NOFORN
        </p>
      </div>
    </div>
  );
};

export default Login;
