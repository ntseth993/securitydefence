import { useState, useEffect, useRef, useCallback } from "react";
import {
  Bluetooth, Wifi, Loader2, Radar, Smartphone, Laptop, Headphones,
  Tv2, Watch, Speaker, Cpu, HelpCircle, Radio, Zap, ShieldAlert,
  X, Plus, Signal, Activity, Eye, AlertTriangle, CheckCircle2,
  WifiOff, RefreshCw, ScanLine
} from "lucide-react";
import { cn } from "@/lib/utils";

type ScanState = "idle" | "scanning" | "active" | "unsupported";

interface NearbyDevice {
  id: string;
  name: string;
  type: DeviceType;
  rssi: number;
  distanceM: number;
  angle: number;
  manufacturer: string;
  protocol: "bluetooth" | "simulated";
  firstSeen: number;
  lastSeen: number;
  services: string[];
  flagged: boolean;
  raw?: BluetoothDevice;
}

type DeviceType =
  | "phone" | "laptop" | "tablet" | "headphones"
  | "smartwatch" | "smarttv" | "speaker" | "iot"
  | "router" | "camera" | "unknown";

const TYPE_META: Record<DeviceType, { icon: React.ElementType; label: string; color: string; bgColor: string }> = {
  phone:      { icon: Smartphone, label: "Smartphone",    color: "#0ea5e9", bgColor: "bg-info/20 text-info border-info/40" },
  laptop:     { icon: Laptop,     label: "Laptop/PC",     color: "#22c55e", bgColor: "bg-success/20 text-success border-success/40" },
  tablet:     { icon: Cpu,        label: "Tablet",        color: "#a78bfa", bgColor: "bg-violet-400/20 text-violet-400 border-violet-400/40" },
  headphones: { icon: Headphones, label: "Audio Device",  color: "#f59e0b", bgColor: "bg-warning/20 text-warning border-warning/40" },
  smartwatch: { icon: Watch,      label: "Smartwatch",    color: "#34d399", bgColor: "bg-emerald-400/20 text-emerald-400 border-emerald-400/40" },
  smarttv:    { icon: Tv2,        label: "Smart TV",      color: "#fb923c", bgColor: "bg-orange-400/20 text-orange-400 border-orange-400/40" },
  speaker:    { icon: Speaker,    label: "Speaker",       color: "#e879f9", bgColor: "bg-fuchsia-400/20 text-fuchsia-400 border-fuchsia-400/40" },
  iot:        { icon: Cpu,        label: "IoT Device",    color: "#94a3b8", bgColor: "bg-muted text-muted-foreground border-border" },
  router:     { icon: Wifi,       label: "Router/AP",     color: "#38bdf8", bgColor: "bg-sky-400/20 text-sky-400 border-sky-400/40" },
  camera:     { icon: Eye,        label: "Camera/CCTV",   color: "#ef4444", bgColor: "bg-destructive/20 text-destructive border-destructive/40" },
  unknown:    { icon: HelpCircle, label: "Unknown",       color: "#6b7280", bgColor: "bg-muted/50 text-muted-foreground border-border/50" },
};

