import { useState, useMemo, useCallback } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import type { KewkErfassung } from '@/types/app';
import { LOOKUP_OPTIONS } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';
import { formatDate } from '@/lib/formatters';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { KewkErfassungDialog } from '@/components/dialogs/KewkErfassungDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { StatCard } from '@/components/StatCard';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  AlertCircle, Plus, Pencil, Trash2, Search, CalendarDays,
  Flag, Layers, FileText, StickyNote, LayoutGrid,
} from 'lucide-react';

const CATEGORIES = LOOKUP_OPTIONS.kewk_erfassung?.kategorie ?? [];

const CATEGORY_STYLES: Record<string, { bg: string; border: string; badge: string; dot: string }> = {
  wichtig: {
    bg: 'bg-red-50',
    border: 'border-red-200',
    badge: 'bg-red-100 text-red-700 border-red-200',
    dot: 'bg-red-500',
  },
  allgemein: {
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    badge: 'bg-blue-100 text-blue-700 border-blue-200',
    dot: 'bg-blue-500',
  },
  sonstiges: {
    bg: 'bg-slate-50',
    border: 'border-slate-200',
    badge: 'bg-slate-100 text-slate-600 border-slate-200',
    dot: 'bg-slate-400',
  },
  _none: {
    bg: 'bg-muted/40',
    border: 'border-border',
    badge: 'bg-muted text-muted-foreground border-border',
    dot: 'bg-muted-foreground',
  },
};

function getCatStyle(key?: string) {
  return CATEGORY_STYLES[key ?? '_none'] ?? CATEGORY_STYLES['_none'];
}

