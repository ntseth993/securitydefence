import { useState, useEffect } from "react";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Plus, Search, Shield, ShieldAlert, Trash2, Edit2, X, Save, User, AlertTriangle, UserCheck } from "lucide-react";

interface PersonRecord {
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

const emptyPerson = {
  full_name: "",
  national_id: "",
  age: null as number | null,
  gender: "",
  nationality: "",
  address: "",
  criminal_record: "",
  is_flagged: false,
  photo_url: "",
  notes: "",
};

const InputField = ({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) => (
  <div>
    <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</label>
    <input
      {...props}
      className="h-9 w-full rounded-xl border border-border bg-muted/60 px-3 text-sm text-foreground placeholder:text-muted-foreground/50 focus:border-primary/50 focus:outline-none focus:ring-1 focus:ring-primary/30 transition-all"
    />
  </div>
);

export const WatchlistPanel = () => {
  const { user } = useAuth();
  const [persons, setPersons] = useState<PersonRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyPerson);

  const fetchPersons = async () => {
    if (!user) return;
    try {
      const data = await apiRequest<PersonRecord[]>("/persons");
      setPersons(data || []);
    } catch {
      toast.error("Failed to load watchlist");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchPersons(); }, [user]);

  const handleSave = async () => {
    if (!user || !form.full_name.trim()) {
      toast.error("Name is required");
      return;
    }

    const payload = {
      full_name: form.full_name,
      national_id: form.national_id || null,
      age: form.age || null,
      gender: form.gender || null,
      nationality: form.nationality || null,
      address: form.address || null,
      criminal_record: form.criminal_record || null,
      is_flagged: form.is_flagged,
      photo_url: form.photo_url || null,
      notes: form.notes || null,
    };

    try {
      if (editingId) {
        await apiRequest(`/persons/${editingId}`, { method: "PUT", body: JSON.stringify(payload) });
        toast.success("Person updated");
      } else {
        await apiRequest("/persons", { method: "POST", body: JSON.stringify(payload) });
        toast.success("Person added to watchlist");
      }
      setForm(emptyPerson);
      setShowForm(false);
      setEditingId(null);
      fetchPersons();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/persons/${id}`, { method: "DELETE" });
      toast.success("Person removed");
      fetchPersons();
    } catch {
      toast.error("Failed to delete");
    }
  };

  const handleEdit = (p: PersonRecord) => {
    setEditingId(p.id);
    setForm({
      full_name: p.full_name,
      national_id: p.national_id || "",
      age: p.age,
      gender: p.gender || "",
      nationality: p.nationality || "",
      address: p.address || "",
      criminal_record: p.criminal_record || "",
      is_flagged: p.is_flagged,
      photo_url: p.photo_url || "",
      notes: p.notes || "",
    });
    setShowForm(true);
  };

  const toggleFlag = async (p: PersonRecord) => {
    try {
      await apiRequest(`/persons/${p.id}`, {
        method: "PUT",
        body: JSON.stringify({
          full_name: p.full_name,
          national_id: p.national_id,
          age: p.age,
          gender: p.gender,
          nationality: p.nationality,
          address: p.address,
          criminal_record: p.criminal_record,
          is_flagged: !p.is_flagged,
          photo_url: p.photo_url,
          notes: p.notes,
        }),
      });
      toast.success(p.is_flagged ? "Unflagged" : "Flagged as threat");
      fetchPersons();
    } catch {
      toast.error("Failed to update flag");
    }
  };

  const filtered = persons.filter(p =>
    p.full_name.toLowerCase().includes(search.toLowerCase()) ||
    (p.national_id || "").toLowerCase().includes(search.toLowerCase()) ||
    (p.nationality || "").toLowerCase().includes(search.toLowerCase())
  );

  const flaggedCount = persons.filter(p => p.is_flagged).length;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-primary/30 bg-primary/10">
            <Shield className="h-4.5 w-4.5 text-primary" style={{ height: '18px', width: '18px' }} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-foreground">Persons Watchlist</h2>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="rounded-full bg-primary/10 px-2 py-0.5 font-mono text-[9px] text-primary uppercase tracking-wider">{persons.length} records</span>
              {flaggedCount > 0 && (
                <span className="rounded-full bg-destructive/15 px-2 py-0.5 font-mono text-[9px] text-destructive uppercase tracking-wider">
                  {flaggedCount} flagged
                </span>
              )}
            </div>
          </div>
        </div>
        <button
          onClick={() => { setShowForm(!showForm); setEditingId(null); setForm(emptyPerson); }}
          className="flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 px-4 py-2 text-sm font-semibold text-primary transition-all hover:bg-primary/20 hover:scale-[1.02]"
        >
          <Plus className="h-4 w-4" /> Add Person
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-lg bg-muted">
          <Search className="h-3 w-3 text-muted-foreground" />
        </div>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search by name, ID, or nationality..."
          className="h-11 w-full rounded-xl border border-border/60 bg-card/60 pl-12 pr-4 text-sm text-foreground placeholder:text-muted-foreground/50 backdrop-blur-sm focus:border-primary/50 focus:outline-none focus:ring-1 focus:ring-primary/30 transition-all"
        />
      </div>

      {/* Add/Edit Form */}
      {showForm && (
        <div className="rounded-2xl border border-primary/25 bg-card/60 backdrop-blur-sm p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/15">
                <User className="h-3.5 w-3.5 text-primary" />
              </div>
              <span className="font-semibold text-foreground">{editingId ? "Edit Person" : "Add New Person"}</span>
            </div>
            <button onClick={() => { setShowForm(false); setEditingId(null); }} className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-all">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <InputField label="Full Name *" value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} placeholder="Full Name" />
            </div>
            <InputField label="National ID" value={form.national_id || ""} onChange={e => setForm({ ...form, national_id: e.target.value })} placeholder="ID Number" />
            <InputField label="Age" value={form.age ?? ""} onChange={e => setForm({ ...form, age: e.target.value ? parseInt(e.target.value) : null })} placeholder="Age" type="number" />
            <div>
              <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Gender</label>
              <select value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value })} className="h-9 w-full rounded-xl border border-border bg-muted/60 px-3 text-sm text-foreground focus:border-primary/50 focus:outline-none transition-all">
                <option value="">Select Gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>
            <InputField label="Nationality" value={form.nationality || ""} onChange={e => setForm({ ...form, nationality: e.target.value })} placeholder="Nationality" />
            <div className="col-span-2">
              <InputField label="Address" value={form.address || ""} onChange={e => setForm({ ...form, address: e.target.value })} placeholder="Last Known Address" />
            </div>
            <div className="col-span-2">
              <InputField label="Criminal Record" value={form.criminal_record || ""} onChange={e => setForm({ ...form, criminal_record: e.target.value })} placeholder="Criminal history or prior offenses" />
            </div>
            <div className="col-span-2">
              <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Notes</label>
              <textarea value={form.notes || ""} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Additional notes..." rows={2}
                className="w-full rounded-xl border border-border bg-muted/60 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/50 focus:border-primary/50 focus:outline-none transition-all resize-none" />
            </div>
            <div className="col-span-2 flex items-center justify-between pt-1">
              <label className="flex cursor-pointer items-center gap-3">
                <div className={cn("relative h-5 w-9 rounded-full transition-colors", form.is_flagged ? "bg-destructive" : "bg-muted")}
                  onClick={() => setForm({ ...form, is_flagged: !form.is_flagged })}>
                  <div className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform", form.is_flagged ? "translate-x-4" : "translate-x-0.5")} />
                </div>
                <div className="flex items-center gap-1.5">
                  <ShieldAlert className={cn("h-3.5 w-3.5", form.is_flagged ? "text-destructive" : "text-muted-foreground")} />
                  <span className={cn("text-sm font-semibold", form.is_flagged ? "text-destructive" : "text-muted-foreground")}>
                    {form.is_flagged ? "Flagged as Threat" : "Flag as Threat"}
                  </span>
                </div>
              </label>
              <button onClick={handleSave} className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2 text-sm font-bold text-primary-foreground transition-all hover:opacity-90 hover:scale-[1.02] glow-green">
                <Save className="h-3.5 w-3.5" /> {editingId ? "Update" : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border/40 bg-card/40 py-16">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-muted">
            <User className="h-7 w-7 text-muted-foreground" />
          </div>
          <p className="font-semibold text-foreground">{search ? "No matching records" : "No persons in watchlist"}</p>
          <p className="mt-1 text-sm text-muted-foreground">Add persons to track them across your camera network</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(p => (
            <div key={p.id} className={cn(
              "group relative flex items-center gap-4 overflow-hidden rounded-2xl border p-4 transition-all hover:scale-[1.005]",
              p.is_flagged
                ? "border-destructive/25 bg-gradient-to-r from-destructive/8 to-destructive/3 hover:border-destructive/40"
                : "border-border/50 bg-card/50 hover:border-primary/30 hover:bg-card/80"
            )}>
              {p.is_flagged && (
                <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-gradient-to-b from-destructive to-destructive/40" />
              )}

              <div className={cn(
                "relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border",
                p.is_flagged ? "border-destructive/30 bg-destructive/10" : "border-primary/25 bg-primary/10"
              )}>
                {p.photo_url ? (
                  <img src={p.photo_url} alt={p.full_name} className="h-full w-full rounded-xl object-cover" />
                ) : (
                  <User className={cn("h-5 w-5", p.is_flagged ? "text-destructive" : "text-primary")} />
                )}
                {p.is_flagged && (
                  <div className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-destructive">
                    <AlertTriangle className="h-2.5 w-2.5 text-white" />
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-foreground">{p.full_name}</span>
                  {p.is_flagged && (
                    <span className="rounded-full bg-destructive/15 px-2 py-0.5 font-mono text-[8px] font-bold text-destructive uppercase tracking-wider">
                      High Risk
                    </span>
                  )}
                </div>
                <div className="mt-0.5 flex flex-wrap gap-x-3 font-mono text-[10px] text-muted-foreground">
                  {p.national_id && <span>ID: {p.national_id}</span>}
                  {p.age && <span>{p.age}y</span>}
                  {p.gender && <span>{p.gender}</span>}
                  {p.nationality && <span>{p.nationality}</span>}
                </div>
                {p.criminal_record && (
                  <p className="mt-1 font-mono text-[10px] text-destructive/80">⚠ {p.criminal_record}</p>
                )}
              </div>

              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                <button
                  onClick={() => toggleFlag(p)}
                  title={p.is_flagged ? "Remove flag" : "Flag as threat"}
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-lg transition-all",
                    p.is_flagged ? "text-destructive hover:bg-destructive/15" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  {p.is_flagged ? <UserCheck className="h-3.5 w-3.5" /> : <ShieldAlert className="h-3.5 w-3.5" />}
                </button>
                <button onClick={() => handleEdit(p)} className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-all">
                  <Edit2 className="h-3.5 w-3.5" />
                </button>
                <button onClick={() => handleDelete(p.id)} className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-destructive/15 hover:text-destructive transition-all">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