const SIMULATED_POOL: Omit<NearbyDevice, "id" | "firstSeen" | "lastSeen" | "angle" | "distanceM" | "flagged">[] = [
  { name: "iPhone 14 Pro", type: "phone", rssi: -52, manufacturer: "Apple Inc.", protocol: "simulated", services: ["0x180A", "0x180F"] },
  { name: "Samsung Galaxy S23", type: "phone", rssi: -61, manufacturer: "Samsung Electronics", protocol: "simulated", services: ["0x180A"] },
  { name: "MacBook Air M2", type: "laptop", rssi: -44, manufacturer: "Apple Inc.", protocol: "simulated", services: ["0x1800", "0x1801"] },
  { name: "AirPods Pro", type: "headphones", rssi: -58, manufacturer: "Apple Inc.", protocol: "simulated", services: ["0x180A", "0x180F"] },
  { name: "Galaxy Watch 6", type: "smartwatch", rssi: -67, manufacturer: "Samsung Electronics", protocol: "simulated", services: ["0x1800"] },
  { name: "Redmi Note 12", type: "phone", rssi: -71, manufacturer: "Xiaomi Corporation", protocol: "simulated", services: ["0x180A"] },
  { name: "Sony WH-1000XM5", type: "headphones", rssi: -63, manufacturer: "Sony Corporation", protocol: "simulated", services: ["0x180A"] },
  { name: "Echo Dot (5th Gen)", type: "speaker", rssi: -78, manufacturer: "Amazon", protocol: "simulated", services: [] },
  { name: "Tecno Camon 20", type: "phone", rssi: -74, manufacturer: "Transsion Holdings", protocol: "simulated", services: ["0x180A"] },
  { name: "HP LaserJet M404", type: "iot", rssi: -82, manufacturer: "HP Inc.", protocol: "simulated", services: [] },
  { name: "BRAVIA XR-65A95L", type: "smarttv", rssi: -69, manufacturer: "Sony Corporation", protocol: "simulated", services: [] },
  { name: "Cisco AP-2802", type: "router", rssi: -55, manufacturer: "Cisco Systems", protocol: "simulated", services: [] },
  { name: "Hikvision DS-2CD", type: "camera", rssi: -88, manufacturer: "Hikvision", protocol: "simulated", services: [] },
  { name: "MI TV Stick 4K", type: "smarttv", rssi: -76, manufacturer: "Xiaomi Corporation", protocol: "simulated", services: [] },
  { name: "Arduino Nano 33 BLE", type: "iot", rssi: -80, manufacturer: "Arduino LLC", protocol: "simulated", services: ["0x1800"] },
];

function classifyDevice(name: string): { type: DeviceType; manufacturer: string } {
  const n = name.toLowerCase();
  if (/iphone|samsung|galaxy|pixel|redmi|xiaomi|huawei|tecno|infinix|oppo|vivo|realme|nokia/i.test(name)) return { type: "phone", manufacturer: guessManufacturer(name) };
  if (/macbook|thinkpad|latitude|inspiron|elitebook|surface|xps|omen|zenbook|gram|aspire/i.test(name)) return { type: "laptop", manufacturer: guessManufacturer(name) };
  if (/ipad|tab |galaxy tab|surface go/i.test(name)) return { type: "tablet", manufacturer: guessManufacturer(name) };
  if (/airpod|buds|wh-|wf-|headphone|earphone|headset|bose|jabra|sennheiser|sony wh|sony wf/i.test(name)) return { type: "headphones", manufacturer: guessManufacturer(name) };
  if (/watch|fitbit|garmin|band |mi band/i.test(name)) return { type: "smartwatch", manufacturer: guessManufacturer(name) };
  if (/tv|bravia|chromecast|fire tv|mi tv|mi stick|shield/i.test(name)) return { type: "smarttv", manufacturer: guessManufacturer(name) };
  if (/echo|homepod|speaker|home mini|nest audio|soundbar/i.test(name)) return { type: "speaker", manufacturer: guessManufacturer(name) };
  if (/cam|hikvision|dahua|axis|reolink|wyze/i.test(name)) return { type: "camera", manufacturer: guessManufacturer(name) };
  if (/router|ap |access point|cisco|ubiquiti|tp-link|netgear|asus rt/i.test(name)) return { type: "router", manufacturer: guessManufacturer(name) };
  if (/arduino|esp32|esp8266|raspberry|nodemcu|stm32|nrf52/i.test(name)) return { type: "iot", manufacturer: guessManufacturer(name) };
  return { type: "unknown", manufacturer: "Unknown Manufacturer" };
}

