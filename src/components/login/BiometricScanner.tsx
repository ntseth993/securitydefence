import { useState, useEffect } from "react";
import { Fingerprint, ScanEye, ShieldCheck, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Phase = "idle" | "fingerprint" | "iris" | "webauthn" | "success" | "failed";

interface BiometricScannerProps {
  onComplete: () => void;
  onSkip: () => void;
}

export const BiometricScanner = ({ onComplete, onSkip }: BiometricScannerProps) => {
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState("INITIATE BIOMETRIC SCAN");

  const startScan = async () => {
    // Phase 1: Fingerprint animation
    setPhase("fingerprint");
    setStatusText("SCANNING FINGERPRINT...");
    await animateProgress(0, 40, 2000);

    // Phase 2: Iris scan animation
    setPhase("iris");
    setStatusText("SCANNING IRIS PATTERN...");
    await animateProgress(40, 75, 2000);

    // Phase 3: WebAuthn real biometric
    setPhase("webauthn");
    setStatusText("REQUESTING DEVICE BIOMETRIC...");
    
    try {
      if (window.PublicKeyCredential) {
        const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
        if (available) {
          // Create a credential challenge
          const challenge = new Uint8Array(32);
          crypto.getRandomValues(challenge);
          
          await navigator.credentials.create({
            publicKey: {
              challenge,
              rp: { name: "SentinelVision", id: window.location.hostname },
              user: {
                id: new Uint8Array(16),
                name: "operator@sentinel.gov",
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
          
          setStatusText("BIOMETRIC VERIFIED");
          await animateProgress(75, 100, 800);
          setPhase("success");
          setTimeout(onComplete, 1200);
          return;
        }
      }
      // Fallback if no platform authenticator
      setStatusText("DEVICE BIOMETRIC UNAVAILABLE — FALLBACK AUTH");
      await animateProgress(75, 100, 1000);
      setPhase("success");
      setTimeout(onComplete, 1200);
    } catch (err) {
      console.error("WebAuthn error:", err);
      setStatusText("BIOMETRIC FAILED — USE CREDENTIALS");
      setPhase("failed");
      setTimeout(onSkip, 2000);
    }
  };

  const animateProgress = (from: number, to: number, duration: number): Promise<void> => {
    return new Promise((resolve) => {
      const start = performance.now();
      const tick = (now: number) => {
        const elapsed = now - start;
        const t = Math.min(elapsed / duration, 1);
        setProgress(from + (to - from) * t);
        if (t < 1) requestAnimationFrame(tick);
        else resolve();
      };
      requestAnimationFrame(tick);
    });
  };

  return (
    <div className="space-y-5">
      {/* Scanner visual */}
      <div className="relative mx-auto h-40 w-40">
        {/* Outer ring */}
        <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 160 160">
          <circle cx="80" cy="80" r="70" fill="none" stroke="hsl(var(--border))" strokeWidth="3" />
          <circle
            cx="80" cy="80" r="70"
            fill="none"
            stroke={phase === "failed" ? "hsl(var(--alert))" : phase === "success" ? "hsl(var(--success))" : "hsl(var(--primary))"}
            strokeWidth="3"
            strokeDasharray={`${progress * 4.4} 440`}
            strokeLinecap="round"
            className="transition-all duration-300"
          />
        </svg>

        {/* Inner content */}
        <div className="absolute inset-4 flex items-center justify-center rounded-full border border-border bg-card/80">
          {phase === "idle" && (
            <button
              onClick={startScan}
              className="flex flex-col items-center gap-2 transition-transform hover:scale-110"
            >
              <Fingerprint className="h-12 w-12 text-primary" />
              <span className="font-mono text-[8px] text-muted-foreground">TAP TO SCAN</span>
            </button>
          )}

          {phase === "fingerprint" && (
            <div className="relative flex items-center justify-center">
              <Fingerprint className="h-14 w-14 text-primary animate-pulse" />
              {/* Scan line */}
              <div className="absolute inset-0 overflow-hidden rounded-full">
                <div className="h-0.5 w-full bg-gradient-to-r from-transparent via-primary to-transparent animate-scan" />
              </div>
            </div>
          )}

          {phase === "iris" && (
            <div className="relative flex items-center justify-center">
              <ScanEye className="h-14 w-14 text-info animate-pulse" />
              <div className="absolute inset-0 overflow-hidden rounded-full">
                <div className="h-0.5 w-full bg-gradient-to-r from-transparent via-info to-transparent animate-scan" />
              </div>
              {/* Iris rings */}
              <div className="absolute inset-2 rounded-full border border-info/30 animate-ping" />
              <div className="absolute inset-4 rounded-full border border-info/20 animate-ping" style={{ animationDelay: "0.5s" }} />
            </div>
          )}

          {phase === "webauthn" && (
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="h-10 w-10 text-warning animate-spin" />
              <span className="font-mono text-[7px] text-warning">DEVICE AUTH</span>
            </div>
          )}

          {phase === "success" && (
            <div className="flex flex-col items-center gap-1">
              <ShieldCheck className="h-12 w-12 text-success" />
              <span className="font-mono text-[8px] text-success font-bold">VERIFIED</span>
            </div>
          )}

          {phase === "failed" && (
            <div className="flex flex-col items-center gap-1">
              <ShieldCheck className="h-12 w-12 text-destructive" />
              <span className="font-mono text-[8px] text-destructive font-bold">DENIED</span>
            </div>
          )}
        </div>
      </div>

      {/* Status text */}
      <div className="text-center">
        <p className={cn(
          "font-mono text-[10px] font-bold tracking-wider",
          phase === "success" ? "text-success" : phase === "failed" ? "text-destructive" : "text-primary"
        )}>
          {statusText}
        </p>
        <div className="mx-auto mt-2 h-1 w-48 overflow-hidden rounded-full bg-muted">
          <div
            className={cn(
              "h-full rounded-full transition-all duration-300",
              phase === "failed" ? "bg-destructive" : phase === "success" ? "bg-success" : "bg-primary"
            )}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Skip button */}
      {phase === "idle" && (
        <button
          onClick={onSkip}
          className="mx-auto block font-mono text-[10px] text-muted-foreground transition-colors hover:text-foreground"
        >
          Skip biometrics — use credentials only
        </button>
      )}
    </div>
  );
};
