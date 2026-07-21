import { useState, useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  Smartphone, Search, MapPin, AlertTriangle,
  Phone, X, Loader2, Globe, Wifi,
  Navigation, Crosshair, ShieldAlert, Copy, History, Radar,
  LocateFixed, Info
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useGeolocation } from "@/hooks/useGeolocation";

type TracePhase = "idle" | "tracing" | "found" | "error";

interface PhoneLookupResult {
  phoneNumber: string;
  nationalFormat: string;
  e164: string;
  countryCode: string;
  countryName: string;
  flag: string;
  carrier: string;
  network: string;
  technology: string;
  numberType: string;
  isMobile: boolean;
  city: string;
  region: string;
  country: string;
  countryIso: string;
  lat: number;
  lng: number;
  timezones: string[];
  localNumber: string;
  resolvedAt: string;
  locationSource: string;
  carrierSource: string;
}

const TRACE_STEPS = [
  "Querying carrier HLR gateway...",
  "Identifying network operator...",
  "Resolving geographic country...",
  "Looking up carrier prefix table...",
  "Resolving phone number validity...",
  "Generating location estimate...",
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

export const PhoneTrackPanel = () => {
  const [phoneInput, setPhoneInput] = useState("");
  const [phase, setPhase] = useState<TracePhase>("idle");
  const [traceHistory, setTraceHistory] = useState<string[]>([]);
  const [result, setResult] = useState<PhoneLookupResult | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<"intel" | "map">("intel");
  const [copied, setCopied] = useState(false);

  const { status: geoStatus, location: visitorLoc, request: requestGeo } = useGeolocation(true);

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
      `Phone: ${result.phoneNumber}\nCarrier: ${result.carrier}\nCountry: ${result.flag} ${result.country}\nLocation estimate: ${result.city}, ${result.region}\nCoords: ${result.lat.toFixed(5)}°, ${result.lng.toFixed(5)}° (country-level estimate)\nResolved: ${result.resolvedAt}`
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const distanceKm = result && visitorLoc
    ? haversineKm(visitorLoc.lat, visitorLoc.lng, result.lat, result.lng)
    : null;

  const netColor = result ? (NETWORK_COLOR[result.network] || "text-info") : "text-info";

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
              <span className="font-mono text-[10px] font-bold text-success uppercase tracking-wider">Number Resolved</span>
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
              { id: "map", label: "Map", icon: MapPin },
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
                <SectionCard title="Carrier & Network" icon={Wifi}>
                  <InfoRow label="Carrier" value={result.carrier} valueClass={netColor} />
                  <InfoRow label="Network" value={result.network} valueClass={netColor} />
                  <InfoRow label="Technology" value={result.technology} valueClass="text-success" />
                  <InfoRow label="Line Type" value={result.isMobile ? "Mobile" : result.numberType.replace(/-/g, " ")} />
                  <InfoRow label="Source" value={result.carrierSource} valueClass="text-muted-foreground" />
                </SectionCard>

                <SectionCard title="Phone Number" icon={Phone}>
                  <InfoRow label="International" value={result.phoneNumber} mono />
                  <InfoRow label="National" value={result.nationalFormat} mono />
                  <InfoRow label="E.164" value={result.e164} mono />
                  <InfoRow label="Country Code" value={`+${result.countryCode}`} mono />
                  <InfoRow label="Country" value={`${result.flag} ${result.countryName}`} />
                  <InfoRow label="Resolved" value={new Date(result.resolvedAt).toLocaleTimeString("en-US", { hour12: false })} />
                </SectionCard>
              </div>

              <div className="space-y-3">
                <SectionCard title="Location" icon={MapPin}>
                  <div className="mb-2 rounded-lg border border-info/30 bg-info/8 px-3 py-2 flex items-start gap-2">
                    <Info className="h-3 w-3 text-info shrink-0 mt-0.5" />
                    <p className="font-mono text-[9px] text-info leading-relaxed">
                      {result.locationSource}
                    </p>
                  </div>
                  <InfoRow label="City / Capital" value={result.city} valueClass="text-foreground" />
                  <InfoRow label="Country" value={`${result.flag} ${result.country}`} />
                  <InfoRow label="ISO Code" value={result.countryIso} mono />
                  <InfoRow label="Latitude" value={`${result.lat.toFixed(4)}°`} mono />
                  <InfoRow label="Longitude" value={`${result.lng.toFixed(4)}°`} mono />
                  {result.timezones.length > 0 && (
                    <InfoRow label="Timezone" value={result.timezones[0]} />
                  )}
                  {distanceKm !== null && (
                    <div className="mt-1 rounded-lg border border-success/30 bg-success/8 px-3 py-2 flex items-center gap-2">
                      <Navigation className="h-3.5 w-3.5 text-success shrink-0" />
                      <div>
                        <p className="font-mono text-[9px] text-muted-foreground">Distance from your location</p>
                        <p className="font-mono text-[11px] font-bold text-success">
                          {distanceKm < 1 ? `${Math.round(distanceKm * 1000)} meters` : `${distanceKm.toFixed(2)} km`}
                        </p>
                      </div>
                    </div>
                  )}
                </SectionCard>
              </div>

              <div className="space-y-3">
                {visitorLoc && (
                  <SectionCard title="Your Location" icon={Crosshair}>
                    <div className="rounded-lg border border-primary/30 bg-primary/8 px-3 py-2 mb-2">
                      <p className="font-mono text-[9px] text-muted-foreground">
                        {(visitorLoc as any).source === "ip" ? "IP geolocation (approx.)" : "Browser GPS"}
                      </p>
                      <p className="font-mono text-[10px] font-bold text-primary">{visitorLoc.lat.toFixed(5)}°, {visitorLoc.lng.toFixed(5)}°</p>
                      <p className="font-mono text-[9px] text-muted-foreground">±{Math.round(visitorLoc.accuracy)}m</p>
                    </div>
                    {distanceKm !== null && (
                      <div className="flex items-center gap-2">
                        <Navigation className="h-3 w-3 text-success shrink-0" />
                        <span className="font-mono text-[10px] text-success">
                          {distanceKm < 1 ? `${Math.round(distanceKm * 1000)}m away` : `${distanceKm.toFixed(2)}km away`}
                        </span>
                      </div>
                    )}
                  </SectionCard>
                )}

                <SectionCard title="Data Sources" icon={Globe}>
                  <InfoRow label="Number parsing" value="Google libphonenumber" valueClass="text-success" />
                  <InfoRow label="Carrier lookup" value="ITU national prefix DB" valueClass="text-success" />
                  <InfoRow label="Network tech" value="GSMA carrier records" valueClass="text-success" />
                  <InfoRow label="Location" value="Country capital (ITU)" valueClass="text-warning" />
                  <InfoRow label="Cell tower" value="Not available" valueClass="text-muted-foreground" />
                  <InfoRow label="Call records" value="Not available" valueClass="text-muted-foreground" />
                </SectionCard>
              </div>
            </div>
          )}

          {/* MAP TAB */}
          {activeTab === "map" && (
            <div className="space-y-2">
              <div className="rounded-2xl border border-border/50 overflow-hidden" style={{ height: 560 }}>
                <PhoneTrackMap result={result} visitorLoc={visitorLoc} />
              </div>
              {/* Map legend below map */}
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-border/40 bg-card/40 px-3 py-2 space-y-1.5">
                  <p className="font-mono text-[8px] uppercase tracking-widest text-muted-foreground mb-1">Map Layers</p>
                  <div className="flex items-center gap-2">
                    <div className="h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-red-500/40" />
                    <span className="font-mono text-[9px] text-foreground">Registered number location</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-2.5 w-2.5 rounded-full border-2 border-red-400/60 bg-transparent" />
                    <span className="font-mono text-[9px] text-muted-foreground">150 km accuracy radius</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-2.5 w-2.5 rounded-full border-2 border-blue-400/60 bg-blue-400/10" />
                    <span className="font-mono text-[9px] text-muted-foreground">Carrier coverage zone</span>
                  </div>
                  {visitorLoc && (
                    <div className="flex items-center gap-2">
                      <div className="h-2.5 w-2.5 rounded-full bg-green-500 ring-2 ring-green-500/40" />
                      <span className="font-mono text-[9px] text-foreground">Your location</span>
                    </div>
                  )}
                </div>
                <div className="rounded-xl border border-border/40 bg-card/40 px-3 py-2 space-y-1">
                  <p className="font-mono text-[8px] uppercase tracking-widest text-muted-foreground mb-1">Accuracy</p>
                  <p className="font-mono text-[9px] text-warning leading-relaxed">
                    Pin = country capital/major city.<br />
                    Radius = realistic uncertainty zone.<br />
                    Real-time position requires carrier access.
                  </p>
                  <div className="mt-1 flex items-center gap-1.5">
                    <div className="h-1.5 w-1.5 rounded-full bg-success" />
                    <span className="font-mono text-[8px] text-muted-foreground">{result.carrier} · {result.technology}</span>
                  </div>
                </div>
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
            <p className="font-bold text-foreground text-lg">Phone Number Tracker</p>
            <p className="max-w-md text-sm text-muted-foreground leading-relaxed">
              Enter any phone number with its international country code to identify the carrier,
              network type, and get a country-level location estimate.
            </p>
            <div className="mt-1 max-w-sm rounded-xl border border-border/50 bg-muted/30 px-4 py-3 text-left">
              <p className="font-mono text-[9px] text-muted-foreground uppercase tracking-wider mb-2">What this provides</p>
              <div className="space-y-1">
                <p className="font-mono text-[10px] text-success">✓ Carrier identification</p>
                <p className="font-mono text-[10px] text-success">✓ Network type (mobile, fixed, VoIP)</p>
                <p className="font-mono text-[10px] text-success">✓ Country of registration</p>
                <p className="font-mono text-[10px] text-warning">~ Country-level location estimate</p>
                <p className="font-mono text-[10px] text-muted-foreground">✗ Real-time cell tower position</p>
                <p className="font-mono text-[10px] text-muted-foreground">✗ Call records or SMS content</p>
              </div>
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

// Approximate carrier coverage radius by country ISO code (km)
const COUNTRY_COVERAGE_KM: Record<string, number> = {
  RW: 170,  BY: 280, BI: 160, UG: 520, KE: 900, TZ: 1200, CD: 1800,
  NG: 1050, GH: 480, ZA: 1800, ET: 1200, EG: 1600, MA: 700, SN: 480,
  TN: 500,  DZ: 2400, LY: 1700, MZ: 1200, ZM: 1100, ZW: 750,
  GB: 560,  DE: 480, FR: 580, ES: 600, IT: 620, NL: 200, BE: 180,
  SE: 900,  NO: 1200, PL: 600, UA: 1100, TR: 1000,
  US: 3000, CA: 3500, MX: 1400, BR: 4000, AR: 2500, CL: 1500,
  AU: 3500, NZ: 900,
  IN: 2500, CN: 5000, JP: 700, KR: 350, PK: 1500, BD: 450,
  SA: 1800, AE: 350, IQ: 900, IR: 1800, SY: 650,
  DEFAULT: 600,
};

function getCoverageRadius(iso: string): number {
  return (COUNTRY_COVERAGE_KM[iso.toUpperCase()] ?? COUNTRY_COVERAGE_KM.DEFAULT) * 1000;
}

function makePhoneIcon(): L.DivIcon {
  return L.divIcon({
    className: "",
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    html: `
      <div style="position:relative;width:36px;height:36px;display:flex;align-items:center;justify-content:center">
        <div style="position:absolute;width:36px;height:36px;border-radius:50%;background:rgba(239,68,68,0.18);animation:ping 1.6s cubic-bezier(0,0,0.2,1) infinite"></div>
        <div style="position:absolute;width:22px;height:22px;border-radius:50%;background:rgba(239,68,68,0.28);"></div>
        <div style="position:relative;width:14px;height:14px;border-radius:50%;background:#ef4444;box-shadow:0 0 0 3px rgba(239,68,68,0.5),0 2px 8px rgba(0,0,0,0.5)"></div>
      </div>
      <style>@keyframes ping{75%,100%{transform:scale(1.8);opacity:0}}</style>
    `,
  });
}

function makeUserIcon(): L.DivIcon {
  return L.divIcon({
    className: "",
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    html: `
      <div style="position:relative;width:28px;height:28px;display:flex;align-items:center;justify-content:center">
        <div style="position:absolute;width:28px;height:28px;border-radius:50%;background:rgba(34,197,94,0.18)"></div>
        <div style="position:relative;width:12px;height:12px;border-radius:50%;background:#22c55e;box-shadow:0 0 0 3px rgba(34,197,94,0.4),0 2px 6px rgba(0,0,0,0.4)"></div>
      </div>
    `,
  });
}

const TILES = {
  dark: {
    url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
    label: "Dark",
  },
  satellite: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    label: "Satellite",
  },
  streets: {
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    label: "Streets",
  },
};

type TileKey = keyof typeof TILES;

function PhoneTrackMap({
  result, visitorLoc,
}: {
  result: PhoneLookupResult;
  visitorLoc: { lat: number; lng: number; accuracy: number } | null;
}) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const [tileKey, setTileKey] = useState<TileKey>("dark");
  const [coords, setCoords] = useState<string>("");

  // Build / rebuild map on result change
  useEffect(() => {
    if (!mapRef.current) return;
    if (mapInstanceRef.current) { mapInstanceRef.current.remove(); mapInstanceRef.current = null; }

    const map = L.map(mapRef.current, {
      zoomControl: false,
      attributionControl: true,
      minZoom: 2,
      maxZoom: 18,
    });
    mapInstanceRef.current = map;

    // Default tile
    tileLayerRef.current = L.tileLayer(TILES.dark.url, { maxZoom: 18 }).addTo(map);

    // Controls
    L.control.zoom({ position: "bottomright" }).addTo(map);
    L.control.scale({ position: "bottomleft", imperial: false }).addTo(map);

    // Live coord display
    map.on("mousemove", (e) => {
      setCoords(`${e.latlng.lat.toFixed(5)}°, ${e.latlng.lng.toFixed(5)}°`);
    });
    map.on("mouseout", () => setCoords(""));

    const phoneLatLng = L.latLng(result.lat, result.lng);
    const coverageRadius = getCoverageRadius(result.countryIso);
    const accuracyRadius = 150_000; // 150 km — honest capital city uncertainty

    // ── Coverage zone (outermost, semi-transparent blue) ──────────────────
    L.circle(phoneLatLng, {
      radius: coverageRadius,
      color: "#3b82f6",
      weight: 1.5,
      opacity: 0.5,
      fillColor: "#3b82f6",
      fillOpacity: 0.04,
      dashArray: "6 4",
    })
      .bindPopup(
        `<div style="font-family:monospace;font-size:10px;color:#93c5fd;min-width:180px">
          <b style="color:#60a5fa">▣ CARRIER COVERAGE ZONE</b><br>
          ${result.carrier}<br>
          ${result.technology}<br>
          <span style="color:#6b7280">Approx. national coverage area</span>
        </div>`
      )
      .addTo(map);

    // ── Accuracy radius (150 km uncertainty for capital estimate) ─────────
    L.circle(phoneLatLng, {
      radius: accuracyRadius,
      color: "#ef4444",
      weight: 1.5,
      opacity: 0.6,
      fillColor: "#ef4444",
      fillOpacity: 0.06,
      dashArray: "4 4",
    })
      .bindPopup(
        `<div style="font-family:monospace;font-size:10px;min-width:180px">
          <b style="color:#f87171">◎ ACCURACY RADIUS — 150 km</b><br>
          <span style="color:#6b7280">Number could be anywhere within this zone.<br>
          Exact position unknown without carrier access.</span>
        </div>`
      )
      .addTo(map);

    // ── Phone marker ──────────────────────────────────────────────────────
    L.marker(phoneLatLng, { icon: makePhoneIcon(), zIndexOffset: 1000 })
      .bindPopup(
        `<div style="font-family:monospace;font-size:10px;background:#111;color:#e5e7eb;padding:10px;border-radius:8px;min-width:220px;border:1px solid #374151">
          <div style="color:#ef4444;font-weight:bold;margin-bottom:6px">📍 REGISTERED LOCATION</div>
          <div style="color:#f9fafb;font-size:11px;margin-bottom:4px">${result.phoneNumber}</div>
          <div style="color:#9ca3af">${result.carrier} · ${result.technology}</div>
          <div style="color:#9ca3af">${result.city}, ${result.country} ${result.flag}</div>
          <div style="color:#6b7280;margin-top:6px;font-size:9px">
            ${result.lat.toFixed(4)}°, ${result.lng.toFixed(4)}°<br>
            ⚠ Capital/city estimate — not real-time position
          </div>
        </div>`,
        { maxWidth: 260 }
      )
      .addTo(map);

    const bounds: L.LatLngExpression[] = [phoneLatLng];

    // ── Your location ─────────────────────────────────────────────────────
    if (visitorLoc) {
      const userLatLng = L.latLng(visitorLoc.lat, visitorLoc.lng);
      bounds.push(userLatLng);

      // GPS accuracy ring
      if (visitorLoc.accuracy < 100_000) {
        L.circle(userLatLng, {
          radius: visitorLoc.accuracy,
          color: "#22c55e",
          weight: 1,
          opacity: 0.5,
          fillColor: "#22c55e",
          fillOpacity: 0.06,
        }).addTo(map);
      }

      L.marker(userLatLng, { icon: makeUserIcon(), zIndexOffset: 900 })
        .bindPopup(
          `<div style="font-family:monospace;font-size:10px;background:#111;color:#e5e7eb;padding:10px;border-radius:8px;min-width:180px;border:1px solid #374151">
            <div style="color:#22c55e;font-weight:bold;margin-bottom:6px">◉ YOUR LOCATION</div>
            <div style="color:#9ca3af">${visitorLoc.lat.toFixed(5)}°, ${visitorLoc.lng.toFixed(5)}°</div>
            <div style="color:#6b7280;font-size:9px;margin-top:4px">±${Math.round(visitorLoc.accuracy)}m GPS accuracy</div>
          </div>`,
          { maxWidth: 220 }
        )
        .addTo(map);

      // Dashed line between the two points
      L.polyline([userLatLng, phoneLatLng], {
        color: "#facc15",
        weight: 1.5,
        dashArray: "6 6",
        opacity: 0.55,
      }).addTo(map);
    }

    // Fit map to show both points (or just the phone + coverage zone)
    if (bounds.length > 1) {
      map.fitBounds(L.latLngBounds(bounds as L.LatLngExpression[]), {
        padding: [60, 60],
        maxZoom: 7,
      });
    } else {
      // Zoom to show accuracy radius
      map.fitBounds(
        L.latLng(result.lat, result.lng).toBounds(accuracyRadius * 2.5),
        { padding: [30, 30] }
      );
    }

    return () => {
      if (mapInstanceRef.current) { mapInstanceRef.current.remove(); mapInstanceRef.current = null; }
    };
  }, [result, visitorLoc]);

  // Swap tile layer when tileKey changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    if (tileLayerRef.current) { tileLayerRef.current.remove(); }
    tileLayerRef.current = L.tileLayer(TILES[tileKey].url, { maxZoom: 18 }).addTo(map);
    tileLayerRef.current.bringToBack();
  }, [tileKey]);

  return (
    <div className="relative h-full w-full bg-[#0d1117]">
      <div ref={mapRef} className="h-full w-full" />

      {/* Top-left header */}
      <div className="absolute top-3 left-3 z-[1000] space-y-1.5 pointer-events-none">
        <div className="flex items-center gap-2 rounded-lg bg-black/80 border border-red-500/40 px-3 py-1.5 backdrop-blur-sm">
          <div className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
          <div>
            <p className="font-mono text-[9px] font-bold text-red-400 leading-none">{result.flag} {result.countryName.toUpperCase()}</p>
            <p className="font-mono text-[8px] text-zinc-400 leading-none mt-0.5">{result.carrier} · {result.technology}</p>
          </div>
        </div>
        {visitorLoc && (
          <div className="flex items-center gap-2 rounded-lg bg-black/80 border border-green-500/40 px-3 py-1.5 backdrop-blur-sm">
            <div className="h-2 w-2 rounded-full bg-green-500" />
            <p className="font-mono text-[9px] font-bold text-green-400">YOUR LOCATION ACTIVE</p>
          </div>
        )}
      </div>

      {/* Tile switcher — top right */}
      <div className="absolute top-3 right-3 z-[1000] flex gap-1">
        {(Object.keys(TILES) as TileKey[]).map((k) => (
          <button
            key={k}
            onClick={() => setTileKey(k)}
            className={cn(
              "font-mono text-[9px] uppercase tracking-wider px-2 py-1 rounded-md border transition-all",
              tileKey === k
                ? "bg-primary border-primary text-primary-foreground"
                : "bg-black/80 border-zinc-700/60 text-zinc-400 hover:text-zinc-200 hover:border-zinc-500"
            )}
          >
            {TILES[k].label}
          </button>
        ))}
      </div>

      {/* Bottom coordinate bar */}
      {coords && (
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-[1000] pointer-events-none">
          <div className="rounded-md bg-black/85 border border-zinc-700/60 px-3 py-1 backdrop-blur-sm">
            <p className="font-mono text-[9px] text-zinc-300">{coords}</p>
          </div>
        </div>
      )}
    </div>
  );
}
