import { useState, useRef, useEffect } from "react";
import {
  Smartphone, Search, X, Loader2, AlertTriangle, ShieldAlert,
  Shield, Cpu, Radio, CheckCircle2, XCircle,
  Copy, History, Fingerprint, Activity, Info, Clock,
  Wifi, Tag
} from "lucide-react";
import { cn } from "@/lib/utils";

type Phase = "idle" | "scanning" | "found" | "error";

interface ImeiReport {
  imei: string;
  tac: string;
  snr: string;
  checkDigit: string | null;
  luhnValid: boolean | null;
  valid: boolean;
  manufacturer: string;
  brand: string;
  modelFamily: string;
  modelExample: string;
  origin: string;
  originCode: string;
  flag: string;
  bands: string[];
  os: string;
  category: string;
  estimatedAge: string;
  blacklisted: null;
  stolen: null;
  resolvedAt: string;
}

const SCAN_STEPS = [
  "Decoding IMEI structure...",
  "Running Luhn checksum validation...",
  "Querying TAC database...",
  "Resolving manufacturer & model...",
  "Looking up radio band configuration...",
  "Generating device report...",
];

const SAMPLE_IMEIG = [
  { label: "iPhone 14 Pro", imei: "352993060000001" },
  { label: "Samsung S23", imei: "356743090000008" },
  { label: "Tecno Camon 20", imei: "357788100000003" },
  { label: "Xiaomi Redmi Note", imei: "868122090000007" },
  { label: "Nokia G60", imei: "354451060000004" },
];

