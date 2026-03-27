import { useRef, useEffect } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  Smartphone, Wifi, Battery, Cpu, Monitor, Globe, MapPin,
  Fingerprint, Radio, Navigation, AlertTriangle, ShieldAlert,
  Activity, Clock, Loader2, Crosshair, Signal, Network,
  LocateFixed, Eye, Zap
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useDeviceIntel } from "@/hooks/useDeviceIntel";
import { useGeolocation } from "@/hooks/useGeolocation";

export const DeviceIntelPanel = () => {
  const intel = useDeviceIntel();
  const { status: geoStatus, location: geoLoc, request: requestGeo } = useGeolocation(true);

  const carrier = intel.ip?.org
    ? intel.ip.org.replace(/^AS\d+\s+/, "")
    : "Detecting...";

  const callingCode = intel.ip?.calling_code
    ? `+${intel.ip.calling_code}`
    : "—";

  const signalBars = (s: string) => {
    const map: Record<string, number> = { "4g": 4, "3g": 3, "2g": 2, "slow-2g": 1, "wifi": 5 };
    return map[s] ?? 3;
  };

  const netBars = intel.network
    ? (intel.network.type === "wifi" ? 5 : signalBars(intel.network.effectiveType))
    : 3;

  return (
    <div className="space-y-4">
      {/* Header alert */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-destructive/40 bg-destructive/8 px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="h-2.5 w-2.5 rounded-full bg-destructive animate-pulse" />
          <span className="font-mono text-[10px] font-bold text-destructive uppercase tracking-widest">Device Profiling Active</span>
        </div>
        {intel.loading ? (
          <div className="flex items-center gap-2 text-muted-foreground">
            <Loader2 className="h-3 w-3 animate-spin" />
            <span className="font-mono text-[9px]">Collecting device intelligence...</span>
          </div>
        ) : (
          <>
            <span className="font-mono text-[10px] text-foreground">{intel.ip?.ip || "Unknown IP"}</span>
            <span className="font-mono text-[10px] text-muted-foreground">{intel.ip ? `${intel.ip.city}, ${intel.ip.country_name}` : "Location resolving..."}</span>
            <span className="ml-auto font-mono text-[9px] text-muted-foreground">FP: {intel.fingerprint}</span>
          </>
        )}
      </div>

      {/* GPS permission status */}
      {geoStatus === "requesting" && (
        <div className="flex items-center gap-3 rounded-xl border border-info/40 bg-info/8 px-4 py-2.5 animate-pulse">
          <LocateFixed className="h-4 w-4 text-info shrink-0" />
          <p className="font-mono text-[10px] text-info">Requesting precise GPS location...</p>
        </div>
      )}
      {geoStatus === "granted" && geoLoc && (
        <div className="flex items-center gap-3 rounded-xl border border-success/30 bg-success/8 px-4 py-2.5">
          <div className="h-2 w-2 rounded-full bg-success animate-pulse shrink-0" />
          <p className="font-mono text-[10px] text-success">
            GPS acquired: {geoLoc.lat.toFixed(6)}°, {geoLoc.lng.toFixed(6)}°
            <span className="ml-2 text-muted-foreground">±{Math.round(geoLoc.accuracy)}m</span>
          </p>
        </div>
      )}
      {geoStatus === "denied" && (
        <div className="flex items-center gap-3 rounded-xl border border-warning/30 bg-warning/8 px-4 py-2.5">
          <AlertTriangle className="h-4 w-4 text-warning shrink-0" />
          <p className="font-mono text-[10px] text-warning">GPS denied — using IP-based location only</p>
          <button onClick={requestGeo} className="ml-auto font-mono text-[9px] text-warning underline">Retry GPS</button>
        </div>
      )}

      {/* Main grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">

        {/* Column 1 */}
        <div className="space-y-3">

          {/* Device Identity */}
          <Card title="Device Identity" icon={Smartphone}>
            <Row label="Device Type" value={intel.hardware.deviceType} valueClass="text-info font-bold" loading={false} />
            <Row label="OS" value={intel.hardware.os} />
            <Row label="Browser" value={`${intel.hardware.browser} ${intel.hardware.browserVersion}`} />
            <Row label="Platform" value={intel.hardware.platform || "Unknown"} />
            <Row label="Vendor" value={intel.hardware.vendor || "Unknown"} />
            <Row label="Language" value={intel.hardware.language} />
            <Row label="Cookies" value={intel.hardware.cookiesEnabled ? "Enabled" : "Disabled"} valueClass={intel.hardware.cookiesEnabled ? "text-warning" : "text-success"} />
            <Row label="Touch Points" value={intel.hardware.touchPoints > 0 ? `${intel.hardware.touchPoints} points` : "None"} />
          </Card>

          {/* Hardware */}
          <Card title="Hardware Specs" icon={Cpu}>
            <Row label="CPU Cores" value={intel.hardware.cores ? `${intel.hardware.cores} logical cores` : "—"} />
            <Row label="RAM" value={intel.hardware.memory ? `${intel.hardware.memory} GB` : "Not disclosed"} />
            <Row label="Screen" value={`${intel.hardware.screenWidth} × ${intel.hardware.screenHeight}`} />
            <Row label="Pixel Ratio" value={`${intel.hardware.pixelRatio}x`} />
            <Row label="Color Depth" value={`${intel.hardware.colorDepth}-bit`} />
          </Card>

          {/* Battery */}
          <Card title="Battery" icon={Battery}>
            {intel.battery ? (
              <>
                <div className="flex items-center justify-between py-0.5">
                  <span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">Level</span>
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-24 rounded-full bg-muted overflow-hidden">
                      <div className={cn("h-full rounded-full transition-all", intel.battery.level > 20 ? "bg-success" : "bg-destructive")}
                        style={{ width: `${intel.battery.level}%` }} />
                    </div>
                    <span className={cn("font-mono text-[10px] font-bold", intel.battery.level > 20 ? "text-success" : "text-destructive")}>
                      {intel.battery.level}%
                    </span>
                  </div>
                </div>
                <Row label="Status" value={intel.battery.charging ? "Charging" : "On Battery"}
                  valueClass={intel.battery.charging ? "text-success" : "text-warning"} />
                {!intel.battery.charging && intel.battery.dischargingTime < Infinity && (
                  <Row label="Time Left" value={`~${Math.round(intel.battery.dischargingTime / 60)} min`} />
                )}
                {intel.battery.charging && intel.battery.chargingTime < Infinity && (
                  <Row label="Full in" value={`~${Math.round(intel.battery.chargingTime / 60)} min`} />
                )}
              </>
            ) : (
              <p className="font-mono text-[9px] text-muted-foreground py-1">Battery API not available on this device/browser</p>
            )}
          </Card>
        </div>

        {/* Column 2 */}
        <div className="space-y-3">

          {/* Network / Carrier */}
          <Card title="Network & Carrier" icon={Radio}>
            {intel.loading ? (
              <LoadingRows count={6} />
            ) : (
              <>
                <Row label="Public IP" value={intel.ip?.ip || "—"} mono />
                <Row label="ISP / Carrier" value={carrier} valueClass="text-info" />
                <Row label="ASN" value={intel.ip?.asn || "—"} mono />
                <Row label="Country Code" value={intel.ip?.calling_code ? `+${intel.ip.calling_code}` : "—"} valueClass="text-warning font-bold" />
                <Row label="Timezone" value={intel.ip?.timezone || intel.hardware.timezone} />
                <Row label="Currency" value={intel.ip?.currency || "—"} />
              </>
            )}
          </Card>

          {/* Connection Quality */}
          <Card title="Connection" icon={Wifi}>
            {intel.network ? (
              <>
                <div className="flex items-center justify-between py-0.5">
                  <span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">Signal</span>
                  <div className="flex gap-0.5 items-end h-4">
                    {[1, 2, 3, 4, 5].map(i => (
                      <div key={i} className={cn("w-2 rounded-sm", i <= netBars ? "bg-success" : "bg-muted")}
                        style={{ height: `${i * 20}%` }} />
                    ))}
                  </div>
                </div>
                <Row label="Type" value={intel.network.type !== "unknown" ? intel.network.type.toUpperCase() : intel.network.effectiveType.toUpperCase()} valueClass="text-info font-bold" />
                <Row label="Effective Type" value={intel.network.effectiveType.toUpperCase()} />
                <Row label="Downlink" value={`${intel.network.downlink} Mbps`} />
                <Row label="Latency (RTT)" value={`${intel.network.rtt} ms`} valueClass={intel.network.rtt < 100 ? "text-success" : "text-warning"} />
              </>
            ) : (
              <>
                <Row label="Type" value="Detected" valueClass="text-success" />
                <p className="font-mono text-[9px] text-muted-foreground py-1">Detailed connection stats not available in this browser</p>
              </>
            )}
          </Card>

          {/* Local IPs via WebRTC */}
          <Card title="Local Network IPs" icon={Network}>
            {intel.loading ? (
              <LoadingRows count={2} />
            ) : intel.webrtc.localIps.length > 0 ? (
              <div className="space-y-1">
                {intel.webrtc.localIps.map((ip, i) => (
                  <div key={i} className="flex items-center gap-2 rounded bg-muted/40 px-2 py-1.5">
                    <div className="h-1.5 w-1.5 rounded-full bg-info" />
                    <span className="font-mono text-[10px] text-foreground">{ip}</span>
                    <span className="ml-auto font-mono text-[9px] text-muted-foreground">
                      {ip.startsWith("192.168") ? "LAN" : ip.startsWith("10.") ? "Private" : ip.startsWith("172.") ? "Private" : "Public"}
                    </span>
                  </div>
                ))}
                <p className="font-mono text-[9px] text-muted-foreground pt-1">Detected via WebRTC leak</p>
              </div>
            ) : (
              <p className="font-mono text-[9px] text-muted-foreground py-1">No local IPs leaked (VPN/firewall may be active)</p>
            )}
          </Card>

          {/* Device Fingerprint */}
          <Card title="Device Fingerprint" icon={Fingerprint}>
            <div className="rounded-lg border border-destructive/30 bg-destructive/8 px-3 py-3 text-center mb-2">
              <p className="font-mono text-[9px] text-muted-foreground mb-1">Unique Hardware Fingerprint</p>
              <p className="font-mono text-lg font-bold text-destructive tracking-[0.3em]">{intel.fingerprint}</p>
              <p className="font-mono text-[8px] text-muted-foreground mt-1">Based on CPU, RAM, screen, browser, timezone</p>
            </div>
            <Row label="Fingerprint Method" value="Hardware + Software" />
            <Row label="Collected" value={new Date(intel.collectedAt).toLocaleTimeString("en-US", { hour12: false })} />
          </Card>
        </div>

        {/* Column 3: Location */}
        <div className="space-y-3">

          {/* IP Location */}
          <Card title="IP Location" icon={Globe}>
            {intel.loading ? (
              <LoadingRows count={6} />
            ) : intel.ip ? (
              <>
                <Row label="City" value={intel.ip.city} />
                <Row label="Region" value={intel.ip.region} />
                <Row label="Country" value={intel.ip.country_name} />
                <Row label="Latitude" value={`${intel.ip.latitude.toFixed(5)}°`} mono />
                <Row label="Longitude" value={`${intel.ip.longitude.toFixed(5)}°`} mono />
              </>
            ) : (
              <p className="font-mono text-[9px] text-muted-foreground py-1">IP geolocation unavailable</p>
            )}
          </Card>

          {/* GPS Location */}
          <Card title="GPS Location" icon={Navigation}>
            {geoStatus === "granted" && geoLoc ? (
              <>
                <div className="rounded-lg border border-success/30 bg-success/8 px-3 py-2 mb-2">
                  <p className="font-mono text-[9px] text-muted-foreground">Precise GPS coordinates</p>
                  <p className="font-mono text-[10px] font-bold text-success">{geoLoc.lat.toFixed(6)}°, {geoLoc.lng.toFixed(6)}°</p>
                  <p className="font-mono text-[9px] text-muted-foreground">±{Math.round(geoLoc.accuracy)} m accuracy</p>
                </div>
                <Row label="Method" value="Browser GPS" valueClass="text-success" />
                <Row label="Timestamp" value={new Date(geoLoc.timestamp).toLocaleTimeString("en-US", { hour12: false })} />
              </>
            ) : geoStatus === "requesting" ? (
              <div className="flex items-center gap-2 py-2 animate-pulse">
                <Loader2 className="h-3 w-3 animate-spin text-info" />
                <span className="font-mono text-[9px] text-info">Waiting for GPS permission...</span>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="font-mono text-[9px] text-muted-foreground py-1">GPS not available — click to request</p>
                <button onClick={requestGeo}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-info/40 bg-info/10 px-3 py-2 font-mono text-[9px] text-info hover:bg-info/20 transition-colors">
                  <LocateFixed className="h-3 w-3" /> Request GPS Access
                </button>
              </div>
            )}
          </Card>

          {/* Threat Assessment */}
          <Card title="Surveillance Assessment" icon={ShieldAlert}>
            <div className="space-y-2">
              <AssessRow label="VPN / Proxy" status={intel.webrtc.localIps.length === 0 ? "possible" : "unlikely"} />
              <AssessRow label="Tor Exit Node" status="unlikely" />
              <AssessRow label="Cookies Exposed" status={intel.hardware.cookiesEnabled ? "yes" : "no"} />
              <AssessRow label="DoNotTrack" status={intel.hardware.doNotTrack === "1" ? "active" : "inactive"} />
              <AssessRow label="Trackable" status="high" />
            </div>
          </Card>
        </div>
      </div>

      {/* Full-width Map */}
      {!intel.loading && (intel.ip || geoLoc) && (
        <div className="rounded-2xl border border-border/50 overflow-hidden" style={{ height: 420 }}>
          <div className="flex items-center gap-3 border-b border-border/60 bg-card/60 px-4 py-3">
            <div className="h-2 w-2 rounded-full bg-destructive animate-pulse" />
            <span className="font-mono text-[10px] font-bold text-destructive uppercase tracking-wider">Live Location Map</span>
            {geoLoc && (
              <span className="font-mono text-[9px] text-success ml-2">GPS active</span>
            )}
            {intel.ip && (
              <span className="font-mono text-[9px] text-info ml-2">IP location active</span>
            )}
            <span className="ml-auto font-mono text-[9px] text-muted-foreground">
              {intel.ip?.city}, {intel.ip?.country_name}
            </span>
          </div>
          <div style={{ height: 370 }}>
            <DeviceLocationMap
              ipLat={intel.ip?.latitude ?? null}
              ipLng={intel.ip?.longitude ?? null}
              gpsLat={geoLoc?.lat ?? null}
              gpsLng={geoLoc?.lng ?? null}
              gpsAccuracy={geoLoc?.accuracy ?? null}
              label={intel.ip ? `${intel.ip.city}, ${intel.ip.country_name} — ${carrier}` : ""}
            />
          </div>
        </div>
      )}

      {/* Raw User-Agent */}
      <div className="rounded-xl border border-border/40 bg-card/40 px-4 py-3">
        <div className="flex items-center gap-2 mb-2">
          <Eye className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-muted-foreground">Raw User-Agent String</span>
        </div>
        <p className="font-mono text-[9px] text-foreground break-all leading-relaxed">{intel.hardware.userAgent}</p>
      </div>
    </div>
  );
};

function Card({ title, icon: Icon, children }: { title: string; icon: React.ElementType; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border/50 bg-card/60 overflow-hidden">
      <div className="flex items-center gap-2 border-b border-border/40 bg-muted/20 px-3 py-2">
        <Icon className="h-3.5 w-3.5 text-info" />
        <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-muted-foreground">{title}</span>
      </div>
      <div className="p-3 space-y-0.5">{children}</div>
    </div>
  );
}

function Row({ label, value, mono = false, valueClass = "text-foreground", loading = false }: {
  label: string; value: string; mono?: boolean; valueClass?: string; loading?: boolean;
}) {
  return (
    <div className="flex items-center justify-between py-0.5">
      <span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground shrink-0 mr-2">{label}</span>
      {loading ? (
        <div className="h-2.5 w-20 animate-pulse rounded bg-muted" />
      ) : (
        <span className={cn("font-mono text-[10px] font-semibold text-right truncate max-w-[55%]", mono && "text-[9px]", valueClass)}>{value}</span>
      )}
    </div>
  );
}

function LoadingRows({ count }: { count: number }) {
  return (
    <div className="space-y-1.5">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-center justify-between py-0.5">
          <div className="h-2 w-16 animate-pulse rounded bg-muted" />
          <div className="h-2 w-20 animate-pulse rounded bg-muted" />
        </div>
      ))}
    </div>
  );
}

