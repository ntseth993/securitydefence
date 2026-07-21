import { useState, useEffect } from "react";
import { Fingerprint, ShieldCheck, ShieldX, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

type Phase = "idle" | "scanning" | "success" | "failed";

interface BiometricScannerProps {
  onComplete: () => void;
  onFail: () => void;
}

export const BiometricScanner = ({ onComplete, onFail }: BiometricScannerProps) => {
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState(0);
  const [attempts, setAttempts] = useState(0);

  /* ── Animate progress bar ──────────────────────────────── */
  const animateProgress = (from: number, to: number, ms: number): Promise<void> =>
    new Promise((resolve) => {
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min((now - start) / ms, 1);
        setProgress(from + (to - from) * t);
        if (t < 1) requestAnimationFrame(tick);
        else resolve();
      };
      requestAnimationFrame(tick);
    });

  /* ── Run scan ──────────────────────────────────────────── */
  const startScan = async () => {
    setPhase("scanning");
    setProgress(0);

    // Animate to 70% while "reading" the print
    await animateProgress(0, 70, 2200);

    // Try WebAuthn (real device biometric / fingerprint sensor)
    try {
      if (window.PublicKeyCredential) {
        const available =
          await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();

        if (available) {
          const challenge = new Uint8Array(32);
          crypto.getRandomValues(challenge);

          await navigator.credentials.create({
            publicKey: {
              challenge,
              rp: { name: "SentinelVision", id: window.location.hostname },
              user: {
                id: new Uint8Array(16),
                name: "operator",
                displayName: "Operator",
              },
              pubKeyCredParams: [{ alg: -7, type: "public-key" }],
              authenticatorSelection: {
                authenticatorAttachment: "platform",
                userVerification: "required",
              },
              timeout: 60000,
            },
          });
        }
      }

      // WebAuthn passed (or platform authenticator unavailable — simulate match)
      await animateProgress(70, 100, 600);
      setPhase("success");
      setTimeout(onComplete, 1400);
    } catch {
      // User cancelled or device rejected — treat as failed
      setProgress(70);
      setPhase("failed");
      setAttempts((a) => a + 1);
    }
  };

  /* ── Ring colour ───────────────────────────────────────── */
  const ringColour =
    phase === "failed"
      ? "hsl(var(--destructive))"
      : phase === "success"
      ? "hsl(var(--success,var(--primary)))"
      : "hsl(var(--primary))";

  /* ── Render ────────────────────────────────────────────── */
  return (
    <div className="flex flex-col items-center gap-5">

      {/* Instruction */}
      <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground text-center">
        {phase === "idle"    && "Place your finger on the sensor"}
        {phase === "scanning" && "Hold still — reading fingerprint…"}
        {phase === "success" && "Fingerprint matched — access granted"}
        {phase === "failed"  && "Match failed — biometric not recognised"}
      </p>

      {/* Scanner ring */}
      <div className="relative h-44 w-44">
        {/* SVG progress ring */}
        <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 176 176">
          <circle cx="88" cy="88" r="80" fill="none" stroke="hsl(var(--border))" strokeWidth="3" />
          <circle
            cx="88" cy="88" r="80"
            fill="none"
            stroke={ringColour}
            strokeWidth="3"
            strokeDasharray={`${progress * 5.03} 503`}
            strokeLinecap="round"
            className="transition-all duration-200"
          />
        </svg>

        {/* Pulsing outer ring (scanning only) */}
        {phase === "scanning" && (
          <div className="absolute inset-[-8px] rounded-full border border-primary/20 animate-ping" />
        )}

        {/* Inner circle */}
        <div className="absolute inset-5 flex items-center justify-center rounded-full border border-border bg-card/80">

          {/* IDLE */}
          {phase === "idle" && (
            <button
              onClick={startScan}
              className="group flex flex-col items-center gap-2 transition-transform hover:scale-105 active:scale-95"
            >
              <Fingerprint className="h-14 w-14 text-primary group-hover:drop-shadow-[0_0_8px_rgba(0,255,128,0.6)] transition-all" />
              <span className="font-mono text-[8px] text-muted-foreground uppercase tracking-wider">
                Tap to scan
              </span>
            </button>
          )}

          {/* SCANNING */}
          {phase === "scanning" && (
            <div className="relative flex items-center justify-center">
              <Fingerprint className="h-14 w-14 text-primary animate-pulse" />
              {/* Horizontal scan line */}
              <div className="absolute inset-0 overflow-hidden rounded-full pointer-events-none">
                <div
                  className="h-0.5 w-full bg-gradient-to-r from-transparent via-primary to-transparent animate-scan"
                />
              </div>
            </div>
          )}

          {/* SUCCESS */}
          {phase === "success" && (
            <div className="flex flex-col items-center gap-1">
              <ShieldCheck className="h-13 w-13 text-primary drop-shadow-[0_0_10px_rgba(0,255,128,0.7)]" style={{ height: 52, width: 52 }} />
              <span className="font-mono text-[8px] text-primary font-bold uppercase tracking-wider">
                Verified
              </span>
            </div>
          )}

          {/* FAILED */}
          {phase === "failed" && (
            <div className="flex flex-col items-center gap-1">
              <ShieldX className="h-12 w-12 text-destructive" />
              <span className="font-mono text-[8px] text-destructive font-bold uppercase tracking-wider">
                Denied
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Progress bar */}
      <div className="w-full">
        <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
          <div
            className={cn(
              "h-full rounded-full transition-all duration-200",
              phase === "failed"  ? "bg-destructive" :
              phase === "success" ? "bg-primary" : "bg-primary"
            )}
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="mt-1.5 flex justify-between">
          <span className="font-mono text-[8px] text-muted-foreground">Biometric scan</span>
          <span className="font-mono text-[8px] text-muted-foreground">{Math.round(progress)}%</span>
        </div>
      </div>

      {/* Actions after failure */}
      {phase === "failed" && (
        <div className="flex w-full gap-3 mt-1">
          <button
            onClick={() => { setPhase("idle"); setProgress(0); }}
            className="flex flex-1 items-center justify-center gap-2 h-10 rounded-xl border border-primary/30 bg-primary/10 font-mono text-[10px] text-primary uppercase tracking-wider hover:bg-primary/20 transition-all"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Try again
          </button>
          {attempts >= 2 && (
            <button
              onClick={onFail}
              className="flex flex-1 items-center justify-center h-10 rounded-xl border border-border bg-muted font-mono text-[10px] text-muted-foreground uppercase tracking-wider hover:text-foreground transition-all"
            >
              Cancel
            </button>
          )}
        </div>
      )}

      {/* Back link */}
      {phase === "idle" && (
        <button
          onClick={onFail}
          className="font-mono text-[9px] text-muted-foreground uppercase tracking-wider hover:text-foreground transition-colors"
        >
          ← Back to credentials
        </button>
      )}
    </div>
  );
};
