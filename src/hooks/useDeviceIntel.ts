import { useState, useEffect } from "react";

export interface IpGeoData {
  ip: string;
  city: string;
  region: string;
  country_name: string;
  country_code: string;
  org: string;
  latitude: number;
  longitude: number;
  timezone: string;
  currency: string;
  calling_code: string;
  asn: string;
}

export interface NetworkInfo {
  effectiveType: string;
  downlink: number;
  rtt: number;
  type: string;
}

export interface BatteryInfo {
  level: number;
  charging: boolean;
  chargingTime: number;
  dischargingTime: number;
}

export interface HardwareInfo {
  cores: number;
  memory: number | null;
  platform: string;
  vendor: string;
  userAgent: string;
  language: string;
  languages: string[];
  screenWidth: number;
  screenHeight: number;
  colorDepth: number;
  pixelRatio: number;
  timezone: string;
  cookiesEnabled: boolean;
  doNotTrack: string | null;
  touchPoints: number;
  deviceType: string;
  os: string;
  browser: string;
  browserVersion: string;
}

export interface WebRtcInfo {
  localIps: string[];
}

export interface DeviceIntel {
  loading: boolean;
  ip: IpGeoData | null;
  network: NetworkInfo | null;
  battery: BatteryInfo | null;
  hardware: HardwareInfo;
  webrtc: WebRtcInfo;
  fingerprint: string;
  collectedAt: string;
}

function parseOS(ua: string): string {
  if (/Windows NT 10/.test(ua)) return "Windows 10/11";
  if (/Windows NT 6.3/.test(ua)) return "Windows 8.1";
  if (/Windows NT 6.1/.test(ua)) return "Windows 7";
  if (/Android/.test(ua)) { const m = ua.match(/Android ([0-9.]+)/); return `Android ${m?.[1] || ""}`; }
  if (/iPhone OS/.test(ua)) { const m = ua.match(/iPhone OS ([0-9_]+)/); return `iOS ${m?.[1]?.replace(/_/g, ".") || ""}`; }
  if (/iPad/.test(ua)) return "iPadOS";
  if (/Mac OS X/.test(ua)) { const m = ua.match(/Mac OS X ([0-9_]+)/); return `macOS ${m?.[1]?.replace(/_/g, ".") || ""}`; }
  if (/Linux/.test(ua)) return "Linux";
  if (/CrOS/.test(ua)) return "ChromeOS";
  return "Unknown OS";
}

