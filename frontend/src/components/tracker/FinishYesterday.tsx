import React, { useMemo, useState } from 'react';
import { Check, CheckCircle2, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import { useHabits } from '../../context/useHabits';
import { translatePillarText } from '../../i18n/messages';
import { useLanguage } from '../../i18n/useLanguage';
import { getPillarMeta } from '../../lib/pillars';
import type { DailyLog } from '../../services/api';
import { Button } from '../ui/button';
import type { TrackerWrites } from './useTrackerWrites';

interface FinishYesterdayProps {
  yesterdayLog: DailyLog;
  writes: TrackerWrites;
}

export const FinishYesterday: React.FC<FinishYesterdayProps> = ({ yesterdayLog, writes }) => {
  const { language, t } = useLanguage();
  const { categories, progress, todayLog } = useHabits();
  const [expanded, setExpanded] = useState(false);

  const stats = progress?.stats;
  const requiredPillars = stats?.requiredPillars;
  const todayPlannedCount = stats?.todayPlannedCount ?? todayLog?.plans.length ?? 0;
  const remainingForToday =
    requiredPillars !== undefined ? Math.max(0, requiredPillars - todayPlannedCount) : 0;
  const canCloseYesterday = Boolean(stats) && remainingForToday === 0 && !yesterdayLog.isClosed;

  const categoryNameById = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories]
  );

  return (
    <section className="rounded-[28px] border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-amber" />
            <h2 className="text-base font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
              {t('Yesterday is still open')}
            </h2>
          </div>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {t('Check off what you did, then close the day.')}
          </p>
        </div>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          aria-expanded={expanded}
          onClick={() => setExpanded((prev) => !prev)}
          className="w-fit shrink-0"
        >
          {t('Finish yesterday')}
          {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </Button>
      </div>

      {expanded && (
        <div className="mt-4 space-y-4 border-t border-[var(--border-hairline)] pt-4">
          {yesterdayLog.plans.length === 0 ? (
            <p className="rounded-[20px] border border-dashed border-[var(--border-strong)] bg-hatch-fine px-4 py-3 text-sm text-[var(--text-muted)]">
              {t('No actions were logged on this day.')}
            </p>
          ) : (
            <ul className="space-y-2">
              {yesterdayLog.plans.map((action) => {
                const rawPillarName =
                  categoryNameById.get(action.categoryId) ?? action.category?.name ?? '';
                const pillarLabel = translatePillarText(language, rawPillarName);
                const meta = getPillarMeta(rawPillarName);
                const Icon = meta.icon;

                return (
                  <li
                    key={action.id}
                    className={`flex items-center gap-3 rounded-[20px] border px-3.5 py-2.5 transition-colors ${
                      action.isCompleted
                        ? 'border-complete/50 bg-complete/15 dark:border-complete/35 dark:bg-complete/10'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-canvas-warm)]/70 dark:bg-[#120D1D]'
                    }`}
                  >
                    <button
                      type="button"
                      disabled={writes.busy}
                      onClick={() => void writes.toggle(action)}
                      aria-label={t('Toggle {0} completion', pillarLabel)}
                      aria-pressed={action.isCompleted}
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
                        action.isCompleted
                          ? 'border-complete bg-complete text-[#121212]'
                          : 'border-[var(--border-strong)] bg-[var(--bg-card)] hover:border-[#121212] dark:hover:border-orchid'
                      }`}
                    >
                      {action.isCompleted && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                    </button>

                    <div className="min-w-0 flex-1">
                      <p
                        className={`break-words text-sm font-medium ${
                          action.isCompleted
                            ? 'text-[var(--text-secondary)] line-through'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {action.description}
                      </p>
                      {pillarLabel && (
                        <span className="mt-1 inline-flex items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-card)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                          <Icon className="h-3 w-3" />
                          {pillarLabel}
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {remainingForToday > 0 ? (
              <p className="text-xs font-medium text-[#9A5B00] dark:text-amber">
                {t('Plan {0} more for today to close yesterday', remainingForToday)}
              </p>
            ) : (
              <span />
            )}

            <Button
              type="button"
              variant={canCloseYesterday ? 'emerald' : 'secondary'}
              size="sm"
              disabled={!canCloseYesterday || writes.busy}
              onClick={() => void writes.closeDay(yesterdayLog, 'Yesterday is closed.')}
              className="w-full sm:w-auto"
            >
              {writes.closing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" />
              )}
              {t('Close yesterday')}
            </Button>
          </div>
        </div>
      )}
    </section>
  );
};
