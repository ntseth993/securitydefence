import { useState, useEffect, useRef, useCallback } from "react";
import {
  Bluetooth, Wifi, Loader2, Radar, Smartphone, Laptop, Headphones,
  Tv2, Watch, Speaker, Cpu, HelpCircle, Radio, Zap, ShieldAlert,
  X, Plus, Signal, Activity, Eye, AlertTriangle, CheckCircle2,
  WifiOff, RefreshCw, ScanLine, Battery, BatteryFull, BatteryMedium,
  BatteryLow, Info, FlaskConical
} from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────

type ScanState = "idle" | "active";
type Environment = "open" | "indoor" | "crowded";

interface GattData {
  manufacturerName?: string;
  modelNumber?: string;
  firmwareRevision?: string;
  hardwareRevision?: string;
  softwareRevision?: string;
  batteryLevel?: number;   // 0-100 or undefined
  appearance?: number;
  readAt: number;
}

interface NearbyDevice {
  id: string;
  name: string;
  type: DeviceType;
  /** dBm — null for real BT devices (browser doesn't expose RSSI) */
  rssi: number | null;
  distanceM: number | null;
  angle: number;
  manufacturer: string;
  protocol: "bluetooth" | "simulated";
  firstSeen: number;
  lastSeen: number;
  services: string[];
  flagged: boolean;
  gatt?: GattData;
  raw?: BluetoothDevice;
}

type DeviceType =
  | "phone" | "laptop" | "tablet" | "headphones"
  | "smartwatch" | "smarttv" | "speaker" | "iot"
  | "router" | "camera" | "unknown";

// ─── Constants ────────────────────────────────────────────────────────────────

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

// Bluetooth GATT appearance category → DeviceType
const APPEARANCE_MAP: Record<number, DeviceType> = {
  64: "phone", 128: "laptop", 192: "laptop", 256: "tablet",
  384: "smartwatch", 448: "smartwatch",
  832: "headphones", 833: "headphones", 960: "speaker",
  768: "router",
};

// Human-readable GATT service names
const GATT_SERVICE_NAMES: Record<string, string> = {
  "0x1800": "Generic Access",
  "0x1801": "Generic Attribute",
  "0x180a": "Device Information",
  "0x180f": "Battery Service",
  "0x1812": "HID (Input Device)",
  "0x110b": "Audio Sink",
  "0x110a": "Audio Source",
  "0x1108": "Headset",
  "0x111e": "Handsfree",
  "0x1115": "PAN",
  "0x1116": "Network Access Point",
  "0x1117": "Group Network",
  "0x180d": "Heart Rate",
  "0x1816": "Cycling Speed",
  "0x1818": "Cycling Power",
  "0x1819": "Location & Navigation",
  "0x181a": "Environmental Sensing",
  "0x181c": "User Data",
};

function gattServiceLabel(uuid: string): string {
  const lower = uuid.toLowerCase();
  return GATT_SERVICE_NAMES[lower] ?? uuid;
}

// Path-loss exponent per environment
const ENV_N: Record<Environment, number> = {
  open: 2.0,
  indoor: 2.7,
  crowded: 3.5,
};

const ENV_LABEL: Record<Environment, string> = {
  open: "Open Space",
  indoor: "Indoor / Office",
  crowded: "Crowded / Urban",
};

// Calibrated TX power at 1m (typical BLE device)
const TX_POWER_DBM = -59;

function rssiToDistance(rssi: number, env: Environment): number {
  const n = ENV_N[env];
  return Math.pow(10, (TX_POWER_DBM - rssi) / (10 * n));
}

function rssiToSignalBars(rssi: number): number {
  if (rssi >= -50) return 5;
  if (rssi >= -60) return 4;
  if (rssi >= -70) return 3;
  if (rssi >= -80) return 2;
  return 1;
}

function rssiQuality(rssi: number): { label: string; color: string } {
  if (rssi >= -50) return { label: "Excellent — very close (<2m)",   color: "text-success" };
  if (rssi >= -60) return { label: "Good — nearby (~2–10m)",          color: "text-success" };
  if (rssi >= -70) return { label: "Fair — moderate range (~10–20m)", color: "text-warning" };
  if (rssi >= -80) return { label: "Weak — far or obstructed (~20–40m)", color: "text-warning" };
  return             { label: "Very weak — edge of range (>40m)",    color: "text-destructive" };
}

function distanceUncertainty(env: Environment): string {
  if (env === "open")    return "±20%";
  if (env === "indoor")  return "±40%";
  return "±60%";
}

// ─── Manufacturer / type inference ────────────────────────────────────────────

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
  if (/jabra/i.test(name)) return "GN Audio A/S";
  if (/lenovo|thinkpad/i.test(name)) return "Lenovo Group";
  if (/dell|latitude|inspiron/i.test(name)) return "Dell Technologies";
  if (/fitbit/i.test(name)) return "Google (Fitbit)";
  if (/garmin/i.test(name)) return "Garmin Ltd.";
  return "Unknown Manufacturer";
}