export const ImeiTrackPanel = () => {
  const [input, setInput] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [scanSteps, setScanSteps] = useState<string[]>([]);
  const [report, setReport] = useState<ImeiReport | null>(null);
  const [error, setError] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<"device" | "intelligence">("device");
  const [copied, setCopied] = useState(false);

  const handleScan = async () => {
    const clean = input.replace(/[\s\-]/g, "");
    if (!clean) return;

    setPhase("scanning");
    setReport(null);
    setError("");
    setScanSteps([]);
    setActiveTab("device");

    const stepPromise = (async () => {
      for (let i = 0; i < SCAN_STEPS.length; i++) {
        await new Promise(r => setTimeout(r, 320 + Math.random() * 180));
        setScanSteps(prev => [...prev, SCAN_STEPS[i]]);
      }
    })();

    const fetchPromise = fetch("/api/imei-track", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imei: clean }),
    });

    const [, response] = await Promise.all([stepPromise, fetchPromise]);

    if (!response.ok) {
      const body = await response.json().catch(() => ({ error: "Scan failed" }));
      setError(body.error || "IMEI lookup failed");
      setPhase("error");
      return;
    }

    const data: ImeiReport = await response.json();
    setReport(data);
    setHistory(prev => [clean, ...prev.filter(n => n !== clean)].slice(0, 6));
    setPhase("found");
  };

  const copyReport = () => {
    if (!report) return;
    navigator.clipboard.writeText(
      `IMEI: ${report.imei}\nTAC: ${report.tac} | SNR: ${report.snr}\nDevice: ${report.brand} ${report.modelFamily}\nManufacturer: ${report.manufacturer}\nOrigin: ${report.origin}\nOS: ${report.os}\nLuhn Valid: ${report.luhnValid ? "YES" : "NO"}\nEst. Age: ${report.estimatedAge}`
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-4">
      {/* Search bar */}
      <div className="rounded-2xl border border-border/60 bg-card/60 backdrop-blur-sm p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1 space-y-1.5">
            <label className="flex items-center gap-1.5 font-mono text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
              <Fingerprint className="h-3 w-3" /> IMEI / Serial Number (15 digits)
            </label>
            <div className="relative">
              <Smartphone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-warning" />
              <input
                value={input}
                onChange={e => {
                  const raw = e.target.value.replace(/[^\d\-\s]/g, "");
                  setInput(raw);
                }}
                onKeyDown={e => e.key === "Enter" && phase !== "scanning" && handleScan()}
                placeholder="35-299306-000000-1  or  352993060000001"
                className="w-full rounded-xl border border-border bg-background/80 py-3 pl-10 pr-4 font-mono text-sm text-foreground placeholder:text-muted-foreground/40 focus:border-warning/60 focus:outline-none focus:ring-1 focus:ring-warning/30"
                disabled={phase === "scanning"}
              />
            </div>
            <p className="font-mono text-[9px] text-muted-foreground">
              Format: <span className="text-foreground">XX-XXXXXX-XXXXXX-X</span> · Dashes and spaces are ignored · Dial <span className="text-warning">*#06#</span> on any handset to get IMEI
            </p>
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {SAMPLE_IMEIG.map(s => (
                <button key={s.imei} onClick={() => setInput(s.imei)}
                  className="rounded-full border border-border/60 bg-muted/60 px-2.5 py-0.5 font-mono text-[9px] text-muted-foreground hover:border-warning/40 hover:text-warning transition-colors">
                  {s.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            {phase !== "idle" && (
              <button onClick={() => { setPhase("idle"); setReport(null); setInput(""); setScanSteps([]); setError(""); }}
                className="rounded-xl border border-border bg-muted/60 px-4 py-3 text-muted-foreground hover:bg-muted transition-colors">
                <X className="h-4 w-4" />
              </button>
            )}
            <button onClick={handleScan} disabled={phase === "scanning" || !input.trim()}
              className={cn("flex items-center gap-2 rounded-xl px-6 py-3 font-mono text-[11px] font-bold uppercase tracking-wider transition-all",
                phase === "scanning"
                  ? "bg-warning/20 text-warning border border-warning/40 cursor-not-allowed"
                  : "bg-warning text-black hover:bg-warning/90 shadow-lg")}>
              {phase === "scanning"
                ? <><Loader2 className="h-4 w-4 animate-spin" /> Scanning...</>
                : <><Search className="h-4 w-4" /> Scan IMEI</>}
            </button>
          </div>
        </div>

        {history.length > 0 && (
          <div className="mt-3 flex items-center gap-2 border-t border-border/40 pt-3">
            <History className="h-3 w-3 text-muted-foreground shrink-0" />
            <span className="font-mono text-[9px] text-muted-foreground">Recent:</span>
            <div className="flex flex-wrap gap-1.5">
              {history.map(n => (
                <button key={n} onClick={() => setInput(n)}
                  className="rounded border border-border/50 bg-muted/40 px-2 py-0.5 font-mono text-[9px] text-foreground hover:border-warning/40 hover:text-warning transition-colors">
                  {n.slice(0, 8)}...
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Scanning animation */}
      {phase === "scanning" && (
        <div className="rounded-2xl border border-warning/30 bg-card/60 p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-warning/40 bg-warning/10">
              <Fingerprint className="h-5 w-5 text-warning animate-pulse" />
            </div>
            <div>
              <p className="font-mono text-sm font-bold text-warning">IMEI SCAN IN PROGRESS</p>
              <p className="font-mono text-[10px] text-muted-foreground">{input}</p>
            </div>
            <div className="ml-auto flex gap-1">
              {[0, 1, 2].map(i => (
                <div key={i} className="h-2 w-2 rounded-full bg-warning animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
              ))}
            </div>
          </div>
          <div className="space-y-1.5 font-mono text-[10px] max-h-52 overflow-y-auto">
            {scanSteps.map((s, i) => (
              <div key={i} className="flex items-center gap-2 text-success">
                <CheckCircle2 className="h-3 w-3 shrink-0" />{s}
              </div>
            ))}
            {scanSteps.length < SCAN_STEPS.length && (
              <div className="flex items-center gap-2 text-warning animate-pulse">
                <Loader2 className="h-3 w-3 animate-spin shrink-0" />
                {SCAN_STEPS[scanSteps.length] || "Processing..."}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Error */}
      {phase === "error" && (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-center">
          <XCircle className="mx-auto h-8 w-8 text-destructive mb-2" />
          <p className="font-mono text-sm font-bold text-destructive mb-1">SCAN FAILED</p>
          <p className="font-mono text-[10px] text-muted-foreground">{error}</p>
        </div>
      )}

      {/* Results */}
      {phase === "found" && report && (
        <div className="space-y-4">
          {/* Summary banner */}
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-info/30 bg-info/8 px-4 py-3">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-info" />
              <span className="font-mono text-[10px] font-bold text-info uppercase tracking-widest">
                TAC Resolved
              </span>
            </div>
            <span className="font-mono text-[10px] text-foreground">{report.flag} {report.brand} {report.modelFamily}</span>
            <span className="font-mono text-[10px] text-muted-foreground">{report.imei}</span>
            <span className={cn("font-mono text-[9px] px-2 py-0.5 rounded border", report.luhnValid ? "text-success border-success/40 bg-success/10" : "text-warning border-warning/40 bg-warning/10")}>
              Luhn: {report.luhnValid ? "VALID" : report.luhnValid === null ? "N/A" : "INVALID"}
            </span>
            <button onClick={copyReport}
              className={cn("ml-auto flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[9px] transition-all",
                copied ? "border-success/50 bg-success/20 text-success" : "border-border text-muted-foreground hover:text-foreground")}>
              <Copy className="h-2.5 w-2.5" />{copied ? "Copied!" : "Copy"}
            </button>
          </div>

          {/* IMEI breakdown */}
          <div className="rounded-xl border border-border/50 bg-card/60 px-4 py-3">
            <div className="flex items-center gap-2 mb-3">
              <Tag className="h-3.5 w-3.5 text-warning" />
              <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-muted-foreground">IMEI Structure Breakdown</span>
            </div>
            <div className="flex gap-2 font-mono text-sm flex-wrap">
              <div className="rounded-lg border border-info/40 bg-info/10 px-3 py-2 text-center">
                <div className="text-[8px] text-muted-foreground uppercase mb-1">TAC</div>
                <div className="font-bold text-info tracking-widest">{report.tac.slice(0, 2)}-{report.tac.slice(2)}</div>
                <div className="text-[8px] text-muted-foreground mt-1">Type Alloc Code</div>
              </div>
              <div className="rounded-lg border border-success/40 bg-success/10 px-3 py-2 text-center">
                <div className="text-[8px] text-muted-foreground uppercase mb-1">SNR</div>
                <div className="font-bold text-success tracking-widest">{report.snr}</div>
                <div className="text-[8px] text-muted-foreground mt-1">Serial Number</div>
              </div>
              {report.checkDigit && (
                <div className={cn("rounded-lg border px-3 py-2 text-center", report.luhnValid ? "border-success/40 bg-success/10" : "border-warning/40 bg-warning/10")}>
                  <div className="text-[8px] text-muted-foreground uppercase mb-1">CD</div>
                  <div className={cn("font-bold tracking-widest", report.luhnValid ? "text-success" : "text-warning")}>{report.checkDigit}</div>
                  <div className="text-[8px] text-muted-foreground mt-1">Check Digit</div>
                </div>
              )}
            </div>
          </div>

          {/* Sub-tabs */}
          <div className="flex gap-1 rounded-xl border border-border/50 bg-card/50 p-1">
            {([
              { id: "device", label: "Device", icon: Smartphone },
              { id: "intelligence", label: "Intelligence", icon: ShieldAlert },
            ] as const).map(t => (
              <button key={t.id} onClick={() => setActiveTab(t.id)}
                className={cn("flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-wider transition-all",
                  activeTab === t.id ? "bg-warning text-black shadow" : "text-muted-foreground hover:text-foreground hover:bg-muted/60")}>
                <t.icon className="h-3 w-3" /> {t.label}
              </button>
            ))}
          </div>

          {/* DEVICE TAB */}
          {activeTab === "device" && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              <Card title="Identity" icon={Smartphone}>
                <Row label="Brand" value={report.brand} valueClass="text-warning font-bold" />
                <Row label="Model Family" value={report.modelFamily} />
                <Row label="Example Model" value={report.modelExample} />
                <Row label="Category" value={report.category} />
                <Row label="Operating System" value={report.os} />
                <Row label="Est. Device Age" value={report.estimatedAge} />
              </Card>

              <Card title="Manufacture" icon={Cpu}>
                <Row label="Manufacturer" value={report.manufacturer} />
                <Row label="Origin Country" value={`${report.flag} ${report.origin}`} />
                <Row label="TAC Code" value={report.tac} mono />
                <Row label="Serial No. (SNR)" value={report.snr} mono />
                <Row label="Check Digit" value={report.checkDigit || "N/A"} valueClass={report.luhnValid ? "text-success" : "text-warning"} />
                <Row label="Luhn Valid" value={report.luhnValid ? "YES" : report.luhnValid === null ? "N/A" : "INVALID"}
                  valueClass={report.luhnValid ? "text-success" : "text-warning"} />
              </Card>

              <Card title="Radio Bands" icon={Wifi}>
                <div className="space-y-1.5 pt-0.5">
                  {report.bands.map((b, i) => (
                    <div key={i} className="rounded bg-muted/40 px-2 py-1.5">
                      <span className="font-mono text-[9px] text-foreground">{b}</span>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}

          {/* INTELLIGENCE TAB */}
          {activeTab === "intelligence" && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              <Card title="Blacklist Status" icon={ShieldAlert}>
                <div className="rounded-lg border border-muted/40 bg-muted/20 px-3 py-2.5 mb-2 flex items-start gap-3">
                  <Info className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <p className="font-mono text-[9px] text-muted-foreground">Overall Status</p>
                    <p className="font-mono text-[11px] font-bold text-muted-foreground">CANNOT DETERMINE</p>
                  </div>
                </div>
                <Row label="GSMA EIR" value="No access" valueClass="text-muted-foreground" />
                <Row label="Stolen DB" value="No access" valueClass="text-muted-foreground" />
                <Row label="Blacklisted" value="N/A" valueClass="text-muted-foreground" />
                <div className="mt-3 flex items-start gap-2 rounded-lg border border-border/50 bg-muted/20 px-2 py-2">
                  <Info className="h-3 w-3 text-muted-foreground shrink-0 mt-0.5" />
                  <p className="font-mono text-[9px] text-muted-foreground leading-relaxed">
                    Blacklist and stolen status require access to the GSMA Equipment Identity Register (EIR) or national law enforcement databases. These are not publicly available.
                  </p>
                </div>
              </Card>

              <Card title="Device Summary" icon={Activity}>
                <Row label="Full IMEI" value={report.imei} mono />
                <Row label="Device" value={`${report.flag} ${report.brand} ${report.modelFamily}`} />
                <Row label="Origin" value={report.origin} />
                <Row label="OS" value={report.os} />
                <Row label="Est. Age" value={report.estimatedAge} />
              </Card>

              <Card title="Scan Metadata" icon={Info}>
                <Row label="Scan Time" value={new Date(report.resolvedAt).toLocaleTimeString("en-US", { hour12: false })} />
                <Row label="Luhn Check" value={report.luhnValid === true ? "PASSED" : report.luhnValid === false ? "FAILED" : "N/A (14-digit)"} valueClass={report.luhnValid === true ? "text-success" : report.luhnValid === false ? "text-warning" : "text-muted-foreground"} />
                <Row label="TAC Resolved" value="Yes" valueClass="text-success" />
                <Row label="Source" value="Built-in TAC database" valueClass="text-success" />
                <Row label="IMSI" value="Not derivable from IMEI" valueClass="text-muted-foreground" />
                <Row label="Carrier binding" value="Not available" valueClass="text-muted-foreground" />
                <Row label="Last location" value="Not available" valueClass="text-muted-foreground" />
              </Card>
            </div>
          )}
        </div>
      )}

      {/* Idle */}
      {phase === "idle" && (
        <div className="rounded-2xl border border-dashed border-border/40 bg-card/20 py-14">
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-warning/20 bg-warning/8">
              <Fingerprint className="h-8 w-8 text-warning/50" />
            </div>
            <p className="font-bold text-foreground text-lg">IMEI Lookup</p>
            <p className="max-w-lg text-sm text-muted-foreground leading-relaxed">
              Enter a 15-digit IMEI to identify the device manufacturer, model, country of origin, OS, and radio bands.
            </p>
            <div className="mt-1 max-w-sm rounded-xl border border-border/50 bg-muted/30 px-4 py-3 text-left">
              <p className="font-mono text-[9px] text-muted-foreground uppercase tracking-wider mb-2">What this provides</p>
              <div className="space-y-1">
                <p className="font-mono text-[10px] text-success">✓ Manufacturer & model identification</p>
                <p className="font-mono text-[10px] text-success">✓ Country of origin</p>
                <p className="font-mono text-[10px] text-success">✓ Supported radio bands</p>
                <p className="font-mono text-[10px] text-success">✓ Luhn checksum validation</p>
                <p className="font-mono text-[10px] text-muted-foreground">✗ Blacklist / stolen status (requires GSMA EIR)</p>
                <p className="font-mono text-[10px] text-muted-foreground">✗ Real-time location or carrier binding</p>
              </div>
            </div>
            <div className="mt-2 rounded-xl border border-border/50 bg-muted/30 px-5 py-3 text-left max-w-sm">
              <p className="font-mono text-[9px] text-muted-foreground mb-1 uppercase tracking-wider">How to get the IMEI</p>
              <p className="font-mono text-[10px] text-foreground">Dial <span className="text-warning font-bold">*#06#</span> on any device</p>
              <p className="font-mono text-[10px] text-foreground">Or check <span className="text-warning font-bold">Settings → About Phone</span></p>
              <p className="font-mono text-[10px] text-foreground">Or look on the <span className="text-warning font-bold">device SIM tray</span></p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

function Card({ title, icon: Icon, children }: { title: string; icon: React.ElementType; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border/50 bg-card/60 overflow-hidden">
      <div className="flex items-center gap-2 border-b border-border/40 bg-muted/20 px-3 py-2">
        <Icon className="h-3.5 w-3.5 text-warning" />
        <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-muted-foreground">{title}</span>
      </div>
      <div className="p-3 space-y-0.5">{children}</div>
    </div>
  );
}

function Row({ label, value, mono = false, valueClass = "text-foreground" }: {
  label: string; value: string; mono?: boolean; valueClass?: string;
}) {
  return (
    <div className="flex items-center justify-between py-0.5">
      <span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground shrink-0 mr-2">{label}</span>
      <span className={cn("font-mono text-[10px] font-semibold text-right truncate max-w-[55%]", mono && "text-[9px]", valueClass)}>{value}</span>
    </div>
  );
}
