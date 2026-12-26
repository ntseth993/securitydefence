import { useState } from "react";
import { Bluetooth, Loader2, Trash2, AlertCircle, CheckCircle2 } from "lucide-react";
import { logEvent } from "@/lib/api";
import { toast } from "sonner";

interface DiscoveredDevice {
  id: string;
  name: string;
  manufacturerName?: string;
  modelNumber?: string;
  firmwareRevision?: string;
  hardwareRevision?: string;
  softwareRevision?: string;
  batteryLevel?: number;
  services: string[];
  discoveredAt: string;
}

interface GattCharacteristicLike {
  readValue(): Promise<DataView>;
}

interface GattServiceLike {
  uuid: string;
  getCharacteristic(name: string): Promise<GattCharacteristicLike>;
}

interface GattServerLike {
  connected: boolean;
  connect(): Promise<GattServerLike>;
  disconnect(): void;
  getPrimaryService(name: string): Promise<GattServiceLike>;
  getPrimaryServices(): Promise<GattServiceLike[]>;
}

interface BluetoothDeviceLike {
  id: string;
  name?: string;
  gatt?: GattServerLike;
}

interface NavigatorBluetooth extends Navigator {
  bluetooth?: {
    requestDevice(options: {
      acceptAllDevices: boolean;
      optionalServices: string[];
    }): Promise<BluetoothDeviceLike>;
  };
}

function readText(view: DataView): string {
  return new TextDecoder().decode(view.buffer).replace(/\0/g, "").trim();
}

interface ProximityScannerPanelProps {
  onEventLogged?: () => void;
}

