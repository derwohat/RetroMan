"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { CategoryIcon, ICON_NAMES, ICON_LABELS } from "@/components/ui/CategoryIcon";
import { useTranslations } from "@/components/LanguageProvider";
import { DangerZone } from "@/components/ui/DangerZone";
import { useDeleteImpact } from "@/components/ui/useDeleteImpact";
import { errorText } from "@/lib/api/errorText";
import type { Translations } from "@/lib/i18n";

type Field = {
  id: string;
  name: string;
  fieldKey: string;
  fieldType: string;
  options: string[];
  required: boolean;
  order: number;
};

type CollectionTagGroupLink = {
  groupId: string;
  showInView: boolean;
  group: { id: string; name: string };
};

type Collection = {
  id: string;
  name: string;
  icon: string | null;
  mediaType: string;
  gradingEnabled: boolean;
  customMediaTypeLabel: string | null;
  order: number;
  fields: Field[];
  tagGroups: CollectionTagGroupLink[];
  _count: { items: number };
};

type TagGroupOption = { id: string; name: string };

const MEDIA_TYPE_VALUES = ["GAME", "MUSIC", "FILM", "SERIE", "BOOK", "COMIC", "MANGA", "CONSOLE"] as const;
type MediaTypeValue = (typeof MEDIA_TYPE_VALUES)[number];

const FIELD_TYPE_VALUES = ["TEXT", "TEXTAREA", "NUMBER", "DATE", "SELECT", "BOOLEAN"] as const;
type FieldTypeValue = (typeof FIELD_TYPE_VALUES)[number];

function mediaTypeLabel(t: Translations, value: string): string {
  return t.collections.mediaTypes[value as MediaTypeValue] ?? value;
}

function fieldTypeLabel(t: Translations, value: string): string {
  return t.collections.fieldTypes[value as FieldTypeValue] ?? value;
}