export default function DashboardOverview() {
  const { kewkErfassung, loading, error, fetchAll } = useDashboardData();

  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<KewkErfassung | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<KewkErfassung | null>(null);
  const [activeCat, setActiveCat] = useState<string | null>(null);

  const filtered = useMemo(() => {
    let list = kewkErfassung;
    if (activeCat) {
      list = list.filter(r => (r.fields.kategorie as any)?.key === activeCat);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(r =>
        (r.fields.titel ?? '').toLowerCase().includes(q) ||
        (r.fields.beschreibung ?? '').toLowerCase().includes(q) ||
        (r.fields.anmerkungen ?? '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [kewkErfassung, search, activeCat]);

  const grouped = useMemo(() => {
    const map = new Map<string, { key: string; label: string; items: KewkErfassung[] }>();
    // ensure all categories appear in order
    CATEGORIES.forEach(cat => map.set(cat.key, { key: cat.key, label: cat.label, items: [] }));
    map.set('_none', { key: '_none', label: 'Ohne Kategorie', items: [] });

    filtered.forEach(r => {
      const catKey = (r.fields.kategorie as any)?.key ?? '_none';
      if (!map.has(catKey)) {
        map.set(catKey, { key: catKey, label: catKey, items: [] });
      }
      map.get(catKey)!.items.push(r);
    });

    // Remove empty groups (except when showing all)
    return Array.from(map.values()).filter(g => g.items.length > 0);
  }, [filtered]);

  const stats = useMemo(() => {
    const total = kewkErfassung.length;
    const wichtig = kewkErfassung.filter(r => (r.fields.kategorie as any)?.key === 'wichtig').length;
    const today = new Date().toISOString().slice(0, 10);
    const todayCount = kewkErfassung.filter(r => r.fields.datum?.slice(0, 10) === today).length;
    return { total, wichtig, todayCount };
  }, [kewkErfassung]);

  const handleCreate = useCallback(async (fields: KewkErfassung['fields']) => {
    await LivingAppsService.createKewkErfassungEntry(fields);
    fetchAll();
  }, [fetchAll]);

  const handleEdit = useCallback(async (fields: KewkErfassung['fields']) => {
    if (!editRecord) return;
    await LivingAppsService.updateKewkErfassungEntry(editRecord.record_id, fields);
    fetchAll();
  }, [editRecord, fetchAll]);

  const handleDelete = useCallback(async () => {
    if (!deleteTarget) return;
    await LivingAppsService.deleteKewkErfassungEntry(deleteTarget.record_id);
    setDeleteTarget(null);
    fetchAll();
  }, [deleteTarget, fetchAll]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Übersicht</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Alle Einträge auf einen Blick</p>
        </div>
        <Button
          onClick={() => { setEditRecord(null); setDialogOpen(true); }}
          className="shrink-0 gap-2"
        >
          <Plus size={16} className="shrink-0" />
          Neuer Eintrag
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatCard
          title="Einträge gesamt"
          value={String(stats.total)}
          description="Alle erfassten Einträge"
          icon={<StickyNote size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Wichtig"
          value={String(stats.wichtig)}
          description="Als wichtig markiert"
          icon={<Flag size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Heute"
          value={String(stats.todayCount)}
          description="Einträge von heute"
          icon={<CalendarDays size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Search + Filter bar */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="relative flex-1 min-w-0 max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground shrink-0" />
          <Input
            placeholder="Suchen..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9 h-9"
          />
        </div>
        <div className="flex gap-1.5 flex-wrap">
          <button
            onClick={() => setActiveCat(null)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-colors border ${
              activeCat === null
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-background text-muted-foreground border-border hover:border-foreground/30'
            }`}
          >
            <LayoutGrid size={13} />
            Alle
          </button>
          {CATEGORIES.map(cat => {
            const style = getCatStyle(cat.key);
            const isActive = activeCat === cat.key;
            return (
              <button
                key={cat.key}
                onClick={() => setActiveCat(isActive ? null : cat.key)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-colors border ${
                  isActive
                    ? 'bg-primary text-primary-foreground border-primary'
                    : `${style.badge} border hover:opacity-80`
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${isActive ? 'bg-primary-foreground' : style.dot}`} />
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Board */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-3 rounded-2xl border border-dashed border-border">
          <FileText size={48} className="text-muted-foreground/40" />
          <div className="text-center">
            <p className="font-medium text-foreground">Keine Einträge gefunden</p>
            <p className="text-sm text-muted-foreground mt-1">
              {search || activeCat ? 'Passe die Suche oder den Filter an.' : 'Erstelle den ersten Eintrag.'}
            </p>
          </div>
          {!search && !activeCat && (
            <Button variant="outline" size="sm" onClick={() => { setEditRecord(null); setDialogOpen(true); }}>
              <Plus size={14} className="mr-1" /> Eintrag erstellen
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-8">
          {grouped.map(group => {
            const style = getCatStyle(group.key === '_none' ? undefined : group.key);
            return (
              <div key={group.key}>
                {/* Group header */}
                <div className="flex items-center gap-2 mb-3">
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${style.dot}`} />
                  <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider">
                    {group.label}
                  </h2>
                  <Badge variant="secondary" className="text-xs ml-1">{group.items.length}</Badge>
                </div>

                {/* Cards grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  {group.items.map(record => (
                    <EntryCard
                      key={record.record_id}
                      record={record}
                      style={style}
                      onEdit={() => { setEditRecord(record); setDialogOpen(true); }}
                      onDelete={() => setDeleteTarget(record)}
                    />
                  ))}
                  {/* Add card in group */}
                  <button
                    onClick={() => { setEditRecord(null); setDialogOpen(true); }}
                    className={`flex flex-col items-center justify-center gap-2 min-h-[120px] rounded-2xl border-2 border-dashed transition-colors text-muted-foreground hover:text-foreground hover:border-foreground/30 ${style.border} opacity-50 hover:opacity-100`}
                  >
                    <Plus size={20} />
                    <span className="text-xs font-medium">Hinzufügen</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Dialogs */}
      <KewkErfassungDialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setEditRecord(null); }}
        onSubmit={editRecord ? handleEdit : handleCreate}
        defaultValues={editRecord?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['KewkErfassung']}
        enablePhotoLocation={AI_PHOTO_LOCATION['KewkErfassung']}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Eintrag löschen"
        description={`Soll "${deleteTarget?.fields.titel ?? 'dieser Eintrag'}" wirklich gelöscht werden?`}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function EntryCard({
  record,
  style,
  onEdit,
  onDelete,
}: {
  record: KewkErfassung;
  style: { bg: string; border: string; badge: string; dot: string };
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { titel, beschreibung, anmerkungen, datum, kategorie } = record.fields;
  const catLabel = (kategorie as any)?.label;

  return (
    <div
      className={`group relative flex flex-col gap-2 p-4 rounded-2xl border overflow-hidden transition-shadow hover:shadow-md ${style.bg} ${style.border}`}
    >
      {/* Actions */}
      <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={onEdit}
          className="w-7 h-7 flex items-center justify-center rounded-lg bg-background/80 hover:bg-background border border-border text-muted-foreground hover:text-foreground transition-colors"
        >
          <Pencil size={13} />
        </button>
        <button
          onClick={onDelete}
          className="w-7 h-7 flex items-center justify-center rounded-lg bg-background/80 hover:bg-background border border-border text-muted-foreground hover:text-destructive transition-colors"
        >
          <Trash2 size={13} />
        </button>
      </div>

      {/* Title */}
      {titel && (
        <p className="font-semibold text-sm text-foreground leading-snug pr-16 line-clamp-2">{titel}</p>
      )}

      {/* Description */}
      {beschreibung && (
        <p className="text-sm text-muted-foreground line-clamp-3 leading-relaxed">{beschreibung}</p>
      )}

      {/* Anmerkungen */}
      {anmerkungen && (
        <p className="text-xs text-muted-foreground/80 italic line-clamp-2">{anmerkungen}</p>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between gap-2 mt-auto pt-1 flex-wrap">
        {datum && (
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <CalendarDays size={11} className="shrink-0" />
            {formatDate(datum)}
          </span>
        )}
        {catLabel && (
          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${style.badge}`}>
            {catLabel}
          </span>
        )}
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-10 w-full rounded-xl" />
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <AlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>Erneut versuchen</Button>
    </div>
  );
}
