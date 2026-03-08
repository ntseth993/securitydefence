import { Person } from "@/data/mockData";
import { User, MapPin, FileText, Shield, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

interface PersonCardProps {
  person: Person;
  lastDetection?: { cameraLocation: string; timestamp: string; confidence: number };
  onClick?: () => void;
}

export const PersonCard = ({ person, lastDetection, onClick }: PersonCardProps) => {
  return (
    <div
      onClick={onClick}
      className={cn(
        "cursor-pointer rounded-lg border bg-card p-4 transition-all hover:border-primary/40",
        person.isFlagged && "border-alert/40 glow-red hover:border-alert/60"
      )}
    >
      <div className="flex gap-4">
        {/* Avatar placeholder */}
        <div className={cn(
          "flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border",
          person.isFlagged ? "border-alert/40 bg-alert/10" : "border-border bg-muted"
        )}>
          <User className={cn("h-8 w-8", person.isFlagged ? "text-alert" : "text-muted-foreground")} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="truncate text-sm font-bold text-foreground">{person.fullName}</h3>
            {person.isFlagged && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-sm border border-alert/30 bg-alert/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-alert">
                <AlertTriangle className="h-3 w-3" />
                WANTED
              </span>
            )}
          </div>

          <div className="mt-1.5 grid grid-cols-2 gap-x-4 gap-y-1">
            <InfoRow icon={<FileText className="h-3 w-3" />} label="ID" value={person.nationalId} />
            <InfoRow icon={<User className="h-3 w-3" />} label="Age" value={`${person.age} / ${person.gender}`} />
            <InfoRow icon={<Shield className="h-3 w-3" />} label="Nation" value={person.nationality} />
            <InfoRow icon={<MapPin className="h-3 w-3" />} label="Addr" value={person.address} />
          </div>

          {person.criminalRecord && (
            <div className="mt-2 rounded border border-alert/20 bg-alert/5 px-2 py-1">
              <p className="font-mono text-[10px] text-alert">{person.criminalRecord}</p>
            </div>
          )}

          {lastDetection && (
            <div className="mt-2 rounded border border-border bg-muted px-2 py-1">
              <p className="font-mono text-[10px] text-muted-foreground">
                Last seen: {lastDetection.cameraLocation} — {new Date(lastDetection.timestamp).toLocaleString()} — {lastDetection.confidence}% match
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const InfoRow = ({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) => (
  <div className="flex items-center gap-1.5 overflow-hidden">
    <span className="text-muted-foreground">{icon}</span>
    <span className="text-[10px] text-muted-foreground">{label}:</span>
    <span className="truncate font-mono text-[11px] text-secondary-foreground">{value}</span>
  </div>
);
