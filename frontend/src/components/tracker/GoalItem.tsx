import React, { useRef, useState } from 'react';
import { Check, Pencil, Trash2 } from 'lucide-react';
import { translatePillarText } from '../../i18n/messages';
import { useLanguage } from '../../i18n/useLanguage';
import type { PlannedAction } from '../../services/api';
import type { TrackerWrites } from './useTrackerWrites';

interface GoalItemProps {
  action: PlannedAction;
  categoryName: string;
  variant: 'today' | 'tomorrow';
  writes: TrackerWrites;
  canMutate?: boolean;
  isInspectingHistory?: boolean;
  isInspectingFuture?: boolean;
}

export const GoalItem: React.FC<GoalItemProps> = ({
  action,
  categoryName,
  variant,
  writes,
  canMutate = true,
  isInspectingHistory = false,
  isInspectingFuture = false,
}) => {
  const { language, t } = useLanguage();
  const [editing, setEditing] = useState(false);
  const [editingText, setEditingText] = useState(action.description);
  const cancelledRef = useRef(false);
  const savingRef = useRef(false);

  const isToday = variant === 'today';
  const editable = isToday ? canMutate : true;
  const translatedPillar = translatePillarText(language, categoryName);

  const beginEdit = () => {
    cancelledRef.current = false;
    savingRef.current = false;
    setEditingText(action.description);
    setEditing(true);
  };

  const cancelEdit = () => {
    cancelledRef.current = true;
    setEditing(false);
  };

  const commitEdit = async () => {
    if (cancelledRef.current || savingRef.current) return;
    savingRef.current = true;
    try {
      const done = await writes.edit(action, editingText);
      if (done) {
        cancelledRef.current = true;
        setEditing(false);
      }
    } finally {
      savingRef.current = false;
    }
  };

  if (isToday) {
    return (
      <div
        className={`flex items-center justify-between gap-2 rounded-[20px] border px-3.5 py-2.5 transition-colors ${
          action.isCompleted
            ? 'border-complete/50 bg-complete/15 dark:border-complete/35 dark:bg-complete/10'
            : 'border-[var(--border-hairline)] bg-[var(--bg-canvas-warm)]/70 dark:bg-[#120D1D]'
        }`}
      >
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <button
            type="button"
            disabled={!canMutate || writes.busy}
            onClick={() => void writes.toggle(action)}
            aria-label={t('Toggle {0} completion', translatedPillar)}
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
              action.isCompleted
                ? 'border-complete bg-complete text-[#121212]'
                : 'border-[var(--border-strong)] bg-[var(--bg-card)] hover:border-[#121212] dark:hover:border-orchid'
            } ${!canMutate ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'}`}
          >
            {action.isCompleted && <Check className="h-3.5 w-3.5 stroke-[3]" />}
          </button>

          {editing ? (
            <input
              autoFocus
              value={editingText}
              onChange={(e) => setEditingText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void commitEdit();
                } else if (e.key === 'Escape') {
                  cancelEdit();
                }
              }}
              onBlur={() => void commitEdit()}
              className="w-full rounded-full border border-[#121212] bg-[var(--bg-card)] px-3 py-1 text-sm text-[var(--text-primary)] focus:outline-none dark:border-orchid"
            />
          ) : (
            <button
              type="button"
              disabled={!editable}
              onClick={() => editable && beginEdit()}
              className={`line-clamp-2 break-words text-left text-sm font-medium ${
                action.isCompleted
                  ? 'text-[var(--text-secondary)] line-through'
                  : 'text-[var(--text-primary)]'
              } ${editable ? 'cursor-text hover:opacity-80' : 'cursor-default'}`}
              title={editable ? t('Click to edit') : action.description}
            >
              {action.description}
            </button>
          )}
        </div>

        {isInspectingHistory ? (
          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 font-mono-tabular text-[9px] font-bold uppercase tracking-[0.08em] ${
              action.isCompleted
                ? 'bg-complete text-[#121212]'
                : isInspectingFuture
                ? 'bg-amber/25 text-[#9A5B00] dark:bg-amber/20 dark:text-amber'
                : 'border border-[var(--border-hairline)] bg-[var(--bg-card)] text-[var(--text-muted)]'
            }`}
          >
            {action.isCompleted
              ? t('Done')
              : isInspectingFuture
              ? t('Planned')
              : t('Skipped')}
          </span>
        ) : (
          editable &&
          !editing && (
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={beginEdit}
                aria-label={t('Edit {0} today goal', translatedPillar)}
                className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => void writes.remove(action.id)}
                disabled={writes.busy}
                aria-label={t('Delete {0} today goal', translatedPillar)}
                className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[#DC2626]/10 hover:text-[#DC2626] dark:hover:bg-[#F87171]/15 dark:hover:text-[#F87171] transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          )
        )}
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-2 rounded-[20px] border border-[#D98200]/30 bg-amber/15 px-3.5 py-2.5 dark:border-amber/30 dark:bg-amber/10">
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <span className="h-2 w-2 shrink-0 rounded-full bg-[#D98200] dark:bg-amber" />
        {editing ? (
          <input
            autoFocus
            value={editingText}
            onChange={(e) => setEditingText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void commitEdit();
              } else if (e.key === 'Escape') {
                cancelEdit();
              }
            }}
            onBlur={() => void commitEdit()}
            className="w-full rounded-full border border-[#121212] bg-[var(--bg-card)] px-3 py-1 text-sm text-[var(--text-primary)] focus:outline-none dark:border-amber"
          />
        ) : (
          <button
            type="button"
            onClick={beginEdit}
            className="line-clamp-2 break-words text-left text-sm font-medium text-[var(--text-primary)] hover:opacity-80 cursor-text"
            title={t("Click to edit tomorrow's plan")}
          >
            {action.description}
          </button>
        )}
      </div>

      {!editing && (
        <div className="flex shrink-0 items-center gap-1">
          <span className="hidden rounded-full bg-complete px-2 py-0.5 font-mono-tabular text-[9px] font-bold uppercase tracking-[0.08em] text-[#121212] sm:inline-flex">
            {t('Planned')}
          </span>
          <button
            type="button"
            onClick={beginEdit}
            aria-label={t('Edit {0} tomorrow goal', translatedPillar)}
            className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => void writes.remove(action.id)}
            disabled={writes.busy}
            aria-label={t('Delete {0} tomorrow goal', translatedPillar)}
            className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[#DC2626]/10 hover:text-[#DC2626] dark:hover:bg-[#F87171]/15 dark:hover:text-[#F87171] transition-colors cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