function parseBrowser(ua: string): { name: string; version: string } {
  if (/Edg\//.test(ua)) { const m = ua.match(/Edg\/([\d.]+)/); return { name: "Microsoft Edge", version: m?.[1] || "" }; }
  if (/OPR\//.test(ua)) { const m = ua.match(/OPR\/([\d.]+)/); return { name: "Opera", version: m?.[1] || "" }; }
  if (/Firefox\//.test(ua)) { const m = ua.match(/Firefox\/([\d.]+)/); return { name: "Firefox", version: m?.[1] || "" }; }
  if (/Chrome\//.test(ua)) { const m = ua.match(/Chrome\/([\d.]+)/); return { name: "Chrome", version: m?.[1] || "" }; }
  if (/Safari\//.test(ua) && /Version\//.test(ua)) { const m = ua.match(/Version\/([\d.]+)/); return { name: "Safari", version: m?.[1] || "" }; }
  return { name: "Unknown", version: "" };
}

function getDeviceType(ua: string): string {
  if (/Tablet|iPad/.test(ua)) return "Tablet";
  if (/Mobile|Android|iPhone|iPod/.test(ua)) return "Mobile";
  return "Desktop";
}

function collectHardware(): HardwareInfo {
  const ua = navigator.userAgent;
  const browser = parseBrowser(ua);
  return {
    cores: navigator.hardwareConcurrency || 0,
    memory: (navigator as any).deviceMemory ?? null,
    platform: navigator.platform,
    vendor: navigator.vendor || "Unknown",
    userAgent: ua,
    language: navigator.language,
    languages: Array.from(navigator.languages || [navigator.language]),
    screenWidth: screen.width,
    screenHeight: screen.height,
    colorDepth: screen.colorDepth,
    pixelRatio: window.devicePixelRatio,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    cookiesEnabled: navigator.cookieEnabled,
    doNotTrack: navigator.doNotTrack,
    touchPoints: navigator.maxTouchPoints,
    deviceType: getDeviceType(ua),
    os: parseOS(ua),
    browser: browser.name,
    browserVersion: browser.version,
  };
}

function getNetworkInfo(): NetworkInfo | null {
  const conn = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection;
  if (!conn) return null;
  return {
    effectiveType: conn.effectiveType || "unknown",
    downlink: conn.downlink || 0,
    rtt: conn.rtt || 0,
    type: conn.type || "unknown",
  };
}

async function getBatteryInfo(): Promise<BatteryInfo | null> {
  try {
    if (!("getBattery" in navigator)) return null;
    const battery = await (navigator as any).getBattery();
    return {
      level: Math.round(battery.level * 100),
      charging: battery.charging,
      chargingTime: battery.chargingTime,
      dischargingTime: battery.dischargingTime,
    };
  } catch { return null; }
}

async function getWebRtcIps(): Promise<string[]> {
  const ips: string[] = [];
  try {
    const pc = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }] });
    pc.createDataChannel("");
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await new Promise<void>(resolve => {
      const timeout = setTimeout(() => { pc.close(); resolve(); }, 3000);
      pc.onicecandidate = e => {
        if (!e.candidate) { clearTimeout(timeout); pc.close(); resolve(); return; }
        const ipMatch = e.candidate.candidate.match(/\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/);
        if (ipMatch && !ips.includes(ipMatch[0])) ips.push(ipMatch[0]);
      };
    });
  } catch {}
  return ips;
}

function buildFingerprint(hw: HardwareInfo, geo: IpGeoData | null): string {
  const raw = [hw.cores, hw.memory, hw.screenWidth, hw.screenHeight, hw.colorDepth, hw.pixelRatio, hw.browser, hw.os, hw.timezone, geo?.asn || ""].join("|");
  let hash = 0;
  for (let i = 0; i < raw.length; i++) { hash = ((hash << 5) - hash) + raw.charCodeAt(i); hash |= 0; }
  return Math.abs(hash).toString(16).toUpperCase().padStart(8, "0");
}

async function fetchIpGeo(): Promise<IpGeoData | null> {
  try {
    const res = await fetch("https://ipapi.co/json/", { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error("Failed");
    return await res.json();
  } catch { return null; }
}

export function useDeviceIntel(): DeviceIntel {
  const hardware = collectHardware();
  const [loading, setLoading] = useState(true);
  const [ip, setIp] = useState<IpGeoData | null>(null);
  const [battery, setBattery] = useState<BatteryInfo | null>(null);
  const [webrtc, setWebrtc] = useState<WebRtcInfo>({ localIps: [] });
  const [network] = useState<NetworkInfo | null>(getNetworkInfo);
  const [fingerprint, setFingerprint] = useState("--------");
  const [collectedAt] = useState(() => new Date().toISOString());

  useEffect(() => {
    let mounted = true;
    (async () => {
      const [ipData, battData, rtcIps] = await Promise.all([
        fetchIpGeo(),
        getBatteryInfo(),
        getWebRtcIps(),
      ]);
      if (!mounted) return;
      setIp(ipData);
      setBattery(battData);
      setWebrtc({ localIps: rtcIps });
      setFingerprint(buildFingerprint(hardware, ipData));
      setLoading(false);
    })();
    return () => { mounted = false; };
  }, []);

  return { loading, ip, network, battery, hardware, webrtc, fingerprint, collectedAt };
}
