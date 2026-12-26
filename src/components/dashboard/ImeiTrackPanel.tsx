import { useState } from "react";
import {
  Fingerprint,
  Search,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  Loader2,
  AlertCircle,
  X,
} from "lucide-react";
import { logEvent } from "@/lib/api";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface ImeiReport {
  imei: string;
  tac: string;
  snr: string;
  checkDigit: string | null;
  luhnValid: boolean | null;
  valid: boolean;
  manufacturer: string;
  brand: string;
  modelFamily: string;
  modelExample: string;
  origin: string;
  originCode: string;
  flag: string;
  bands: string[];
  os: string;
  category: string;
  estimatedAge: string;
  blacklisted: null;
  stolen: null;
  resolvedAt: string;
}

interface ImeiTrackPanelProps {
  onEventLogged?: () => void;
}

export const ImeiTrackPanel = ({ onEventLogged }: ImeiTrackPanelProps) => {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<ImeiReport | null>(null);
  const [error, setError] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  const handleLookup = async (e?: React.FormEvent, value?: string) => {
    e?.preventDefault();
    const clean = (value ?? input).replace(/[\s-]/g, "");
    if (!clean) return;

    setLoading(true);
    setError("");
    setReport(null);

    try {
      const res = await fetch("/api/imei-track", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imei: clean }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({ error: "Lookup failed" }));
        setError(body.error || "IMEI lookup failed");
        return;
      }

      const data = (await res.json()) as ImeiReport;
      setReport(data);
      setHistory((prev) => [clean, ...prev.filter((n) => n !== clean)].slice(0, 6));

      await logEvent({
        camera_id: "imei-lookup",
        camera_name: "IMEI Lookup",
        camera_location: data.origin || "TAC DB",
        detection_type: "imei_lookup",
        label: `${data.imei} · ${data.brand} ${data.modelFamily} (${data.luhnValid === false ? "Invalid Luhn" : "Valid"})`,
        is_flagged: data.luhnValid === false,
      });
      onEventLogged?.();
    } catch {
      setError("Network error while decoding IMEI.");
    } finally {
      setLoading(false);
    }
  };

  const copyReport = () => {
    if (!report) return;
    navigator.clipboard.writeText(
      `IMEI: ${report.imei}\nTAC: ${report.tac} | SNR: ${report.snr}\nBrand: ${report.brand}\nModel: ${report.modelFamily}\nManufacturer: ${report.manufacturer}\nLuhn valid: ${report.luhnValid === null ? "N/A (14 digits)" : report.luhnValid ? "Yes" : "No"}`
    );
    setCopied(true);
    toast.success("Copied IMEI report");
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="mb-3">
          <h2 className="text-base font-semibold text-foreground">IMEI Decoder & TAC Lookup</h2>
          <p className="text-xs text-muted-foreground">
            Performs instant Luhn check-digit validation and matches the 8-digit TAC against the built-in local table. Dial <span className="font-mono text-foreground">*#06#</span> on a handset to read its IMEI.
          </p>
        </div>

        <form onSubmit={handleLookup} className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Fingerprint className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={input}
              onChange={(e) => setInput(e.target.value.replace(/[^\d-\s]/g, ""))}
              placeholder="Enter 14 or 15 digit IMEI"
              className="h-10 w-full rounded-md border border-border bg-background pl-9 pr-9 font-mono text-sm text-foreground placeholder:text-muted-foreground"
            />
            {input && (
              <button
                type="button"
                aria-label="Clear IMEI"
                onClick={() => {
                  setInput("");
                  setReport(null);
                  setError("");
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-5 text-xs font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50 whitespace-nowrap"
          >
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
            Decode
          </button>
        </form>

        {history.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            <span>Recent:</span>
            {history.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => {
                  setInput(item);
                  handleLookup(undefined, item);
                }}
                className="rounded-md border border-border bg-background px-2 py-0.5 font-mono text-[11px] text-foreground hover:bg-muted"
              >
                {item}
              </button>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {report && (
        <div className="space-y-4 rounded-lg border border-border bg-card p-4">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3">
            <div>
              <p className="font-mono text-lg font-bold text-foreground tabular-nums">
                {report.imei}
              </p>
              <div className="mt-1 flex items-center gap-2 text-xs">
                {report.luhnValid === true && (
                  <span className="inline-flex items-center gap-1 font-medium text-primary">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Valid Luhn check digit
                  </span>
                )}
                {report.luhnValid === false && (
                  <span className="inline-flex items-center gap-1 font-medium text-destructive">
                    <XCircle className="h-3.5 w-3.5" />
                    Invalid Luhn check digit
                  </span>
                )}
                {report.luhnValid === null && (
                  <span className="text-muted-foreground">14-digit IMEI (no check digit)</span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={copyReport}
              className="flex h-8 items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-xs font-medium text-foreground hover:bg-muted"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-primary" /> : <Copy className="h-3.5 w-3.5" />}
              Copy
            </button>
          </div>

          <div className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
            <Row label="TAC (first 8 digits)" value={report.tac} mono />
            <Row label="Serial (SNR)" value={report.snr} mono />
            <Row label="Check digit" value={report.checkDigit ?? "—"} mono />
            <Row label="Manufacturer" value={report.manufacturer} />
            <Row label="Brand" value={report.brand} />
            <Row label="Model family" value={report.modelFamily} />
            <Row label="Category" value={report.category} />
            <Row label="Origin" value={`${report.flag} ${report.origin}`} />
            <Row label="Estimated OS" value={report.os} />
            <Row label="Approx. TAC age" value={report.estimatedAge} />
            <Row label="GSMA blacklist" value="Unavailable (requires EIR access)" muted />
            <Row label="Stolen registry" value="Unavailable (requires police DB)" muted />
          </div>

          {report.bands.length > 0 && (
            <div className="border-t border-border pt-3">
              <p className="mb-1.5 text-xs font-medium text-muted-foreground">Reference bands</p>
              <p className="font-mono text-xs text-foreground">{report.bands.join(" · ")}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

function Row({
  label,
  value,
  mono,
  muted,
}: {
  label: string;
  value: string;
  mono?: boolean;
  muted?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-border/60 py-1.5 text-xs">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span
        className={cn(
          "truncate text-right",
          muted ? "text-muted-foreground" : "text-foreground",
          mono && "font-mono tabular-nums"
        )}
      >
        {value}
      </span>
    </div>
  );
}
