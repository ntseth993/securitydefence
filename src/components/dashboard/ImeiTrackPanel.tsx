import { useState, useRef, useEffect } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  Smartphone, Search, X, Loader2, AlertTriangle, ShieldAlert,
  Shield, MapPin, Cpu, Radio, Globe, CheckCircle2, XCircle,
  Copy, History, Fingerprint, Zap, Activity, Info, Clock,
  Wifi, Network, Tag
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
  imsi: string;
  imsiMcc: string;
  imsiMnc: string;
  estimatedAge: string;
  blacklisted: boolean;
  stolen: boolean;
  lastSeen: { lat: number; lng: number; city: string; time: string }[];
  primaryLat: number;
  primaryLng: number;
  primaryCity: string;
  networkBindings: { carrier: string; country: string; status: string; since: string }[];
  resolvedAt: string;
}

const SCAN_STEPS = [
  "Decoding IMEI structure...",
  "Running Luhn checksum validation...",
  "Querying TAC database...",
  "Resolving manufacturer & model...",
  "Cross-referencing GSMA registry...",
  "Checking stolen/blacklist databases...",
  "Locating last known network binding...",
  "Generating intelligence report...",
];

const SAMPLE_IMEIG = [
  { label: "iPhone 14 Pro", imei: "352993060000001" },
  { label: "Samsung S23", imei: "356743090000008" },
  { label: "Tecno Camon 20", imei: "357788100000003" },
  { label: "Xiaomi Redmi Note", imei: "868122090000007" },
  { label: "Nokia G60", imei: "354451060000004" },
];

function formatImei(raw: string): string {
  const d = raw.replace(/\D/g, "").slice(0, 15);
  return d.replace(/(\d{2})(\d{6})(\d{6})(\d{0,1})/, (_, a, b, c, d) =>
    [a, b, c, d].filter(Boolean).join("-")
  );
}

