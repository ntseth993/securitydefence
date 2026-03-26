import { useState, useEffect } from "react";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Plus, Search, Shield, ShieldAlert, Trash2, Edit2, X, Save, User, AlertTriangle } from "lucide-react";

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

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-primary" />
          <h2 className="font-mono text-sm font-bold uppercase tracking-wider text-foreground">Persons Watchlist</h2>
          <span className="rounded-sm bg-primary/10 px-2 py-0.5 font-mono text-[10px] text-primary">{persons.length} records</span>
          {persons.filter(p => p.is_flagged).length > 0 && (
            <span className="rounded-sm bg-alert/10 px-2 py-0.5 font-mono text-[10px] text-alert">
              {persons.filter(p => p.is_flagged).length} flagged
            </span>
          )}
        </div>
        <button
          onClick={() => { setShowForm(!showForm); setEditingId(null); setForm(emptyPerson); }}
          className="flex items-center gap-1 rounded-md border border-primary/30 bg-primary/10 px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-primary hover:bg-primary/20"
        >
          <Plus className="h-3 w-3" /> Add Person
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search by name, ID, or nationality..."
          className="w-full rounded-md border border-border bg-card py-2 pl-9 pr-4 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:border-primary/40 focus:outline-none"
        />
      </div>

      {showForm && (
        <div className="rounded-lg border border-primary/30 bg-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="font-mono text-xs font-bold uppercase text-foreground">{editingId ? "Edit Person" : "Add New Person"}</span>
            <button onClick={() => { setShowForm(false); setEditingId(null); }} className="text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} placeholder="Full Name *" className="col-span-2 rounded border border-border bg-muted px-3 py-2 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:border-primary/40 focus:outline-none" />
            <input value={form.national_id || ""} onChange={e => setForm({ ...form, national_id: e.target.value })} placeholder="National ID" className="rounded border border-border bg-muted px-3 py-2 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:border-primary/40 focus:outline-none" />
            <input value={form.age ?? ""} onChange={e => setForm({ ...form, age: e.target.value ? parseInt(e.target.value) : null })} placeholder="Age" type="number" className="rounded border border-border bg-muted px-3 py-2 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:border-primary/40 focus:outline-none" />
            <select value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value })} className="rounded border border-border bg-muted px-3 py-2 font-mono text-xs text-foreground focus:border-primary/40 focus:outline-none">
              <option value="">Gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
            <input value={form.nationality || ""} onChange={e => setForm({ ...form, nationality: e.target.value })} placeholder="Nationality" className="rounded border border-border bg-muted px-3 py-2 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:border-primary/40 focus:outline-none" />
            <input value={form.address || ""} onChange={e => setForm({ ...form, address: e.target.value })} placeholder="Address" className="col-span-2 rounded border border-border bg-muted px-3 py-2 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:border-primary/40 focus:outline-none" />
            <input value={form.criminal_record || ""} onChange={e => setForm({ ...form, criminal_record: e.target.value })} placeholder="Criminal Record" className="col-span-2 rounded border border-border bg-muted px-3 py-2 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:border-primary/40 focus:outline-none" />
            <textarea value={form.notes || ""} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Notes" rows={2} className="col-span-2 rounded border border-border bg-muted px-3 py-2 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:border-primary/40 focus:outline-none" />
            <div className="col-span-2 flex items-center justify-between">
              <label className="flex items-center gap-2 font-mono text-xs text-foreground">
                <input type="checkbox" checked={form.is_flagged} onChange={e => setForm({ ...form, is_flagged: e.target.checked })} className="rounded border-border" />
                <ShieldAlert className="h-3.5 w-3.5 text-alert" /> Flag as Threat
              </label>
              <button onClick={handleSave} className="flex items-center gap-1 rounded-md bg-primary px-4 py-2 font-mono text-[10px] font-bold uppercase text-primary-foreground hover:bg-primary/90">
                <Save className="h-3 w-3" /> {editingId ? "Update" : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-border bg-card py-12">
          <User className="mb-2 h-8 w-8 text-muted-foreground" />
          <p className="font-mono text-xs text-muted-foreground">{search ? "No matching records" : "No persons in watchlist"}</p>
          <p className="font-mono text-[10px] text-muted-foreground mt-1">Add persons to track them across cameras</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(p => (
            <div key={p.id} className={cn("group flex items-center gap-4 rounded-lg border p-3 transition-all", p.is_flagged ? "border-alert/30 bg-alert/5 hover:border-alert/50" : "border-border bg-card hover:border-primary/30")}>
              <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border", p.is_flagged ? "border-alert/40 bg-alert/10" : "border-primary/30 bg-primary/10")}>
                <User className={cn("h-5 w-5", p.is_flagged ? "text-alert" : "text-primary")} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-foreground">{p.full_name}</span>
                  {p.is_flagged && (
                    <span className="inline-flex items-center gap-0.5 rounded-sm bg-alert/20 px-1 py-0.5 font-mono text-[8px] font-bold text-alert">
                      <AlertTriangle className="h-2.5 w-2.5" /> FLAGGED
                    </span>
                  )}
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                  {p.national_id && <span>ID: {p.national_id}</span>}
                  {p.age && <span> • {p.age}y</span>}
                  {p.gender && <span> • {p.gender}</span>}
                  {p.nationality && <span> • {p.nationality}</span>}
                </div>
                {p.criminal_record && (
                  <p className="mt-1 font-mono text-[9px] text-alert">⚠ {p.criminal_record}</p>
                )}
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={() => toggleFlag(p)} className={cn("rounded p-1.5 transition-colors", p.is_flagged ? "text-alert hover:bg-alert/10" : "text-muted-foreground hover:bg-muted")}>
                  <ShieldAlert className="h-3.5 w-3.5" />
                </button>
                <button onClick={() => handleEdit(p)} className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground">
                  <Edit2 className="h-3.5 w-3.5" />
                </button>
                <button onClick={() => handleDelete(p.id)} className="rounded p-1.5 text-muted-foreground hover:bg-alert/10 hover:text-alert">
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
