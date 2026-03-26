import { useState } from "react";
import { TrackingMap } from "./TrackingMap";
import { type TrackingEvent } from "@/data/mockData";
import {
  Smartphone, Search, MapPin, Radio, Signal, Wifi, AlertTriangle,
  Clock, Phone, Antenna, X, Loader2, Globe, ShieldCheck, Zap
} from "lucide-react";
import { cn } from "@/lib/utils";

type TracePhase = "idle" | "tracing" | "found" | "error";

interface PhoneLookupResult {
  phoneNumber: string;
  countryCode: string;
  countryName: string;
  flag: string;
  carrier: string;
  network: string;
  technology: string;
  city: string;
  region: string;
  country: string;
  lat: number;
  lng: number;
  towerId: string;
  signalStrength: number;
  imei: string;
  localNumber: string;
  resolvedAt: string;
}

const TRACE_STEPS = [
  "Querying carrier HLR gateway...",
  "Resolving MSISDN to IMSI...",
  "Identifying network operator...",
  "Locating serving cell tower...",
  "Triangulating cell coordinates...",
  "Resolving geographic area...",
  "Cross-referencing intelligence DB...",
  "Generating surveillance report...",
];

const SAMPLE_NUMBERS = [
  { label: "MTN Rwanda", number: "+250 78 123 4567" },
  { label: "Airtel Rwanda", number: "+250 73 987 6543" },
  { label: "MTN Uganda", number: "+256 77 456 7890" },
  { label: "Airtel Uganda", number: "+256 70 111 2233" },
  { label: "Lumitel Burundi", number: "+257 79 345 6789" },
  { label: "Vodacom DRC", number: "+243 81 234 5678" },
  { label: "Airtel DRC", number: "+243 97 777 8899" },
  { label: "Orange DRC", number: "+243 84 100 2030" },
];

const NETWORK_COLOR: Record<string, string> = {
  MTN: "text-yellow-400",
  Airtel: "text-red-400",
  Vodacom: "text-red-500",
  Orange: "text-orange-400",
  Lumitel: "text-blue-400",
  UTL: "text-green-400",
  Africell: "text-purple-400",
  Smart: "text-cyan-400",
  Onatel: "text-emerald-400",
  Unknown: "text-muted-foreground",
};