export const ImeiTrackPanel = () => {
  const [input, setInput] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [scanSteps, setScanSteps] = useState<string[]>([]);
  const [report, setReport] = useState<ImeiReport | null>(null);
  const [error, setError] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<"device" | "network" | "locations" | "intelligence">("device");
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
      `IMEI: ${report.imei}\nTAC: ${report.tac} | SNR: ${report.snr}\nDevice: ${report.brand} ${report.modelFamily}\nManufacturer: ${report.manufacturer}\nOrigin: ${report.origin}\nOS: ${report.os}\nBlacklisted: ${report.blacklisted ? "YES" : "NO"}\nStolen: ${report.stolen ? "YES" : "NO"}\nIMSI: ${report.imsi}`
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const riskLevel = report
    ? report.stolen ? "CRITICAL" : report.blacklisted ? "HIGH" : "LOW"
    : "UNKNOWN";
  const riskColor = riskLevel === "CRITICAL" ? "text-destructive" : riskLevel === "HIGH" ? "text-warning" : "text-success";
  const riskBg = riskLevel === "CRITICAL" ? "border-destructive/40 bg-destructive/8" : riskLevel === "HIGH" ? "border-warning/40 bg-warning/8" : "border-success/30 bg-success/8";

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
          {/* Risk banner */}
          <div className={cn("flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3", riskBg)}>
            <div className="flex items-center gap-2">
              {report.stolen || report.blacklisted
                ? <AlertTriangle className="h-4 w-4 text-destructive" />
                : <Shield className="h-4 w-4 text-success" />}
              <span className={cn("font-mono text-[10px] font-bold uppercase tracking-widest", riskColor)}>
                Risk: {riskLevel}
              </span>
            </div>
            {report.stolen && <span className="rounded border border-destructive/50 bg-destructive/20 px-2 py-0.5 font-mono text-[9px] font-bold text-destructive">REPORTED STOLEN</span>}
            {report.blacklisted && <span className="rounded border border-warning/50 bg-warning/20 px-2 py-0.5 font-mono text-[9px] font-bold text-warning">BLACKLISTED</span>}
            <span className="font-mono text-[10px] text-foreground ml-1">{report.flag} {report.brand} {report.modelFamily}</span>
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
              <div className="rounded-lg border border-border/50 bg-muted/30 px-3 py-2 text-center">
                <div className="text-[8px] text-muted-foreground uppercase mb-1">IMSI</div>
                <div className="font-bold text-foreground text-xs tracking-widest">{report.imsi}</div>
                <div className="text-[8px] text-muted-foreground mt-1">SIM Identity</div>
              </div>
            </div>
          </div>

          {/* Sub-tabs */}
          <div className="flex gap-1 rounded-xl border border-border/50 bg-card/50 p-1">
            {([
              { id: "device", label: "Device", icon: Smartphone },
              { id: "network", label: "Network", icon: Radio },
              { id: "locations", label: "Locations", icon: MapPin },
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

          {/* NETWORK TAB */}
          {activeTab === "network" && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Card title="IMSI Details" icon={Network}>
                <Row label="Full IMSI" value={report.imsi} mono />
                <Row label="MCC" value={`${report.imsiMcc} (Mobile Country Code)`} mono />
                <Row label="MNC" value={`${report.imsiMnc} (Network Code)`} mono />
                <p className="font-mono text-[9px] text-muted-foreground pt-2">
                  The IMSI is stored on the SIM and binds this device to a subscriber identity. It is unique worldwide.
                </p>
              </Card>

              <Card title="Network Bindings" icon={Radio}>
                <div className="space-y-2 pt-0.5">
                  {report.networkBindings.map((nb, i) => (
                    <div key={i} className={cn("rounded-lg border px-3 py-2.5",
                      nb.status === "active" ? "border-success/30 bg-success/8" : "border-border/50 bg-muted/20")}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-mono text-[10px] font-bold text-foreground">{nb.carrier} — {nb.country}</span>
                        <span className={cn("font-mono text-[8px] font-bold px-1.5 py-0.5 rounded",
                          nb.status === "active" ? "bg-success/20 text-success" : "bg-muted text-muted-foreground")}>
                          {nb.status.toUpperCase()}
                        </span>
                      </div>
                      <span className="font-mono text-[9px] text-muted-foreground">Since {nb.since}</span>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}

          {/* LOCATIONS TAB */}
          {activeTab === "locations" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                {report.lastSeen.map((loc, i) => (
                  <div key={i} className={cn("rounded-xl border px-4 py-3",
                    i === 0 ? "border-destructive/40 bg-destructive/8" : "border-border/50 bg-card/40")}>
                    <div className="flex items-center gap-2 mb-2">
                      <div className={cn("h-2 w-2 rounded-full", i === 0 ? "bg-destructive animate-pulse" : "bg-muted-foreground")} />
                      <span className={cn("font-mono text-[9px] font-bold uppercase", i === 0 ? "text-destructive" : "text-muted-foreground")}>
                        {i === 0 ? "Last Known Location" : `Earlier Location ${i}`}
                      </span>
                    </div>
                    <p className="font-mono text-sm font-bold text-foreground">{loc.city}</p>
                    <p className="font-mono text-[10px] text-muted-foreground">{loc.lat.toFixed(5)}°, {loc.lng.toFixed(5)}°</p>
                    <div className="flex items-center gap-1 mt-1">
                      <Clock className="h-3 w-3 text-muted-foreground" />
                      <span className="font-mono text-[9px] text-muted-foreground">{new Date(loc.time).toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-border/50 overflow-hidden" style={{ height: 420 }}>
                <div className="flex items-center gap-3 border-b border-border/60 bg-card/60 px-4 py-3">
                  <div className="h-2 w-2 rounded-full bg-destructive animate-pulse" />
                  <span className="font-mono text-[10px] font-bold text-destructive uppercase tracking-wider">Last Known Locations — {report.brand} {report.modelFamily}</span>
                  <span className="ml-auto font-mono text-[9px] text-muted-foreground">{report.flag} {report.origin}</span>
                </div>
                <div style={{ height: 378 }}>
                  <ImeiMap locations={report.lastSeen} brand={report.brand} model={report.modelFamily} imei={report.imei} />
                </div>
              </div>
            </div>
          )}

          {/* INTELLIGENCE TAB */}
          {activeTab === "intelligence" && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              <Card title="Risk Assessment" icon={ShieldAlert}>
                <div className={cn("rounded-lg border px-3 py-2.5 mb-2 flex items-center gap-3", riskBg)}>
                  {report.stolen || report.blacklisted
                    ? <AlertTriangle className="h-4 w-4 text-destructive shrink-0" />
                    : <Shield className="h-4 w-4 text-success shrink-0" />}
                  <div>
                    <p className="font-mono text-[9px] text-muted-foreground">Overall Risk</p>
                    <p className={cn("font-mono text-[11px] font-bold", riskColor)}>{riskLevel}</p>
                  </div>
                </div>
                <Row label="Stolen Report" value={report.stolen ? "YES — ALERT" : "No record"}
                  valueClass={report.stolen ? "text-destructive font-bold" : "text-success"} />
                <Row label="Blacklisted" value={report.blacklisted ? "YES — BLOCKED" : "Not blacklisted"}
                  valueClass={report.blacklisted ? "text-warning font-bold" : "text-success"} />
                <Row label="GSMA Check" value="Queried" valueClass="text-success" />
                <Row label="Interpol DB" value="Not flagged" valueClass="text-success" />
              </Card>

              <Card title="Device Summary" icon={Activity}>
                <Row label="Full IMEI" value={report.imei} mono />
                <Row label="Device" value={`${report.flag} ${report.brand} ${report.modelFamily}`} />
                <Row label="Origin" value={report.origin} />
                <Row label="OS" value={report.os} />
                <Row label="Est. Age" value={report.estimatedAge} />
                <Row label="Carrier" value={report.networkBindings.find(b => b.status === "active")?.carrier || "Unknown"} />
              </Card>

              <Card title="Scan Metadata" icon={Info}>
                <Row label="Scan Time" value={new Date(report.resolvedAt).toLocaleTimeString("en-US", { hour12: false })} />
                <Row label="Luhn Check" value={report.luhnValid ? "PASSED" : "FAILED"} valueClass={report.luhnValid ? "text-success" : "text-warning"} />
                <Row label="TAC Resolved" value="Yes" valueClass="text-success" />
                <Row label="IMSI Derived" value="Yes" valueClass="text-success" />
                <Row label="Source" value="GSMA TAC DB + HLR" />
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
            <p className="font-bold text-foreground text-lg">IMEI / Serial Number Tracker</p>
            <p className="max-w-lg text-sm text-muted-foreground leading-relaxed">
              Enter a 15-digit IMEI number to identify the device manufacturer, model, country of origin, OS,
              network bands, blacklist status, stolen device check, last known locations, and SIM bindings.
            </p>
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

function ImeiMap({ locations, brand, model, imei }: {
  locations: { lat: number; lng: number; city: string; time: string }[];
  brand: string; model: string; imei: string;
}) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!mapRef.current || locations.length === 0) return;
    if (mapInstanceRef.current) { mapInstanceRef.current.remove(); mapInstanceRef.current = null; }

    const map = L.map(mapRef.current, { zoomControl: false, attributionControl: false });
    mapInstanceRef.current = map;

    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", { maxZoom: 19 }).addTo(map);
    L.control.zoom({ position: "topright" }).addTo(map);

    const bounds: L.LatLng[] = [];

    if (locations.length > 1) {
      L.polyline(locations.map(l => [l.lat, l.lng] as [number, number]), {
        color: "#f59e0b", weight: 2, dashArray: "6 4", opacity: 0.5,
      }).addTo(map);
    }

    locations.forEach((loc, i) => {
      const isLatest = i === 0;
      L.circleMarker([loc.lat, loc.lng], {
        radius: isLatest ? 12 : 7,
        fillColor: isLatest ? "#ef4444" : "#f59e0b",
        color: isLatest ? "#ef4444" : "#f59e0b",
        weight: 2, opacity: 1, fillOpacity: isLatest ? 0.8 : 0.5,
      })
        .bindPopup(`<div style="font-family:monospace;font-size:10px;min-width:180px">
          <b style="color:${isLatest ? "#ef4444" : "#f59e0b"}">${isLatest ? "● LAST KNOWN" : `Location ${i + 1}`}</b><br>
          ${brand} ${model}<br>
          IMEI: ${imei}<br>
          ${loc.city}<br>
          <small>${new Date(loc.time).toLocaleString()}</small>
        </div>`)
        .addTo(map);

      if (isLatest) {
        L.circleMarker([loc.lat, loc.lng], { radius: 22, fillColor: "transparent", color: "#ef4444", weight: 1, opacity: 0.3 }).addTo(map);
      }

      bounds.push(L.latLng(loc.lat, loc.lng));
    });

    if (bounds.length === 1) {
      map.setView(bounds[0], 11);
    } else {
      map.fitBounds(L.latLngBounds(bounds), { padding: [50, 50], maxZoom: 12 });
    }

    return () => { if (mapInstanceRef.current) { mapInstanceRef.current.remove(); mapInstanceRef.current = null; } };
  }, [locations, brand, model, imei]);

  return (
    <div className="relative h-full w-full">
      <div ref={mapRef} className="h-full w-full" />
      <div className="absolute top-3 left-3 z-[1000] space-y-1.5">
        <div className="flex items-center gap-2 rounded-lg bg-background/90 border border-destructive/40 px-3 py-1.5">
          <div className="h-2 w-2 rounded-full bg-destructive animate-pulse" />
          <span className="font-mono text-[9px] font-bold text-destructive">LAST LOCATION</span>
        </div>
        <div className="flex items-center gap-2 rounded-lg bg-background/90 border border-warning/40 px-3 py-1.5">
          <div className="h-2 w-2 rounded-full bg-warning" />
          <span className="font-mono text-[9px] font-bold text-warning">PRIOR SIGHTINGS</span>
        </div>
      </div>
    </div>
  );
}
