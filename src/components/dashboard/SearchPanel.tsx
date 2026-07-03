import { useState, useEffect } from "react";
import { Search, Filter, Loader2, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { User, MapPin, FileText, Shield, AlertTriangle } from "lucide-react";

export interface WatchlistPerson {
  id: string;
  full_name: string;
  national_id: string | null;
  age: number | null;
  gender: string | null;
  nationality: string | null;
  address: string | null;
  criminal_record: string | null;
  is_flagged: boolean;
  photo_url: string | null;
  notes: string | null;
  created_at: string;
}

export const SearchPanel = () => {
  const [query, setQuery] = useState("");
  const [filterFlagged, setFilterFlagged] = useState(false);
  const [persons, setPersons] = useState<WatchlistPerson[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadPersons = () => {
    setLoading(true);
    setError("");
    fetch("/api/persons", { credentials: "include" })
      .then(r => {
        if (!r.ok) throw new Error("Failed to load");
        return r.json();
      })
      .then(data => {
        setPersons(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => {
        setError("Failed to load watchlist — check your connection");
        setLoading(false);
      });
  };

  useEffect(() => { loadPersons(); }, []);

  const filtered = persons.filter((p) => {
    const matchesQuery =
      !query ||
      p.full_name.toLowerCase().includes(query.toLowerCase()) ||
      (p.national_id || "").toLowerCase().includes(query.toLowerCase()) ||
      (p.nationality || "").toLowerCase().includes(query.toLowerCase());
    const matchesFlag = !filterFlagged || p.is_flagged;
    return matchesQuery && matchesFlag;
  });

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by name, ID, or nationality..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-9 w-full rounded-lg border border-border bg-muted pl-9 pr-4 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
        <button
          onClick={() => setFilterFlagged(!filterFlagged)}
          className={cn(
            "flex h-9 items-center gap-1.5 rounded-lg border px-3 font-mono text-[10px] font-semibold uppercase tracking-wider transition-colors",
            filterFlagged
              ? "border-alert/40 bg-alert/20 text-alert"
              : "border-border bg-muted text-muted-foreground hover:text-foreground"
          )}
        >
          <Filter className="h-3 w-3" />
          Flagged
        </button>
        <button
          onClick={loadPersons}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground hover:text-foreground transition-colors"
          title="Refresh"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
        </button>
      </div>

      {loading && (
        <div className="flex items-center justify-center gap-2 rounded-lg border border-border bg-card py-10">
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          <span className="font-mono text-xs text-muted-foreground">Loading watchlist...</span>
        </div>
      )}

      {error && !loading && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 py-6 text-center">
          <p className="font-mono text-xs text-destructive">{error}</p>
        </div>
      )}

      {!loading && !error && (
        <div className="space-y-2">
          {filtered.length === 0 ? (
            <div className="rounded-lg border border-border bg-card py-10 text-center">
              <User className="mx-auto mb-2 h-8 w-8 text-muted-foreground/40" />
              <p className="font-mono text-xs text-muted-foreground">
                {persons.length === 0
                  ? "No persons in watchlist — add them via the Watchlist panel"
                  : "No records match your search"}
              </p>
            </div>
          ) : (
            filtered.map((p) => <WatchlistPersonCard key={p.id} person={p} />)
          )}
        </div>
      )}
    </div>
  );
};

function WatchlistPersonCard({ person }: { person: WatchlistPerson }) {
  return (
    <div className={cn(
      "cursor-default rounded-lg border bg-card p-4 transition-all hover:border-primary/40",
      person.is_flagged && "border-alert/40 hover:border-alert/60"
    )}>
      <div className="flex gap-4">
        <div className={cn(
          "flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border",
          person.is_flagged ? "border-alert/40 bg-alert/10" : "border-border bg-muted"
        )}>
          <User className={cn("h-8 w-8", person.is_flagged ? "text-alert" : "text-muted-foreground")} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="truncate text-sm font-bold text-foreground">{person.full_name}</h3>
            {person.is_flagged && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-sm border border-alert/30 bg-alert/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-alert">
                <AlertTriangle className="h-3 w-3" />
                FLAGGED
              </span>
            )}
          </div>

          <div className="mt-1.5 grid grid-cols-2 gap-x-4 gap-y-1">
            <InfoItem icon={<FileText className="h-3 w-3" />} label="ID" value={person.national_id || "—"} />
            <InfoItem icon={<User className="h-3 w-3" />} label="Age" value={person.age != null ? `${person.age}${person.gender ? ` / ${person.gender}` : ""}` : "—"} />
            <InfoItem icon={<Shield className="h-3 w-3" />} label="Nation" value={person.nationality || "—"} />
            <InfoItem icon={<MapPin className="h-3 w-3" />} label="Addr" value={person.address || "—"} />
          </div>

          {person.criminal_record && (
            <div className="mt-2 rounded border border-alert/20 bg-alert/5 px-2 py-1">
              <p className="font-mono text-[10px] text-alert">{person.criminal_record}</p>
            </div>
          )}

          {person.notes && (
            <div className="mt-1 rounded border border-border bg-muted/40 px-2 py-1">
              <p className="font-mono text-[10px] text-muted-foreground">{person.notes}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function InfoItem({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-1.5 overflow-hidden">
      <span className="text-muted-foreground">{icon}</span>
      <span className="text-[10px] text-muted-foreground">{label}:</span>
      <span className="truncate font-mono text-[11px] text-secondary-foreground">{value}</span>
    </div>
  );
}