// ── SVG Icon Picker ────────────────────────────────────────────────────────────
function IconPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { t } = useTranslations();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center gap-2 w-full retro-field text-sm justify-between ${open ? "border-primary" : ""}`}
      >
        <span className="flex items-center gap-2">
          <CategoryIcon icon={value || "box"} className="h-5 w-5" />
          <span className="text-xs text-muted-foreground">{ICON_LABELS[value] || value || t.collections.iconPlaceholder}</span>
        </span>
        <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 text-muted-foreground ml-auto" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
        </svg>
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-1 z-30 w-72 rounded-xl border border-border bg-card shadow-2xl p-3">
          <div className="grid grid-cols-5 gap-1.5 max-h-56 overflow-y-auto">
            {ICON_NAMES.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => { onChange(name); setOpen(false); }}
                title={ICON_LABELS[name] || name}
                className={`flex flex-col items-center gap-1 rounded-md p-2 hover:bg-primary/10 transition ${
                  value === name ? "bg-primary/20 ring-1 ring-primary" : ""
                }`}
              >
                <CategoryIcon icon={name} className="h-5 w-5" />
                <span className="text-[9px] text-muted-foreground truncate w-full text-center leading-tight">
                  {ICON_LABELS[name] || name}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Drag handle ────────────────────────────────────────────────────────────────
function DragHandle(props: React.HTMLAttributes<SVGElement>) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
      <circle cx="9" cy="5" r="1.5" /><circle cx="15" cy="5" r="1.5" />
      <circle cx="9" cy="12" r="1.5" /><circle cx="15" cy="12" r="1.5" />
      <circle cx="9" cy="19" r="1.5" /><circle cx="15" cy="19" r="1.5" />
    </svg>
  );
}

// ── Sortable collection row ────────────────────────────────────────────────────
function IconExpand({ open }: { open: boolean }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.5}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
    </svg>
  );
}
function SortableCollection({
  col,
  expanded,
  onExpand,
  onDelete,
  onReload,
  onRename,
  allTagGroups,
  onAssignTagGroup,
  onRemoveTagGroup,
  onToggleTagGroupVisibility,
  onToggleGrading,
}: {
  col: Collection;
  expanded: boolean;
  onExpand: () => void;
  onDelete: () => void;
  onReload: () => void;
  onRename: (id: string, name: string) => void;
  allTagGroups: TagGroupOption[];
  onAssignTagGroup: (colId: string, groupId: string) => Promise<void>;
  onRemoveTagGroup: (colId: string, groupId: string) => Promise<void>;
  onToggleTagGroupVisibility: (colId: string, groupId: string) => Promise<void>;
  onToggleGrading: (colId: string) => Promise<void>;
}) {
  const { t } = useTranslations();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: col.id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 10 : undefined,
  };

  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(col.name);
  const nameInputRef = useRef<HTMLInputElement>(null);

  function startEditName(e: React.MouseEvent) {
    e.stopPropagation();
    setNameDraft(col.name);
    setEditingName(true);
    setTimeout(() => nameInputRef.current?.select(), 0);
  }

  function confirmName() {
    if (nameDraft.trim() && nameDraft.trim() !== col.name) {
      onRename(col.id, nameDraft.trim());
    }
    setEditingName(false);
  }

  const [showAdd, setShowAdd] = useState(false);
  const [fieldForm, setFieldForm] = useState({ name: "", fieldKey: "", fieldType: "TEXT", options: "", required: false });
  const [fieldError, setFieldError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmitField(e: React.FormEvent) {
    e.preventDefault();
    setFieldError("");
    setSubmitting(true);
    const body = {
      name: fieldForm.name,
      fieldKey: fieldForm.fieldKey,
      fieldType: fieldForm.fieldType,
      required: fieldForm.required,
      options: fieldForm.fieldType === "SELECT"
        ? fieldForm.options.split(",").map((o) => o.trim()).filter(Boolean)
        : [],
    };
    const res = await fetch(`/api/collections/${col.id}/fields`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setSubmitting(false);
    if (!res.ok) { setFieldError((await res.json()).error ?? t.collections.fieldError); return; }
    onReload();
    setShowAdd(false);
    setFieldForm({ name: "", fieldKey: "", fieldType: "TEXT", options: "", required: false });
  }

  // Deleting a field took the stored values of every entry with it, on a
  // single click and without a word. Now it asks, and names how many.
  const [deleteFieldTarget, setDeleteFieldTarget] = useState<{ id: string; name: string } | null>(null);
  const fieldImpact = useDeleteImpact(
    deleteFieldTarget ? { type: "field", id: col.id, subId: deleteFieldTarget.id } : null,
  );

  async function handleDeleteField() {
    if (!deleteFieldTarget) return;
    const res = await fetch(`/api/collections/${col.id}/fields/${deleteFieldTarget.id}`, { method: "DELETE" });
    if (!res.ok) throw new Error(await errorText(res, t.common.error));
    setDeleteFieldTarget(null);
    onReload();
  }

  const assignedGroupIds = new Set(col.tagGroups.map((tg) => tg.groupId));
  const unassignedGroups = allTagGroups.filter((g) => !assignedGroupIds.has(g.id));

  return (
    <div ref={setNodeRef} style={style} className="rounded-lg border border-border bg-card overflow-hidden">
      <DangerZone
        open={deleteFieldTarget !== null}
        subject={deleteFieldTarget?.name ?? ""}
        description={t.danger.field}
        impact={fieldImpact}
        confirmLabel={t.danger.deleteField}
        onConfirm={handleDeleteField}
        onCancel={() => setDeleteFieldTarget(null)}
      />
      {/* Header */}
      <div
        role="button"
        tabIndex={0}
        aria-expanded={expanded}
        className="flex items-center gap-2 px-3 py-3 cursor-pointer hover:bg-muted/20 transition-colors select-none"
        onClick={() => !editingName && onExpand()}
        onKeyDown={(e) => {
          if (editingName) return;
          if (e.key === "Enter" || e.key === " ") {
            // Space scrolls the page while it opens unless this is here.
            e.preventDefault();
            onExpand();
          }
        }}
      >
        <DragHandle
          {...attributes} {...listeners}
          className="shrink-0 cursor-grab text-muted-foreground hover:text-primary-text-strong transition active:cursor-grabbing touch-none"
        />

        <CategoryIcon icon={col.icon} className="h-4 w-4 shrink-0 text-foreground" />

        {/* Name + subtitle */}
        <div className="flex-1 min-w-0">
          {editingName ? (
            <input
              ref={nameInputRef}
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              onBlur={confirmName}
              onKeyDown={(e) => {
                if (e.key === "Enter") confirmName();
                if (e.key === "Escape") { setEditingName(false); setNameDraft(col.name); }
              }}
              onClick={(e) => e.stopPropagation()}
              className="retro-field py-0.5 px-1.5 text-sm font-medium w-full max-w-xs"
              autoFocus
            />
          ) : (
            <div>
              <p className="text-sm font-medium text-foreground">{col.name}</p>
              <p className="text-xs text-muted-foreground">
                {mediaTypeLabel(t, col.mediaType)} · {col.fields.length} {t.collections.fieldsSuffix} · {col._count.items} {t.collections.entriesSuffix}
              </p>
            </div>
          )}
        </div>

        <IconExpand open={expanded} />

        {/* Rename button */}
        <button
          onClick={startEditName}
          onKeyDown={(e) => e.stopPropagation()}
          className="tap-target retro-btn-row grid w-8 shrink-0 place-items-center rounded text-[10px] text-muted-foreground hover:text-foreground transition"
          title={t.collections.rename}
        >
          ✎
        </button>

        {/* Delete button */}
        <button
          onClick={(e) => { e.stopPropagation(); onDelete(); }}
          onKeyDown={(e) => e.stopPropagation()}
          className="tap-target retro-btn-row grid w-8 shrink-0 place-items-center rounded text-[10px] text-muted-foreground hover:text-destructive-text transition"
          title={t.collections.delete}
        >
          ✕
        </button>
      </div>

      {/* Expanded panel */}
      {expanded && (
        <div className="border-t border-border bg-muted/20 px-4 pb-4 pt-3 space-y-4">
          {/* Fields list */}
          <div className="border-t border-border/50 pt-3 space-y-3">
            <p className="font-heading text-[10px] text-primary-text-strong uppercase tracking-widest">{t.collections.fields}</p>
            {col.fields.length === 0 ? (
              <p className="text-xs text-muted-foreground">{t.collections.noFields}</p>
            ) : (
              <div className="space-y-1.5">
                {col.fields.map((field) => (
                  <div key={field.id} className="flex items-center gap-3 rounded-md border border-border bg-card px-3 py-2">
                    <div className="flex-1 min-w-0">
                      <span className="text-sm text-foreground">{field.name}</span>
                      <span className="ml-2 text-xs text-muted-foreground font-mono">{field.fieldKey}</span>
                      <span className="ml-2 rounded bg-secondary px-1.5 py-0.5 text-[10px] text-muted-foreground">
                        {fieldTypeLabel(t, field.fieldType)}
                      </span>
                      {field.required && <span className="ml-1 text-[10px] text-status-warn-text">{t.collections.required}</span>}
                    </div>
                    <button
                      onClick={() => setDeleteFieldTarget({ id: field.id, name: field.name })}
                      className="text-[10px] text-muted-foreground hover:text-destructive-text transition"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}

            {showAdd ? (
              <form onSubmit={handleSubmitField} className="space-y-3 pt-2 border-t border-border">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{t.collections.newField}</p>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    placeholder={t.collections.fieldNamePlaceholder}
                    value={fieldForm.name}
                    onChange={(e) => setFieldForm((f) => ({ ...f, name: e.target.value }))}
                    className="retro-field col-span-2"
                  />
                  <input
                    required
                    placeholder={t.collections.fieldKeyPlaceholder}
                    value={fieldForm.fieldKey}
                    onChange={(e) => setFieldForm((f) => ({ ...f, fieldKey: e.target.value.toLowerCase().replace(/\s+/g, "_") }))}
                    className="retro-field font-mono"
                  />
                  <select
                    value={fieldForm.fieldType}
                    onChange={(e) => setFieldForm((f) => ({ ...f, fieldType: e.target.value }))}
                    className="retro-field"
                  >
                    {FIELD_TYPE_VALUES.map((v) => <option key={v} value={v}>{fieldTypeLabel(t, v)}</option>)}
                  </select>
                  {fieldForm.fieldType === "SELECT" && (
                    <input
                      placeholder={t.collections.fieldOptionsPlaceholder}
                      value={fieldForm.options}
                      onChange={(e) => setFieldForm((f) => ({ ...f, options: e.target.value }))}
                      className="retro-field col-span-2"
                    />
                  )}
                  <label className="col-span-2 flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                    <input
                      type="checkbox"
                      checked={fieldForm.required}
                      onChange={(e) => setFieldForm((f) => ({ ...f, required: e.target.checked }))}
                      className="rounded"
                    />
                    {t.collections.required}
                  </label>
                </div>
                {fieldError && <p className="text-xs text-destructive-text">{fieldError}</p>}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => { setShowAdd(false); setFieldError(""); setFieldForm({ name: "", fieldKey: "", fieldType: "TEXT", options: "", required: false }); }}
                    className="flex-1 retro-btn rounded-md border border-border px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground transition"
                  >
                    {t.common.cancel}
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 retro-btn rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground uppercase hover:opacity-90 disabled:opacity-50 transition"
                  >
                    {submitting ? "…" : t.collections.addField}
                  </button>
                </div>
              </form>
            ) : (
              <button
                onClick={() => setShowAdd(true)}
                className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary-text-strong transition"
              >
                {t.collections.addFieldShort}
              </button>
            )}
          </div>

          {/* Tag-Gruppen */}
          <div className="border-t border-border/50 pt-3 space-y-3">
            <p className="font-heading text-[10px] text-primary-text-strong uppercase tracking-widest">{t.collections.tagGroups}</p>

            {col.tagGroups.length === 0 && (
              <p className="text-xs text-muted-foreground">{t.collections.noTagGroups}</p>
            )}

            {/* Assigned groups */}
            {col.tagGroups.map((tg) => (
              <div key={tg.groupId} className="flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2">
                <span className="flex-1 text-sm text-foreground">{tg.group.name}</span>
                <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tg.showInView}
                    onChange={() => onToggleTagGroupVisibility(col.id, tg.groupId)}
                    className="rounded"
                  />
                  {t.collections.dashboard}
                </label>
                <button
                  onClick={() => onRemoveTagGroup(col.id, tg.groupId)}
                  className="text-[10px] text-muted-foreground hover:text-destructive-text transition"
                >
                  ✕
                </button>
              </div>
            ))}

            {/* Add group dropdown — only when unassigned groups exist */}
            {unassignedGroups.length > 0 && (
              <select
                value=""
                onChange={(e) => { if (e.target.value) onAssignTagGroup(col.id, e.target.value); }}
                className="retro-field text-xs"
              >
                <option value="">{t.collections.addTagGroup}</option>
                {unassignedGroups.map((g) => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
              </select>
            )}
          </div>

          {/* Grading */}
          <div className="border-t border-border/50 pt-3 space-y-3">
            <p className="font-heading text-[10px] text-primary-text-strong uppercase tracking-widest">{t.collections.grading}</p>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={col.gradingEnabled ?? false}
                onChange={() => onToggleGrading(col.id)}
                className="rounded"
              />
              <span className="text-sm text-foreground">{t.collections.gradingLabel}</span>
            </label>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
/**
 * Einstellungen → Sammlungen, for every user. Collections belong to one
 * person, so this manages one's own — through /api/collections, whose
 * routes check the owner. It used to exist twice: here under /admin for
 * administrators and as a copied tab in the profile for everyone. The
 * admin copy of the API checked no owner at all, so an administrator could
 * rename or delete another person's collection, items included, by its id.
 */
export default function CollectionSettingsPage() {
  const { t } = useTranslations();
  const [collections, setCollections] = useState<Collection[]>([]);
  // Faults of the list itself — a refused reorder or rename. Both used to be
  // silent: the screen showed the change, the server kept the old state, and
  // the difference only appeared on the next reload.
  const [listError, setListError] = useState("");
  const [allTagGroups, setAllTagGroups] = useState<TagGroupOption[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [expanded,    setExpanded]    = useState<string | null>(null);
  const [showCreate,  setShowCreate]  = useState(false);
  const [colForm,     setColForm]     = useState({ name: "", icon: "gamepad", mediaType: "GAME", customMediaTypeLabel: "" });
  const [colError,    setColError]    = useState("");
  const [submitting,  setSubmitting]  = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Collection | null>(null);

  const deleteImpact = useDeleteImpact(

    deleteTarget ? { type: "collection", id: deleteTarget.id } : null,

  );

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  const load = useCallback(async () => {
    setLoading(true);
    const [colRes, tagsRes] = await Promise.all([
      fetch("/api/collections"),
      fetch("/api/tags"),
    ]);
    if (colRes.ok) setCollections(await colRes.json());
    if (tagsRes.ok) {
      const groups: Array<{ id: string; name: string }> = await tagsRes.json();
      setAllTagGroups(groups.map((g) => ({ id: g.id, name: g.name })));
    }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  /**
   * The sidebar lists the collections too, and it only reloads when told.
   * The profile page always told it; this page never did, so a reorder,
   * a new collection, a rename or a deletion here showed in the sidebar only
   * after a full page reload — reported on 04.11.2026.
   */
  function notifySidebar() {
    window.dispatchEvent(new CustomEvent("collections-updated"));
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = collections.findIndex((c) => c.id === active.id);
    const newIndex = collections.findIndex((c) => c.id === over.id);
    const vorher = collections;
    const reordered = arrayMove(collections, oldIndex, newIndex);
    setCollections(reordered);
    setListError("");
    try {
      const res = await fetch("/api/collections/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: reordered.map((c) => c.id) }),
      });
      if (!res.ok) throw new Error(await errorText(res, t.common.error));
      notifySidebar();
    } catch (error) {
      // The answer was never checked before: on a refusal the screen kept the
      // new order while the server held the old one. Put the screen back and
      // say why, rather than show an order that does not exist.
      setCollections(vorher);
      setListError(error instanceof Error ? error.message : String(error));
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setColError("");
    setSubmitting(true);
    const res = await fetch("/api/collections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: colForm.name,
        icon: colForm.icon,
        mediaType: colForm.mediaType,
        customMediaTypeLabel: colForm.mediaType === "CUSTOM" ? colForm.customMediaTypeLabel : null,
      }),
    });
    setSubmitting(false);
    if (!res.ok) { setColError((await res.json()).error ?? t.collections.fieldError); return; }
    await load();
    notifySidebar();
    setShowCreate(false);
    setColForm({ name: "", icon: "gamepad", mediaType: "GAME", customMediaTypeLabel: "" });
  }

  async function handleRename(id: string, name: string) {
    const res = await fetch(`/api/collections/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (res.ok) {
      setCollections((prev) => prev.map((c) => c.id === id ? { ...c, name } : c));
      setListError("");
      notifySidebar();
    } else {
      // A refused rename did nothing at all before — no change, no word.
      setListError(await errorText(res, t.common.error));
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const res = await fetch(`/api/collections/${deleteTarget.id}`, { method: "DELETE" });
    // Checked before the row goes: a refused deletion used to remove the
    // collection from the screen anyway, and it reappeared on reload.
    if (!res.ok) throw new Error(await errorText(res, t.common.error));
    setCollections((prev) => prev.filter((c) => c.id !== deleteTarget.id));
    setDeleteTarget(null);
    notifySidebar();
  }

  async function handleAssignTagGroup(colId: string, groupId: string) {
    const res = await fetch(`/api/collections/${colId}/tag-groups`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ groupId }),
    });
    if (!res.ok) return;
    const assignment: { groupId: string; showInView: boolean; group: { id: string; name: string } } = await res.json();
    setCollections((prev) =>
      prev.map((c) =>
        c.id === colId
          ? { ...c, tagGroups: [...c.tagGroups, { groupId: assignment.groupId, showInView: assignment.showInView, group: assignment.group }] }
          : c
      )
    );
  }

  async function handleRemoveTagGroup(colId: string, groupId: string) {
    const res = await fetch(`/api/collections/${colId}/tag-groups/${groupId}`, { method: "DELETE" });
    if (!res.ok) return;
    setCollections((prev) =>
      prev.map((c) =>
        c.id === colId
          ? { ...c, tagGroups: c.tagGroups.filter((tg) => tg.groupId !== groupId) }
          : c
      )
    );
  }

  async function handleToggleTagGroupVisibility(colId: string, groupId: string) {
    // Optimistic update
    setCollections((prev) =>
      prev.map((c) =>
        c.id === colId
          ? { ...c, tagGroups: c.tagGroups.map((tg) => tg.groupId === groupId ? { ...tg, showInView: !tg.showInView } : tg) }
          : c
      )
    );
    const res = await fetch(`/api/collections/${colId}/tag-groups/${groupId}`, { method: "PATCH" });
    if (!res.ok) {
      // Revert on failure
      setCollections((prev) =>
        prev.map((c) =>
          c.id === colId
            ? { ...c, tagGroups: c.tagGroups.map((tg) => tg.groupId === groupId ? { ...tg, showInView: !tg.showInView } : tg) }
            : c
        )
      );
    }
  }

  async function handleToggleGrading(colId: string) {
    const col = collections.find((c) => c.id === colId);
    if (!col) return;
    const next = !col.gradingEnabled;
    setCollections((prev) => prev.map((c) => c.id === colId ? { ...c, gradingEnabled: next } : c));
    const res = await fetch(`/api/collections/${colId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ gradingEnabled: next }),
    });
    if (!res.ok) {
      setCollections((prev) => prev.map((c) => c.id === colId ? { ...c, gradingEnabled: !next } : c));
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex flex-col items-start gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="font-heading text-xs text-primary-text-strong neon-glow uppercase tracking-widest">{t.collections.title}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{collections.length} {t.collections.title} · {t.collections.countSuffix}</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 retro-btn rounded-md bg-primary px-4 py-2 text-xs font-medium text-primary-foreground uppercase tracking-wider transition hover:opacity-90"
        >
          + {t.collections.newCollection}
        </button>
      </div>

      {listError && (
        <div role="alert" className="flex gap-2 rounded-r-md border-l-[3px] border-destructive bg-destructive/8 p-3 text-xs text-foreground">
          <span aria-hidden="true" className="text-destructive-text">⚠</span>
          <p>{listError}</p>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-muted-foreground">{t.collections.loading}</p>
      ) : collections.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-12 text-center">
          <p className="text-sm text-muted-foreground">{t.collections.empty}</p>
        </div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={collections.map((c) => c.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-3">
              {collections.map((col) => (
                <SortableCollection
                  key={col.id}
                  col={col}
                  expanded={expanded === col.id}
                  onExpand={() => setExpanded(expanded === col.id ? null : col.id)}
                  onDelete={() => setDeleteTarget(col)}
                  onReload={load}
                  onRename={handleRename}
                  allTagGroups={allTagGroups}
                  onAssignTagGroup={handleAssignTagGroup}
                  onRemoveTagGroup={handleRemoveTagGroup}
                  onToggleTagGroupVisibility={handleToggleTagGroupVisibility}
                  onToggleGrading={handleToggleGrading}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {/* Create Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-xl border border-border bg-card p-6 shadow-2xl space-y-5">
            <h3 className="font-heading text-[10px] text-primary-text-strong uppercase tracking-widest">{t.collections.newCollection}</h3>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] uppercase tracking-wider text-muted-foreground">{t.collections.name}</label>
                <input
                  required
                  value={colForm.name}
                  onChange={(e) => setColForm((f) => ({ ...f, name: e.target.value }))}
                  className="retro-field w-full"
                  placeholder={t.collections.namePlaceholder}
                  autoFocus
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] uppercase tracking-wider text-muted-foreground">{t.collections.icon}</label>
                <IconPicker value={colForm.icon} onChange={(v) => setColForm((f) => ({ ...f, icon: v }))} />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] uppercase tracking-wider text-muted-foreground">{t.collections.mediaType}</label>
                <select
                  value={colForm.mediaType}
                  onChange={(e) => setColForm((f) => ({ ...f, mediaType: e.target.value }))}
                  className="retro-field w-full"
                >
                  {MEDIA_TYPE_VALUES.map((v) => (
                    <option key={v} value={v}>{mediaTypeLabel(t, v)}</option>
                  ))}
                </select>
              </div>

              {colForm.mediaType === "CUSTOM" && (
                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    {t.collections.customMediaTypeLabel} <span className="text-primary-text-strong">*</span>
                  </label>
                  <input
                    required
                    value={colForm.customMediaTypeLabel}
                    onChange={(e) => setColForm((f) => ({ ...f, customMediaTypeLabel: e.target.value }))}
                    className="retro-field w-full"
                    placeholder={t.collections.customMediaTypePlaceholder}
                  />
                  <p className="text-[10px] text-muted-foreground">{t.collections.customMediaTypeHint}</p>
                </div>
              )}

              {colError && <p className="text-xs text-destructive-text">{colError}</p>}
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => { setShowCreate(false); setColError(""); }}
                  className="flex-1 retro-btn rounded-md border border-border px-3 py-2 text-xs text-muted-foreground hover:text-foreground transition"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 retro-btn rounded-md bg-primary px-3 py-2 text-xs font-medium text-primary-foreground uppercase tracking-wider hover:opacity-90 disabled:opacity-50 transition"
                >
                  {submitting ? t.collections.creating : t.common.create}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      <DangerZone
        open={deleteTarget !== null}
        subject={deleteTarget?.name ?? ""}
        description={t.danger.collection}
        impact={deleteImpact}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
