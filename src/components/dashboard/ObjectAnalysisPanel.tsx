import { useState, useCallback } from "react";
import { DetectedObject, persons } from "@/data/mockData";
import { Brain, Scan, X, AlertTriangle, CheckCircle, User, Car, CreditCard } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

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
        fullName: person.fullName,
        nationalId: person.nationalId,
        age: person.age,
        gender: person.gender,
        nationality: person.nationality,
        address: person.address,
        criminalRecord: person.criminalRecord,
        isFlagged: person.isFlagged,
      } : null,
      vehicle: object.vehicleType ? {
        type: object.vehicleType,
        color: object.vehicleColor,
      } : null,
      plate: object.plateNumber || null,
    };

    try {
      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/analyze-face`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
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
            if (content) {
              fullText += content;
              setAnalysis(fullText);
            }
          } catch { /* partial */ }
        }
      }
    } catch {
      toast.error("Failed to connect to AI service");
    }
    setIsAnalyzing(false);
  }, [object, person, cameraLocation]);

  // Auto-run analysis when a new object is selected
  const currentId = object?.id ?? null;
  if (currentId && currentId !== autoStarted && !isAnalyzing) {
    setAutoStarted(currentId);
    setAnalysis("");
    setTimeout(() => runAnalysis(), 100);
  }

  if (!object) return null;

  const Icon = object.type === 'person' ? User : object.type === 'vehicle' ? Car : CreditCard;
  const typeLabel = object.type === 'person' ? 'PERSON' : object.type === 'vehicle' ? 'VEHICLE' : 'LICENSE PLATE';

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-end bg-background/80 backdrop-blur-sm" onClick={onClose}>
      <div className="m-4 h-[calc(100vh-2rem)] w-full max-w-lg overflow-hidden rounded-xl border border-border bg-card shadow-2xl" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className={cn("flex items-center justify-between border-b border-border px-4 py-3", isFlagged ? "bg-alert/10" : "bg-muted")}>
          <div className="flex items-center gap-2">
            <Brain className="h-4 w-4 text-info" />
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-foreground">AI {typeLabel} Analysis</span>
            {isFlagged && (
              <span className="inline-flex items-center gap-1 rounded-sm border border-alert/30 bg-alert/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-alert">
                <AlertTriangle className="h-3 w-3" /> FLAGGED
              </span>
            )}
          </div>
          <button onClick={onClose} className="rounded p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"><X className="h-4 w-4" /></button>
        </div>

        <div className="flex h-[calc(100%-52px)] flex-col overflow-y-auto">
          {/* Object Info */}
          <div className={cn("border-b border-border p-4", isFlagged && "bg-alert/5")}>
            <div className="flex items-start gap-3">
              <div className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border",
                isFlagged ? "border-alert/40 bg-alert/10" :
                object.type === 'person' ? "border-primary/40 bg-primary/10" :
                object.type === 'vehicle' ? "border-info/40 bg-info/10" :
                "border-warning/40 bg-warning/10"
              )}>
                <Icon className={cn("h-6 w-6",
                  isFlagged ? "text-alert" :
                  object.type === 'person' ? "text-primary" :
                  object.type === 'vehicle' ? "text-info" :
                  "text-warning"
                )} />
              </div>
              <div className="flex-1">
                <h3 className="text-sm font-bold text-foreground">
                  {person?.fullName || object.plateNumber || `${object.vehicleColor || ''} ${object.vehicleType || object.label}`.trim()}
                </h3>
                <div className="mt-1 space-y-0.5 font-mono text-[11px] text-muted-foreground">
                  <p>Type: <span className="text-foreground font-semibold">{typeLabel}</span></p>
                  <p>📍 {cameraLocation}</p>
                  <p>Confidence: <span className={cn("font-semibold", object.confidence >= 90 ? "text-success" : "text-warning")}>{object.confidence.toFixed(1)}%</span></p>
                  {person && (
                    <>
                      <p>ID: {person.nationalId} • {person.age}y • {person.gender} • {person.nationality}</p>
                      <p>🏠 {person.address}</p>
                    </>
                  )}
                  {object.plateNumber && <p>🔢 Plate: <span className="text-foreground font-bold">{object.plateNumber}</span></p>}
                  {object.vehicleType && <p>🚗 {object.vehicleColor} {object.vehicleType}</p>}
                </div>
                {person?.criminalRecord && (
                  <div className="mt-2 rounded border border-alert/20 bg-alert/5 px-2 py-1">
                    <p className="font-mono text-[10px] text-alert">⚠ {person.criminalRecord}</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Status indicator */}
          <div className="border-b border-border p-3">
            <div className="flex items-center gap-2">
              {isAnalyzing ? (
                <><Scan className="h-4 w-4 animate-spin text-info" /><span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-info">Analyzing...</span></>
              ) : analysis ? (
                <><CheckCircle className="h-4 w-4 text-success" /><span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-success">Analysis Complete</span></>
              ) : (
                <><Brain className="h-4 w-4 text-muted-foreground" /><span className="font-mono text-[10px] text-muted-foreground">Waiting...</span></>
              )}
              {!isAnalyzing && (
                <button onClick={runAnalysis} className="ml-auto rounded border border-info/30 bg-info/10 px-2 py-1 font-mono text-[9px] font-bold uppercase text-info hover:bg-info/20">
                  Re-analyze
                </button>
              )}
            </div>
          </div>

          {/* Analysis Result */}
          {analysis && (
            <div className="flex-1 p-4">
              <div className="rounded-lg border border-info/20 bg-info/5 p-4">
                <div className="prose prose-sm prose-invert max-w-none font-mono text-xs leading-relaxed text-secondary-foreground [&_h2]:text-sm [&_h2]:font-bold [&_h2]:text-foreground [&_strong]:text-foreground [&_li]:text-secondary-foreground">
                  {analysis.split('\n').map((line, i) => {
                    if (line.startsWith('## ')) return <h2 key={i} className="mt-3 mb-1">{line.slice(3)}</h2>;
                    if (line.startsWith('**') && line.endsWith('**')) return <p key={i} className="font-bold text-foreground mt-2">{line.slice(2, -2)}</p>;
                    if (line.startsWith('- ')) return <li key={i} className="ml-4">{line.slice(2)}</li>;
                    if (line.trim() === '') return <br key={i} />;
                    return <p key={i}>{line}</p>;
                  })}
                  {isAnalyzing && <span className="inline-block h-3 w-1 animate-pulse bg-info ml-0.5" />}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