function guessManufacturer(name: string): string {
  if (/apple|iphone|ipad|macbook|airpod|homepod/i.test(name)) return "Apple Inc.";
  if (/samsung|galaxy/i.test(name)) return "Samsung Electronics";
  if (/xiaomi|redmi|poco|mi /i.test(name)) return "Xiaomi Corporation";
  if (/huawei|honor/i.test(name)) return "Huawei Technologies";
  if (/sony|bravia|wh-|wf-/i.test(name)) return "Sony Corporation";
  if (/tecno/i.test(name)) return "Transsion Holdings";
  if (/infinix/i.test(name)) return "Transsion Holdings";
  if (/google|pixel/i.test(name)) return "Google LLC";
  if (/amazon|echo|kindle/i.test(name)) return "Amazon";
  if (/bose/i.test(name)) return "Bose Corporation";
  if (/nokia/i.test(name)) return "HMD Global";
  if (/hikvision/i.test(name)) return "Hikvision";
  if (/cisco/i.test(name)) return "Cisco Systems";
  if (/hp|laserjet/i.test(name)) return "HP Inc.";
  if (/arduino/i.test(name)) return "Arduino LLC";
  return "Unknown Manufacturer";
}

function rssiToDistance(rssi: number): number {
  // Free-space path loss approximation
  const txPower = -59;
  const n = 2.0;
  return Math.pow(10, (txPower - rssi) / (10 * n));
}

function rssiToSignalBars(rssi: number): number {
  if (rssi >= -55) return 5;
  if (rssi >= -65) return 4;
  if (rssi >= -72) return 3;
  if (rssi >= -80) return 2;
  return 1;
}

