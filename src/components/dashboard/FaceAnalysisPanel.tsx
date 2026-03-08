import { useState, useCallback } from "react";
import { Detection, persons } from "@/data/mockData";
import { Brain, Scan, X, AlertTriangle, CheckCircle, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface FaceAnalysisPanelProps {
  detection: Detection | null;
  onClose: () => void;
}

export const FaceAnalysisPanel = ({ detection, onClose }: FaceAnalysisPanelProps) => {
  const [analysis, setAnalysis] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const person = detection?.personId ? persons.find(p => p.id === detection.personId) : null;

  const runAnalysis = useCallback(async () => {
    if (!detection) return;
    setAnalysis("");
    setIsAnalyzing(true);

    const detectionInfo = {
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
      detection: {
        cameraLocation: detection.cameraLocation,
        timestamp: detection.timestamp,
        confidence: detection.confidence,
        matched: detection.matched,
      }
    };

    try {
      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/analyze-face`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ detectionInfo }),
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
    } catch (e) {
      toast.error("Failed to connect to AI service");
    }
    setIsAnalyzing(false);
  }, [detection, person]);

  if (!detection) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-end bg-background/80 backdrop-blur-sm" onClick={onClose}>
      <div className="m-4 h-[calc(100vh-2rem)] w-full max-w-lg overflow-hidden rounded-xl border border-border bg-card shadow-2xl" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border bg-muted px-4 py-3">
          <div className="flex items-center gap-2">
            <Brain className="h-4 w-4 text-info" />
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-foreground">AI Face Analysis</span>
          </div>
          <button onClick={onClose} className="rounded p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"><X className="h-4 w-4" /></button>
        </div>

        <div className="flex h-[calc(100%-52px)] flex-col overflow-y-auto">
          {/* Person Info */}
          <div className={cn("border-b border-border p-4", detection.isFlagged && "bg-alert/5")}>
            <div className="flex items-start gap-3">
              <div className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border", detection.isFlagged ? "border-alert/40 bg-alert/10" : "border-border bg-muted")}>
                <User className={cn("h-6 w-6", detection.isFlagged ? "text-alert" : "text-muted-foreground")} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-foreground">{person?.fullName || "Unknown Person"}</h3>
                  {detection.isFlagged && (
                    <span className="inline-flex items-center gap-1 rounded-sm border border-alert/30 bg-alert/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-alert">
                      <AlertTriangle className="h-3 w-3" /> FLAGGED
                    </span>
                  )}
                </div>
                {person && (
                  <div className="mt-1 space-y-0.5 font-mono text-[11px] text-muted-foreground">
                    <p>ID: {person.nationalId} • {person.age}y • {person.gender} • {person.nationality}</p>
                    <p>📍 {detection.cameraLocation}</p>
                    <p>🕐 {new Date(detection.timestamp).toLocaleString()}</p>
                    <p>Confidence: <span className={cn("font-semibold", detection.confidence >= 90 ? "text-success" : "text-warning")}>{detection.confidence}%</span></p>
                  </div>
                )}
                {person?.criminalRecord && (
                  <div className="mt-2 rounded border border-alert/20 bg-alert/5 px-2 py-1">
                    <p className="font-mono text-[10px] text-alert">⚠ {person.criminalRecord}</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Analyze Button */}
          <div className="border-b border-border p-4">
            <button
              onClick={runAnalysis}
              disabled={isAnalyzing}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-info px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-info-foreground transition-all hover:opacity-90 disabled:opacity-50 glow-blue"
            >
              {isAnalyzing ? (
                <><Scan className="h-4 w-4 animate-spin" /> ANALYZING...</>
              ) : (
                <><Brain className="h-4 w-4" /> RUN AI ANALYSIS</>
              )}
            </button>
          </div>

          {/* Analysis Result */}
          {analysis && (
            <div className="flex-1 p-4">
              <div className="rounded-lg border border-info/20 bg-info/5 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <CheckCircle className="h-4 w-4 text-info" />
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-info">Analysis Complete</span>
                </div>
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
