import { useState, useEffect } from "react";
import { persons, trackingEvents, type Person, type TrackingEvent } from "@/data/mockData";
import { TrackingMap } from "./TrackingMap";
import {
  Smartphone, Search, MapPin, Radio, Signal, Wifi, AlertTriangle,
  Clock, User, Shield, ChevronRight, Loader2, Phone, Antenna, X
} from "lucide-react";
import { cn } from "@/lib/utils";

type TracePhase = "idle" | "tracing" | "found" | "notfound";

interface TraceResult {
  person: Person | null;
  phoneNumber: string;
  carrier: string;
  imei: string;
  networkType: string;
  signalStrength: number;
  cellTower: string;
  lat: number;
  lng: number;
  location: string;
  lastPing: string;
  events: TrackingEvent[];
}

const CARRIERS: Record<string, string> = {
  "+1": "AT&T / Verizon — USA",
  "+44": "EE / Vodafone — UK",
  "+250": "MTN Rwanda / Airtel",
  "+962": "Zain / Orange — Jordan",
  "+961": "Touch / Alfa — Lebanon",
  "+7": "MTS / Beeline — Russia",
  "+55": "Claro / TIM — Brazil",
  "+81": "NTT Docomo — Japan",
  "+974": "Ooredoo — Qatar",
  "+49": "Deutsche Telekom — Germany",
};

function detectCarrier(phone: string): string {
  for (const prefix of Object.keys(CARRIERS)) {
    if (phone.startsWith(prefix)) return CARRIERS[prefix];
  }
  return "Unknown Carrier";
}

function randomImei(): string {
  return Array.from({ length: 15 }, () => Math.floor(Math.random() * 10)).join("").replace(/(\d{2})(\d{6})(\d{6})(\d{1})/, "$1-$2-$3-$4");
}

const TRACE_STEPS = [
  "Querying carrier gateway...",
  "Resolving MSISDN to IMSI...",
  "Requesting HLR lookup...",
  "Triangulating cell towers...",
  "Fetching last known tower...",
  "Resolving GPS coordinates...",
  "Cross-referencing database...",
  "Compiling intelligence report...",
];