let simIdx = 0;
function makeSimDevice(overrides: Partial<NearbyDevice> = {}): NearbyDevice {
  const pool = SIMULATED_POOL[simIdx % SIMULATED_POOL.length];
  simIdx++;
  return {
    ...pool,
    id: `sim-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    firstSeen: Date.now(),
    lastSeen: Date.now(),
    angle: Math.random() * 360,
    distanceM: rssiToDistance(pool.rssi),
    flagged: false,
    ...overrides,
  };
}

export const ProximityScannerPanel = () => {
  const [scanState, setScanState] = useState<ScanState>("idle");
  const [devices, setDevices] = useState<NearbyDevice[]>([]);
  const [selected, setSelected] = useState<NearbyDevice | null>(null);
  const [btSupported, setBtSupported] = useState<boolean | null>(null);
  const [activeFilter, setActiveFilter] = useState<DeviceType | "all">("all");
  const [scanCount, setScanCount] = useState(0);
  const [discovering, setDiscovering] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const scanRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const elapsedRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const sweepRef = useRef(0);

  useEffect(() => {
    setBtSupported("bluetooth" in navigator);
    return () => {
      if (scanRef.current) clearInterval(scanRef.current);
      if (elapsedRef.current) clearInterval(elapsedRef.current);
    };
  }, []);

  const startScan = useCallback(() => {
    setScanState("active");
    setElapsedSec(0);
    simIdx = 0;

    // Seed with several simulated devices progressively
    const pool = [...SIMULATED_POOL].sort(() => Math.random() - 0.5).slice(0, 5);
    let added = 0;

    const addNext = () => {
      if (added >= pool.length) {
        clearInterval(scanRef.current!);
        return;
      }
      const d = makeSimDevice(pool[added]);
      setDevices(prev => {
        if (prev.find(p => p.name === d.name)) return prev;
        return [...prev, d];
      });
      setScanCount(c => c + 1);
      added++;
    };

    scanRef.current = setInterval(addNext, 800);

    elapsedRef.current = setInterval(() => {
      setElapsedSec(s => s + 1);
      // Occasionally update RSSI on existing devices to simulate live signal
      setDevices(prev => prev.map(d => ({
        ...d,
        rssi: Math.max(-95, Math.min(-35, d.rssi + Math.floor((Math.random() - 0.5) * 4))),
        lastSeen: Date.now(),
      })));
    }, 1000);
  }, []);

  const stopScan = useCallback(() => {
    if (scanRef.current) clearInterval(scanRef.current);
    if (elapsedRef.current) clearInterval(elapsedRef.current);
    setScanState("active");
  }, []);

  const clearAll = () => {
    setDevices([]);
    setScanCount(0);
    setScanState("idle");
    setSelected(null);
    setElapsedSec(0);
    simIdx = 0;
  };

  const addBluetoothDevice = async () => {
    if (!btSupported) return;
    setDiscovering(true);
    try {
      const bt = await (navigator as any).bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: ["battery_service", "device_information", "generic_access"],
      });
      const classified = classifyDevice(bt.name || "Unknown BT Device");
      const rssi = -55 - Math.floor(Math.random() * 30);
      const newDev: NearbyDevice = {
        id: bt.id || `bt-${Date.now()}`,
        name: bt.name || "Unnamed Bluetooth Device",
        type: classified.type,
        rssi,
        distanceM: rssiToDistance(rssi),
        angle: Math.random() * 360,
        manufacturer: classified.manufacturer,
        protocol: "bluetooth",
        firstSeen: Date.now(),
        lastSeen: Date.now(),
        services: [],
        flagged: false,
        raw: bt,
      };
      setDevices(prev => {
        if (prev.find(d => d.id === newDev.id)) return prev;
        return [...prev, newDev];
      });
      setScanCount(c => c + 1);
      if (scanState === "idle") setScanState("active");
    } catch (e: any) {
      if (e?.name !== "NotFoundError" && e?.name !== "AbortError") {
        console.warn("BT scan error:", e);
      }
    } finally {
      setDiscovering(false);
    }
  };

  const toggleFlag = (id: string) => {
    setDevices(prev => prev.map(d => d.id === id ? { ...d, flagged: !d.flagged } : d));
    if (selected?.id === id) setSelected(prev => prev ? { ...prev, flagged: !prev.flagged } : prev);
  };

  const removeDevice = (id: string) => {
    setDevices(prev => prev.filter(d => d.id !== id));
    if (selected?.id === id) setSelected(null);
  };

  const filtered = activeFilter === "all" ? devices : devices.filter(d => d.type === activeFilter);
  const typeGroups = Object.keys(TYPE_META) as DeviceType[];
  const presentTypes = typeGroups.filter(t => devices.some(d => d.type === t));

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-primary/30 bg-card/60 px-4 py-3 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <div className={cn("h-2.5 w-2.5 rounded-full", scanState === "active" ? "bg-primary animate-pulse" : "bg-muted-foreground")} />
          <span className="font-mono text-[10px] font-bold text-primary uppercase tracking-widest">Proximity Scanner</span>
        </div>
        <div className="flex items-center gap-2 font-mono text-[10px] text-muted-foreground">
          <Signal className="h-3 w-3" />
          {devices.length} device{devices.length !== 1 ? "s" : ""} detected
          {scanState === "active" && <span className="text-primary">· {elapsedSec}s</span>}
        </div>
        {btSupported === true && (
          <span className="flex items-center gap-1 rounded-full border border-success/40 bg-success/10 px-2.5 py-0.5 font-mono text-[9px] text-success">
            <Bluetooth className="h-2.5 w-2.5" /> Bluetooth Ready
          </span>
        )}
        {btSupported === false && (
          <span className="flex items-center gap-1 rounded-full border border-warning/40 bg-warning/10 px-2.5 py-0.5 font-mono text-[9px] text-warning">
            <WifiOff className="h-2.5 w-2.5" /> BT not supported — Simulation Mode
          </span>
        )}
        <div className="ml-auto flex gap-2">
          {devices.length > 0 && (
            <button onClick={clearAll} className="flex items-center gap-1.5 rounded-xl border border-border bg-muted/60 px-3 py-2 font-mono text-[10px] text-muted-foreground hover:bg-muted transition-colors">
              <X className="h-3.5 w-3.5" /> Clear
            </button>
          )}
          {scanState === "idle" ? (
            <button onClick={startScan}
              className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2 font-mono text-[10px] font-bold uppercase tracking-wider text-primary-foreground shadow hover:bg-primary/90 transition-colors">
              <Radar className="h-4 w-4" /> Start Scan
            </button>
          ) : (
            <button onClick={stopScan}
              className="flex items-center gap-2 rounded-xl border border-primary/40 bg-primary/10 px-5 py-2 font-mono text-[10px] font-bold uppercase tracking-wider text-primary hover:bg-primary/20 transition-colors">
              <Activity className="h-4 w-4 animate-pulse" /> Scanning...
            </button>
          )}
          {btSupported && (
            <button onClick={addBluetoothDevice} disabled={discovering}
              className="flex items-center gap-2 rounded-xl border border-info/40 bg-info/10 px-4 py-2 font-mono text-[10px] font-bold text-info hover:bg-info/20 transition-colors disabled:opacity-50">
              {discovering ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Bluetooth className="h-3.5 w-3.5" />}
              Add BT Device
            </button>
          )}
        </div>
      </div>

      {/* Bluetooth info banner */}
      {btSupported && (
        <div className="flex items-start gap-3 rounded-xl border border-info/30 bg-info/8 px-4 py-3">
          <Bluetooth className="h-4 w-4 text-info shrink-0 mt-0.5" />
          <div>
            <p className="font-mono text-[10px] text-info font-bold">Real Bluetooth Discovery Active</p>
            <p className="font-mono text-[9px] text-muted-foreground mt-0.5">
              Click <span className="text-info font-bold">Add BT Device</span> to open the browser Bluetooth picker — it will list all discoverable devices near you (phones, laptops, headsets, smart devices). Each device you select is added to the scanner list. The auto-scan uses simulated intelligence.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {/* Radar display */}
        <div className="xl:col-span-1">
          <div className="rounded-2xl border border-border/50 bg-card/60 overflow-hidden">
            <div className="flex items-center gap-2 border-b border-border/40 px-4 py-2.5">
              <Radar className="h-3.5 w-3.5 text-primary" />
              <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-muted-foreground">Radar View</span>
              <span className="ml-auto font-mono text-[9px] text-muted-foreground">{devices.length} targets</span>
            </div>
            <div className="flex items-center justify-center p-4">
              <RadarDisplay devices={devices} selected={selected} onSelect={setSelected} scanning={scanState === "active"} />
            </div>
          </div>
        </div>

        {/* Device list */}
        <div className="xl:col-span-2 space-y-3">
          {/* Type filters */}
          {presentTypes.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              <button onClick={() => setActiveFilter("all")}
                className={cn("rounded-full border px-3 py-1 font-mono text-[9px] font-bold uppercase transition-all",
                  activeFilter === "all" ? "border-primary/50 bg-primary/20 text-primary" : "border-border text-muted-foreground hover:border-primary/30 hover:text-foreground")}>
                All ({devices.length})
              </button>
              {presentTypes.map(t => {
                const meta = TYPE_META[t];
                const count = devices.filter(d => d.type === t).length;
                return (
                  <button key={t} onClick={() => setActiveFilter(t)}
                    className={cn("flex items-center gap-1 rounded-full border px-3 py-1 font-mono text-[9px] font-bold uppercase transition-all",
                      activeFilter === t ? `border-opacity-50 ${meta.bgColor}` : "border-border text-muted-foreground hover:border-border/80 hover:text-foreground")}>
                    <meta.icon className="h-2.5 w-2.5" /> {meta.label} ({count})
                  </button>
                );
              })}
            </div>
          )}

          {/* Device cards */}
          {scanState === "idle" && devices.length === 0 ? (
            <IdlePlaceholder onStart={startScan} />
          ) : scanState !== "idle" && devices.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border/40 py-12">
              <ScanLine className="h-8 w-8 text-primary animate-pulse" />
              <p className="font-mono text-sm text-muted-foreground">Scanning for nearby devices...</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
              {filtered.map(d => (
                <DeviceCard key={d.id} device={d}
                  isSelected={selected?.id === d.id}
                  onSelect={() => setSelected(selected?.id === d.id ? null : d)}
                  onFlag={() => toggleFlag(d.id)}
                  onRemove={() => removeDevice(d.id)}
                />
              ))}
              {filtered.length === 0 && (
                <p className="text-center font-mono text-[10px] text-muted-foreground py-8">No {activeFilter} devices detected</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Selected device detail */}
      {selected && (
        <DeviceDetail device={selected} onClose={() => setSelected(null)} onFlag={() => toggleFlag(selected.id)} />
      )}
    </div>
  );
};

function RadarDisplay({
  devices, selected, onSelect, scanning,
}: {
  devices: NearbyDevice[];
  selected: NearbyDevice | null;
  onSelect: (d: NearbyDevice) => void;
  scanning: boolean;
}) {
  const SIZE = 260;
  const cx = SIZE / 2;
  const cy = SIZE / 2;
  const maxR = (SIZE / 2) - 14;

  return (
    <div className="relative" style={{ width: SIZE, height: SIZE }}>
      <svg width={SIZE} height={SIZE} className="overflow-visible">
        {/* Radar rings */}
        {[0.25, 0.5, 0.75, 1.0].map((r, i) => (
          <circle key={i} cx={cx} cy={cy} r={maxR * r}
            fill="none" stroke="hsl(var(--border))" strokeWidth="1" opacity={0.4} />
        ))}
        {/* Crosshairs */}
        <line x1={cx} y1={14} x2={cx} y2={SIZE - 14} stroke="hsl(var(--border))" strokeWidth="0.5" opacity={0.3} />
        <line x1={14} y1={cy} x2={SIZE - 14} y2={cy} stroke="hsl(var(--border))" strokeWidth="0.5" opacity={0.3} />

        {/* Sweep cone */}
        {scanning && <RadarSweep cx={cx} cy={cy} r={maxR} />}

        {/* Center dot */}
        <circle cx={cx} cy={cy} r={5} fill="hsl(var(--primary))" opacity={0.9} />
        <circle cx={cx} cy={cy} r={3} fill="white" opacity={0.6} />

        {/* Device blips */}
        {devices.map(d => {
          const meta = TYPE_META[d.type];
          const normDist = Math.min(d.distanceM / 20, 1.0);
          const r = maxR * (0.15 + normDist * 0.8);
          const angleRad = (d.angle * Math.PI) / 180;
          const x = cx + r * Math.cos(angleRad);
          const y = cy + r * Math.sin(angleRad);
          const isSelected = selected?.id === d.id;
          const isFlagged = d.flagged;

          return (
            <g key={d.id} onClick={() => onSelect(d)} style={{ cursor: "pointer" }}>
              {isSelected && (
                <circle cx={x} cy={y} r={12} fill={meta.color} opacity={0.2} className="animate-ping" />
              )}
              {isFlagged && (
                <circle cx={x} cy={y} r={8} fill="#ef4444" opacity={0.3} />
              )}
              <circle cx={x} cy={y} r={isSelected ? 7 : 5}
                fill={isFlagged ? "#ef4444" : meta.color}
                stroke={isSelected ? "white" : "none"}
                strokeWidth={1.5}
                opacity={0.85}
              />
              <circle cx={x} cy={y} r={3} fill="white" opacity={0.5} />
            </g>
          );
        })}
      </svg>

      {/* Range labels */}
      <div className="absolute bottom-2 right-3 font-mono text-[7px] text-muted-foreground space-y-0.5">
        <div>5m</div>
        <div>10m</div>
        <div>20m</div>
      </div>
      <div className="absolute top-2 left-1/2 -translate-x-1/2 font-mono text-[7px] text-primary opacity-60">N</div>
    </div>
  );
}

function RadarSweep({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  const [angle, setAngle] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setAngle(a => (a + 3) % 360), 30);
    return () => clearInterval(id);
  }, []);

  const rad = (angle * Math.PI) / 180;
  const x2 = cx + r * Math.cos(rad);
  const y2 = cy + r * Math.sin(rad);

  return (
    <>
      <defs>
        <radialGradient id="sweepGrad" cx="0%" cy="50%" r="100%">
          <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.6" />
          <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0" />
        </radialGradient>
      </defs>
      <line x1={cx} y1={cy} x2={x2} y2={y2}
        stroke="hsl(var(--primary))" strokeWidth="1.5" opacity={0.8} />
    </>
  );
}

function DeviceCard({
  device, isSelected, onSelect, onFlag, onRemove,
}: {
  device: NearbyDevice;
  isSelected: boolean;
  onSelect: () => void;
  onFlag: () => void;
  onRemove: () => void;
}) {
  const meta = TYPE_META[device.type];
  const bars = rssiToSignalBars(device.rssi);
  const age = Math.round((Date.now() - device.firstSeen) / 1000);

  return (
    <div
      onClick={onSelect}
      className={cn(
        "flex items-center gap-3 rounded-xl border cursor-pointer px-4 py-3 transition-all hover:bg-muted/20",
        isSelected ? "border-primary/50 bg-primary/8" : device.flagged ? "border-destructive/40 bg-destructive/5" : "border-border/50 bg-card/40"
      )}
    >
      {/* Icon */}
      <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border", meta.bgColor)}>
        <meta.icon className="h-4 w-4" />
      </div>

      {/* Name + type */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="font-mono text-[11px] font-bold text-foreground truncate">{device.name}</p>
          {device.protocol === "bluetooth" && (
            <Bluetooth className="h-2.5 w-2.5 text-info shrink-0" />
          )}
          {device.flagged && (
            <span className="rounded border border-destructive/50 bg-destructive/20 px-1 py-0.5 font-mono text-[7px] font-bold text-destructive">FLAGGED</span>
          )}
        </div>
        <p className="font-mono text-[9px] text-muted-foreground">{meta.label} · {device.manufacturer}</p>
      </div>

      {/* Signal */}
      <div className="flex flex-col items-end gap-1 shrink-0">
        <div className="flex gap-0.5 items-end h-3.5">
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className={cn("w-1 rounded-sm", i <= bars ? "bg-success" : "bg-muted")}
              style={{ height: `${i * 20}%` }} />
          ))}
        </div>
        <p className="font-mono text-[8px] text-muted-foreground">{device.rssi} dBm</p>
      </div>

      {/* Distance */}
      <div className="shrink-0 text-right">
        <p className="font-mono text-[10px] font-bold text-foreground">
          {device.distanceM < 1 ? `<1m` : `~${device.distanceM.toFixed(1)}m`}
        </p>
        <p className="font-mono text-[8px] text-muted-foreground">{age < 60 ? `${age}s ago` : `${Math.floor(age / 60)}m ago`}</p>
      </div>

      {/* Actions */}
      <div className="flex gap-1 shrink-0" onClick={e => e.stopPropagation()}>
        <button onClick={onFlag}
          className={cn("rounded p-1.5 transition-colors", device.flagged ? "bg-destructive/20 text-destructive" : "text-muted-foreground hover:text-warning")}>
          <AlertTriangle className="h-3 w-3" />
        </button>
        <button onClick={onRemove} className="rounded p-1.5 text-muted-foreground hover:text-destructive transition-colors">
          <X className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}

function DeviceDetail({ device, onClose, onFlag }: { device: NearbyDevice; onClose: () => void; onFlag: () => void }) {
  const meta = TYPE_META[device.type];
  const bars = rssiToSignalBars(device.rssi);

  return (
    <div className="rounded-2xl border border-primary/30 bg-card/70 backdrop-blur-sm p-5 space-y-4">
      <div className="flex items-start gap-4">
        <div className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2", meta.bgColor)}>
          <meta.icon className="h-6 w-6" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h3 className="font-mono text-sm font-bold text-foreground">{device.name}</h3>
            {device.protocol === "bluetooth" && (
              <span className="flex items-center gap-1 rounded-full border border-info/40 bg-info/10 px-2 py-0.5 font-mono text-[8px] text-info font-bold">
                <Bluetooth className="h-2.5 w-2.5" /> REAL BLUETOOTH
              </span>
            )}
            {device.flagged && (
              <span className="rounded border border-destructive/50 bg-destructive/20 px-2 py-0.5 font-mono text-[8px] font-bold text-destructive">FLAGGED</span>
            )}
          </div>
          <p className="font-mono text-[10px] text-muted-foreground mt-0.5">{meta.label} · {device.manufacturer}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={onFlag}
            className={cn("flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-[9px] font-bold transition-all",
              device.flagged ? "border-destructive/50 bg-destructive/20 text-destructive" : "border-warning/40 bg-warning/10 text-warning hover:bg-warning/20")}>
            <AlertTriangle className="h-3 w-3" />
            {device.flagged ? "Unflag" : "Flag"}
          </button>
          <button onClick={onClose} className="rounded-lg border border-border p-1.5 text-muted-foreground hover:text-foreground transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatBox label="Distance" value={device.distanceM < 1 ? "<1 meter" : `~${device.distanceM.toFixed(1)} m`} color="text-info" />
        <StatBox label="Signal (RSSI)" value={`${device.rssi} dBm`} color={device.rssi > -65 ? "text-success" : "text-warning"} />
        <StatBox label="Protocol" value={device.protocol === "bluetooth" ? "Bluetooth LE" : "Simulated BT"} color="text-primary" />
        <StatBox label="Type" value={meta.label} color="text-foreground" />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-border/50 bg-muted/20 p-3 space-y-1.5">
          <p className="font-mono text-[8px] uppercase tracking-widest text-muted-foreground mb-2">Signal Quality</p>
          <div className="flex items-end gap-1 h-8">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className={cn("flex-1 rounded-sm transition-all", i <= bars ? (bars >= 4 ? "bg-success" : bars >= 3 ? "bg-warning" : "bg-destructive") : "bg-muted")}
                style={{ height: `${i * 20}%` }} />
            ))}
          </div>
          <p className="font-mono text-[9px] text-muted-foreground">{bars === 5 ? "Excellent" : bars === 4 ? "Good" : bars === 3 ? "Fair" : bars === 2 ? "Weak" : "Very Weak"}</p>
        </div>
        <div className="rounded-xl border border-border/50 bg-muted/20 p-3 space-y-1">
          <p className="font-mono text-[8px] uppercase tracking-widest text-muted-foreground mb-2">Device Details</p>
          <Row label="Manufacturer" value={device.manufacturer} />
          <Row label="First seen" value={new Date(device.firstSeen).toLocaleTimeString("en-US", { hour12: false })} />
          <Row label="Last seen" value={new Date(device.lastSeen).toLocaleTimeString("en-US", { hour12: false })} />
          {device.services.length > 0 && (
            <Row label="BT Services" value={device.services.join(", ")} />
          )}
        </div>
      </div>
    </div>
  );
}

function StatBox({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="rounded-xl border border-border/50 bg-muted/20 px-3 py-2.5">
      <p className="font-mono text-[8px] uppercase tracking-widest text-muted-foreground">{label}</p>
      <p className={cn("font-mono text-[11px] font-bold mt-1", color)}>{value}</p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-0.5">
      <span className="font-mono text-[9px] text-muted-foreground uppercase tracking-wider shrink-0">{label}</span>
      <span className="font-mono text-[9px] text-foreground font-medium text-right truncate max-w-[60%]">{value}</span>
    </div>
  );
}

function IdlePlaceholder({ onStart }: { onStart: () => void }) {
  return (
    <div className="rounded-2xl border border-dashed border-border/40 bg-card/20 py-14">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/20 bg-primary/8">
          <Radar className="h-8 w-8 text-primary/50" />
        </div>
        <p className="font-bold text-foreground text-lg">Proximity Scanner</p>
        <p className="max-w-md text-sm text-muted-foreground leading-relaxed">
          Scan for all electronic devices in your vicinity — phones, laptops, tablets,
          headsets, smart TVs, routers, cameras, IoT devices and more.
          Uses <strong className="text-foreground">Web Bluetooth</strong> for real device discovery.
        </p>
        <button onClick={onStart}
          className="mt-2 flex items-center gap-2 rounded-xl bg-primary px-6 py-3 font-mono text-[11px] font-bold uppercase tracking-wider text-primary-foreground shadow hover:bg-primary/90 transition-colors">
          <Radar className="h-4 w-4" /> Start Scanning
        </button>
      </div>
    </div>
  );
}