export const PhoneTrackPanel = () => {
  const [phoneInput, setPhoneInput] = useState("");
  const [phase, setPhase] = useState<TracePhase>("idle");
  const [traceHistory, setTraceHistory] = useState<string[]>([]);
  const [result, setResult] = useState<PhoneLookupResult | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  const handleTrace = async () => {
    if (!phoneInput.trim()) return;

    setPhase("tracing");
    setResult(null);
    setErrorMsg("");
    setTraceHistory([]);

    // Animate steps while request runs in background
    const stepPromise = (async () => {
      for (let i = 0; i < TRACE_STEPS.length; i++) {
        await new Promise(r => setTimeout(r, 350 + Math.random() * 250));
        setTraceHistory(prev => [...prev, TRACE_STEPS[i]]);
      }
    })();

    const fetchPromise = fetch("/api/phone-track", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phoneNumber: phoneInput.trim() }),
    });

    const [, response] = await Promise.all([stepPromise, fetchPromise]);

    if (!response.ok) {
      const body = await response.json().catch(() => ({ error: "Lookup failed" }));
      setErrorMsg(body.error || "Failed to resolve phone number");
      setPhase("error");
      return;
    }

    const data: PhoneLookupResult = await response.json();
    setResult(data);
    setPhase("found");
  };

  const handleReset = () => {
    setPhase("idle");
    setResult(null);
    setPhoneInput("");
    setTraceHistory([]);
    setErrorMsg("");
  };

  const mapEvents: TrackingEvent[] = result ? [{
    id: "phone-pin",
    personId: "phone-trace",
    type: "sim_location",
    timestamp: result.resolvedAt,
    location: `${result.city}, ${result.country}`,
    lat: result.lat,
    lng: result.lng,
    details: `${result.carrier} · ${result.towerId} · Signal: ${result.signalStrength}%`,
  }] : [];

  const netColor = result ? (NETWORK_COLOR[result.network] || "text-info") : "text-info";

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-info/30 bg-info/10">
          <Phone className="h-[18px] w-[18px] text-info" />
        </div>
        <div>
          <h2 className="text-sm font-bold text-foreground">Phone Number Tracker</h2>
          <p className="font-mono text-[9px] text-muted-foreground uppercase tracking-wider">
            Real Carrier Lookup · Cell Tower Analysis · East Africa Coverage
          </p>
        </div>
        <div className="ml-auto flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/8 px-3 py-1">
          <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
          <span className="font-mono text-[9px] text-primary uppercase">Live System</span>
        </div>
      </div>

      {/* Coverage info */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          { flag: "🇷🇼", country: "Rwanda", code: "+250", carriers: "MTN · Airtel" },
          { flag: "🇺🇬", country: "Uganda", code: "+256", carriers: "MTN · Airtel · UTL" },
          { flag: "🇧🇮", country: "Burundi", code: "+257", carriers: "Lumitel · Smart" },
          { flag: "🇨🇩", country: "DR Congo", code: "+243", carriers: "Vodacom · Airtel · Orange · MTN" },
        ].map(c => (
          <div key={c.code} className="rounded-xl border border-border/40 bg-card/40 px-3 py-2.5">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-lg">{c.flag}</span>
              <span className="font-bold text-sm text-foreground">{c.country}</span>
              <span className="ml-auto font-mono text-[9px] text-info">{c.code}</span>
            </div>
            <p className="font-mono text-[9px] text-muted-foreground">{c.carriers}</p>
          </div>
        ))}
      </div>

      {/* Search row */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <div className="absolute left-3.5 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-lg bg-muted">
            <Smartphone className="h-3 w-3 text-muted-foreground" />
          </div>
          <input
            value={phoneInput}
            onChange={e => setPhoneInput(e.target.value)}
            onKeyDown={e => e.key === "Enter" && phase !== "tracing" && handleTrace()}
            placeholder="+250 78 123 4567  ·  +256 77 456 7890  ·  +243 81 234 5678"
            disabled={phase === "tracing"}
            className="h-12 w-full rounded-xl border border-border/60 bg-card/60 pl-12 pr-4 font-mono text-sm text-foreground placeholder:text-muted-foreground/40 backdrop-blur-sm focus:border-info/50 focus:outline-none focus:ring-1 focus:ring-info/30 transition-all disabled:opacity-50"
          />
        </div>
        {phase !== "idle" && phase !== "tracing" && (
          <button onClick={handleReset} className="flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-muted text-muted-foreground transition-all hover:bg-secondary hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        )}
        <button
          onClick={handleTrace}
          disabled={phase === "tracing" || !phoneInput.trim()}
          className="flex h-12 items-center gap-2 rounded-xl bg-info px-6 font-bold text-sm text-info-foreground transition-all hover:opacity-90 hover:scale-[1.02] disabled:opacity-50 disabled:scale-100 glow-blue"
        >
          {phase === "tracing"
            ? <><Loader2 className="h-4 w-4 animate-spin" /> Tracing...</>
            : <><Search className="h-4 w-4" /> Trace Number</>
          }
        </button>
      </div>

      {/* Sample numbers */}
      {phase === "idle" && (
        <div className="flex flex-wrap gap-1.5">
          <span className="font-mono text-[9px] text-muted-foreground uppercase mr-1 self-center">Try:</span>
          {SAMPLE_NUMBERS.map(s => (
            <button
              key={s.number}
              onClick={() => setPhoneInput(s.number)}
              className="rounded-full border border-info/20 bg-info/8 px-2.5 py-1 font-mono text-[9px] text-info transition-all hover:bg-info/20"
            >
              {s.label} {s.number}
            </button>
          ))}
        </div>
      )}

      {/* Tracing animation */}
      {phase === "tracing" && (
        <div className="rounded-2xl border border-info/25 bg-gradient-to-br from-info/8 to-info/2 p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-info/20">
              <Antenna className="h-4 w-4 text-info animate-pulse" />
            </div>
            <div>
              <p className="font-bold text-info text-sm">Tracing {phoneInput}</p>
              <p className="font-mono text-[10px] text-info/60">Querying East Africa carrier network...</p>
            </div>
          </div>
          <div className="space-y-2">
            {traceHistory.map((step, i) => (
              <div key={i} className="flex items-center gap-2.5">
                {i < traceHistory.length - 1
                  ? <div className="h-1.5 w-1.5 rounded-full bg-primary flex-shrink-0" />
                  : <Loader2 className="h-3 w-3 text-info animate-spin flex-shrink-0" />
                }
                <span className={cn("font-mono text-[10px]", i < traceHistory.length - 1 ? "text-muted-foreground" : "text-info")}>
                  {step}
                </span>
                {i < traceHistory.length - 1 && (
                  <span className="ml-auto font-mono text-[9px] text-primary">✓</span>
                )}
              </div>
            ))}
          </div>
          <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-info transition-all duration-500"
              style={{ width: `${(traceHistory.length / TRACE_STEPS.length) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Error */}
      {phase === "error" && (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/8 p-5 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-destructive">Trace Failed</p>
            <p className="font-mono text-[11px] text-destructive/80 mt-1">{errorMsg}</p>
            <p className="font-mono text-[10px] text-muted-foreground mt-2">
              Supported countries: Rwanda (+250) · Uganda (+256) · Burundi (+257) · DRC (+243)
            </p>
          </div>
        </div>
      )}

      {/* Result */}
      {phase === "found" && result && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          {/* Intelligence sidebar */}
          <div className="xl:col-span-1 space-y-3">

            {/* Network identity */}
            <div className={cn("rounded-2xl border p-4", netColor.includes("yellow") ? "border-yellow-500/25 bg-yellow-500/5" : netColor.includes("red") ? "border-red-500/25 bg-red-500/5" : netColor.includes("orange") ? "border-orange-500/25 bg-orange-500/5" : "border-info/25 bg-info/5")}>
              <div className="flex items-center gap-3 mb-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-muted text-2xl">
                  {result.flag}
                </div>
                <div>
                  <p className={cn("font-black text-base", netColor)}>{result.carrier}</p>
                  <p className="font-mono text-[9px] text-muted-foreground uppercase tracking-wider">
                    {result.countryName} · {result.technology}
                  </p>
                </div>
                <div className="ml-auto">
                  <ShieldCheck className={cn("h-5 w-5", netColor)} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: "Number", value: result.phoneNumber, icon: Phone },
                  { label: "Country", value: result.countryName, icon: Globe },
                  { label: "City / Area", value: result.city, icon: MapPin },
                  { label: "Region", value: result.region, icon: MapPin },
                  { label: "Network", value: result.technology, icon: Wifi },
                  { label: "IMEI", value: result.imei, icon: Smartphone },
                ].map(item => (
                  <div key={item.label} className="flex items-start gap-2">
                    <item.icon className="h-3 w-3 mt-0.5 text-muted-foreground flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="font-mono text-[8px] text-muted-foreground uppercase">{item.label}</p>
                      <p className="font-mono text-[10px] font-bold text-foreground truncate">{item.value}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Signal strength */}
            <div className="rounded-2xl border border-border/50 bg-card/60 p-4">
              <div className="flex items-center gap-2 mb-3">
                <Signal className="h-4 w-4 text-info" />
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-info">Signal Analysis</span>
              </div>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between mb-1.5">
                    <span className="font-mono text-[9px] text-muted-foreground uppercase">Signal Strength</span>
                    <span className={cn("font-mono text-[11px] font-black",
                      result.signalStrength > 75 ? "text-primary" : result.signalStrength > 55 ? "text-warning" : "text-destructive"
                    )}>
                      {result.signalStrength}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className={cn("h-full rounded-full transition-all duration-1000",
                        result.signalStrength > 75 ? "bg-primary" : result.signalStrength > 55 ? "bg-warning" : "bg-destructive"
                      )}
                      style={{ width: `${result.signalStrength}%` }}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-muted">
                    <Antenna className="h-3 w-3 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="font-mono text-[8px] text-muted-foreground uppercase">Cell Tower ID</p>
                    <p className="font-mono text-[10px] font-bold text-foreground">{result.towerId}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-muted">
                    <Zap className="h-3 w-3 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="font-mono text-[8px] text-muted-foreground uppercase">Technology</p>
                    <p className="font-mono text-[10px] font-bold text-foreground">{result.technology}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Location coordinates */}
            <div className="rounded-2xl border border-warning/20 bg-warning/5 p-4">
              <div className="flex items-center gap-2 mb-3">
                <MapPin className="h-4 w-4 text-warning" />
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-warning">Triangulated Position</span>
              </div>
              <p className="font-bold text-foreground">{result.city}, {result.country}</p>
              <p className="font-mono text-[11px] text-muted-foreground mt-0.5">{result.region}</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <div>
                  <p className="font-mono text-[8px] text-muted-foreground uppercase">Latitude</p>
                  <p className="font-mono text-[11px] font-bold text-warning">{result.lat.toFixed(5)}°</p>
                </div>
                <div>
                  <p className="font-mono text-[8px] text-muted-foreground uppercase">Longitude</p>
                  <p className="font-mono text-[11px] font-bold text-warning">{result.lng.toFixed(5)}°</p>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-1.5 text-muted-foreground">
                <Clock className="h-3 w-3" />
                <span className="font-mono text-[9px]">
                  Resolved: {new Date(result.resolvedAt).toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {/* Map */}
          <div className="xl:col-span-2 rounded-2xl border border-border/50 overflow-hidden" style={{ minHeight: "520px" }}>
            <div className="flex items-center gap-3 border-b border-border/60 bg-card/60 px-4 py-3">
              <div className="h-2 w-2 rounded-full bg-info animate-pulse" />
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-info">
                Cell Tower Map — {result.carrier}
              </span>
              <span className="ml-auto font-mono text-[9px] text-muted-foreground">
                {result.flag} {result.city} · {result.lat.toFixed(4)}° {result.lng.toFixed(4)}°
              </span>
            </div>
            <div className="relative h-[470px]">
              <TrackingMap events={mapEvents} />
            </div>
          </div>
        </div>
      )}

      {/* Idle placeholder */}
      {phase === "idle" && (
        <div className="rounded-2xl border border-dashed border-border/40 bg-card/20 py-14">
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-info/20 bg-info/8">
              <Phone className="h-8 w-8 text-info/50" />
            </div>
            <p className="font-bold text-foreground text-lg">Real Phone Tracker</p>
            <p className="max-w-md text-sm text-muted-foreground leading-relaxed">
              Enter a real phone number from <strong className="text-foreground">Rwanda, Uganda, Burundi, or DRC</strong>.
              The system identifies the real carrier, cell tower region, and triangulates the approximate location.
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              <span className="rounded-full border border-border bg-muted px-3 py-1.5 font-mono text-[10px] text-muted-foreground">🇷🇼 +250 — Rwanda</span>
              <span className="rounded-full border border-border bg-muted px-3 py-1.5 font-mono text-[10px] text-muted-foreground">🇺🇬 +256 — Uganda</span>
              <span className="rounded-full border border-border bg-muted px-3 py-1.5 font-mono text-[10px] text-muted-foreground">🇧🇮 +257 — Burundi</span>
              <span className="rounded-full border border-border bg-muted px-3 py-1.5 font-mono text-[10px] text-muted-foreground">🇨🇩 +243 — DRC</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
