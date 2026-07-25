import { useState, useCallback, useEffect, useRef, useMemo } from "react";
import { DetectedObject, cameras, cameraDetections, persons, getVehicleImage } from "@/data/mockData";
import {
  Brain, Scan, X, AlertTriangle, CheckCircle, Car, CreditCard,
  Shield, Fingerprint, MapPin, Clock, Target, Radio, Zap,
  Eye, Activity, Database, Network, ChevronRight, GitCompareArrows,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { FacialMesh, ConfidenceBar } from "./FacialRecognitionUI";

interface ObjectAnalysisPanelProps {
  object: DetectedObject | null;
  cameraLocation: string;
  onSelectMatch: (object: DetectedObject, cameraLocation: string) => void;
  onClose: () => void;
}

/* ── Render AI markdown text beautifully ─────────────────────────────── */
const AnalysisText = ({ text, streaming }: { text: string; streaming: boolean }) => {
  const sections = text.split(/(?=## )/g).filter(Boolean);
  return (
    <div className="space-y-4">
      {sections.map((section, si) => {
        const lines = section.split("\n");
        const heading = lines[0].startsWith("## ") ? lines[0].slice(3).trim() : null;
        const body = heading ? lines.slice(1) : lines;
        return (
          <div key={si} className={cn(
            "rounded-xl border overflow-hidden",
            "border-white/6 bg-white/2"
          )}>
            {heading && (
              <div className="flex items-center gap-2 border-b border-white/6 bg-white/3 px-4 py-2.5">
                <ChevronRight className="h-3 w-3 text-primary/60 flex-shrink-0" />
                <span className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-primary/80">
                  {heading}
                </span>
              </div>
            )}
            <div className="px-4 py-3 space-y-1.5">
              {body.map((line, li) => {
                if (!line.trim()) return null;
                // Bold key: value pattern
                const boldKV = line.match(/^\*\*(.+?)\*\*:?\s*(.*)/);
                if (boldKV) {
                  return (
                    <div key={li} className="flex gap-2 items-start">
                      <span className="font-mono text-[10px] font-bold text-foreground/90 whitespace-nowrap flex-shrink-0">
                        {boldKV[1]}:
                      </span>
                      <span className="font-mono text-[10px] text-muted-foreground leading-relaxed">
                        {boldKV[2]}
                      </span>
                    </div>
                  );
                }
                // List item
                if (line.startsWith("- ")) {
                  return (
                    <div key={li} className="flex items-start gap-2">
                      <span className="text-primary/50 mt-0.5 flex-shrink-0">▸</span>
                      <span className="font-mono text-[10px] text-muted-foreground leading-relaxed">{line.slice(2)}</span>
                    </div>
                  );
                }
                return (
                  <p key={li} className="font-mono text-[10px] text-muted-foreground leading-relaxed">{line}</p>
                );
              })}
            </div>
          </div>
        );
      })}
      {streaming && (
        <span className="inline-block h-3.5 w-1 rounded-sm bg-primary animate-pulse ml-0.5" />
      )}
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════════════════ */
export const ObjectAnalysisPanel = ({ object, cameraLocation, onSelectMatch, onClose }: ObjectAnalysisPanelProps) => {
  const [analysis, setAnalysis]   = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [autoStarted, setAutoStarted] = useState<string | null>(null);
  const [comparisonOpen, setComparisonOpen] = useState(false);
  const [scanPhase, setScanPhase] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  const person   = object?.personId ? persons.find(p => p.id === object.personId) : null;
  const isFlagged = person?.isFlagged ?? false;
  const isPerson  = object?.type === "person";
  const isVehicle = object?.type === "vehicle";

  const comparisonCandidates = useMemo(() => {
    if (!object) return [];

    return Object.entries(cameraDetections)
      .flatMap(([cameraId, detections]) => {
        const camera = cameras.find(candidate => candidate.id === cameraId);
        return detections
          .filter(candidate => candidate.type === object.type && candidate.id !== object.id)
          .map(candidate => ({
            object: candidate,
            cameraLocation: camera?.location ?? "Unknown camera",
            person: candidate.personId ? persons.find(item => item.id === candidate.personId) : null,
          }));
      })
      .sort((a, b) => b.object.confidence - a.object.confidence)
      .slice(0, 6)
      .map((candidate, index) => ({
        ...candidate,
        similarity: Math.max(72, Math.min(99.8, candidate.object.confidence - index * 1.4 + (candidate.person ? 2.2 : 0))),
      }));
  }, [object]);

  const threatLevel = isFlagged ? "CRITICAL" : person?.criminalRecord ? "HIGH" : "LOW";
  const threatColor =
    isFlagged ? "text-destructive" :
    person?.criminalRecord ? "text-warning" :
    "text-primary";
  const threatBg =
    isFlagged ? "bg-destructive/10 border-destructive/30" :
    person?.criminalRecord ? "bg-warning/10 border-warning/30" :
    "bg-primary/10 border-primary/30";

  /* ── Scan phase animation ─────────────────────────────────────────────── */
  useEffect(() => {
    if (!isAnalyzing) return;
    const id = setInterval(() => setScanPhase(p => (p + 1) % 4), 600);
    return () => clearInterval(id);
  }, [isAnalyzing]);

  /* ── Auto-scroll analysis output ─────────────────────────────────────── */
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [analysis]);

  /* ── Run analysis ─────────────────────────────────────────────────────── */
  const runAnalysis = useCallback(async () => {
    if (!object) return;
    setAnalysis("");
    setIsAnalyzing(true);

    const objectInfo = {
      type: object.type,
      confidence: object.confidence,
      cameraLocation,
      person: person ? {
        fullName: person.fullName, nationalId: person.nationalId,
        age: person.age, gender: person.gender, nationality: person.nationality,
        address: person.address, criminalRecord: person.criminalRecord, isFlagged: person.isFlagged,
      } : null,
      vehicle: object.vehicleType ? { type: object.vehicleType, color: object.vehicleColor } : null,
      plate: object.plateNumber || null,
      plateNumber: object.plateNumber || null,
    };

    try {
      const resp = await fetch(`/api/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ detectionInfo: objectInfo }),
      });

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({ error: "Analysis failed" }));
        toast.error(err.error || "AI analysis failed");
        setIsAnalyzing(false);
        return;
      }

      const reader = resp.body?.getReader();
      if (!reader) { setIsAnalyzing(false); return; }

      const decoder = new TextDecoder();
      let buffer = "";
      let fullText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let idx: number;
        while ((idx = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, idx);
          buffer = buffer.slice(idx + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line.startsWith("data: ")) continue;
          const json = line.slice(6).trim();
          if (json === "[DONE]") break;
          try {
            const parsed = JSON.parse(json);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) { fullText += content; setAnalysis(fullText); }
          } catch { /* partial */ }
        }
      }
    } catch {
      toast.error("Failed to connect to AI service");
    }
    setIsAnalyzing(false);
  }, [object, person, cameraLocation]);

  /* ── Auto-start ───────────────────────────────────────────────────────── */
  useEffect(() => {
    const currentId = object?.id ?? null;
    if (!currentId || currentId === autoStarted) return;

    setAutoStarted(currentId);
    setAnalysis("");
    const timeout = window.setTimeout(() => runAnalysis(), 80);
    return () => window.clearTimeout(timeout);
  }, [object?.id, autoStarted, runAnalysis]);

  if (!object) return null;

  const typeLabel = isPerson ? "SUBJECT" : isVehicle ? "VEHICLE" : "PLATE";
  const now = new Date().toLocaleString();

  return (
    <div
      className="fixed inset-0 z-50 flex items-stretch"
      style={{ background: "rgba(5,8,9,0.92)", backdropFilter: "blur(12px)" }}
      onClick={onClose}
    >
      <div
        className="flex h-full w-full"
        style={{ maxWidth: "100vw" }}
        onClick={e => e.stopPropagation()}
      >

        {/* ═══════════════════════════════════════════════════
            LEFT — Scan Visualization
        ════════════════════════════════════════════════════ */}
        <div
          className="relative flex w-[300px] shrink-0 flex-col overflow-hidden"
          style={{ background: "linear-gradient(180deg, #060c0a 0%, #050810 100%)", borderRight: "1px solid rgba(255,255,255,0.06)" }}
        >
          {/* Hex grid bg */}
          <div className="absolute inset-0 hex-grid opacity-30 pointer-events-none" />

          {/* Header chip */}
          <div className={cn(
            "relative z-10 flex items-center gap-2 border-b px-4 py-3",
            isFlagged ? "border-destructive/30 bg-destructive/8" : "border-warning/20 bg-warning/4"
          )}>
            <Target className={cn("h-3.5 w-3.5", isFlagged ? "text-destructive" : "text-warning")} />
            <span className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/80">
              {isPerson ? "BIOMETRIC SCAN" : isVehicle ? "VEHICLE IDENT" : "PLATE RECOGNITION"}
            </span>
            <div className="ml-auto flex items-center gap-1.5">
              <div className={cn("h-1.5 w-1.5 rounded-full", isAnalyzing ? "bg-destructive animate-pulse" : "bg-primary")} />
              <span className={cn("font-mono text-[8px] uppercase tracking-wider", isAnalyzing ? "text-destructive" : "text-primary")}>
                {isAnalyzing ? ["INIT", "SCAN", "PROC", "LOCK"][scanPhase] : "LOCKED"}
              </span>
            </div>
          </div>

          {/* Scan area */}
          <div className="relative flex flex-1 items-center justify-center p-6">
            {/* Radial glow */}
            <div className={cn(
              "absolute inset-0 pointer-events-none",
              isFlagged
                ? "bg-[radial-gradient(ellipse_60%_60%_at_50%_50%,hsl(0_72%_51%/0.08),transparent)]"
                : "bg-[radial-gradient(ellipse_60%_60%_at_50%_50%,hsl(38_92%_50%/0.08),transparent)]"
            )} />

            {isPerson ? (
              <div className="relative w-44 h-60">
                <div className="absolute inset-0 rounded-xl border border-warning/25 overflow-hidden bg-black/40">
                  {person?.photoUrl && (
                    <img src={person.photoUrl} alt={person.fullName} className="absolute inset-0 w-full h-full object-cover opacity-60" />
                  )}
                  <div className="absolute inset-0">
                    <FacialMesh isScanning={isAnalyzing} />
                  </div>
                </div>
                {/* Animated corners */}
                {["tl","tr","bl","br"].map(pos => (
                  <span
                    key={pos}
                    className={cn(
                      "absolute h-5 w-5 border-2",
                      isFlagged ? "border-destructive" : "border-warning",
                      pos === "tl" && "-left-1 -top-1 border-r-0 border-b-0 rounded-tl",
                      pos === "tr" && "-right-1 -top-1 border-l-0 border-b-0 rounded-tr",
                      pos === "bl" && "-left-1 -bottom-1 border-r-0 border-t-0 rounded-bl",
                      pos === "br" && "-right-1 -bottom-1 border-l-0 border-t-0 rounded-br",
                    )}
                    style={isAnalyzing ? { animation: "flicker 2s ease-in-out infinite" } : {}}
                  />
                ))}
                {/* Scan line overlay */}
                {isAnalyzing && (
                  <div className="absolute inset-0 overflow-hidden rounded-xl pointer-events-none">
                    <div className="h-0.5 w-full bg-gradient-to-r from-transparent via-warning to-transparent animate-scan" />
                  </div>
                )}
              </div>
            ) : (
              <div className="relative w-52 h-36 rounded-xl overflow-hidden border border-warning/25">
                <img
                  src={getVehicleImage(object.vehicleType)}
                  alt={object.vehicleType || "vehicle"}
                  className="absolute inset-0 w-full h-full object-cover opacity-55"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30" />
                {isVehicle
                  ? <Car className="relative z-10 h-10 w-10 text-warning/70 m-auto drop-shadow-lg" style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)" }} />
                  : <CreditCard className="relative z-10 h-9 w-9 text-warning/70 drop-shadow-lg" style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)" }} />
                }
                {/* Corner brackets */}
                {["tl","tr","bl","br"].map(pos => (
                  <span key={pos} className={cn(
                    "absolute h-4 w-4 border-2 border-warning",
                    pos === "tl" && "-left-0.5 -top-0.5 border-r-0 border-b-0",
                    pos === "tr" && "-right-0.5 -top-0.5 border-l-0 border-b-0",
                    pos === "bl" && "-left-0.5 -bottom-0.5 border-r-0 border-t-0",
                    pos === "br" && "-right-0.5 -bottom-0.5 border-l-0 border-t-0",
                  )} />
                ))}
                {isAnalyzing && (
                  <div className="absolute inset-0 overflow-hidden pointer-events-none">
                    <div className="h-0.5 w-full bg-gradient-to-r from-transparent via-warning/70 to-transparent animate-scan" />
                  </div>
                )}
              </div>
            )}

            {/* Object ID */}
            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between rounded-lg border border-white/6 bg-black/50 backdrop-blur px-3 py-1.5">
              <span className="font-mono text-[8px] text-warning/70">ID: {object.id.toUpperCase()}</span>
              <span className="font-mono text-[8px] text-muted-foreground/60">{new Date().toLocaleTimeString()}</span>
            </div>
          </div>

          {/* Confidence bars */}
          <div className="relative z-10 space-y-3 border-t border-white/6 p-4">
            <ConfidenceBar label="Match Confidence" value={object.confidence} color={object.confidence >= 90 ? "success" : "warning"} />
            {isPerson && (
              <>
                <ConfidenceBar label="Facial Geometry" value={Math.min(99.9, object.confidence + 2.3)} color="warning" />
                <ConfidenceBar label="Biometric Score"  value={Math.min(99.9, object.confidence - 1.7)} color="info" />
              </>
            )}
            {isVehicle && (
              <ConfidenceBar label="Vehicle Classification" value={Math.min(99.9, object.confidence + 1.1)} color="info" />
            )}
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════
            CENTER — Identity & Threat Data
        ════════════════════════════════════════════════════ */}
        <div
          className="flex w-[260px] shrink-0 flex-col overflow-y-auto"
          style={{ background: "#050a09", borderRight: "1px solid rgba(255,255,255,0.05)" }}
        >
          {/* Type label */}
          <div className="flex items-center gap-2 border-b border-white/5 px-4 py-3">
            <Database className="h-3.5 w-3.5 text-primary/50" />
            <span className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-primary/60">
              {typeLabel} DATA
            </span>
          </div>

          <div className="flex-1 space-y-3 p-4">

            {/* Identity card */}
            <div className="rounded-xl border border-white/6 bg-white/2 overflow-hidden">
              <div className="flex items-center gap-2 border-b border-white/5 bg-white/2 px-3 py-2">
                <Fingerprint className="h-3 w-3 text-warning/60" />
                <span className="font-mono text-[8px] font-bold uppercase tracking-wider text-warning/60">Identity</span>
              </div>
              <div className="p-3 space-y-1.5">
                <p className="font-mono text-xs font-bold text-foreground leading-tight">
                  {person?.fullName || object.plateNumber ||
                    `${object.vehicleColor || ""} ${object.vehicleType || object.label}`.trim() || "Unknown"}
                </p>
                {person && (
                  <div className="space-y-1 pt-1">
                    {[
                      ["ID", person.nationalId],
                      ["Age", `${person.age} yrs`],
                      ["Gender", person.gender],
                      ["Nation", person.nationality],
                    ].map(([k, v]) => (
                      <div key={k} className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[8px] text-muted-foreground/70 uppercase">{k}</span>
                        <span className="font-mono text-[9px] text-foreground/80">{v}</span>
                      </div>
                    ))}
                    <div className="pt-1 border-t border-white/5">
                      <span className="font-mono text-[8px] text-muted-foreground/60">
                        {person.address}
                      </span>
                    </div>
                  </div>
                )}
                {object.plateNumber && (
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[8px] text-muted-foreground/70 uppercase">Plate</span>
                    <span className="font-mono text-[9px] font-bold text-warning">{object.plateNumber}</span>
                  </div>
                )}
                {object.vehicleType && (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[8px] text-muted-foreground/70 uppercase">Type</span>
                      <span className="font-mono text-[9px] text-foreground/80">{object.vehicleType}</span>
                    </div>
                    {object.vehicleColor && (
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[8px] text-muted-foreground/70 uppercase">Color</span>
                        <span className="font-mono text-[9px] text-foreground/80">{object.vehicleColor}</span>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Threat level */}
            <div className={cn("rounded-xl border overflow-hidden", isFlagged ? "border-destructive/30" : "border-border/40")}>
              <div className="flex items-center gap-2 border-b border-white/5 bg-white/2 px-3 py-2">
                <Shield className="h-3 w-3 text-destructive/60" />
                <span className="font-mono text-[8px] font-bold uppercase tracking-wider text-destructive/60">Threat Level</span>
              </div>
              <div className="p-3">
                <div className={cn(
                  "flex items-center justify-center rounded-lg border py-2.5 font-mono text-base font-black tracking-widest",
                  threatBg, threatColor
                )}>
                  {isFlagged && <AlertTriangle className="h-4 w-4 mr-2 flex-shrink-0" />}
                  {threatLevel}
                </div>
                {person?.criminalRecord && (
                  <div className="mt-2 rounded-lg border border-destructive/20 bg-destructive/5 p-2">
                    <p className="font-mono text-[8px] font-bold uppercase text-destructive mb-1">Criminal Record</p>
                    <p className="font-mono text-[9px] text-destructive/70 leading-relaxed">{person.criminalRecord}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Location */}
            <div className="rounded-xl border border-white/6 bg-white/2 overflow-hidden">
              <div className="flex items-center gap-2 border-b border-white/5 bg-white/2 px-3 py-2">
                <MapPin className="h-3 w-3 text-info/60" />
                <span className="font-mono text-[8px] font-bold uppercase tracking-wider text-info/60">Location</span>
              </div>
              <div className="p-3 space-y-2">
                <p className="font-mono text-[10px] font-semibold text-foreground/80">{cameraLocation}</p>
                <div className="flex items-center gap-1.5">
                  <Clock className="h-3 w-3 text-muted-foreground/50" />
                  <span className="font-mono text-[8px] text-muted-foreground/60">{now}</span>
                </div>
              </div>
            </div>

            {/* Detection metrics */}
            <div className="rounded-xl border border-white/6 bg-white/2 overflow-hidden">
              <div className="flex items-center gap-2 border-b border-white/5 bg-white/2 px-3 py-2">
                <Activity className="h-3 w-3 text-primary/60" />
                <span className="font-mono text-[8px] font-bold uppercase tracking-wider text-primary/60">Detection</span>
              </div>
              <div className="p-3 space-y-1.5">
                {[
                  ["Confidence",   `${object.confidence.toFixed(1)}%`],
                  ["Camera Type",  "CCTV-HD"],
                  ["Frame Rate",   "30 FPS"],
                  ["Resolution",   "1920×1080"],
                ].map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between">
                    <span className="font-mono text-[8px] text-muted-foreground/70 uppercase">{k}</span>
                    <span className="font-mono text-[9px] text-foreground/80">{v}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════
            RIGHT — AI Intelligence Report
        ════════════════════════════════════════════════════ */}
        <div className="flex flex-1 flex-col overflow-hidden" style={{ background: "#050809" }}>

          {/* Top bar */}
          <div className="flex items-center justify-between border-b border-white/6 bg-black/20 px-5 py-2.5">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-info/20 bg-info/10">
                <Brain className="h-4 w-4 text-info" />
              </div>
              <div>
                <h2 className="font-mono text-sm font-black uppercase tracking-wider text-foreground">
                  {typeLabel} INTELLIGENCE REPORT
                </h2>
                <p className="font-mono text-[8px] text-muted-foreground/60">
                  SENTINEL-AI · {isFlagged ? "CLASSIFICATION: RESTRICTED" : "CLASSIFICATION: STANDARD"} · {now}
                </p>
              </div>
              {isFlagged && (
                <div className="flex items-center gap-1.5 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-1.5 animate-pulse-alert">
                  <AlertTriangle className="h-3 w-3 text-destructive" />
                  <span className="font-mono text-[8px] font-bold uppercase tracking-wider text-destructive">THREAT FLAGGED</span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setComparisonOpen(open => !open)}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-[9px] font-bold uppercase tracking-wider transition-all",
                  comparisonOpen
                    ? "border-primary/40 bg-primary/15 text-primary"
                    : "border-primary/25 bg-primary/8 text-primary hover:bg-primary/15"
                )}
              >
                <GitCompareArrows className="h-3 w-3" />
                Compare matches
              </button>
              {/* Status pill */}
              <div className={cn(
                "flex items-center gap-1.5 rounded-lg border px-3 py-1.5",
                isAnalyzing
                  ? "border-info/30 bg-info/8"
                  : analysis
                  ? "border-primary/30 bg-primary/8"
                  : "border-border bg-muted/30"
              )}>
                {isAnalyzing ? (
                  <>
                    <Scan className="h-3 w-3 text-info animate-spin" />
                    <span className="font-mono text-[8px] font-bold uppercase text-info">Processing…</span>
                  </>
                ) : analysis ? (
                  <>
                    <CheckCircle className="h-3 w-3 text-primary" />
                    <span className="font-mono text-[8px] font-bold uppercase text-primary">Report Ready</span>
                  </>
                ) : (
                  <>
                    <Eye className="h-3 w-3 text-muted-foreground" />
                    <span className="font-mono text-[8px] uppercase text-muted-foreground">Standby</span>
                  </>
                )}
              </div>

              <button
                onClick={runAnalysis}
                disabled={isAnalyzing}
                className="flex items-center gap-1.5 rounded-lg border border-info/25 bg-info/8 px-3 py-1.5 font-mono text-[9px] font-bold uppercase tracking-wider text-info hover:bg-info/15 transition-all disabled:opacity-40"
              >
                <Zap className="h-3 w-3" />
                {isAnalyzing ? "Running…" : "Re-Analyze"}
              </button>

              <button
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/6 text-muted-foreground hover:border-white/12 hover:text-foreground transition-all"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Analysis output */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4">
            {comparisonOpen && (
              <div className="mb-3 rounded-xl border border-primary/20 bg-primary/[0.04] p-3">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-primary">
                      Compare {isPerson ? "faces" : `${typeLabel.toLowerCase()}s`}
                    </p>
                    <p className="mt-0.5 font-mono text-[8px] text-muted-foreground/70">
                      Select the closest same-type match to replace the active scan.
                    </p>
                  </div>
                  <span className="font-mono text-[8px] text-muted-foreground/60">
                    {comparisonCandidates.length} candidates
                  </span>
                </div>

                {comparisonCandidates.length > 0 ? (
                  <div className="grid grid-cols-2 gap-2 xl:grid-cols-3">
                    {comparisonCandidates.map(({ object: candidate, cameraLocation: candidateLocation, person: candidatePerson, similarity }) => (
                      <div
                        key={candidate.id}
                        className="flex min-w-0 items-center gap-2 rounded-lg border border-white/8 bg-black/20 p-2"
                      >
                        <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-md border border-white/10 bg-black/40">
                          {isPerson && candidatePerson?.photoUrl ? (
                            <img src={candidatePerson.photoUrl} alt={candidatePerson.fullName} className="h-full w-full object-cover" />
                          ) : isVehicle ? (
                            <img src={getVehicleImage(candidate.vehicleType)} alt={candidate.vehicleType || "vehicle"} className="h-full w-full object-cover opacity-75" />
                          ) : (
                            <CreditCard className="m-auto h-5 w-5 text-warning/70" />
                          )}
                          <span className="absolute bottom-0 inset-x-0 bg-black/70 px-1 py-0.5 text-center font-mono text-[7px] font-bold text-primary">
                            {similarity.toFixed(1)}%
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-mono text-[9px] font-bold text-foreground">
                            {candidatePerson?.fullName || candidate.plateNumber || `${candidate.vehicleColor || ""} ${candidate.vehicleType || candidate.label}`.trim() || "Unknown"}
                          </p>
                          <p className="truncate font-mono text-[7px] text-muted-foreground/70">
                            {candidateLocation} · {candidate.confidence.toFixed(1)}% detected
                          </p>
                          <button
                            onClick={() => {
                              onSelectMatch(candidate, candidateLocation);
                              setComparisonOpen(false);
                            }}
                            className="mt-1 rounded border border-primary/25 bg-primary/10 px-1.5 py-0.5 font-mono text-[7px] font-bold uppercase tracking-wider text-primary hover:bg-primary/20"
                          >
                            Use this match
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-lg border border-dashed border-white/10 px-3 py-4 text-center font-mono text-[9px] text-muted-foreground/70">
                    No other {isPerson ? "faces" : "same-type objects"} are available to compare.
                  </p>
                )}
              </div>
            )}

            {/* Scanning state */}
            {isAnalyzing && !analysis && (
              <div className="flex flex-col items-center justify-center py-8 gap-3">
                <div className="relative h-16 w-16">
                  <div className="absolute inset-0 rounded-full border-2 border-info/20 animate-ping" />
                  <div className="absolute inset-2 rounded-full border-2 border-info/40 animate-spin" style={{ animationDuration: "2s" }} />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Network className="h-6 w-6 text-info" />
                  </div>
                </div>
                <div className="text-center">
                  <p className="font-mono text-sm font-bold text-info uppercase tracking-wider">
                    {["Initializing AI Engine…", "Querying Intelligence DB…", "Processing Biometrics…", "Compiling Report…"][scanPhase]}
                  </p>
                  <p className="font-mono text-[9px] text-muted-foreground mt-1">
                    SENTINEL-AI · GEMINI-2.0 · ANALYZING
                  </p>
                </div>
                <div className="w-48 h-1 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full bg-info/60 rounded-full transition-all"
                    style={{ width: `${(scanPhase + 1) * 25}%`, transition: "width 0.6s ease" }}
                  />
                </div>
              </div>
            )}

            {/* Analysis text */}
            {analysis && (
              <AnalysisText text={analysis} streaming={isAnalyzing} />
            )}

            {/* Empty / initial state */}
            {!isAnalyzing && !analysis && (
              <div className="flex flex-col items-center justify-center py-8 gap-2 opacity-40">
                <Brain className="h-10 w-10 text-muted-foreground" />
                <p className="font-mono text-xs text-muted-foreground uppercase tracking-wider">
                  Waiting for analysis…
                </p>
              </div>
            )}
          </div>

          {/* Bottom bar */}
          <div className="flex items-center gap-3 border-t border-white/5 bg-black/20 px-5 py-2">
            <Radio className="h-3 w-3 text-primary/40 animate-pulse" />
            <span className="font-mono text-[8px] text-muted-foreground/50">
              SENTINEL-AI v4.2 · ENCRYPTED CHANNEL · AES-256
            </span>
            <div className="flex-1" />
            <span className="font-mono text-[8px] text-muted-foreground/40">
              {object.id.toUpperCase()} · {cameraLocation}
            </span>
          </div>
        </div>

      </div>
    </div>
  );
};
