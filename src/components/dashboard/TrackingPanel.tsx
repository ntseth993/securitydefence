import { useState } from "react";
import { persons, trackingEvents, type Person, type TrackingEvent } from "@/data/mockData";
import { cn } from "@/lib/utils";
import { TrackingMap } from "./TrackingMap";
import {
  MapPin, CreditCard, Smartphone, Camera, Search, Clock,
  AlertTriangle, User, ChevronRight, Radio, Target, Crosshair
} from "lucide-react";

const typeIcons: Record<TrackingEvent["type"], React.ElementType> = {
  card_payment: CreditCard,
  sim_location: Smartphone,
  camera_sighting: Camera,
};

const typeColors: Record<TrackingEvent["type"], string> = {
  card_payment: "text-success",
  sim_location: "text-info",
  camera_sighting: "text-warning",
};

const typeBgColors: Record<TrackingEvent["type"], string> = {
  card_payment: "bg-success/10 border-success/30",
  sim_location: "bg-info/10 border-info/30",
  camera_sighting: "bg-warning/10 border-warning/30",
};

const typeLabels: Record<TrackingEvent["type"], string> = {
  card_payment: "CARD PAYMENT",
  sim_location: "SIM PING",
  camera_sighting: "CAMERA HIT",
};

export const TrackingPanel = () => {
  const [selectedPerson, setSelectedPerson] = useState<Person | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const trackablePersons = persons.filter(p => trackingEvents.some(e => e.personId === p.id));
  const filtered = searchQuery
    ? trackablePersons.filter(p =>
        p.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.nationalId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.simNumber?.includes(searchQuery) ||
        p.cardNumber?.includes(searchQuery)
      )
    : trackablePersons;

  const personEvents = selectedPerson
    ? trackingEvents.filter(e => e.personId === selectedPerson.id).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    : [];

  const latestEvent = personEvents[0];

  return (
    <div className="flex gap-4 h-[calc(100vh-260px)] min-h-[500px]">
      {/* Left: Person List */}
      <div className="w-72 shrink-0 rounded-lg border border-border bg-card flex flex-col overflow-hidden">
        <div className="border-b border-border p-3">
          <div className="flex items-center gap-2 mb-2">
            <Target className="h-4 w-4 text-warning" />
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.15em] text-warning">Subject Tracking</span>
          </div>
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search name, ID, SIM, card..."
              className="w-full rounded border border-border bg-background py-1.5 pl-8 pr-3 font-mono text-[10px] text-foreground placeholder:text-muted-foreground focus:border-warning/50 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {filtered.map(person => {
            const events = trackingEvents.filter(e => e.personId === person.id);
            const latest = events.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0];
            const isActive = selectedPerson?.id === person.id;

            return (
              <button
                key={person.id}
                onClick={() => setSelectedPerson(person)}
                className={cn(
                  "w-full rounded-lg border p-2.5 text-left transition-all",
                  isActive ? "border-warning/50 bg-warning/10" : "border-border bg-card hover:bg-muted"
                )}
              >
                <div className="flex items-center gap-2.5">
                  <div className="relative h-9 w-9 shrink-0 rounded-full overflow-hidden border border-border">
                    {person.photoUrl ? (
                      <img src={person.photoUrl} alt={person.fullName} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-muted">
                        <User className="h-4 w-4 text-muted-foreground" />
                      </div>
                    )}
                    {person.isFlagged && (
                      <div className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border border-card bg-alert" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-mono text-[10px] font-bold text-foreground">{person.fullName}</p>
                    <p className="font-mono text-[8px] text-muted-foreground">{person.nationalId}</p>
                    {latest && (
                      <p className="mt-0.5 font-mono text-[8px] text-muted-foreground truncate">
                        Last: {new Date(latest.timestamp).toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' })} — {latest.location.split(',')[0]}
                      </p>
                    )}
                  </div>
                  <ChevronRight className={cn("h-3.5 w-3.5 shrink-0", isActive ? "text-warning" : "text-muted-foreground")} />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Tracking Detail */}
      {selectedPerson ? (
        <div className="flex-1 flex flex-col overflow-hidden rounded-lg border border-border bg-card">
          {/* Header */}
          <div className={cn("border-b px-4 py-3 flex items-center gap-3", selectedPerson.isFlagged ? "border-alert/40 bg-alert/5" : "border-border")}>
            <div className="relative h-12 w-12 shrink-0 rounded-full overflow-hidden border-2 border-warning/50">
              {selectedPerson.photoUrl && <img src={selectedPerson.photoUrl} alt="" className="h-full w-full object-cover" />}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h3 className="font-mono text-sm font-bold text-foreground">{selectedPerson.fullName}</h3>
                {selectedPerson.isFlagged && (
                  <span className="flex items-center gap-1 rounded border border-alert/50 bg-alert/20 px-1.5 py-0.5 font-mono text-[8px] font-bold text-alert">
                    <AlertTriangle className="h-2.5 w-2.5" /> FLAGGED
                  </span>
                )}
              </div>
              <div className="flex gap-4 mt-0.5">
                <span className="font-mono text-[9px] text-muted-foreground">ID: {selectedPerson.nationalId}</span>
                {selectedPerson.simNumber && (
                  <span className="flex items-center gap-1 font-mono text-[9px] text-info">
                    <Smartphone className="h-2.5 w-2.5" /> {selectedPerson.simNumber}
                  </span>
                )}
                {selectedPerson.cardNumber && (
                  <span className="flex items-center gap-1 font-mono text-[9px] text-success">
                    <CreditCard className="h-2.5 w-2.5" /> {selectedPerson.cardNumber}
                  </span>
                )}
              </div>
            </div>
            {latestEvent && (
              <div className="shrink-0 text-right">
                <span className="font-mono text-[8px] uppercase text-muted-foreground">Current Location</span>
                <p className="font-mono text-[10px] font-bold text-warning">{latestEvent.location.split(',')[0]}</p>
                <p className="font-mono text-[8px] text-muted-foreground">
                  {latestEvent.lat.toFixed(4)}°, {latestEvent.lng.toFixed(4)}°
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-1 overflow-hidden">
            {/* Real Map */}
            <div className="flex-1 relative overflow-hidden">
              <TrackingMap events={personEvents} />
            </div>
            {/* Event timeline */}
            <div className="w-80 shrink-0 border-l border-border overflow-y-auto">
              <div className="border-b border-border px-3 py-2 flex items-center gap-2">
                <Clock className="h-3.5 w-3.5 text-info" />
                <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-info">Activity Timeline</span>
                <span className="ml-auto font-mono text-[8px] text-muted-foreground">{personEvents.length} events</span>
              </div>
              <div className="p-2 space-y-1">
                {personEvents.map((event, i) => {
                  const Icon = typeIcons[event.type];
                  const isLatest = i === 0;
                  return (
                    <div key={event.id} className={cn(
                      "rounded-lg border p-2.5 transition-all",
                      isLatest ? "border-alert/40 bg-alert/5" : typeBgColors[event.type]
                    )}>
                      <div className="flex items-start gap-2">
                        <div className={cn("mt-0.5 rounded-full p-1", isLatest ? "bg-alert/20" : "bg-muted")}>
                          <Icon className={cn("h-3 w-3", isLatest ? "text-alert" : typeColors[event.type])} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className={cn("font-mono text-[8px] font-bold uppercase", isLatest ? "text-alert" : typeColors[event.type])}>
                              {typeLabels[event.type]}
                            </span>
                            {isLatest && <span className="font-mono text-[7px] text-alert animate-pulse">● LATEST</span>}
                          </div>
                          <p className="font-mono text-[9px] font-semibold text-foreground mt-0.5">{event.details}</p>
                          <div className="flex items-center gap-1 mt-1">
                            <MapPin className="h-2.5 w-2.5 text-muted-foreground" />
                            <span className="font-mono text-[8px] text-muted-foreground truncate">{event.location}</span>
                          </div>
                          <div className="flex items-center justify-between mt-1">
                            <span className="font-mono text-[8px] text-muted-foreground">
                              {new Date(event.timestamp).toLocaleTimeString('en-US', { hour12: false })}
                            </span>
                            <span className="font-mono text-[7px] text-muted-foreground">
                              {event.lat.toFixed(4)}°, {event.lng.toFixed(4)}°
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center rounded-lg border border-dashed border-border bg-card/50">
          <div className="text-center">
            <Crosshair className="mx-auto h-12 w-12 text-muted-foreground/30 mb-3" />
            <p className="font-mono text-sm text-muted-foreground">Select a subject to track</p>
            <p className="font-mono text-[10px] text-muted-foreground/60 mt-1">
              View card payments, SIM triangulation & camera sightings
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
