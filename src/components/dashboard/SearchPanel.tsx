import { useState } from "react";
import { Search, Filter } from "lucide-react";
import { Person, persons } from "@/data/mockData";
import { PersonCard } from "./PersonCard";

export const SearchPanel = () => {
  const [query, setQuery] = useState("");
  const [filterFlagged, setFilterFlagged] = useState(false);

  const filtered = persons.filter((p) => {
    const matchesQuery =
      !query ||
      p.fullName.toLowerCase().includes(query.toLowerCase()) ||
      p.nationalId.toLowerCase().includes(query.toLowerCase()) ||
      p.nationality.toLowerCase().includes(query.toLowerCase());
    const matchesFlag = !filterFlagged || p.isFlagged;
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
          className={`flex h-9 items-center gap-1.5 rounded-lg border px-3 font-mono text-[10px] font-semibold uppercase tracking-wider transition-colors ${
            filterFlagged
              ? "border-alert/40 bg-alert/20 text-alert"
              : "border-border bg-muted text-muted-foreground hover:text-foreground"
          }`}
        >
          <Filter className="h-3 w-3" />
          Flagged
        </button>
      </div>

      <div className="space-y-2">
        {filtered.length === 0 ? (
          <div className="rounded-lg border border-border bg-card py-8 text-center">
            <p className="font-mono text-xs text-muted-foreground">No records found</p>
          </div>
        ) : (
          filtered.map((p) => <PersonCard key={p.id} person={p} />)
        )}
      </div>
    </div>
  );
};