function AssessRow({ label, status }: { label: string; status: string }) {
  const config: Record<string, { color: string; bg: string; text: string }> = {
    yes: { color: "text-destructive", bg: "bg-destructive/20", text: "YES" },
    no: { color: "text-success", bg: "bg-success/20", text: "NO" },
    high: { color: "text-destructive", bg: "bg-destructive/20", text: "HIGH" },
    possible: { color: "text-warning", bg: "bg-warning/20", text: "POSSIBLE" },
    unlikely: { color: "text-success", bg: "bg-success/20", text: "UNLIKELY" },
    active: { color: "text-success", bg: "bg-success/20", text: "ACTIVE" },
    inactive: { color: "text-warning", bg: "bg-warning/20", text: "INACTIVE" },
  };
  const c = config[status] || { color: "text-muted-foreground", bg: "bg-muted", text: status.toUpperCase() };
  return (
    <div className="flex items-center justify-between py-0.5">
      <span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">{label}</span>
      <span className={cn("font-mono text-[8px] font-bold px-2 py-0.5 rounded", c.color, c.bg)}>{c.text}</span>
    </div>
  );
}

function DeviceLocationMap({
  ipLat, ipLng, gpsLat, gpsLng, gpsAccuracy, label,
}: {
  ipLat: number | null; ipLng: number | null;
  gpsLat: number | null; gpsLng: number | null;
  gpsAccuracy: number | null;
  label: string;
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

    if (ipLat !== null && ipLng !== null) {
      L.circleMarker([ipLat, ipLng], {
        radius: 14, fillColor: "#0ea5e9", color: "#0ea5e9",
        weight: 2, opacity: 1, fillOpacity: 0.5,
      })
        .bindPopup(`<div style="font-family:monospace;font-size:10px"><b style="color:#0ea5e9">IP Location</b><br>${label}<br>${ipLat.toFixed(5)}°, ${ipLng.toFixed(5)}°</div>`)
        .addTo(map);
      L.circleMarker([ipLat, ipLng], {
        radius: 28, fillColor: "transparent", color: "#0ea5e9", weight: 1, opacity: 0.3,
      }).addTo(map);
      bounds.push(L.latLng(ipLat, ipLng));
    }

    if (gpsLat !== null && gpsLng !== null) {
      if (gpsAccuracy) {
        L.circle([gpsLat, gpsLng], {
          radius: gpsAccuracy, color: "#22c55e", fillColor: "#22c55e",
          weight: 1, opacity: 0.4, fillOpacity: 0.1,
        }).addTo(map);
      }
      L.circleMarker([gpsLat, gpsLng], {
        radius: 8, fillColor: "#22c55e", color: "#22c55e",
        weight: 2, opacity: 1, fillOpacity: 0.9,
      })
        .bindPopup(`<div style="font-family:monospace;font-size:10px"><b style="color:#22c55e">● GPS (Precise)</b><br>${gpsLat.toFixed(6)}°, ${gpsLng.toFixed(6)}°${gpsAccuracy ? `<br>±${Math.round(gpsAccuracy)}m accuracy` : ""}</div>`)
        .addTo(map);
      bounds.push(L.latLng(gpsLat, gpsLng));

      if (ipLat !== null && ipLng !== null) {
        L.polyline([[ipLat, ipLng], [gpsLat, gpsLng]], {
          color: "#a3e635", weight: 1, dashArray: "4 6", opacity: 0.4,
        }).addTo(map);
      }
    }

    if (bounds.length > 0) {
      if (bounds.length === 1) {
        map.setView(bounds[0], 12);
      } else {
        map.fitBounds(L.latLngBounds(bounds), { padding: [50, 50], maxZoom: 14 });
      }
    }

    return () => { if (mapInstanceRef.current) { mapInstanceRef.current.remove(); mapInstanceRef.current = null; } };
  }, [ipLat, ipLng, gpsLat, gpsLng, gpsAccuracy, label]);

  return (
    <div className="relative h-full w-full">
      <div ref={mapRef} className="h-full w-full" />
      <div className="absolute top-3 left-3 z-[1000] space-y-1.5">
        {ipLat !== null && (
          <div className="flex items-center gap-2 rounded-lg bg-background/90 border border-info/40 px-3 py-1.5">
            <div className="h-2 w-2 rounded-full bg-info" />
            <span className="font-mono text-[9px] font-bold text-info">IP LOCATION</span>
          </div>
        )}
        {gpsLat !== null && (
          <div className="flex items-center gap-2 rounded-lg bg-background/90 border border-success/40 px-3 py-1.5">
            <div className="h-2 w-2 rounded-full bg-success animate-pulse" />
            <span className="font-mono text-[9px] font-bold text-success">GPS PRECISE</span>
          </div>
        )}
      </div>
    </div>
  );
}
