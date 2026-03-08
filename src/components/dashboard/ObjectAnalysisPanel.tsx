import { useState, useCallback } from "react";
import { DetectedObject, persons, getVehicleImage } from "@/data/mockData";
import { Brain, Scan, X, AlertTriangle, CheckCircle, User, Car, CreditCard, Shield, Fingerprint, MapPin, Clock, Target, Radio } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { FacialMesh, ConfidenceBar, DataReadout } from "./FacialRecognitionUI";

interface ObjectAnalysisPanelProps {
  object: DetectedObject | null;
  cameraLocation: string;
  onClose: () => void;
}

export const ObjectAnalysisPanel = ({ object, cameraLocation, onClose }: ObjectAnalysisPanelProps) => {
  const [analysis, setAnalysis] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [autoStarted, setAutoStarted] = useState<string | null>(null);

  const person = object?.personId ? persons.find(p => p.id === object.personId) : null;
  const isFlagged = person?.isFlagged ?? false;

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
    };

    try {
      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/analyze-face`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}` },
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
        let newlineIdx: number;
        while ((newlineIdx = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, newlineIdx);
          buffer = buffer.slice(newlineIdx + 1);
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

  const currentId = object?.id ?? null;
  if (currentId && currentId !== autoStarted && !isAnalyzing) {
    setAutoStarted(currentId);
    setAnalysis("");
    setTimeout(() => runAnalysis(), 100);
  }

  if (!object) return null;

  const isPerson = object.type === 'person';
  const isVehicle = object.type === 'vehicle';
  const typeLabel = isPerson ? 'SUBJECT' : isVehicle ? 'VEHICLE' : 'LICENSE PLATE';
  const now = new Date().toLocaleTimeString('en-US', { hour12: false });
  const threatLevel = isFlagged ? 'CRITICAL' : person?.criminalRecord ? 'HIGH' : 'LOW';
  const threatColor = isFlagged ? 'text-alert' : person?.criminalRecord ? 'text-warning' : 'text-success';

  return (
    <div className="fixed inset-0 z-50 flex bg-background/95 backdrop-blur-md" onClick={onClose}>
      <div className="flex h-full w-full" onClick={e => e.stopPropagation()}>
        
        {/* LEFT PANEL — Face/Object Visualization */}
        <div className="flex w-[360px] shrink-0 flex-col border-r border-border bg-background">
          {/* Header bar */}
          <div className={cn("flex items-center gap-2 border-b px-4 py-2", isFlagged ? "border-alert/50 bg-alert/10" : "border-warning/30 bg-warning/5")}>
            <Target className={cn("h-4 w-4", isFlagged ? "text-alert" : "text-warning")} />
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-warning">
              {isPerson ? "BIOMETRIC SCAN" : isVehicle ? "VEHICLE ID" : "PLATE RECOGNITION"}
            </span>
            <div className="ml-auto flex items-center gap-1">
              <Radio className={cn("h-3 w-3", isAnalyzing ? "text-alert animate-pulse" : "text-success")} />
              <span className={cn("font-mono text-[8px] uppercase", isAnalyzing ? "text-alert" : "text-success")}>
                {isAnalyzing ? "SCANNING" : "LOCKED"}
              </span>
            </div>
          </div>

          {/* Face mesh / Object visual */}
          <div className="relative flex-1 flex items-center justify-center bg-background p-6">
            {/* Background grid */}
            <div className="absolute inset-0 opacity-10" style={{
              backgroundImage: 'linear-gradient(hsl(52 100% 50% / 0.3) 1px, transparent 1px), linear-gradient(90deg, hsl(52 100% 50% / 0.3) 1px, transparent 1px)',
              backgroundSize: '20px 20px'
            }} />
            
            {isPerson ? (
              <div className="relative w-48 h-64">
                {/* Person photo with mesh overlay */}
                <div className="absolute inset-0 rounded-lg border border-warning/30 bg-warning/5 overflow-hidden">
                  {person?.photoUrl && (
                    <img src={person.photoUrl} alt={person.fullName} className="absolute inset-0 w-full h-full object-cover opacity-70" />
                  )}
                  <div className="absolute inset-0">
                    <FacialMesh isScanning={isAnalyzing} />
                  </div>
                </div>
                {/* Scan frame corners */}
                <span className="absolute -left-1 -top-1 h-4 w-4 border-l-2 border-t-2 border-warning" />
                <span className="absolute -right-1 -top-1 h-4 w-4 border-r-2 border-t-2 border-warning" />
                <span className="absolute -bottom-1 -left-1 h-4 w-4 border-b-2 border-l-2 border-warning" />
                <span className="absolute -bottom-1 -right-1 h-4 w-4 border-b-2 border-r-2 border-warning" />
              </div>
            ) : (
              <div className="relative flex h-40 w-56 items-center justify-center rounded-lg border-2 border-warning/40 overflow-hidden">
                <img
                  src={getVehicleImage(object.vehicleType)}
                  alt={object.vehicleType || object.label}
                  className="absolute inset-0 w-full h-full object-cover opacity-70"
                />
                {/* Scan overlay grid */}
                <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-background/40" />
                {isVehicle ? <Car className="relative z-10 h-12 w-12 text-warning/80 drop-shadow-lg" /> : <CreditCard className="relative z-10 h-10 w-10 text-warning/80 drop-shadow-lg" />}
                <span className="absolute -left-1 -top-1 h-4 w-4 border-l-2 border-t-2 border-warning" />
                <span className="absolute -right-1 -top-1 h-4 w-4 border-r-2 border-t-2 border-warning" />
                <span className="absolute -bottom-1 -left-1 h-4 w-4 border-b-2 border-l-2 border-warning" />
                <span className="absolute -bottom-1 -right-1 h-4 w-4 border-b-2 border-r-2 border-warning" />
                {isAnalyzing && (
                  <div className="absolute inset-0 overflow-hidden rounded-lg">
                    <div className="h-0.5 w-full bg-warning/60 animate-scan" />
                  </div>
                )}
              </div>
            )}

            {/* Bottom readout */}
            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between rounded bg-background/80 px-3 py-1.5 backdrop-blur-sm border border-warning/20">
              <span className="font-mono text-[9px] text-warning">
                ID: {object.id.toUpperCase()}
              </span>
              <span className="font-mono text-[9px] text-muted-foreground">{now}</span>
            </div>
          </div>

          {/* Confidence bars */}
          <div className="border-t border-border p-4 space-y-2.5">
            <ConfidenceBar label="Match Confidence" value={object.confidence} color={object.confidence >= 90 ? "success" : "warning"} />
            {isPerson && (
              <>
                <ConfidenceBar label="Facial Geometry" value={Math.min(99.9, object.confidence + 2.3)} color="warning" />
                <ConfidenceBar label="Biometric Score" value={Math.min(99.9, object.confidence - 1.7)} color="info" />
              </>
            )}
            {isVehicle && (
              <ConfidenceBar label="Vehicle Classification" value={Math.min(99.9, object.confidence + 1.1)} color="info" />
            )}
          </div>
        </div>

        {/* RIGHT PANEL — Data & Intelligence */}
        <div className="flex flex-1 flex-col overflow-hidden">
          {/* Top bar */}
          <div className="flex items-center justify-between border-b border-border bg-card px-5 py-3">
            <div className="flex items-center gap-3">
              <Brain className="h-5 w-5 text-info" />
              <div>
                <h2 className="font-mono text-sm font-bold uppercase tracking-wider text-foreground">
                  {typeLabel} INTELLIGENCE REPORT
                </h2>
                <p className="font-mono text-[9px] text-muted-foreground">
                  SENTINEL-AI • CLASSIFICATION: {isFlagged ? "RESTRICTED" : "STANDARD"}
                </p>
              </div>
              {isFlagged && (
                <span className="flex items-center gap-1 rounded border border-alert/50 bg-alert/20 px-2 py-1 font-mono text-[9px] font-bold text-alert animate-pulse-alert">
                  <AlertTriangle className="h-3.5 w-3.5" /> THREAT FLAGGED
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {!isAnalyzing && (
                <button onClick={runAnalysis} className="rounded border border-info/30 bg-info/10 px-3 py-1.5 font-mono text-[9px] font-bold uppercase text-info hover:bg-info/20 transition-colors">
                  Re-analyze
                </button>
              )}
              <button onClick={onClose} className="rounded p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground">
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-1 overflow-hidden">
            {/* Subject data column */}
            <div className="w-64 shrink-0 overflow-y-auto border-r border-border bg-card/50 p-4 space-y-4">
              {/* Identity card */}
              <div className="rounded-lg border border-border bg-card p-3">
                <div className="flex items-center gap-2 mb-3">
                  <Fingerprint className="h-3.5 w-3.5 text-warning" />
                  <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-warning">Identity</span>
                </div>
                <h3 className="font-mono text-sm font-bold text-foreground mb-2">
                  {person?.fullName || object.plateNumber || `${object.vehicleColor || ''} ${object.vehicleType || object.label}`.trim()}
                </h3>
                {person && (
                  <div className="space-y-0">
                    <DataReadout label="National ID" value={person.nationalId} />
                    <DataReadout label="Age" value={`${person.age}`} />
                    <DataReadout label="Gender" value={person.gender} />
                    <DataReadout label="Nationality" value={person.nationality} />
                    <DataReadout label="Address" value={person.address} />
                  </div>
                )}
                {object.plateNumber && <DataReadout label="Plate No." value={object.plateNumber} highlight />}
                {object.vehicleType && (
                  <>
                    <DataReadout label="Vehicle" value={object.vehicleType} />
                    {object.vehicleColor && <DataReadout label="Color" value={object.vehicleColor} />}
                  </>
                )}
              </div>

              {/* Threat assessment */}
              <div className={cn("rounded-lg border p-3", isFlagged ? "border-alert/40 bg-alert/5" : "border-border bg-card")}>
                <div className="flex items-center gap-2 mb-3">
                  <Shield className="h-3.5 w-3.5 text-alert" />
                  <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-alert">Threat Level</span>
                </div>
                <div className={cn("rounded-md border px-3 py-2 text-center font-mono text-lg font-black tracking-wider",
                  isFlagged ? "border-alert/50 bg-alert/10 text-alert" :
                  person?.criminalRecord ? "border-warning/50 bg-warning/10 text-warning" :
                  "border-success/50 bg-success/10 text-success"
                )}>
                  {threatLevel}
                </div>
                {person?.criminalRecord && (
                  <div className="mt-2 rounded border border-alert/20 bg-alert/5 px-2 py-1.5">
                    <p className="font-mono text-[9px] font-bold text-alert uppercase mb-0.5">Criminal Record</p>
                    <p className="font-mono text-[10px] text-alert/80">{person.criminalRecord}</p>
                  </div>
                )}
              </div>

              {/* Location */}
              <div className="rounded-lg border border-border bg-card p-3">
                <div className="flex items-center gap-2 mb-2">
                  <MapPin className="h-3.5 w-3.5 text-info" />
                  <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-info">Location</span>
                </div>
                <p className="font-mono text-[10px] text-foreground">{cameraLocation}</p>
                <div className="mt-2 flex items-center gap-1">
                  <Clock className="h-3 w-3 text-muted-foreground" />
                  <span className="font-mono text-[9px] text-muted-foreground">{new Date().toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* AI Analysis output */}
            <div className="flex-1 overflow-y-auto p-5">
              {/* Status */}
              <div className="mb-4 flex items-center gap-2">
                {isAnalyzing ? (
                  <>
                    <Scan className="h-4 w-4 animate-spin text-info" />
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-info">Processing Intelligence Data...</span>
                  </>
                ) : analysis ? (
                  <>
                    <CheckCircle className="h-4 w-4 text-success" />
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-success">Intelligence Report Ready</span>
                  </>
                ) : (
                  <>
                    <Brain className="h-4 w-4 text-muted-foreground" />
                    <span className="font-mono text-[10px] text-muted-foreground">Initializing analysis engine...</span>
                  </>
                )}
              </div>

              {/* Analysis text */}
              {analysis && (
                <div className="rounded-lg border border-info/20 bg-info/5 p-5">
                  <div className="font-mono text-xs leading-relaxed text-secondary-foreground">
                    {analysis.split('\n').map((line, i) => {
                      if (line.startsWith('## ')) return <h2 key={i} className="mt-4 mb-2 text-sm font-black uppercase tracking-wider text-warning border-b border-warning/20 pb-1">{line.slice(3)}</h2>;
                      if (line.startsWith('**') && line.endsWith('**')) return <p key={i} className="font-bold text-foreground mt-3 mb-1">{line.slice(2, -2)}</p>;
                      if (line.match(/^\*\*(.+?)\*\*:?\s*(.*)/)) {
                        const m = line.match(/^\*\*(.+?)\*\*:?\s*(.*)/);
                        return <p key={i} className="mt-1"><span className="font-bold text-foreground">{m![1]}</span>{m![2] ? `: ${m![2]}` : ''}</p>;
                      }
                      if (line.startsWith('- ')) return <li key={i} className="ml-4 mt-0.5 list-none before:content-['▸'] before:mr-1.5 before:text-warning">{line.slice(2)}</li>;
                      if (line.trim() === '') return <br key={i} />;
                      return <p key={i} className="mt-0.5">{line}</p>;
                    })}
                    {isAnalyzing && <span className="inline-block h-4 w-1.5 animate-pulse bg-warning ml-0.5 rounded-sm" />}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
