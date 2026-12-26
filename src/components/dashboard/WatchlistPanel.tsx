import { useState, useEffect, useCallback } from "react";
import { apiRequest, logEvent, type WatchlistPerson } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  Plus,
  Search,
  Shield,
  ShieldAlert,
  Trash2,
  Edit2,
  X,
  Save,
  User,
  Flag,
} from "lucide-react";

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

interface WatchlistPanelProps {
  onChanged?: () => void;
  onEventLogged?: () => void;
}

const InputField = ({
  label,
  ...props
}: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) => (
  <div>
    <label className="mb-1 block text-xs font-medium text-muted-foreground">{label}</label>
    <input
      {...props}
      className="h-9 w-full rounded-md border border-border bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground"
    />
  </div>
);

export const WatchlistPanel = ({ onChanged, onEventLogged }: WatchlistPanelProps) => {
  const { user } = useAuth();
  const [persons, setPersons] = useState<WatchlistPerson[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyPerson);
  const [saving, setSaving] = useState(false);

  const fetchPersons = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = await apiRequest<WatchlistPerson[]>("/persons");
      setPersons(data || []);
    } catch {
      toast.error("Failed to load watchlist");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchPersons();
  }, [fetchPersons]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !form.full_name.trim()) {
      toast.error("Full name is required");
      return;
    }

    const payload = {
      full_name: form.full_name.trim(),
      national_id: form.national_id.trim() || null,
      age: form.age || null,
      gender: form.gender.trim() || null,
      nationality: form.nationality.trim() || null,
      address: form.address.trim() || null,
      criminal_record: form.criminal_record.trim() || null,
      is_flagged: form.is_flagged,
      photo_url: form.photo_url.trim() || null,
      notes: form.notes.trim() || null,
    };

    setSaving(true);
    try {
      if (editingId) {
        await apiRequest(`/persons/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        toast.success("Record updated");
        await logEvent({
          person_id: editingId,
          camera_id: "watchlist",
          camera_name: "Watchlist",
          camera_location: payload.address || "Database",
          detection_type: "watchlist",
          label: `Updated watchlist record: ${payload.full_name}`,
          is_flagged: payload.is_flagged,
        });
      } else {
        const created = await apiRequest<WatchlistPerson>("/persons", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        toast.success("Record added to watchlist");
        await logEvent({
          person_id: created.id,
          camera_id: "watchlist",
          camera_name: "Watchlist",
          camera_location: payload.address || "Database",
          detection_type: "watchlist",
          label: `Added watchlist record: ${payload.full_name}`,
          is_flagged: payload.is_flagged,
        });
      }
      setForm(emptyPerson);
      setShowForm(false);
      setEditingId(null);
      await fetchPersons();
      onChanged?.();
      onEventLogged?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save record");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: WatchlistPerson) => {
    try {
      await apiRequest(`/persons/${p.id}`, { method: "DELETE" });
      toast.success("Record removed");
      await logEvent({
        camera_id: "watchlist",
        camera_name: "Watchlist",
        camera_location: "Database",
        detection_type: "watchlist",
        label: `Removed watchlist record: ${p.full_name}`,
      });
      await fetchPersons();
      onChanged?.();
      onEventLogged?.();
    } catch {
      toast.error("Failed to delete record");
    }
  };

  const handleEdit = (p: WatchlistPerson) => {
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

  const toggleFlag = async (p: WatchlistPerson) => {
    const nextFlag = !p.is_flagged;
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
          is_flagged: nextFlag,
          photo_url: p.photo_url,
          notes: p.notes,
        }),
      });
      toast.success(nextFlag ? "Record flagged" : "Flag removed");
      await logEvent({
        person_id: p.id,
        camera_id: "watchlist",
        camera_name: "Watchlist",
        camera_location: p.address || "Database",
        detection_type: "watchlist",
        label: `${nextFlag ? "Flagged" : "Unflagged"} watchlist record: ${p.full_name}`,
        is_flagged: nextFlag,
      });
      await fetchPersons();
      onChanged?.();
      onEventLogged?.();
    } catch {
      toast.error("Failed to update flag");
    }
  };

  const flaggedCount = persons.filter((p) => p.is_flagged).length;
  const filtered = persons.filter((p) => {
    if (flaggedOnly && !p.is_flagged) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.full_name.toLowerCase().includes(q) ||
      (p.national_id || "").toLowerCase().includes(q) ||
      (p.nationality || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-foreground">Persons Watchlist</h2>
          <p className="text-xs text-muted-foreground">
            {persons.length} records · {flaggedCount} flagged
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setShowForm((v) => !v);
            setEditingId(null);
            setForm(emptyPerson);
          }}
          className="flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5" />
          Add person
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-lg border border-border bg-card p-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">
              {editingId ? "Edit watchlist record" : "New watchlist record"}
            </h3>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
                setForm(emptyPerson);
              }}
              aria-label="Close form"
              className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <InputField
              label="Full name *"
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              placeholder="Jane Doe"
              required
            />
            <InputField
              label="National ID / Passport"
              value={form.national_id}
              onChange={(e) => setForm({ ...form, national_id: e.target.value })}
              placeholder="ID number"
            />
            <InputField
              label="Age"
              type="number"
              min={0}
              max={130}
              value={form.age ?? ""}
              onChange={(e) =>
                setForm({ ...form, age: e.target.value ? Number(e.target.value) : null })
              }
              placeholder="Age"
            />
            <InputField
              label="Gender"
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value })}
              placeholder="Male / Female / Other"
            />
            <InputField
              label="Nationality"
              value={form.nationality}
              onChange={(e) => setForm({ ...form, nationality: e.target.value })}
              placeholder="Country"
            />
            <InputField
              label="Address"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="Last known address"
            />
            <InputField
              label="Photo URL (optional)"
              type="url"
              value={form.photo_url}
              onChange={(e) => setForm({ ...form, photo_url: e.target.value })}
              placeholder="https://example.com/photo.jpg"
            />
            <div className="sm:col-span-2">
              <InputField
                label="Record / Case reference"
                value={form.criminal_record}
                onChange={(e) => setForm({ ...form, criminal_record: e.target.value })}
                placeholder="Case details or alert reason"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Notes</label>
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Additional verified notes…"
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
            <label className="flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_flagged}
                onChange={(e) => setForm({ ...form, is_flagged: e.target.checked })}
                className="rounded border-border"
              />
              Mark as flagged priority record
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                  setForm(emptyPerson);
                }}
                className="h-9 rounded-md border border-border px-3 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex h-9 items-center gap-1.5 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? "Saving…" : editingId ? "Update record" : "Save record"}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, ID, or nationality…"
            className="h-9 w-full rounded-md border border-border bg-card pl-9 pr-3 text-xs text-foreground placeholder:text-muted-foreground"
          />
        </div>
        <button
          type="button"
          onClick={() => setFlaggedOnly((f) => !f)}
          className={cn(
            "flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors whitespace-nowrap",
            flaggedOnly
              ? "border-destructive/40 bg-destructive/15 text-destructive"
              : "border-border bg-card text-muted-foreground hover:text-foreground"
          )}
        >
          <Flag className="h-3.5 w-3.5" />
          Flagged only
        </button>
      </div>

      {loading ? (
        <div className="rounded-lg border border-border bg-card py-12 text-center text-xs text-muted-foreground">
          Loading watchlist…
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-border bg-card px-6 py-12 text-center">
          <Shield className="mx-auto mb-2 h-8 w-8 text-muted-foreground/40" />
          <p className="text-sm font-medium text-foreground">
            {persons.length === 0 ? "Watchlist is empty" : "No records match your search"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {persons.length === 0
              ? "Add your own records using the Add person button above."
              : "Try clearing the search query or flag filter."}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
          {filtered.map((p) => (
            <div
              key={p.id}
              className={cn(
                "flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between",
                p.is_flagged && "bg-destructive/5"
              )}
            >
              <div className="flex min-w-0 items-start gap-3">
                {p.photo_url ? (
                  <img
                    src={p.photo_url}
                    alt={p.full_name}
                    className="h-11 w-11 shrink-0 rounded-md border border-border object-cover"
                  />
                ) : (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-border bg-muted text-muted-foreground">
                    <User className="h-5 w-5" />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-foreground">{p.full_name}</h3>
                    {p.is_flagged && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-destructive">
                        <ShieldAlert className="h-3.5 w-3.5" />
                        Flagged
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {[
                      p.national_id && `ID ${p.national_id}`,
                      p.age !== null && `${p.age} yrs`,
                      p.gender,
                      p.nationality,
                      p.address,
                    ]
                      .filter(Boolean)
                      .join(" · ") || "No additional profile metadata"}
                  </p>
                  {p.criminal_record && (
                    <p className="mt-1 text-xs text-destructive/90">{p.criminal_record}</p>
                  )}
                  {p.notes && (
                    <p className="mt-0.5 text-xs text-muted-foreground">{p.notes}</p>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => toggleFlag(p)}
                  className={cn(
                    "h-8 rounded-md border px-2.5 text-xs font-medium transition-colors whitespace-nowrap",
                    p.is_flagged
                      ? "border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/20"
                      : "border-border bg-background text-muted-foreground hover:text-foreground"
                  )}
                >
                  {p.is_flagged ? "Unflag" : "Flag"}
                </button>
                <button
                  type="button"
                  onClick={() => handleEdit(p)}
                  aria-label={`Edit ${p.full_name}`}
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-background text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(p)}
                  aria-label={`Delete ${p.full_name}`}
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-background text-muted-foreground transition-colors hover:border-destructive/40 hover:text-destructive"
                >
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