function classifyDevice(name: string, appearance?: number): { type: DeviceType; manufacturer: string } {
  if (appearance !== undefined && APPEARANCE_MAP[appearance]) {
    return { type: APPEARANCE_MAP[appearance], manufacturer: guessManufacturer(name) };
  }
  const manufacturer = guessManufacturer(name);
  if (/iphone|samsung|galaxy|pixel|redmi|xiaomi|huawei|tecno|infinix|oppo|vivo|realme|nokia/i.test(name)) return { type: "phone", manufacturer };
  if (/macbook|thinkpad|latitude|inspiron|elitebook|surface|xps|omen|zenbook|gram|aspire/i.test(name)) return { type: "laptop", manufacturer };
  if (/ipad|tab |galaxy tab|surface go/i.test(name)) return { type: "tablet", manufacturer };
  if (/airpod|buds|wh-|wf-|headphone|earphone|headset|jabra|sennheiser|bose qc/i.test(name)) return { type: "headphones", manufacturer };
  if (/watch|fitbit|garmin|band |mi band/i.test(name)) return { type: "smartwatch", manufacturer };
  if (/tv|bravia|chromecast|fire tv|mi tv|mi stick|shield/i.test(name)) return { type: "smarttv", manufacturer };
  if (/echo|homepod|speaker|home mini|nest audio|soundbar/i.test(name)) return { type: "speaker", manufacturer };
  if (/cam|hikvision|dahua|axis|reolink|wyze/i.test(name)) return { type: "camera", manufacturer };
  if (/router|ap |access point|cisco|ubiquiti|tp-link|netgear|asus rt/i.test(name)) return { type: "router", manufacturer };
  if (/arduino|esp32|esp8266|raspberry|nodemcu|stm32|nrf52/i.test(name)) return { type: "iot", manufacturer };
  return { type: "unknown", manufacturer };
}

// ─── GATT reader ──────────────────────────────────────────────────────────────

async function readGatt(device: BluetoothDevice): Promise<GattData> {
  const result: GattData = { readAt: Date.now() };
  try {
    const server = await device.gatt!.connect();

    // Device Information Service
    try {
      const svc = await server.getPrimaryService("device_information");
      const tryRead = async (uuid: string): Promise<string | undefined> => {
        try {
          const ch = await svc.getCharacteristic(uuid);
          const val = await ch.readValue();
          return new TextDecoder().decode(val).replace(/\0/g, "").trim();
        } catch { return undefined; }
      };
      result.manufacturerName  = await tryRead("manufacturer_name_string");
      result.modelNumber       = await tryRead("model_number_string");
      result.firmwareRevision  = await tryRead("firmware_revision_string");
      result.hardwareRevision  = await tryRead("hardware_revision_string");
      result.softwareRevision  = await tryRead("software_revision_string");
    } catch { /* service not available */ }

    // Battery Service
    try {
      const svc = await server.getPrimaryService("battery_service");
      const ch = await svc.getCharacteristic("battery_level");
      const val = await ch.readValue();
      result.batteryLevel = val.getUint8(0);
    } catch { /* not available */ }

    // Generic Access — Appearance
    try {
      const svc = await server.getPrimaryService("generic_access");
      const ch = await svc.getCharacteristic("gap.appearance");
      const val = await ch.readValue();
      result.appearance = val.getUint16(0, true);
    } catch { /* not available */ }

    server.disconnect();
  } catch { /* GATT connection failed */ }
  return result;
}

// ─── Demo device pool (used only in explicit demo mode) ──────────────────────

const DEMO_POOL: Omit<NearbyDevice, "id" | "firstSeen" | "lastSeen" | "angle" | "distanceM">[] = [
  { name: "iPhone 15 Pro",         type: "phone",      rssi: -52, manufacturer: "Apple Inc.",           protocol: "simulated", services: ["0x180A", "0x180F"], flagged: false },
  { name: "Samsung Galaxy S24",    type: "phone",      rssi: -61, manufacturer: "Samsung Electronics",  protocol: "simulated", services: ["0x180A"],           flagged: false },
  { name: "MacBook Pro M3",        type: "laptop",     rssi: -44, manufacturer: "Apple Inc.",           protocol: "simulated", services: ["0x1800", "0x1801"], flagged: false },
  { name: "AirPods Pro 2",         type: "headphones", rssi: -58, manufacturer: "Apple Inc.",           protocol: "simulated", services: ["0x180A", "0x180F"], flagged: false },
  { name: "Galaxy Watch 6",        type: "smartwatch", rssi: -67, manufacturer: "Samsung Electronics",  protocol: "simulated", services: ["0x1800"],           flagged: false },
  { name: "Redmi Note 13",         type: "phone",      rssi: -71, manufacturer: "Xiaomi Corporation",   protocol: "simulated", services: ["0x180A"],           flagged: false },
  { name: "Sony WH-1000XM5",       type: "headphones", rssi: -63, manufacturer: "Sony Corporation",     protocol: "simulated", services: ["0x180A"],           flagged: false },
  { name: "Echo Dot (5th Gen)",    type: "speaker",    rssi: -78, manufacturer: "Amazon",               protocol: "simulated", services: [],                   flagged: false },
  { name: "Tecno Camon 30",        type: "phone",      rssi: -74, manufacturer: "Transsion Holdings",   protocol: "simulated", services: ["0x180A"],           flagged: false },
  { name: "Cisco AP-9120",         type: "router",     rssi: -55, manufacturer: "Cisco Systems",        protocol: "simulated", services: [],                   flagged: false },
  { name: "Hikvision DS-2CD2347G2",type: "camera",     rssi: -88, manufacturer: "Hikvision",            protocol: "simulated", services: [],                   flagged: false },
  { name: "Jabra Evolve2 75",      type: "headphones", rssi: -59, manufacturer: "GN Audio A/S",         protocol: "simulated", services: ["0x180A", "0x1812"], flagged: false },
  { name: "Arduino Nano 33 BLE",   type: "iot",        rssi: -80, manufacturer: "Arduino LLC",          protocol: "simulated", services: ["0x1800"],           flagged: false },
  { name: "Pixel 8 Pro",           type: "phone",      rssi: -56, manufacturer: "Google LLC",           protocol: "simulated", services: ["0x180A"],           flagged: false },
  { name: "BRAVIA XR-65A95L",      type: "smarttv",    rssi: -69, manufacturer: "Sony Corporation",     protocol: "simulated", services: [],                   flagged: false },
];

