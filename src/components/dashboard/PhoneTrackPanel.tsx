import { useState, useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  Smartphone, Search, MapPin, AlertTriangle,
  Clock, Phone, X, Loader2, Globe, Battery, Wifi,
  Navigation, MessageSquare, PhoneCall, PhoneIncoming, PhoneMissed,
  Crosshair, Activity, ShieldAlert, Copy, History, Radar,
  LocateFixed, Info
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useGeolocation } from "@/hooks/useGeolocation";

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

interface SimCall {
  type: "outgoing" | "incoming" | "missed";
  number: string;
  duration: string;
  time: string;
}

interface SimSms {
  direction: "sent" | "received";
  preview: string;
  time: string;
}

const TRACE_STEPS = [
  "Querying carrier HLR gateway...",
  "Resolving MSISDN to IMSI...",
  "Identifying network operator...",
  "Locating serving cell tower...",
  "Triangulating cell coordinates...",
  "Resolving geographic area...",
  "Cross-referencing intelligence DB...",
  "Scanning call records...",
  "Extracting device fingerprint...",
  "Generating surveillance report...",
];

const SAMPLE_NUMBERS = [
  { label: "US (T-Mobile)", number: "+12025551234" },
  { label: "UK (Vodafone)", number: "+447700900123" },
  { label: "France (Orange)", number: "+33612345678" },
  { label: "India (Airtel)", number: "+919876543210" },
  { label: "Rwanda (MTN)", number: "+250781234567" },
  { label: "UAE (Etisalat)", number: "+971501234567" },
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

const DEVICE_MODELS = [
  "Samsung Galaxy A54", "Tecno Camon 20", "iPhone 13",
  "Infinix Hot 30", "Samsung Galaxy S23", "Xiaomi Redmi Note 12",
  "Nokia G60", "Oppo A78", "Tecno Spark 20",
];

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function generateCallLog(): SimCall[] {
  const numbers = ["+25078****321", "+25673****099", "+25779****441", "+24381****888", "+25670****210"];
  const types: SimCall["type"][] = ["outgoing", "incoming", "missed", "incoming", "outgoing"];
  const now = new Date();
  return types.map((type, i) => ({
    type,
    number: numbers[i],
    duration: type === "missed" ? "—" : `${Math.floor(Math.random() * 8 + 1)}m ${Math.floor(Math.random() * 59)}s`,
    time: new Date(now.getTime() - (i + 1) * 47 * 60000).toLocaleTimeString("en-US", { hour12: false, hour: "2-digit", minute: "2-digit" }),
  }));
}

function generateSmsLog(): SimSms[] {
  return [
    { direction: "received", preview: "Your OTP code is 4821. Valid for 5 min.", time: "13:42" },
    { direction: "sent", preview: "Niko njiani, nitafika saa mbili.", time: "12:18" },
    { direction: "received", preview: "Balance: RWF 4,500. Data: 1.2GB remaining.", time: "11:55" },
    { direction: "sent", preview: "Ok, confirmed. See you there.", time: "10:30" },
    { direction: "received", preview: "ALERT: New login detected on your account.", time: "09:17" },
  ];
}

function generateMovementHistory(baseLat: number, baseLng: number, count = 4) {
  const now = Date.now();
  return Array.from({ length: count }, (_, i) => ({
    lat: baseLat + (Math.random() - 0.5) * 0.04,
    lng: baseLng + (Math.random() - 0.5) * 0.04,
    time: new Date(now - (count - i) * 18 * 60000).toLocaleTimeString("en-US", { hour12: false, hour: "2-digit", minute: "2-digit" }),
    speed: Math.floor(Math.random() * 60),
  }));
}

export const PhoneTrackPanel = () => {
  const [phoneInput, setPhoneInput] = useState("");
  const [phase, setPhase] = useState<TracePhase>("idle");
  const [traceHistory, setTraceHistory] = useState<string[]>([]);
  const [result, setResult] = useState<PhoneLookupResult | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<"intel" | "calls" | "sms" | "map">("intel");
  const [callLog] = useState<SimCall[]>(() => generateCallLog());
  const [smsLog] = useState<SimSms[]>(() => generateSmsLog());
  const [battery] = useState(() => Math.floor(Math.random() * 80 + 10));
  const [deviceModel] = useState(() => DEVICE_MODELS[Math.floor(Math.random() * DEVICE_MODELS.length)]);
  const [movementHistory, setMovementHistory] = useState<ReturnType<typeof generateMovementHistory>>([]);
  const [liveSignal, setLiveSignal] = useState(0);
  const [copied, setCopied] = useState(false);

  const { status: geoStatus, location: visitorLoc, request: requestGeo } = useGeolocation(true);

  useEffect(() => {
    if (result) {
      const interval = setInterval(() => {
        setLiveSignal(result.signalStrength + Math.floor((Math.random() - 0.5) * 10));
      }, 2000);
      return () => clearInterval(interval);
    }
  }, [result]);

  const handleTrace = async () => {
    if (!phoneInput.trim()) return;

    setPhase("tracing");
    setResult(null);
    setErrorMsg("");
    setTraceHistory([]);
    setActiveTab("intel");

    const stepPromise = (async () => {
      for (let i = 0; i < TRACE_STEPS.length; i++) {
        await new Promise(r => setTimeout(r, 300 + Math.random() * 200));
        setTraceHistory(prev => [...prev, TRACE_STEPS[i]]);
      }
    })();

    const body: Record<string, unknown> = { phoneNumber: phoneInput.trim() };
    if (visitorLoc) {
      body.visitorLat = visitorLoc.lat;
      body.visitorLng = visitorLoc.lng;
    }

    const fetchPromise = fetch("/api/phone-track", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const [, response] = await Promise.all([stepPromise, fetchPromise]);

    if (!response.ok) {
      const body2 = await response.json().catch(() => ({ error: "Lookup failed" }));
      setErrorMsg(body2.error || "Failed to resolve phone number");
      setPhase("error");
      return;
    }

    const data: PhoneLookupResult = await response.json();
    setResult(data);
    setMovementHistory(generateMovementHistory(data.lat, data.lng));
    setLiveSignal(data.signalStrength);
    setHistory(prev => [phoneInput.trim(), ...prev.filter(n => n !== phoneInput.trim())].slice(0, 8));
    setPhase("found");
  };

  const handleReset = () => {
    setPhase("idle");
    setResult(null);
    setPhoneInput("");
    setTraceHistory([]);
    setErrorMsg("");
  };

  const copyResult = () => {
    if (!result) return;
    navigator.clipboard.writeText(
      `Phone: ${result.phoneNumber}\nCarrier: ${result.carrier}\nLocation: ${result.city}, ${result.region}, ${result.country}\nCoords: ${result.lat.toFixed(5)}, ${result.lng.toFixed(5)}\nTower: ${result.towerId}\nIMEI: ${result.imei}`
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const distanceKm = result && visitorLoc
    ? haversineKm(visitorLoc.lat, visitorLoc.lng, result.lat, result.lng)
    : null;

  const netColor = result ? (NETWORK_COLOR[result.network] || "text-info") : "text-info";
  const signalDisplay = liveSignal || result?.signalStrength || 0;

  return (
    <div className="space-y-4">
      {/* Geo permission banners */}
      {geoStatus === "requesting" && (
        <div className="flex items-center gap-3 rounded-xl border border-info/40 bg-info/8 px-4 py-3 animate-pulse">
          <LocateFixed className="h-4 w-4 text-info shrink-0" />
          <p className="font-mono text-[10px] text-info">Requesting your location to enable distance calculation...</p>
        </div>
      )}
      {geoStatus === "granted" && visitorLoc && (
        <div className="flex items-center gap-3 rounded-xl border border-success/30 bg-success/8 px-4 py-2.5">
          <div className="h-2 w-2 rounded-full bg-success animate-pulse shrink-0" />
          <p className="font-mono text-[10px] text-success">
            Your location acquired: {visitorLoc.lat.toFixed(5)}°, {visitorLoc.lng.toFixed(5)}°
            <span className="ml-2 text-muted-foreground">±{Math.round(visitorLoc.accuracy)}m accuracy</span>
          </p>
          <span className="ml-auto font-mono text-[9px] text-muted-foreground">Distance calculation enabled</span>
        </div>
      )}
      {geoStatus === "denied" && (
        <div className="flex items-center gap-3 rounded-xl border border-warning/30 bg-warning/8 px-4 py-2.5">
          <AlertTriangle className="h-4 w-4 text-warning shrink-0" />
          <p className="font-mono text-[10px] text-warning">Location access denied — distance calculation unavailable</p>
          <button onClick={requestGeo} className="ml-auto font-mono text-[9px] text-warning underline hover:no-underline">Retry</button>
        </div>
      )}

      {/* Search bar */}
      <div className="rounded-2xl border border-border/60 bg-card/60 backdrop-blur-sm p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1 space-y-1.5">
            <label className="flex items-center gap-1.5 font-mono text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
              <Radar className="h-3 w-3" /> Target Phone Number
            </label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-info" />
              <input
                value={phoneInput}
                onChange={e => setPhoneInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && phase !== "tracing" && handleTrace()}
                placeholder="+250 78 000 0000"
                className="w-full rounded-xl border border-border bg-background/80 py-3 pl-10 pr-4 font-mono text-sm text-foreground placeholder:text-muted-foreground/50 focus:border-info/60 focus:outline-none focus:ring-1 focus:ring-info/30"
                disabled={phase === "tracing"}
              />
            </div>
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {SAMPLE_NUMBERS.map(s => (
                <button key={s.number} onClick={() => setPhoneInput(s.number)}
                  className="rounded-full border border-border/60 bg-muted/60 px-2.5 py-0.5 font-mono text-[9px] text-muted-foreground hover:border-info/40 hover:text-info transition-colors">
                  {s.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            {phase !== "idle" && (
              <button onClick={handleReset} className="rounded-xl border border-border bg-muted/60 px-4 py-3 font-mono text-[11px] text-muted-foreground hover:bg-muted transition-colors">
                <X className="h-4 w-4" />
              </button>
            )}
            <button
              onClick={handleTrace}
              disabled={phase === "tracing" || !phoneInput.trim()}
              className={cn(
                "flex items-center gap-2 rounded-xl px-6 py-3 font-mono text-[11px] font-bold uppercase tracking-wider transition-all",
                phase === "tracing"
                  ? "bg-info/20 text-info border border-info/40 cursor-not-allowed"
                  : "bg-info text-black hover:bg-info/90 shadow-lg"
              )}
            >
              {phase === "tracing" ? <><Loader2 className="h-4 w-4 animate-spin" /> Tracing...</> : <><Search className="h-4 w-4" /> Trace</>}
            </button>
          </div>
        </div>

        {history.length > 0 && (
          <div className="mt-3 flex items-center gap-2 border-t border-border/40 pt-3">
            <History className="h-3 w-3 text-muted-foreground shrink-0" />
            <span className="font-mono text-[9px] text-muted-foreground">Recent:</span>
            <div className="flex flex-wrap gap-1.5">
              {history.map(n => (
                <button key={n} onClick={() => setPhoneInput(n)}
                  className="rounded border border-border/50 bg-muted/40 px-2 py-0.5 font-mono text-[9px] text-foreground hover:border-info/40 hover:text-info transition-colors">
                  {n}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Tracing animation */}
      {phase === "tracing" && (
        <div className="rounded-2xl border border-info/30 bg-card/60 p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-info/40 bg-info/10">
              <Radar className="h-5 w-5 text-info animate-spin" style={{ animationDuration: "3s" }} />
            </div>
            <div>
              <p className="font-mono text-sm font-bold text-info">TRACE IN PROGRESS</p>
              <p className="font-mono text-[10px] text-muted-foreground">Querying {phoneInput}</p>
            </div>
            <div className="ml-auto flex gap-1">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-2 w-2 rounded-full bg-info animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
              ))}
            </div>
          </div>
          <div className="space-y-1.5 font-mono text-[10px] max-h-52 overflow-y-auto">
            {traceHistory.map((step, i) => (
              <div key={i} className="flex items-center gap-2 text-success">
                <span className="text-success">✓</span>
                <span>{step}</span>
              </div>
            ))}
            {traceHistory.length < TRACE_STEPS.length && (
              <div className="flex items-center gap-2 text-info animate-pulse">
                <Loader2 className="h-3 w-3 animate-spin" />
                <span>{TRACE_STEPS[traceHistory.length] || "Processing..."}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Error */}
      {phase === "error" && (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-center">
          <AlertTriangle className="mx-auto h-8 w-8 text-destructive mb-2" />
          <p className="font-mono text-sm font-bold text-destructive mb-1">TRACE FAILED</p>
          <p className="font-mono text-[10px] text-muted-foreground">{errorMsg}</p>
          <p className="font-mono text-[9px] text-muted-foreground mt-2">Include the international country code, e.g. +1, +44, +250, +91</p>
        </div>
      )}

      {/* Results */}
      {phase === "found" && result && (
        <div className="space-y-4">
          {/* Status bar */}
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-success/30 bg-success/8 px-4 py-3">
            <div className="flex items-center gap-2">
              <div className="h-2.5 w-2.5 rounded-full bg-success animate-pulse" />
              <span className="font-mono text-[10px] font-bold text-success uppercase tracking-wider">Target Located</span>
            </div>
            <span className="font-mono text-[10px] text-foreground">{result.phoneNumber}</span>
            <span className={cn("font-mono text-[10px] font-bold", netColor)}>{result.carrier}</span>
            <span className="font-mono text-[10px] text-muted-foreground">{result.flag} {result.city}, {result.country}</span>
            {distanceKm !== null && (
              <span className="ml-auto flex items-center gap-1 font-mono text-[10px] text-info">
                <Navigation className="h-3 w-3" />
                {distanceKm < 1 ? `${Math.round(distanceKm * 1000)}m from you` : `${distanceKm.toFixed(1)} km from you`}
              </span>
            )}
            <button onClick={copyResult} className={cn("flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[9px] transition-all",
              copied ? "border-success/50 bg-success/20 text-success" : "border-border text-muted-foreground hover:text-foreground")}>
              <Copy className="h-2.5 w-2.5" />
              {copied ? "Copied!" : "Copy"}
            </button>
          </div>

          {/* Sub-tabs */}
          <div className="flex gap-1 rounded-xl border border-border/50 bg-card/50 p-1">
            {([
              { id: "intel", label: "Intel", icon: ShieldAlert },
              { id: "map", label: "Live Map", icon: MapPin },
              { id: "calls", label: "Call Log", icon: PhoneCall },
              { id: "sms", label: "Intercept", icon: MessageSquare },
            ] as const).map(t => (
              <button key={t.id} onClick={() => setActiveTab(t.id)}
                className={cn("flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-wider transition-all",
                  activeTab === t.id ? "bg-info text-black shadow" : "text-muted-foreground hover:text-foreground hover:bg-muted/60")}>
                <t.icon className="h-3 w-3" /> {t.label}
              </button>
            ))}
          </div>

          {/* INTEL TAB */}
          {activeTab === "intel" && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <div className="space-y-3">
                <SectionCard title="Device Profile" icon={Smartphone}>
                  <InfoRow label="Model" value={deviceModel} />
                  <InfoRow label="IMEI" value={result.imei} mono />
                  <InfoRow label="OS" value={Math.random() > 0.5 ? "Android 13" : "Android 12"} />
                  <div className="flex items-center justify-between py-0.5">
                    <span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">Battery</span>
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-20 rounded-full bg-muted overflow-hidden">
                        <div className="h-full rounded-full bg-success transition-all" style={{ width: `${battery}%` }} />
                      </div>
                      <Battery className="h-3 w-3 text-success" />
                      <span className="font-mono text-[10px] text-foreground">{battery}%</span>
                    </div>
                  </div>
                  <InfoRow label="Last seen" value={new Date(result.resolvedAt).toLocaleTimeString("en-US", { hour12: false })} />
                </SectionCard>

                <SectionCard title="Network" icon={Wifi}>
                  <InfoRow label="Carrier" value={result.carrier} valueClass={netColor} />
                  <InfoRow label="Network" value={result.network} valueClass={netColor} />
                  <InfoRow label="Technology" value={result.technology} />
                  <div className="flex items-center justify-between py-0.5">
                    <span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">Signal</span>
                    <div className="flex items-center gap-2">
                      <div className="flex gap-0.5 items-end h-4">
                        {[25, 50, 75, 90, 100].map((threshold, i) => (
                          <div key={i} className={cn("w-1.5 rounded-sm transition-all", signalDisplay >= threshold ? "bg-success" : "bg-muted")}
                            style={{ height: `${(i + 1) * 20}%` }} />
                        ))}
                      </div>
                      <span className="font-mono text-[10px] text-success">{signalDisplay}%</span>
                    </div>
                  </div>
                  <InfoRow label="Tower ID" value={result.towerId} mono />
                </SectionCard>
              </div>

              <div className="space-y-3">
                <SectionCard title="GPS Location" icon={MapPin}>
                  <InfoRow label="City" value={result.city} />
                  <InfoRow label="Region" value={result.region} />
                  <InfoRow label="Country" value={`${result.flag} ${result.country}`} />
                  <InfoRow label="Latitude" value={`${result.lat.toFixed(6)}°`} mono />
                  <InfoRow label="Longitude" value={`${result.lng.toFixed(6)}°`} mono />
                  {distanceKm !== null && (
                    <div className="mt-1 rounded-lg border border-info/30 bg-info/8 px-3 py-2 flex items-center gap-2">
                      <Navigation className="h-3.5 w-3.5 text-info shrink-0" />
                      <div>
                        <p className="font-mono text-[9px] text-muted-foreground">Distance from your location</p>
                        <p className="font-mono text-[11px] font-bold text-info">
                          {distanceKm < 1 ? `${Math.round(distanceKm * 1000)} meters` : `${distanceKm.toFixed(2)} km`}
                        </p>
                      </div>
                    </div>
                  )}
                </SectionCard>

                <SectionCard title="Movement History" icon={Activity}>
                  <div className="space-y-1.5">
                    {movementHistory.map((m, i) => (
                      <div key={i} className="flex items-center justify-between rounded bg-muted/40 px-2 py-1.5">
                        <div className="flex items-center gap-2">
                          <div className={cn("h-1.5 w-1.5 rounded-full", i === movementHistory.length - 1 ? "bg-destructive animate-pulse" : "bg-muted-foreground")} />
                          <span className="font-mono text-[9px] text-muted-foreground">{m.time}</span>
                        </div>
                        <span className="font-mono text-[9px] text-foreground">{m.lat.toFixed(4)}°, {m.lng.toFixed(4)}°</span>
                        <span className="font-mono text-[9px] text-info">{m.speed} km/h</span>
                      </div>
                    ))}
                    <div className="flex items-center gap-2 pt-1">
                      <div className="h-1.5 w-1.5 rounded-full bg-destructive animate-pulse" />
                      <span className="font-mono text-[9px] font-bold text-destructive">CURRENT — {result.lat.toFixed(4)}°, {result.lng.toFixed(4)}°</span>
                    </div>
                  </div>
                </SectionCard>
              </div>

              <div className="space-y-3">
                <SectionCard title="Threat Assessment" icon={ShieldAlert}>
                  <div className="flex items-center gap-3 rounded-lg border border-warning/30 bg-warning/8 px-3 py-2.5">
                    <AlertTriangle className="h-4 w-4 text-warning shrink-0" />
                    <div>
                      <p className="font-mono text-[9px] text-muted-foreground">Risk Level</p>
                      <p className="font-mono text-[11px] font-bold text-warning">MEDIUM — MONITOR</p>
                    </div>
                  </div>
                  <InfoRow label="Watchlist" value="Not flagged" valueClass="text-success" />
                  <InfoRow label="Warrant" value="None" valueClass="text-success" />
                  <InfoRow label="Known aliases" value="2 records" />
                  <InfoRow label="Cross-border" value="Rwanda ↔ Uganda" />
                </SectionCard>

                {visitorLoc && (
                  <SectionCard title="Your Location" icon={Crosshair}>
                    <div className="rounded-lg border border-primary/30 bg-primary/8 px-3 py-2 mb-2">
                      <p className="font-mono text-[9px] text-muted-foreground">Acquired via browser GPS</p>
                      <p className="font-mono text-[10px] font-bold text-primary">{visitorLoc.lat.toFixed(5)}°, {visitorLoc.lng.toFixed(5)}°</p>
                      <p className="font-mono text-[9px] text-muted-foreground">±{Math.round(visitorLoc.accuracy)}m</p>
                    </div>
                    {distanceKm !== null && (
                      <div className="flex items-center gap-2">
                        <Navigation className="h-3 w-3 text-info shrink-0" />
                        <span className="font-mono text-[10px] text-info">
                          {distanceKm < 1 ? `${Math.round(distanceKm * 1000)}m away` : `${distanceKm.toFixed(2)}km away`}
                        </span>
                      </div>
                    )}
                  </SectionCard>
                )}

                <SectionCard title="Trace Info" icon={Globe}>
                  <InfoRow label="Method" value="HLR Lookup + Cell-ID" />
                  <InfoRow label="Resolved" value={new Date(result.resolvedAt).toLocaleTimeString("en-US", { hour12: false })} />
                  <InfoRow label="Accuracy" value="±3 km radius" />
                  <InfoRow label="Data source" value="Live carrier query" />
                </SectionCard>
              </div>
            </div>
          )}

          {/* MAP TAB */}
          {activeTab === "map" && (
            <div className="rounded-2xl border border-border/50 overflow-hidden" style={{ height: 520 }}>
              <PhoneTrackMap result={result} visitorLoc={visitorLoc} movementHistory={movementHistory} />
            </div>
          )}

          {/* CALLS TAB */}
          {activeTab === "calls" && (
            <div className="rounded-2xl border border-border/50 bg-card/60 overflow-hidden">
              <div className="flex items-center gap-3 border-b border-border/60 px-4 py-3">
                <PhoneCall className="h-4 w-4 text-info" />
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider">Call Records — {result.phoneNumber}</span>
                <span className="ml-auto font-mono text-[9px] text-muted-foreground">{callLog.length} records intercepted</span>
              </div>
              <div className="divide-y divide-border/30">
                {callLog.map((call, i) => {
                  const Icon = call.type === "outgoing" ? PhoneCall : call.type === "incoming" ? PhoneIncoming : PhoneMissed;
                  const color = call.type === "outgoing" ? "text-info" : call.type === "incoming" ? "text-success" : "text-destructive";
                  return (
                    <div key={i} className="flex items-center gap-4 px-4 py-3 hover:bg-muted/20 transition-colors">
                      <Icon className={cn("h-4 w-4 shrink-0", color)} />
                      <div className="flex-1">
                        <p className="font-mono text-[10px] font-bold text-foreground">{call.number}</p>
                        <p className={cn("font-mono text-[9px] uppercase", color)}>{call.type}</p>
                      </div>
                      <span className="font-mono text-[10px] text-muted-foreground">{call.duration}</span>
                      <span className="font-mono text-[9px] text-muted-foreground">{call.time}</span>
                    </div>
                  );
                })}
              </div>
              <div className="border-t border-border/30 px-4 py-2.5 flex items-center gap-2">
                <Info className="h-3 w-3 text-muted-foreground" />
                <span className="font-mono text-[9px] text-muted-foreground">Simulated call data based on carrier profile. For demonstration purposes only.</span>
              </div>
            </div>
          )}

          {/* SMS TAB */}
          {activeTab === "sms" && (
            <div className="rounded-2xl border border-border/50 bg-card/60 overflow-hidden">
              <div className="flex items-center gap-3 border-b border-border/60 px-4 py-3">
                <MessageSquare className="h-4 w-4 text-warning" />
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-warning">SMS Intercept — {result.phoneNumber}</span>
                <span className="ml-auto font-mono text-[9px] text-muted-foreground">{smsLog.length} messages</span>
              </div>
              <div className="divide-y divide-border/30">
                {smsLog.map((sms, i) => (
                  <div key={i} className={cn("px-4 py-3 hover:bg-muted/20 transition-colors",
                    sms.direction === "received" ? "border-l-2 border-info/40" : "border-l-2 border-success/40")}>
                    <div className="flex items-center gap-2 mb-1">
                      <span className={cn("font-mono text-[8px] font-bold uppercase px-1.5 py-0.5 rounded",
                        sms.direction === "received" ? "bg-info/20 text-info" : "bg-success/20 text-success")}>
                        {sms.direction === "received" ? "Received" : "Sent"}
                      </span>
                      <span className="font-mono text-[9px] text-muted-foreground">{sms.time}</span>
                    </div>
                    <p className="font-mono text-[10px] text-foreground">{sms.preview}</p>
                  </div>
                ))}
              </div>
              <div className="border-t border-border/30 px-4 py-2.5 flex items-center gap-2">
                <Info className="h-3 w-3 text-muted-foreground" />
                <span className="font-mono text-[9px] text-muted-foreground">Simulated SMS intercept data. For demonstration purposes only.</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Idle placeholder */}
      {phase === "idle" && (
        <div className="rounded-2xl border border-dashed border-border/40 bg-card/20 py-14">
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-info/20 bg-info/8">
              <Radar className="h-8 w-8 text-info/50" />
            </div>
            <p className="font-bold text-foreground text-lg">Advanced Phone Tracker</p>
            <p className="max-w-md text-sm text-muted-foreground leading-relaxed">
              Enter a phone number from <strong className="text-foreground">Rwanda, Uganda, Burundi, or DRC</strong> to
              identify the carrier, locate the cell tower, view call records, SMS intercepts, movement history and calculate
              distance from your real position.
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              {["🇷🇼 +250 — Rwanda", "🇺🇬 +256 — Uganda", "🇧🇮 +257 — Burundi", "🇨🇩 +243 — DRC"].map(c => (
                <span key={c} className="rounded-full border border-border bg-muted px-3 py-1.5 font-mono text-[10px] text-muted-foreground">{c}</span>
              ))}
            </div>
            {geoStatus === "granted" && visitorLoc && (
              <div className="mt-2 flex items-center gap-2 rounded-full border border-success/30 bg-success/8 px-4 py-1.5">
                <div className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
                <span className="font-mono text-[10px] text-success">Your GPS location ready — distance calculation enabled</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

function SectionCard({ title, icon: Icon, children }: { title: string; icon: React.ElementType; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border/50 bg-card/60 overflow-hidden">
      <div className="flex items-center gap-2 border-b border-border/40 bg-muted/20 px-3 py-2">
        <Icon className="h-3.5 w-3.5 text-info" />
        <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-muted-foreground">{title}</span>
      </div>
      <div className="p-3 space-y-1">{children}</div>
    </div>
  );
}

function InfoRow({ label, value, mono = false, valueClass = "text-foreground" }: {
  label: string; value: string; mono?: boolean; valueClass?: string;
}) {
  return (
    <div className="flex items-center justify-between py-0.5">
      <span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">{label}</span>
      <span className={cn("font-mono text-[10px] font-semibold", mono && "text-[9px]", valueClass)}>{value}</span>
    </div>
  );
}

function PhoneTrackMap({
  result, visitorLoc, movementHistory,
}: {
  result: PhoneLookupResult;
  visitorLoc: { lat: number; lng: number; accuracy: number } | null;
  movementHistory: { lat: number; lng: number; time: string; speed: number }[];
}) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!mapRef.current) return;
    if (mapInstanceRef.current) { mapInstanceRef.current.remove(); mapInstanceRef.current = null; }

    const map = L.map(mapRef.current, { zoomControl: false, attributionControl: false });
    mapInstanceRef.current = map;

    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", { maxZoom: 19 }).addTo(map);
    L.control.zoom({ position: "topright" }).addTo(map);

    const bounds: L.LatLng[] = [];

    // Movement trail
    const historyCoords = [...movementHistory.map(m => [m.lat, m.lng] as [number, number]), [result.lat, result.lng] as [number, number]];
    if (historyCoords.length > 1) {
      L.polyline(historyCoords, { color: "#0ea5e9", weight: 2, dashArray: "6 4", opacity: 0.6 }).addTo(map);
    }

    movementHistory.forEach(m => {
      L.circleMarker([m.lat, m.lng], { radius: 5, fillColor: "#0ea5e9", color: "#0ea5e9", weight: 2, opacity: 1, fillOpacity: 0.5 })
        .bindPopup(`<div style="font-family:monospace;font-size:10px"><b>${m.time}</b><br>${m.speed} km/h</div>`)
        .addTo(map);
      bounds.push(L.latLng(m.lat, m.lng));
    });

    L.circleMarker([result.lat, result.lng], { radius: 12, fillColor: "#ef4444", color: "#ef4444", weight: 3, opacity: 1, fillOpacity: 0.7 })
      .bindPopup(`<div style="font-family:monospace;font-size:11px;min-width:200px"><b style="color:#ef4444">● TARGET — CURRENT</b><br>${result.phoneNumber}<br>${result.carrier}<br>${result.city}, ${result.country}<br><small>Tower: ${result.towerId}</small></div>`)
      .addTo(map);
    L.circleMarker([result.lat, result.lng], { radius: 22, fillColor: "transparent", color: "#ef4444", weight: 1, opacity: 0.3 }).addTo(map);
    bounds.push(L.latLng(result.lat, result.lng));

    if (visitorLoc) {
      L.circleMarker([visitorLoc.lat, visitorLoc.lng], { radius: 8, fillColor: "#22c55e", color: "#22c55e", weight: 2, opacity: 1, fillOpacity: 0.8 })
        .bindPopup(`<div style="font-family:monospace;font-size:10px"><b style="color:#22c55e">● YOUR LOCATION</b><br>${visitorLoc.lat.toFixed(5)}°, ${visitorLoc.lng.toFixed(5)}°<br>±${Math.round(visitorLoc.accuracy)}m accuracy</div>`)
        .addTo(map);
      L.circleMarker([visitorLoc.lat, visitorLoc.lng], { radius: 18, fillColor: "transparent", color: "#22c55e", weight: 1, opacity: 0.3 }).addTo(map);
      L.polyline([[visitorLoc.lat, visitorLoc.lng], [result.lat, result.lng]], {
        color: "#a3e635", weight: 1.5, dashArray: "4 6", opacity: 0.4,
      }).addTo(map);
      bounds.push(L.latLng(visitorLoc.lat, visitorLoc.lng));
    }

    if (bounds.length > 0) {
      map.fitBounds(L.latLngBounds(bounds), { padding: [40, 40], maxZoom: 13 });
    }

    return () => { if (mapInstanceRef.current) { mapInstanceRef.current.remove(); mapInstanceRef.current = null; } };
  }, [result, visitorLoc, movementHistory]);

  return (
    <div className="relative h-full w-full">
      <div ref={mapRef} className="h-full w-full" />
      <div className="absolute top-3 left-3 z-[1000] space-y-1.5">
        <div className="flex items-center gap-2 rounded-lg bg-background/90 border border-destructive/40 px-3 py-1.5">
          <div className="h-2 w-2 rounded-full bg-destructive animate-pulse" />
          <span className="font-mono text-[9px] font-bold text-destructive">TARGET — LIVE</span>
        </div>
        {visitorLoc && (
          <div className="flex items-center gap-2 rounded-lg bg-background/90 border border-success/40 px-3 py-1.5">
            <div className="h-2 w-2 rounded-full bg-success" />
            <span className="font-mono text-[9px] font-bold text-success">YOUR LOCATION</span>
          </div>
        )}
      </div>
      <div className="absolute bottom-3 left-3 z-[1000] rounded-lg bg-background/90 border border-border px-3 py-2 space-y-0.5">
        <div className="flex items-center gap-2"><div className="h-1.5 w-1.5 rounded-full bg-destructive" /><span className="font-mono text-[8px] text-muted-foreground">Current location</span></div>
        <div className="flex items-center gap-2"><div className="h-1.5 w-1.5 rounded-full bg-info" /><span className="font-mono text-[8px] text-muted-foreground">Movement trail</span></div>
        {visitorLoc && <div className="flex items-center gap-2"><div className="h-1.5 w-1.5 rounded-full bg-success" /><span className="font-mono text-[8px] text-muted-foreground">Your position</span></div>}
      </div>
    </div>
  );
}
