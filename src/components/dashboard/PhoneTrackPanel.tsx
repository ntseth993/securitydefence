import { useState, useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  Phone,
  Search,
  MapPin,
  Copy,
  Check,
  Loader2,
  AlertCircle,
  LocateFixed,
  X,
} from "lucide-react";
import { useGeolocation } from "@/hooks/useGeolocation";
import { logEvent } from "@/lib/api";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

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

interface PhoneTrackPanelProps {
  onEventLogged?: () => void;
}

export const PhoneTrackPanel = ({ onEventLogged }: PhoneTrackPanelProps) => {
  const [phoneInput, setPhoneInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PhoneLookupResult | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  const { status: geoStatus, location: visitorLoc, request: requestGeo } = useGeolocation(false);

  const handleLookup = async (e?: React.FormEvent, value?: string) => {
    e?.preventDefault();
    const target = (value ?? phoneInput).trim();
    if (!target) return;

    setLoading(true);
    setErrorMsg("");
    setResult(null);

    try {
      const body: Record<string, unknown> = { phoneNumber: target };
      if (visitorLoc) {
        body.visitorLat = visitorLoc.lat;
        body.visitorLng = visitorLoc.lng;
      }

      const res = await fetch("/api/phone-track", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({ error: "Lookup failed" }));
        setErrorMsg(errBody.error || "Failed to parse phone number");
        return;
      }

      const data = (await res.json()) as PhoneLookupResult;
      setResult(data);
      setHistory((prev) => [data.e164 || target, ...prev.filter((n) => n !== (data.e164 || target))].slice(0, 6));

      await logEvent({
        camera_id: "phone-lookup",
        camera_name: "Phone Lookup",
        camera_location: `${data.city}, ${data.country}`,
        detection_type: "phone_lookup",
        label: `${data.e164 || target} · ${data.carrier || "Unknown carrier"}`,
        lat: Number.isFinite(data.lat) ? data.lat : null,
        lng: Number.isFinite(data.lng) ? data.lng : null,
      });
      onEventLogged?.();
    } catch {
      setErrorMsg("Network error while looking up phone number.");
    } finally {
      setLoading(false);
    }
  };

  const copyResult = () => {
    if (!result) return;
    navigator.clipboard.writeText(
      `Number: ${result.e164 || result.phoneNumber}\nCountry: ${result.country} (+${result.countryCode})\nCarrier: ${result.carrier}\nType: ${result.numberType}\nCapital estimate: ${result.city} (${result.lat.toFixed(4)}, ${result.lng.toFixed(4)})`
    );
    setCopied(true);
    toast.success("Copied lookup summary");
    setTimeout(() => setCopied(false), 1800);
  };

  const distanceKm =
    result && visitorLoc ? haversineKm(visitorLoc.lat, visitorLoc.lng, result.lat, result.lng) : null;

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="mb-3">
          <h2 className="text-base font-semibold text-foreground">Phone Number Lookup</h2>
          <p className="text-xs text-muted-foreground">
            Instant parsing via Google libphonenumber and national carrier prefix tables. Real-time handset GPS and cell-tower location require restricted carrier access and are not fabricated here.
          </p>
        </div>

        <form onSubmit={handleLookup} className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="+1 202 555 0143"
              className="h-10 w-full rounded-md border border-border bg-background pl-9 pr-9 font-mono text-sm text-foreground placeholder:text-muted-foreground"
            />
            {phoneInput && (
              <button
                type="button"
                aria-label="Clear number"
                onClick={() => {
                  setPhoneInput("");
                  setResult(null);
                  setErrorMsg("");
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={loading || !phoneInput.trim()}
            className="flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-5 text-xs font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50 whitespace-nowrap"
          >
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
            Lookup
          </button>
          <button
            type="button"
            onClick={requestGeo}
            disabled={geoStatus === "requesting"}
            className="flex h-10 items-center justify-center gap-1.5 rounded-md border border-border bg-muted px-3.5 text-xs font-medium text-foreground hover:bg-muted/80 whitespace-nowrap"
          >
            <LocateFixed className="h-3.5 w-3.5" />
            {visitorLoc ? "Location set" : "Compare distance"}
          </button>
        </form>

        {history.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            <span>Recent:</span>
            {history.map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => {
                  setPhoneInput(num);
                  handleLookup(undefined, num);
                }}
                className="rounded-md border border-border bg-background px-2 py-0.5 font-mono text-[11px] text-foreground hover:bg-muted"
              >
                {num}
              </button>
            ))}
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {result && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_380px]">
          <section className="space-y-4 rounded-lg border border-border bg-card p-4">
            <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
              <div>
                <p className="font-mono text-lg font-bold text-foreground">
                  {result.flag} {result.e164 || result.phoneNumber}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {result.countryName} · {result.numberType}
                </p>
              </div>
              <button
                type="button"
                onClick={copyResult}
                className="flex h-8 items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-xs font-medium text-foreground hover:bg-muted"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-primary" /> : <Copy className="h-3.5 w-3.5" />}
                Copy
              </button>
            </div>

            <div className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
              <DetailRow label="National format" value={result.nationalFormat} mono />
              <DetailRow label="Country code" value={`+${result.countryCode} (${result.countryIso})`} mono />
              <DetailRow label="Carrier (prefix)" value={result.carrier || "Unknown"} />
              <DetailRow label="Network" value={result.network || "Unknown"} />
              <DetailRow label="Technology" value={result.technology || "N/A"} />
              <DetailRow label="Mobile line" value={result.isMobile ? "Yes" : "No"} />
              <DetailRow label="Timezones" value={result.timezones.join(", ") || "N/A"} />
              <DetailRow
                label="Region reference"
                value={`${result.city}, ${result.region}`}
              />
              {distanceKm !== null && (
                <DetailRow
                  label="Distance from you"
                  value={`~${Math.round(distanceKm).toLocaleString()} km (${visitorLoc?.source === "ip" ? "IP" : "GPS"})`}
                  mono
                />
              )}
              <DetailRow
                label="Carrier source"
                value={result.carrierSource}
              />
            </div>

            <div className="rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
              Location pin shows the country/capital reference center only ({result.locationSource}). Exact subscriber location cannot be queried without authorized telecom carrier integration.
            </div>
          </section>

          <section className="overflow-hidden rounded-lg border border-border bg-card">
            <div className="flex items-center gap-2 border-b border-border px-4 py-2.5 text-xs font-semibold text-foreground">
              <MapPin className="h-3.5 w-3.5 text-primary" />
              Country Reference Map
            </div>
            <div className="h-72">
              <PhoneMap lat={result.lat} lng={result.lng} visitorLat={visitorLoc?.lat} visitorLng={visitorLoc?.lng} />
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

function DetailRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-border/60 py-1.5 text-xs">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className={cn("truncate text-right text-foreground", mono && "font-mono tabular-nums")}>
        {value}
      </span>
    </div>
  );
}

function PhoneMap({
  lat,
  lng,
  visitorLat,
  visitorLng,
}: {
  lat: number;
  lng: number;
  visitorLat?: number;
  visitorLng?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    const map = L.map(ref.current, { zoomControl: false, attributionControl: false });
    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
      maxZoom: 18,
    }).addTo(map);

    const points: L.LatLngExpression[] = [[lat, lng]];
    L.circleMarker([lat, lng], {
      radius: 8,
      color: "#0f172a",
      fillColor: "#38bdf8",
      fillOpacity: 0.9,
      weight: 2,
    }).addTo(map);

    if (visitorLat !== undefined && visitorLng !== undefined) {
      points.push([visitorLat, visitorLng]);
      L.circleMarker([visitorLat, visitorLng], {
        radius: 7,
        color: "#0f172a",
        fillColor: "#10b981",
        fillOpacity: 0.9,
        weight: 2,
      }).addTo(map);
      L.polyline(
        [
          [visitorLat, visitorLng],
          [lat, lng],
        ],
        { color: "#94a3b8", weight: 1.5, dashArray: "5,5", opacity: 0.7 }
      ).addTo(map);
    }

    if (points.length === 1) {
      map.setView(points[0], 5);
    } else {
      map.fitBounds(L.latLngBounds(points), { padding: [36, 36] });
    }

    return () => {
      map.remove();
    };
  }, [lat, lng, visitorLat, visitorLng]);

  return <div ref={ref} className="h-full w-full" />;
}