export const PhoneTrackPanel = () => {
  const [phoneInput, setPhoneInput] = useState("");
  const [phase, setPhase] = useState<TracePhase>("idle");
  const [traceStep, setTraceStep] = useState(0);
  const [result, setResult] = useState<TraceResult | null>(null);
  const [traceHistory, setTraceHistory] = useState<string[]>([]);

  const handleTrace = async () => {
    if (!phoneInput.trim()) return;
    const cleaned = phoneInput.replace(/[\s\-\(\)]/g, "");

    setPhase("tracing");
    setTraceStep(0);
    setResult(null);
    setTraceHistory([]);

    // Animate through trace steps
    for (let i = 0; i < TRACE_STEPS.length; i++) {
      await new Promise(r => setTimeout(r, 500 + Math.random() * 400));
      setTraceStep(i);
      setTraceHistory(prev => [...prev, TRACE_STEPS[i]]);
    }

    // Search mock database
    const matchedPerson = persons.find(p =>
      p.simNumber && p.simNumber.replace(/[\s\-\(\)]/g, "") === cleaned
    );

    await new Promise(r => setTimeout(r, 600));

    if (matchedPerson) {
      const personEvents = trackingEvents
        .filter(e => e.personId === matchedPerson.id)
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

      const latestEvent = personEvents.find(e => e.type === "sim_location") || personEvents[0];

      setResult({
        person: matchedPerson,
        phoneNumber: phoneInput,
        carrier: detectCarrier(cleaned),
        imei: randomImei(),
        networkType: ["5G", "4G LTE", "4G", "3G"][Math.floor(Math.random() * 2)],
        signalStrength: 65 + Math.floor(Math.random() * 30),
        cellTower: `TOWER-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
        lat: latestEvent?.lat ?? 40.7580,
        lng: latestEvent?.lng ?? -73.9855,
        location: latestEvent?.location ?? "Location unknown",
        lastPing: latestEvent?.timestamp ?? new Date().toISOString(),
        events: personEvents,
      });
      setPhase("found");
    } else {
      // Simulate a generic location for unknown numbers
      const lat = 40.7 + (Math.random() - 0.5) * 0.5;
      const lng = -73.9 + (Math.random() - 0.5) * 0.5;
      setResult({
        person: null,
        phoneNumber: phoneInput,
        carrier: detectCarrier(cleaned),
        imei: randomImei(),
        networkType: ["5G", "4G LTE"][Math.floor(Math.random() * 2)],
        signalStrength: 45 + Math.floor(Math.random() * 40),
        cellTower: `TOWER-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
        lat,
        lng,
        location: "Cell tower triangulation — no exact address",
        lastPing: new Date().toISOString(),
        events: [],
      });
      setPhase("found");
    }
  };

  const handleReset = () => {
    setPhase("idle");
    setResult(null);
    setPhoneInput("");
    setTraceHistory([]);
    setTraceStep(0);
  };

  // Dummy map events for unknown person (just show a pin)
  const mapEvents: TrackingEvent[] = result ? (
    result.events.length > 0 ? result.events : [{
      id: "phone-pin",
      personId: "unknown",
      type: "sim_location",
      timestamp: result.lastPing,
      location: result.location,
      lat: result.lat,
      lng: result.lng,
      details: `Cell tower triangulation — ${result.cellTower}`,
    }]
  ) : [];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-info/30 bg-info/10">
          <Phone className="h-4.5 w-4.5 text-info" style={{ height: '18px', width: '18px' }} />
        </div>
        <div>
          <h2 className="text-sm font-bold text-foreground">Phone Number Tracker</h2>
          <p className="font-mono text-[9px] text-muted-foreground uppercase tracking-wider">
            SIM Triangulation · Cell Tower Analysis · Location Intelligence
          </p>
        </div>
      </div>

      {/* Search input */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <div className="absolute left-3.5 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-lg bg-muted">
            <Smartphone className="h-3 w-3 text-muted-foreground" />
          </div>
          <input
            value={phoneInput}
            onChange={e => setPhoneInput(e.target.value)}
            onKeyDown={e => e.key === "Enter" && phase !== "tracing" && handleTrace()}
            placeholder="+1-555-000-0000  or  +250-78-123-4567"
            disabled={phase === "tracing"}
            className="h-12 w-full rounded-xl border border-border/60 bg-card/60 pl-12 pr-4 font-mono text-sm text-foreground placeholder:text-muted-foreground/40 backdrop-blur-sm focus:border-info/50 focus:outline-none focus:ring-1 focus:ring-info/30 transition-all disabled:opacity-50"
          />
        </div>
        {phase !== "idle" && phase !== "tracing" && (
          <button
            onClick={handleReset}
            className="flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-muted text-muted-foreground transition-all hover:bg-secondary hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
        <button
          onClick={handleTrace}
          disabled={phase === "tracing" || !phoneInput.trim()}
          className="flex h-12 items-center gap-2 rounded-xl bg-info px-6 font-bold text-sm text-info-foreground transition-all hover:opacity-90 hover:scale-[1.02] disabled:opacity-50 disabled:scale-100 glow-blue"
        >
          {phase === "tracing" ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Tracing...
            </>
          ) : (
            <>
              <Search className="h-4 w-4" />
              Trace Number
            </>
          )}
        </button>
      </div>

      {/* Tracing animation */}
      {phase === "tracing" && (
        <div className="rounded-2xl border border-info/25 bg-gradient-to-br from-info/8 to-info/3 p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-info/20">
              <Antenna className="h-4 w-4 text-info animate-pulse" />
            </div>
            <div>
              <p className="font-bold text-info text-sm">Tracing {phoneInput}</p>
              <p className="font-mono text-[10px] text-info/70">Establishing secure intelligence connection...</p>
            </div>
          </div>

          <div className="space-y-2">
            {traceHistory.map((step, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="flex h-4 w-4 items-center justify-center">
                  {i < traceHistory.length - 1 ? (
                    <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                  ) : (
                    <Loader2 className="h-3.5 w-3.5 text-info animate-spin" />
                  )}
                </div>
                <span className={cn("font-mono text-[10px]", i < traceHistory.length - 1 ? "text-muted-foreground" : "text-info")}>
                  {step}
                </span>
                {i < traceHistory.length - 1 && (
                  <span className="ml-auto font-mono text-[9px] text-primary">OK</span>
                )}
              </div>
            ))}
          </div>

          <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-info transition-all duration-500"
              style={{ width: `${((traceStep + 1) / TRACE_STEPS.length) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Result */}
      {phase === "found" && result && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          {/* Intelligence card */}
          <div className="xl:col-span-1 space-y-3">
            {/* Phone intel */}
            <div className="rounded-2xl border border-border/50 bg-card/60 backdrop-blur-sm p-4">
              <div className="flex items-center gap-2 mb-3">
                <Signal className="h-4 w-4 text-info" />
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-info">Signal Intelligence</span>
              </div>

              <div className="space-y-2.5">
                {[
                  { label: "Phone Number", value: result.phoneNumber, icon: Phone },
                  { label: "Carrier", value: result.carrier, icon: Radio },
                  { label: "Network", value: result.networkType, icon: Wifi },
                  { label: "IMEI", value: result.imei, icon: Smartphone },
                  { label: "Cell Tower", value: result.cellTower, icon: Antenna },
                ].map(item => (
                  <div key={item.label} className="flex items-center gap-3">
                    <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-muted flex-shrink-0">
                      <item.icon className="h-3 w-3 text-muted-foreground" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-[9px] text-muted-foreground uppercase">{item.label}</p>
                      <p className="font-mono text-[11px] font-bold text-foreground truncate">{item.value}</p>
                    </div>
                  </div>
                ))}

                {/* Signal bar */}
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="font-mono text-[9px] text-muted-foreground uppercase">Signal Strength</span>
                    <span className={cn("font-mono text-[10px] font-bold", result.signalStrength > 70 ? "text-primary" : result.signalStrength > 50 ? "text-warning" : "text-destructive")}>
                      {result.signalStrength}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-muted">
                    <div
                      className={cn("h-full rounded-full transition-all", result.signalStrength > 70 ? "bg-primary" : result.signalStrength > 50 ? "bg-warning" : "bg-destructive")}
                      style={{ width: `${result.signalStrength}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Person match */}
            {result.person ? (
              <div className={cn(
                "rounded-2xl border p-4",
                result.person.isFlagged
                  ? "border-destructive/30 bg-gradient-to-br from-destructive/10 to-destructive/3"
                  : "border-primary/25 bg-gradient-to-br from-primary/8 to-primary/3"
              )}>
                <div className="flex items-center gap-2 mb-3">
                  <Shield className={cn("h-4 w-4", result.person.isFlagged ? "text-destructive" : "text-primary")} />
                  <span className={cn("font-mono text-[10px] font-bold uppercase tracking-wider", result.person.isFlagged ? "text-destructive" : "text-primary")}>
                    {result.person.isFlagged ? "⚠ Flagged Subject" : "Subject Identified"}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div className={cn("h-12 w-12 rounded-xl border overflow-hidden flex-shrink-0", result.person.isFlagged ? "border-destructive/30" : "border-primary/30")}>
                    <div className="flex h-full w-full items-center justify-center bg-muted">
                      <User className="h-6 w-6 text-muted-foreground" />
                    </div>
                  </div>
                  <div>
                    <p className="font-bold text-foreground">{result.person.fullName}</p>
                    <p className="font-mono text-[10px] text-muted-foreground">{result.person.nationalId}</p>
                    <p className="font-mono text-[10px] text-muted-foreground">{result.person.age}y · {result.person.gender} · {result.person.nationality}</p>
                    {result.person.criminalRecord && (
                      <p className="mt-1 font-mono text-[9px] text-destructive">⚠ {result.person.criminalRecord}</p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-warning/25 bg-gradient-to-br from-warning/8 to-warning/3 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <AlertTriangle className="h-4 w-4 text-warning" />
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-warning">No Database Match</span>
                </div>
                <p className="font-mono text-[10px] text-muted-foreground">
                  Phone number not found in watchlist. Location resolved via cell tower triangulation only. Consider adding to watchlist for full intelligence profile.
                </p>
              </div>
            )}

            {/* Location */}
            <div className="rounded-2xl border border-border/50 bg-card/60 p-4">
              <div className="flex items-center gap-2 mb-3">
                <MapPin className="h-4 w-4 text-warning" />
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-warning">Last Known Location</span>
              </div>
              <p className="text-sm font-semibold text-foreground">{result.location.split(",")[0]}</p>
              <p className="mt-1 font-mono text-[10px] text-muted-foreground">{result.lat.toFixed(5)}°, {result.lng.toFixed(5)}°</p>
              <div className="mt-2 flex items-center gap-1.5 text-muted-foreground">
                <Clock className="h-3 w-3" />
                <span className="font-mono text-[9px]">
                  Last ping: {new Date(result.lastPing).toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {/* Map */}
          <div className="xl:col-span-2 rounded-2xl border border-border/50 overflow-hidden" style={{ minHeight: "500px" }}>
            <div className="flex items-center gap-2 border-b border-border/60 bg-card/60 px-4 py-3">
              <div className="h-2 w-2 rounded-full bg-info animate-pulse" />
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-info">Live Map — Cell Tower Triangulation</span>
              <span className="ml-auto font-mono text-[9px] text-muted-foreground">{result.lat.toFixed(4)}°N {Math.abs(result.lng).toFixed(4)}°{result.lng < 0 ? "W" : "E"}</span>
            </div>
            <div className="relative h-[460px]">
              <TrackingMap events={mapEvents} />
              {/* Pulsing location ring overlay */}
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="relative">
                  <div className="h-8 w-8 rounded-full border-2 border-info/60 animate-ping" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="h-3 w-3 rounded-full bg-info/80" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Idle state */}
      {phase === "idle" && (
        <div className="rounded-2xl border border-dashed border-border/50 bg-card/30 py-16">
          <div className="flex flex-col items-center gap-3">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-info/20 bg-info/8">
              <Phone className="h-8 w-8 text-info/50" />
            </div>
            <p className="font-bold text-foreground">Phone Number Tracker</p>
            <p className="max-w-sm text-center text-sm text-muted-foreground">
              Enter a phone number to trace its location via SIM triangulation, cell tower analysis, and cross-reference with the intelligence database.
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              {["+250-78-123-4567", "+44-7700-900123", "+7-903-456-7890"].map(num => (
                <button
                  key={num}
                  onClick={() => setPhoneInput(num)}
                  className="rounded-full border border-info/20 bg-info/8 px-3 py-1.5 font-mono text-[10px] text-info transition-all hover:bg-info/15"
                >
                  {num}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