let demoIdx = 0;

// ─── Main component ───────────────────────────────────────────────────────────

export const ProximityScannerPanel = () => {
  const [scanState, setScanState]     = useState<ScanState>("idle");
  const [devices, setDevices]         = useState<NearbyDevice[]>([]);
  const [selected, setSelected]       = useState<NearbyDevice | null>(null);
  const [btSupported, setBtSupported] = useState<boolean | null>(null);
  const [activeFilter, setActiveFilter] = useState<DeviceType | "all">("all");
  const [elapsedSec, setElapsedSec]   = useState(0);
  const [discovering, setDiscovering] = useState(false);
  const [demoMode, setDemoMode]       = useState(false);
  const [environment, setEnvironment] = useState<Environment>("indoor");
  const elapsedRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const demoRef    = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setBtSupported("bluetooth" in navigator);
    return () => {
      if (elapsedRef.current) clearInterval(elapsedRef.current);
      if (demoRef.current)    clearInterval(demoRef.current);
    };
  }, []);

  // Recompute distance when environment changes
  useEffect(() => {
    setDevices(prev => prev.map(d => ({
      ...d,
      distanceM: d.rssi !== null ? rssiToDistance(d.rssi, environment) : null,
    })));
  }, [environment]);

  const startScan = useCallback(() => {
    setScanState("active");
    setElapsedSec(0);
    elapsedRef.current = setInterval(() => setElapsedSec(s => s + 1), 1000);
  }, []);

  const stopScan = useCallback(() => {
    if (elapsedRef.current) clearInterval(elapsedRef.current);
    if (demoRef.current)    { clearInterval(demoRef.current); demoRef.current = null; }
    setScanState("idle");
    setDemoMode(false);
  }, []);

  const clearAll = () => {
    if (elapsedRef.current) clearInterval(elapsedRef.current);
    if (demoRef.current)    { clearInterval(demoRef.current); demoRef.current = null; }
    setDevices([]);
    setScanState("idle");
    setSelected(null);
    setElapsedSec(0);
    setDemoMode(false);
    demoIdx = 0;
  };

  // Load demo devices progressively
  const loadDemoDevices = () => {
    if (demoMode) {
      if (demoRef.current) clearInterval(demoRef.current);
      setDemoMode(false);
      setDevices(prev => prev.filter(d => d.protocol !== "simulated"));
      return;
    }
    setDemoMode(true);
    if (scanState === "idle") startScan();
    demoIdx = 0;
    const pool = [...DEMO_POOL].sort(() => Math.random() - 0.5).slice(0, 8);
    let added = 0;
    demoRef.current = setInterval(() => {
      if (added >= pool.length) { clearInterval(demoRef.current!); return; }
      const src = pool[added++];
      const dist = src.rssi !== null ? rssiToDistance(src.rssi, environment) : null;
      const d: NearbyDevice = {
        ...src,
        id: `sim-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        firstSeen: Date.now(),
        lastSeen: Date.now(),
        angle: Math.random() * 360,
        distanceM: dist,
      };
      setDevices(prev => prev.find(p => p.name === d.name) ? prev : [...prev, d]);
    }, 700);
  };

  // Real Bluetooth discovery via Web BT API + GATT reading
  const discoverRealDevice = async () => {
    if (!btSupported) return;
    setDiscovering(true);
    try {
      const bt = await (navigator as any).bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: [
          "device_information", "battery_service", "generic_access",
          "0x1800", "0x1801", "0x180a", "0x180f", "0x1812",
        ],
      });

      // Read GATT services
      let gatt: GattData | undefined;
      if (bt.gatt) {
        gatt = await readGatt(bt);
      }

      const deviceName = bt.name || "Unnamed Device";
      const classified  = classifyDevice(deviceName, gatt?.appearance);

      const newDev: NearbyDevice = {
        id:           bt.id || `bt-${Date.now()}`,
        name:         deviceName,
        type:         classified.type,
        rssi:         null,   // Web BT API does not expose RSSI
        distanceM:    null,   // Cannot calculate without RSSI
        angle:        Math.random() * 360,
        manufacturer: gatt?.manufacturerName || classified.manufacturer,
        protocol:     "bluetooth",
        firstSeen:    Date.now(),
        lastSeen:     Date.now(),
        services:     [],
        flagged:      false,
        gatt,
        raw:          bt,
      };

      setDevices(prev => {
        if (prev.find(d => d.id === newDev.id)) return prev;
        return [...prev, newDev];
      });
      if (scanState === "idle") startScan();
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
    setSelected(prev => prev?.id === id ? { ...prev, flagged: !prev.flagged } : prev);
  };

  const removeDevice = (id: string) => {
    setDevices(prev => prev.filter(d => d.id !== id));
    if (selected?.id === id) setSelected(null);
  };

  const filtered     = activeFilter === "all" ? devices : devices.filter(d => d.type === activeFilter);
  const presentTypes = (Object.keys(TYPE_META) as DeviceType[]).filter(t => devices.some(d => d.type === t));
  const realCount    = devices.filter(d => d.protocol === "bluetooth").length;
  const simCount     = devices.filter(d => d.protocol === "simulated").length;

  return (
    <div className="space-y-4">

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-primary/30 bg-card/60 px-4 py-3 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <div className={cn("h-2.5 w-2.5 rounded-full", scanState === "active" ? "bg-primary animate-pulse" : "bg-muted-foreground")} />
          <span className="font-mono text-[10px] font-bold text-primary uppercase tracking-widest">Proximity Scanner</span>
        </div>

        <div className="flex items-center gap-3 font-mono text-[10px] text-muted-foreground">
          {realCount > 0 && (
            <span className="flex items-center gap-1 text-info">
              <Bluetooth className="h-3 w-3" />{realCount} real
            </span>
          )}
          {simCount > 0 && (
            <span className="flex items-center gap-1 text-warning">
              <FlaskConical className="h-3 w-3" />{simCount} demo
            </span>
          )}
          {devices.length === 0 && <span>No devices</span>}
          {scanState === "active" && <span className="text-primary">· {elapsedSec}s</span>}
        </div>

        {btSupported === true && (
          <span className="flex items-center gap-1 rounded-full border border-success/40 bg-success/10 px-2.5 py-0.5 font-mono text-[9px] text-success">
            <Bluetooth className="h-2.5 w-2.5" /> Bluetooth Ready
          </span>
        )}
        {btSupported === false && (
          <span className="flex items-center gap-1 rounded-full border border-warning/40 bg-warning/10 px-2.5 py-0.5 font-mono text-[9px] text-warning">
            <WifiOff className="h-2.5 w-2.5" /> BT unavailable
          </span>
        )}

        <div className="ml-auto flex gap-2 flex-wrap">
          {devices.length > 0 && (
            <button onClick={clearAll}
              className="flex items-center gap-1.5 rounded-xl border border-border bg-muted/60 px-3 py-2 font-mono text-[10px] text-muted-foreground hover:bg-muted transition-colors">
              <X className="h-3.5 w-3.5" /> Clear
            </button>
          )}

          {/* Demo mode toggle */}
          <button onClick={loadDemoDevices}
            className={cn(
              "flex items-center gap-1.5 rounded-xl border px-3 py-2 font-mono text-[10px] font-bold transition-colors",
              demoMode
                ? "border-warning/50 bg-warning/15 text-warning hover:bg-warning/25"
                : "border-border bg-muted/40 text-muted-foreground hover:bg-muted"
            )}>
            <FlaskConical className="h-3.5 w-3.5" />
            {demoMode ? "Demo On" : "Demo"}
          </button>

          {scanState === "idle" ? (
            <button onClick={startScan}
              className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2 font-mono text-[10px] font-bold uppercase tracking-wider text-primary-foreground shadow hover:bg-primary/90 transition-colors">
              <Radar className="h-4 w-4" /> Start Scan
            </button>
          ) : (
            <button onClick={stopScan}
              className="flex items-center gap-2 rounded-xl border border-primary/40 bg-primary/10 px-5 py-2 font-mono text-[10px] font-bold uppercase tracking-wider text-primary hover:bg-primary/20 transition-colors">
              <Activity className="h-4 w-4 animate-pulse" /> Stop
            </button>
          )}

          {btSupported && (
            <button onClick={discoverRealDevice} disabled={discovering}
              className="flex items-center gap-2 rounded-xl border border-info/40 bg-info/10 px-4 py-2 font-mono text-[10px] font-bold text-info hover:bg-info/20 transition-colors disabled:opacity-50">
              {discovering ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Bluetooth className="h-3.5 w-3.5" />}
              Discover
            </button>
          )}
        </div>
      </div>

      {/* ── How-it-works banner ────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {btSupported && (
          <div className="flex items-start gap-3 rounded-xl border border-info/30 bg-info/8 px-4 py-3">
            <Bluetooth className="h-4 w-4 text-info shrink-0 mt-0.5" />
            <div>
              <p className="font-mono text-[10px] text-info font-bold">Real Bluetooth Discovery</p>
              <p className="font-mono text-[9px] text-muted-foreground mt-0.5 leading-relaxed">
                <strong className="text-info">Discover</strong> opens the native browser Bluetooth picker.
                On connect, the scanner reads GATT Device Information (manufacturer, model, firmware) and battery level directly from the device over BLE.
                <br /><span className="text-warning">Note: Browser does not expose RSSI — distance unavailable for real devices.</span>
              </p>
            </div>
          </div>
        )}
        <div className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/8 px-4 py-3">
          <FlaskConical className="h-4 w-4 text-warning shrink-0 mt-0.5" />
          <div>
            <p className="font-mono text-[10px] text-warning font-bold">Demo Mode</p>
            <p className="font-mono text-[9px] text-muted-foreground mt-0.5 leading-relaxed">
              Loads realistic sample devices with real-world RSSI values and GATT service profiles. Distance uses the <strong className="text-foreground">path-loss model</strong> below — calibrated by environment type.
              All demo devices are clearly marked <span className="text-warning font-bold">[DEMO]</span>.
            </p>
          </div>
        </div>
      </div>

      {/* ── Environment selector (affects distance calculation) ────────────── */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border/50 bg-card/40 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Signal className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="font-mono text-[9px] uppercase tracking-widest text-muted-foreground">Distance Model</span>
        </div>
        {(["open", "indoor", "crowded"] as Environment[]).map(env => (
          <button key={env} onClick={() => setEnvironment(env)}
            className={cn(
              "rounded-lg border px-3 py-1 font-mono text-[9px] uppercase tracking-wider transition-all",
              environment === env
                ? "border-primary/50 bg-primary/20 text-primary"
                : "border-border text-muted-foreground hover:border-border/80 hover:text-foreground"
            )}>
            {ENV_LABEL[env]}
          </button>
        ))}
        <span className="font-mono text-[8px] text-muted-foreground ml-auto">
          n={ENV_N[environment]} path-loss · uncertainty {distanceUncertainty(environment)}
        </span>
      </div>

      {/* ── Main grid ─────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">

        {/* Radar */}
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
            <div className="border-t border-border/30 px-3 py-2">
              <p className="font-mono text-[8px] text-muted-foreground text-center leading-relaxed">
                Angles are arbitrary — BT has no direction data.<br />
                Rings: 5m / 10m / 20m (estimated, {ENV_LABEL[environment].toLowerCase()})
              </p>
            </div>
          </div>
        </div>

        {/* Device list */}
        <div className="xl:col-span-2 space-y-3">
          {presentTypes.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              <button onClick={() => setActiveFilter("all")}
                className={cn("rounded-full border px-3 py-1 font-mono text-[9px] font-bold uppercase transition-all",
                  activeFilter === "all" ? "border-primary/50 bg-primary/20 text-primary" : "border-border text-muted-foreground hover:border-primary/30 hover:text-foreground")}>
                All ({devices.length})
              </button>
              {presentTypes.map(t => {
                const meta  = TYPE_META[t];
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

          {scanState === "idle" && devices.length === 0 ? (
            <IdlePlaceholder onStart={startScan} onDemo={loadDemoDevices} btSupported={!!btSupported} onDiscover={discoverRealDevice} />
          ) : scanState !== "idle" && devices.length === 0 ? (
            <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-border/40 py-12">
              <ScanLine className="h-8 w-8 text-primary animate-pulse" />
              <p className="font-mono text-sm text-muted-foreground">Scanner active — no devices found yet</p>
              {btSupported && (
                <button onClick={discoverRealDevice} disabled={discovering}
                  className="flex items-center gap-2 rounded-xl border border-info/40 bg-info/15 px-5 py-2.5 font-mono text-[10px] font-bold text-info hover:bg-info/25 transition-colors">
                  <Bluetooth className="h-4 w-4" /> Discover a real Bluetooth device
                </button>
              )}
              <button onClick={loadDemoDevices}
                className="flex items-center gap-2 rounded-xl border border-warning/40 bg-warning/10 px-5 py-2 font-mono text-[10px] font-bold text-warning hover:bg-warning/20 transition-colors">
                <FlaskConical className="h-3.5 w-3.5" /> Load demo devices
              </button>
            </div>
          ) : (
            <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
              {filtered.map(d => (
                <DeviceCard key={d.id} device={d} environment={environment}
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

      {/* ── Selected device detail ─────────────────────────────────────────── */}
      {selected && (
        <DeviceDetail device={selected} environment={environment}
          onClose={() => setSelected(null)}
          onFlag={() => toggleFlag(selected.id)}
        />
      )}
    </div>
  );
};

// ─── Radar display ────────────────────────────────────────────────────────────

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
        {[0.25, 0.5, 0.75, 1.0].map((r, i) => (
          <circle key={i} cx={cx} cy={cy} r={maxR * r}
            fill="none" stroke="hsl(var(--border))" strokeWidth="1" opacity={0.4} />
        ))}
        <line x1={cx} y1={14} x2={cx} y2={SIZE - 14} stroke="hsl(var(--border))" strokeWidth="0.5" opacity={0.3} />
        <line x1={14} y1={cy} x2={SIZE - 14} y2={cy} stroke="hsl(var(--border))" strokeWidth="0.5" opacity={0.3} />

        {scanning && <RadarSweep cx={cx} cy={cy} r={maxR} />}

        <circle cx={cx} cy={cy} r={5} fill="hsl(var(--primary))" opacity={0.9} />
        <circle cx={cx} cy={cy} r={3} fill="white" opacity={0.6} />

        {devices.map(d => {
          const meta = TYPE_META[d.type];
          // Use RSSI-based distance if available, else place at edge (BT range max)
          const normDist = d.distanceM !== null
            ? Math.min(d.distanceM / 20, 1.0)
            : 0.85;
          const r = maxR * (0.15 + normDist * 0.8);
          const angleRad = (d.angle * Math.PI) / 180;
          const x = cx + r * Math.cos(angleRad);
          const y = cy + r * Math.sin(angleRad);
          const isSelected = selected?.id === d.id;
          const isFlagged  = d.flagged;
          const isReal     = d.protocol === "bluetooth";

          return (
            <g key={d.id} onClick={() => onSelect(d)} style={{ cursor: "pointer" }}>
              {isSelected && (
                <circle cx={x} cy={y} r={12} fill={meta.color} opacity={0.2} className="animate-ping" />
              )}
              {isFlagged && (
                <circle cx={x} cy={y} r={8} fill="#ef4444" opacity={0.3} />
              )}
              {/* Real devices: solid. Demo: hollow ring */}
              {isReal ? (
                <circle cx={x} cy={y} r={isSelected ? 7 : 5}
                  fill={isFlagged ? "#ef4444" : meta.color}
                  stroke={isSelected ? "white" : "none"}
                  strokeWidth={1.5} opacity={0.9} />
              ) : (
                <circle cx={x} cy={y} r={isSelected ? 7 : 5}
                  fill="none"
                  stroke={isFlagged ? "#ef4444" : meta.color}
                  strokeWidth={1.5} opacity={0.7} strokeDasharray="2 2" />
              )}
              <circle cx={x} cy={y} r={2.5} fill="white" opacity={isReal ? 0.6 : 0.3} />
            </g>
          );
        })}
      </svg>

      <div className="absolute bottom-2 right-3 font-mono text-[7px] text-muted-foreground space-y-0.5 text-right">
        <div>5m</div>
        <div>10m</div>
        <div>20m</div>
      </div>
      <div className="absolute top-2 left-1/2 -translate-x-1/2 font-mono text-[7px] text-primary opacity-60">N</div>

      {/* Legend */}
      <div className="absolute bottom-2 left-2 space-y-0.5">
        <div className="flex items-center gap-1">
          <svg width="10" height="10"><circle cx="5" cy="5" r="4" fill="#0ea5e9" /></svg>
          <span className="font-mono text-[7px] text-muted-foreground">Real</span>
        </div>
        <div className="flex items-center gap-1">
          <svg width="10" height="10"><circle cx="5" cy="5" r="3.5" fill="none" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="2 2" /></svg>
          <span className="font-mono text-[7px] text-muted-foreground">Demo</span>
        </div>
      </div>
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
  const x2  = cx + r * Math.cos(rad);
  const y2  = cy + r * Math.sin(rad);
  return (
    <line x1={cx} y1={cy} x2={x2} y2={y2}
      stroke="hsl(var(--primary))" strokeWidth="1.5" opacity={0.8} />
  );
}

// ─── Device card ──────────────────────────────────────────────────────────────

function DeviceCard({
  device, isSelected, onSelect, onFlag, onRemove, environment,
}: {
  device: NearbyDevice;
  isSelected: boolean;
  onSelect: () => void;
  onFlag: () => void;
  onRemove: () => void;
  environment: Environment;
}) {
  const meta = TYPE_META[device.type];
  const bars = device.rssi !== null ? rssiToSignalBars(device.rssi) : 0;
  const age  = Math.round((Date.now() - device.firstSeen) / 1000);
  const isReal = device.protocol === "bluetooth";

  return (
    <div
      onClick={onSelect}
      className={cn(
        "flex items-center gap-3 rounded-xl border cursor-pointer px-4 py-3 transition-all hover:bg-muted/20",
        isSelected ? "border-primary/50 bg-primary/8"
          : device.flagged ? "border-destructive/40 bg-destructive/5"
          : "border-border/50 bg-card/40"
      )}
    >
      {/* Icon */}
      <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border", meta.bgColor)}>
        <meta.icon className="h-4 w-4" />
      </div>

      {/* Name + badges */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <p className="font-mono text-[11px] font-bold text-foreground truncate">{device.name}</p>
          {isReal ? (
            <span className="flex items-center gap-0.5 rounded border border-info/50 bg-info/15 px-1 py-0.5 font-mono text-[7px] font-bold text-info">
              <Bluetooth className="h-2 w-2" /> REAL
            </span>
          ) : (
            <span className="rounded border border-warning/40 bg-warning/10 px-1 py-0.5 font-mono text-[7px] font-bold text-warning">DEMO</span>
          )}
          {device.flagged && (
            <span className="rounded border border-destructive/50 bg-destructive/20 px-1 py-0.5 font-mono text-[7px] font-bold text-destructive">FLAGGED</span>
          )}
          {device.gatt?.batteryLevel !== undefined && (
            <BatteryBadge level={device.gatt.batteryLevel} />
          )}
        </div>
        <p className="font-mono text-[9px] text-muted-foreground">{meta.label} · {device.manufacturer}</p>
      </div>

      {/* Signal */}
      <div className="flex flex-col items-end gap-1 shrink-0">
        {device.rssi !== null ? (
          <>
            <div className="flex gap-0.5 items-end h-3.5">
              {[1, 2, 3, 4, 5].map(i => (
                <div key={i} className={cn("w-1 rounded-sm", i <= bars ? "bg-success" : "bg-muted")}
                  style={{ height: `${i * 20}%` }} />
              ))}
            </div>
            <p className="font-mono text-[8px] text-muted-foreground">{device.rssi} dBm</p>
          </>
        ) : (
          <p className="font-mono text-[8px] text-muted-foreground text-right">RSSI<br />N/A</p>
        )}
      </div>

      {/* Distance */}
      <div className="shrink-0 text-right min-w-[52px]">
        {device.distanceM !== null ? (
          <>
            <p className="font-mono text-[10px] font-bold text-foreground">
              {device.distanceM < 1 ? `<1m` : `~${device.distanceM.toFixed(1)}m`}
            </p>
            <p className="font-mono text-[7px] text-muted-foreground">{distanceUncertainty(environment)}</p>
          </>
        ) : (
          <>
            <p className="font-mono text-[9px] text-info font-bold">BT range</p>
            <p className="font-mono text-[7px] text-muted-foreground">~10m max</p>
          </>
        )}
        <p className="font-mono text-[7px] text-muted-foreground">{age < 60 ? `${age}s ago` : `${Math.floor(age / 60)}m ago`}</p>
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

// ─── Battery badge ────────────────────────────────────────────────────────────

function BatteryBadge({ level }: { level: number }) {
  const color  = level > 50 ? "text-success border-success/40 bg-success/10"
               : level > 20 ? "text-warning border-warning/40 bg-warning/10"
               : "text-destructive border-destructive/40 bg-destructive/10";
  const Icon   = level > 60 ? BatteryFull : level > 20 ? BatteryMedium : BatteryLow;
  return (
    <span className={cn("flex items-center gap-0.5 rounded border px-1 py-0.5 font-mono text-[7px] font-bold", color)}>
      <Icon className="h-2.5 w-2.5" />{level}%
    </span>
  );
}

// ─── Device detail panel ──────────────────────────────────────────────────────

function DeviceDetail({ device, environment, onClose, onFlag }: {
  device: NearbyDevice;
  environment: Environment;
  onClose: () => void;
  onFlag: () => void;
}) {
  const meta    = TYPE_META[device.type];
  const bars    = device.rssi !== null ? rssiToSignalBars(device.rssi) : 0;
  const quality = device.rssi !== null ? rssiQuality(device.rssi) : null;
  const isReal  = device.protocol === "bluetooth";

  return (
    <div className="rounded-2xl border border-primary/30 bg-card/70 backdrop-blur-sm p-5 space-y-4">

      {/* Header */}
      <div className="flex items-start gap-4">
        <div className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2", meta.bgColor)}>
          <meta.icon className="h-6 w-6" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-mono text-sm font-bold text-foreground">{device.name}</h3>
            {isReal ? (
              <span className="flex items-center gap-1 rounded-full border border-info/40 bg-info/10 px-2 py-0.5 font-mono text-[8px] font-bold text-info">
                <Bluetooth className="h-2.5 w-2.5" /> REAL DEVICE
              </span>
            ) : (
              <span className="flex items-center gap-1 rounded-full border border-warning/40 bg-warning/10 px-2 py-0.5 font-mono text-[8px] font-bold text-warning">
                <FlaskConical className="h-2.5 w-2.5" /> DEMO DATA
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
              device.flagged
                ? "border-destructive/50 bg-destructive/20 text-destructive"
                : "border-warning/40 bg-warning/10 text-warning hover:bg-warning/20")}>
            <AlertTriangle className="h-3 w-3" />{device.flagged ? "Unflag" : "Flag"}
          </button>
          <button onClick={onClose} className="rounded-lg border border-border p-1.5 text-muted-foreground hover:text-foreground transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Stat boxes */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatBox label="Distance"
          value={device.distanceM !== null
            ? (device.distanceM < 1 ? "<1 meter" : `~${device.distanceM.toFixed(1)} m`)
            : "BT range"}
          sub={device.distanceM !== null ? distanceUncertainty(environment) : "~10m max (BT)"}
          color="text-info" />
        <StatBox label="Signal (RSSI)"
          value={device.rssi !== null ? `${device.rssi} dBm` : "Not exposed"}
          sub={device.rssi !== null ? quality?.label.split("—")[0].trim() ?? "" : "Browser privacy"}
          color={device.rssi !== null ? (device.rssi > -65 ? "text-success" : "text-warning") : "text-muted-foreground"} />
        <StatBox label="Protocol"
          value={isReal ? "Bluetooth LE" : "Simulated BT"}
          sub={isReal ? "Web Bluetooth API" : "Demo mode only"}
          color={isReal ? "text-info" : "text-warning"} />
        <StatBox label="Device Type"
          value={meta.label}
          sub={`${device.protocol === "bluetooth" ? "GATT classified" : "Name-based"}`}
          color="text-foreground" />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

        {/* Signal quality panel */}
        <div className="rounded-xl border border-border/50 bg-muted/20 p-3 space-y-2">
          <p className="font-mono text-[8px] uppercase tracking-widest text-muted-foreground">Signal Quality</p>
          {device.rssi !== null ? (
            <>
              <div className="flex items-end gap-1 h-8">
                {[1, 2, 3, 4, 5].map(i => (
                  <div key={i}
                    className={cn("flex-1 rounded-sm transition-all",
                      i <= bars ? (bars >= 4 ? "bg-success" : bars >= 3 ? "bg-warning" : "bg-destructive") : "bg-muted")}
                    style={{ height: `${i * 20}%` }} />
                ))}
              </div>
              <p className={cn("font-mono text-[9px] font-semibold", quality?.color)}>{quality?.label}</p>
              <div className="space-y-0.5 mt-1">
                <Row label="Raw RSSI"      value={`${device.rssi} dBm`} />
                <Row label="TX power ref"  value={`${TX_POWER_DBM} dBm @ 1m`} />
                <Row label="Path-loss n"   value={`${ENV_N[environment]} (${ENV_LABEL[environment].toLowerCase()})`} />
                <Row label="Est. distance" value={device.distanceM !== null ? `${device.distanceM.toFixed(2)} m ± ${distanceUncertainty(environment)}` : "N/A"} />
              </div>
            </>
          ) : (
            <div className="space-y-2">
              <div className="flex items-start gap-2 rounded-lg border border-info/30 bg-info/8 px-3 py-2">
                <Info className="h-3 w-3 text-info shrink-0 mt-0.5" />
                <p className="font-mono text-[9px] text-info leading-relaxed">
                  Web Bluetooth API does not expose RSSI for security / privacy reasons. Distance calculation is not possible for real devices discovered this way.
                </p>
              </div>
              <p className="font-mono text-[9px] text-muted-foreground">Device is within Bluetooth LE range (~10m) since it was successfully discovered.</p>
            </div>
          )}
        </div>

        {/* GATT / device info panel */}
        <div className="rounded-xl border border-border/50 bg-muted/20 p-3 space-y-1">
          <div className="flex items-center gap-2 mb-2">
            <p className="font-mono text-[8px] uppercase tracking-widest text-muted-foreground">
              {isReal && device.gatt ? "GATT Device Information" : "Device Details"}
            </p>
            {isReal && device.gatt && (
              <span className="rounded border border-success/40 bg-success/10 px-1.5 py-0.5 font-mono text-[7px] text-success font-bold">LIVE READ</span>
            )}
          </div>
          {device.gatt?.manufacturerName && <Row label="Manufacturer"    value={device.gatt.manufacturerName} />}
          {device.gatt?.modelNumber      && <Row label="Model"           value={device.gatt.modelNumber} />}
          {device.gatt?.firmwareRevision && <Row label="Firmware"        value={device.gatt.firmwareRevision} />}
          {device.gatt?.hardwareRevision && <Row label="Hardware Rev"    value={device.gatt.hardwareRevision} />}
          {device.gatt?.softwareRevision && <Row label="Software Rev"    value={device.gatt.softwareRevision} />}
          {device.gatt?.batteryLevel !== undefined && (
            <Row label="Battery" value={`${device.gatt.batteryLevel}%`} />
          )}
          {isReal && device.gatt && !device.gatt.manufacturerName && !device.gatt.modelNumber && (
            <p className="font-mono text-[9px] text-muted-foreground">Device did not expose Device Information Service (GATT 0x180A).</p>
          )}
          {!isReal && (
            <>
              <Row label="Manufacturer" value={device.manufacturer} />
              {device.gatt?.batteryLevel !== undefined && <Row label="Battery" value={`${device.gatt.batteryLevel}%`} />}
            </>
          )}
          <Row label="First seen" value={new Date(device.firstSeen).toLocaleTimeString("en-US", { hour12: false })} />
          <Row label="Last seen"  value={new Date(device.lastSeen).toLocaleTimeString("en-US", { hour12: false })} />
          {device.services.length > 0 && (
            <div className="mt-2 space-y-0.5">
              <p className="font-mono text-[8px] uppercase tracking-widest text-muted-foreground">BT Services</p>
              {device.services.map(s => (
                <div key={s} className="flex items-center justify-between">
                  <span className="font-mono text-[8px] text-muted-foreground">{s}</span>
                  <span className="font-mono text-[8px] text-foreground">{gattServiceLabel(s)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Stat box ─────────────────────────────────────────────────────────────────

function StatBox({ label, value, sub, color }: { label: string; value: string; sub?: string; color: string }) {
  return (
    <div className="rounded-xl border border-border/50 bg-muted/20 px-3 py-2.5">
      <p className="font-mono text-[8px] uppercase tracking-widest text-muted-foreground">{label}</p>
      <p className={cn("font-mono text-[11px] font-bold mt-1", color)}>{value}</p>
      {sub && <p className="font-mono text-[8px] text-muted-foreground mt-0.5">{sub}</p>}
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

// ─── Idle placeholder ─────────────────────────────────────────────────────────

function IdlePlaceholder({ onStart, onDemo, btSupported, onDiscover }: {
  onStart: () => void;
  onDemo: () => void;
  btSupported: boolean;
  onDiscover: () => void;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-border/40 bg-card/20 py-10 px-6">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/20 bg-primary/8">
          <Radar className="h-8 w-8 text-primary/50" />
        </div>
        <p className="font-bold text-foreground text-lg">Proximity Scanner</p>
        <p className="max-w-md text-sm text-muted-foreground leading-relaxed">
          Detect nearby Bluetooth devices. Real devices are discovered via the Web Bluetooth API —
          manufacturer, model, firmware and battery level are read directly from the device over BLE.
        </p>

        <div className="mt-2 max-w-sm rounded-xl border border-border/50 bg-muted/30 px-4 py-3 text-left w-full">
          <p className="font-mono text-[9px] text-muted-foreground uppercase tracking-wider mb-2">Capabilities</p>
          <div className="space-y-1">
            <p className="font-mono text-[10px] text-success">✓ Real Bluetooth device discovery (Web BT API)</p>
            <p className="font-mono text-[10px] text-success">✓ GATT service read: manufacturer, model, firmware</p>
            <p className="font-mono text-[10px] text-success">✓ Battery level (if device exposes it)</p>
            <p className="font-mono text-[10px] text-success">✓ Physics-based distance model (path-loss)</p>
            <p className="font-mono text-[10px] text-warning">~ Distance only available for demo devices (RSSI)</p>
            <p className="font-mono text-[10px] text-muted-foreground">✗ RSSI from real devices (blocked by browser)</p>
            <p className="font-mono text-[10px] text-muted-foreground">✗ Device direction / bearing</p>
          </div>
        </div>

        <div className="flex gap-3 mt-2 flex-wrap justify-center">
          {btSupported && (
            <button onClick={onDiscover}
              className="flex items-center gap-2 rounded-xl border border-info/40 bg-info/15 px-5 py-2.5 font-mono text-[10px] font-bold text-info hover:bg-info/25 transition-colors">
              <Bluetooth className="h-4 w-4" /> Discover Real Device
            </button>
          )}
          <button onClick={onDemo}
            className="flex items-center gap-2 rounded-xl border border-warning/40 bg-warning/10 px-5 py-2.5 font-mono text-[10px] font-bold text-warning hover:bg-warning/20 transition-colors">
            <FlaskConical className="h-4 w-4" /> Load Demo Devices
          </button>
        </div>
      </div>
    </div>
  );
}