export const ProximityScannerPanel = ({ onEventLogged }: ProximityScannerPanelProps) => {
  const navBt = typeof navigator !== "undefined" ? (navigator as NavigatorBluetooth).bluetooth : undefined;
  const btSupported = Boolean(navBt);

  const [scanning, setScanning] = useState(false);
  const [devices, setDevices] = useState<DiscoveredDevice[]>([]);
  const [error, setError] = useState<string | null>(null);

  const discoverDevice = async () => {
    if (!navBt) {
      setError("Web Bluetooth API is not supported in this browser. Use Chrome, Edge, or Opera over HTTPS.");
      return;
    }

    setScanning(true);
    setError(null);

    try {
      const device = await navBt.requestDevice({
        acceptAllDevices: true,
        optionalServices: ["device_information", "battery_service", "generic_access"],
      });

      const entry: DiscoveredDevice = {
        id: device.id,
        name: device.name || "Unnamed BLE Device",
        services: [],
        discoveredAt: new Date().toISOString(),
      };

      if (device.gatt) {
        try {
          const server = await device.gatt.connect();
          try {
            const svcs = await server.getPrimaryServices();
            entry.services = svcs.map((s) => s.uuid);
          } catch {
            // Some devices restrict listing all services
          }

          try {
            const info = await server.getPrimaryService("device_information");
            const fields: Array<
              ["manufacturer_name_string" | "model_number_string" | "firmware_revision_string" | "hardware_revision_string" | "software_revision_string", keyof DiscoveredDevice]
            > = [
              ["manufacturer_name_string", "manufacturerName"],
              ["model_number_string", "modelNumber"],
              ["firmware_revision_string", "firmwareRevision"],
              ["hardware_revision_string", "hardwareRevision"],
              ["software_revision_string", "softwareRevision"],
            ];
            for (const [charName, prop] of fields) {
              try {
                const c = await info.getCharacteristic(charName);
                const val = readText(await c.readValue());
                if (val) {
                  (entry[prop] as string) = val;
                }
              } catch {
                // Characteristic not exposed by this device
              }
            }
          } catch {
            // Device Information service not exposed
          }

          try {
            const batt = await server.getPrimaryService("battery_service");
            const levelChar = await batt.getCharacteristic("battery_level");
            const view = await levelChar.readValue();
            entry.batteryLevel = view.getUint8(0);
          } catch {
            // Battery service not exposed
          }

          server.disconnect();
        } catch {
          // Device paired/selected, GATT connection declined or out of range
        }
      }

      setDevices((prev) => [entry, ...prev.filter((d) => d.id !== entry.id)]);
      toast.success(`Discovered ${entry.name}`);

      await logEvent({
        camera_id: "bluetooth-scan",
        camera_name: "Web Bluetooth",
        camera_location: "Local BLE range",
        detection_type: "bluetooth_scan",
        label: [
          entry.name,
          entry.manufacturerName,
          entry.modelNumber,
          entry.batteryLevel !== undefined ? `Battery ${entry.batteryLevel}%` : null,
        ]
          .filter(Boolean)
          .join(" · "),
      });
      onEventLogged?.();
    } catch (err) {
      if (err instanceof DOMException && err.name === "NotFoundError") {
        // User canceled the device chooser
        return;
      }
      setError(err instanceof Error ? err.message : "Bluetooth scan failed.");
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="text-base font-semibold text-foreground">Bluetooth Proximity Scan</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Uses the browser Web Bluetooth API to pair with nearby BLE hardware and read real GATT characteristics (manufacturer, model, firmware, battery level). Demo mode and simulated radar distance estimates have been removed because browsers do not expose raw RSSI or bearing.
            </p>
          </div>
          <button
            type="button"
            onClick={discoverDevice}
            disabled={!btSupported || scanning}
            className="flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50 whitespace-nowrap"
          >
            {scanning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Bluetooth className="h-3.5 w-3.5" />}
            Scan nearby BLE
          </button>
        </div>

        {!btSupported && (
          <div className="mt-3 flex items-center gap-2 rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-warning">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>Web Bluetooth is not available in this browser or context. Open in Chrome or Edge over HTTPS to scan real hardware.</span>
          </div>
        )}

        {error && (
          <div className="mt-3 flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {devices.length === 0 ? (
        <div className="rounded-lg border border-border bg-card px-6 py-12 text-center">
          <Bluetooth className="mx-auto mb-2 h-8 w-8 text-muted-foreground/40" />
          <p className="text-sm font-medium text-foreground">No Bluetooth devices discovered yet</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Click Scan nearby BLE to open your browser&apos;s hardware chooser and inspect a real device.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {devices.map((d) => (
            <section key={d.id} className="rounded-lg border border-border bg-card p-4">
              <div className="mb-3 flex items-start justify-between gap-2 border-b border-border pb-2.5">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                    <span className="truncate">{d.name}</span>
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                    Discovered {new Date(d.discoveredAt).toLocaleTimeString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDevices((prev) => prev.filter((item) => item.id !== d.id))}
                  aria-label={`Remove ${d.name}`}
                  className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="space-y-1.5 text-xs">
                <Row label="Manufacturer" value={d.manufacturerName || "Not exposed"} />
                <Row label="Model" value={d.modelNumber || "Not exposed"} />
                <Row label="Firmware" value={d.firmwareRevision || "Not exposed"} />
                <Row label="Hardware rev" value={d.hardwareRevision || "Not exposed"} />
                <Row label="Software rev" value={d.softwareRevision || "Not exposed"} />
                <Row
                  label="Battery"
                  value={d.batteryLevel !== undefined ? `${d.batteryLevel}%` : "Not exposed"}
                />
                <Row label="RSSI / Distance" value="Not exposed by Web Bluetooth" />
              </div>

              {d.services.length > 0 && (
                <div className="mt-3 border-t border-border pt-2.5">
                  <p className="mb-1 text-[11px] font-medium text-muted-foreground">
                    Exposed GATT services ({d.services.length})
                  </p>
                  <p className="break-all font-mono text-[11px] text-foreground">
                    {d.services.join(", ")}
                  </p>
                </div>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
};

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className="truncate text-right text-foreground">{value}</span>
    </div>
  );
}
