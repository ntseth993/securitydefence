import { useRef, useEffect } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  Smartphone,
  Wifi,
  Battery,
  Cpu,
  Globe,
  MapPin,
  Fingerprint,
  Loader2,
  LocateFixed,
  Network,
  AlertCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useDeviceIntel } from "@/hooks/useDeviceIntel";
import { useGeolocation } from "@/hooks/useGeolocation";

export const DeviceIntelPanel = () => {
  const intel = useDeviceIntel();
  const { status: geoStatus, location: geoLoc, request: requestGeo } = useGeolocation(true);

  const mapLat = geoLoc?.lat ?? intel.ip?.latitude ?? null;
  const mapLng = geoLoc?.lng ?? intel.ip?.longitude ?? null;
  const mapAccuracy = geoLoc?.accuracy ?? 50000;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3">
        <div>
          <h2 className="text-base font-semibold text-foreground">Device & Network Profile</h2>
          <p className="text-xs text-muted-foreground">
            Verifiable signals reported directly by your current browser, network interface, and IP geolocation lookup.
          </p>
        </div>
        <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
          {intel.loading ? (
            <span className="flex items-center gap-1.5">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Reading signals…
            </span>
          ) : (
            <span>
              {intel.ip?.ip || "IP unavailable"} · ID {intel.fingerprint}
            </span>
          )}
        </div>
      </div>

      {intel.ipError && (
        <div className="flex items-center gap-2 rounded-lg border border-warning/30 bg-warning/10 px-4 py-2.5 text-xs text-warning">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{intel.ipError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4">
          <Card title="Browser & OS" icon={Smartphone}>
            <Row label="Device type" value={intel.hardware.deviceType} />
            <Row label="OS" value={intel.hardware.os} />
            <Row
              label="Browser"
              value={`${intel.hardware.browser} ${intel.hardware.browserVersion}`.trim()}
            />
            <Row label="Platform" value={intel.hardware.platform} />
            <Row label="Language" value={intel.hardware.language} />
            <Row label="Timezone" value={intel.hardware.timezone} />
            <Row label="Cookies" value={intel.hardware.cookiesEnabled ? "Enabled" : "Disabled"} />
            <Row label="Do Not Track" value={intel.hardware.doNotTrack ?? "Not set"} />
            <Row
              label="Touch points"
              value={intel.hardware.touchPoints > 0 ? String(intel.hardware.touchPoints) : "0"}
            />
          </Card>

          <Card title="Hardware" icon={Cpu}>
            <Row
              label="Logical cores"
              value={intel.hardware.cores ? String(intel.hardware.cores) : "Not exposed"}
            />
            <Row
              label="Approx. RAM"
              value={intel.hardware.memory ? `${intel.hardware.memory} GB` : "Not exposed"}
            />
            <Row
              label="Display"
              value={`${intel.hardware.screenWidth} × ${intel.hardware.screenHeight}`}
            />
            <Row label="Pixel ratio" value={`${intel.hardware.pixelRatio}×`} />
            <Row label="Color depth" value={`${intel.hardware.colorDepth}-bit`} />
          </Card>

          <Card title="Battery" icon={Battery}>
            {intel.battery ? (
              <>
                <Row label="Charge level" value={`${intel.battery.level}%`} />
                <Row label="Status" value={intel.battery.charging ? "Charging" : "Discharging"} />
              </>
            ) : (
              <p className="text-xs text-muted-foreground">
                Battery Status API is not supported or blocked by this browser.
              </p>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <Card title="IP & Network" icon={Globe}>
            <Row label="Public IP" value={intel.ip?.ip || (intel.loading ? "Loading…" : "Unavailable")} mono />
            <Row label="City / Region" value={intel.ip ? `${intel.ip.city}, ${intel.ip.region}` : "Unavailable"} />
            <Row label="Country" value={intel.ip?.country_name || "Unavailable"} />
            <Row label="ISP / Org" value={intel.ip?.org || "Unavailable"} />
            <Row label="ASN" value={intel.ip?.asn || "Unavailable"} mono />
            <Row label="IP Timezone" value={intel.ip?.timezone || "Unavailable"} />
          </Card>

          <Card title="Connection API" icon={Wifi}>
            {intel.network ? (
              <>
                <Row label="Effective type" value={intel.network.effectiveType.toUpperCase()} />
                <Row label="Link type" value={intel.network.type} />
                <Row
                  label="Downlink est."
                  value={intel.network.downlink ? `${intel.network.downlink} Mbps` : "Unknown"}
                />
                <Row
                  label="RTT est."
                  value={intel.network.rtt ? `${intel.network.rtt} ms` : "Unknown"}
                />
              </>
            ) : (
              <p className="text-xs text-muted-foreground">
                Network Information API is not exposed by this browser.
              </p>
            )}
          </Card>

          <Card title="WebRTC Candidates" icon={Network}>
            {intel.webrtc.localIps.length > 0 ? (
              <div className="space-y-1">
                {intel.webrtc.localIps.map((addr) => (
                  <p key={addr} className="font-mono text-xs text-foreground">
                    {addr}
                  </p>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                {intel.loading
                  ? "Gathering ICE candidates…"
                  : "No IPv4 candidates exposed (mDNS obfuscation or restricted WebRTC)."}
              </p>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <Card title="Location Map" icon={MapPin}>
            <div className="space-y-3">
              {mapLat !== null && mapLng !== null ? (
                <div className="h-64 overflow-hidden rounded-md border border-border">
                  <MiniMap lat={mapLat} lng={mapLng} accuracy={mapAccuracy} />
                </div>
              ) : (
                <div className="flex h-64 items-center justify-center rounded-md border border-dashed border-border text-xs text-muted-foreground">
                  Location coordinates unavailable
                </div>
              )}

              <div className="space-y-1 text-xs">
                <Row
                  label="Source"
                  value={
                    geoLoc
                      ? geoLoc.source === "ip"
                        ? "IP estimate"
                        : "Browser GPS"
                      : intel.ip
                        ? "IP lookup"
                        : "None"
                  }
                />
                {mapLat !== null && mapLng !== null && (
                  <Row
                    label="Coordinates"
                    value={`${mapLat.toFixed(5)}, ${mapLng.toFixed(5)}`}
                    mono
                  />
                )}
                {geoStatus !== "granted" && (
                  <button
                    type="button"
                    onClick={requestGeo}
                    className="mt-2 flex h-8 w-full items-center justify-center gap-1.5 rounded-md border border-border bg-muted text-xs font-medium text-foreground hover:bg-muted/80"
                  >
                    <LocateFixed className="h-3.5 w-3.5" />
                    Request GPS precision
                  </button>
                )}
              </div>
            </div>
          </Card>

          <Card title="Browser Hash" icon={Fingerprint}>
            <p className="font-mono text-lg font-semibold text-foreground">{intel.fingerprint}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Deterministic hash derived from screen size, OS, browser, CPU cores, memory, timezone, and ASN.
            </p>
            <p className="mt-2 font-mono text-[11px] text-muted-foreground">
              Collected {new Date(intel.collectedAt).toLocaleTimeString()}
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
};

function Card({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: React.ElementType;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border border-border bg-card p-4">
      <div className="mb-3 flex items-center gap-2 border-b border-border pb-2.5 text-xs font-semibold text-foreground">
        <Icon className="h-3.5 w-3.5 text-primary" />
        {title}
      </div>
      <div className="space-y-1.5">{children}</div>
    </section>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3 text-xs">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className={cn("truncate text-right text-foreground", mono && "font-mono tabular-nums")}>
        {value}
      </span>
    </div>
  );
}

function MiniMap({ lat, lng, accuracy }: { lat: number; lng: number; accuracy: number }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    const map = L.map(ref.current, { zoomControl: false, attributionControl: false }).setView(
      [lat, lng],
      accuracy > 5000 ? 7 : 13
    );
    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
      maxZoom: 19,
    }).addTo(map);
    L.circle([lat, lng], {
      radius: accuracy,
      color: "#10b981",
      fillColor: "#10b981",
      fillOpacity: 0.1,
      weight: 1,
    }).addTo(map);
    L.circleMarker([lat, lng], {
      radius: 6,
      color: "#0f172a",
      fillColor: "#10b981",
      fillOpacity: 1,
      weight: 2,
    }).addTo(map);
    return () => {
      map.remove();
    };
  }, [lat, lng, accuracy]);

  return <div ref={ref} className="h-full w-full" />;
}
