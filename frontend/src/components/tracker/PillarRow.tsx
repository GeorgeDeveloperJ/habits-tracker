import React from 'react';
import { Lock, Plus, Sparkles } from 'lucide-react';
import { translatePillarText } from '../../i18n/messages';
import { useLanguage } from '../../i18n/useLanguage';
import { getPillarMeta } from '../../lib/pillars';
import type { HabitCategory, PlannedAction } from '../../services/api';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { GoalItem } from './GoalItem';
import type { TrackerWrites } from './useTrackerWrites';

interface PillarRowDrafts {
  today: string;
  tomorrow: string;
  setToday: (value: string) => void;
  setTomorrow: (value: string) => void;
}

interface PillarRowProps {
  category: HabitCategory;
  displayedAction: PlannedAction | undefined;
  tomorrowAction: PlannedAction | undefined;
  writes: TrackerWrites;
  drafts: PillarRowDrafts;
  selectedDayNumber: number | null;
  currentDayNumber: number;
  isInspectingHistory: boolean;
  isInspectingTomorrow: boolean;
  isInspectingFuture: boolean;
  canMutateDisplayedDay: boolean;
}

interface MatrixHeaderProps {
  selectedDayNumber: number | null;
  totalPillars: number;
  displayedLogCount: number;
  tomorrowPlannedCount: number;
  isDisplayedDayClosed: boolean;
  isInspectingHistory: boolean;
  isInspectingTomorrow: boolean;
  isInspectingFuture: boolean;
}

export const MatrixHeader: React.FC<MatrixHeaderProps> = ({
  selectedDayNumber,
  totalPillars,
  displayedLogCount,
  tomorrowPlannedCount,
  isDisplayedDayClosed,
  isInspectingHistory,
  isInspectingTomorrow,
  isInspectingFuture,
}) => {
  const { t } = useLanguage();

  return (
    <div className="hidden gap-4 border-b border-[var(--border-hairline)] bg-[var(--bg-sand)]/70 px-6 py-3.5 font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)] lg:grid lg:grid-cols-12">
      <div className="col-span-3">{t('8 Core Pillars')}</div>
      <div className={`${isInspectingHistory ? 'col-span-9' : 'col-span-5'} flex items-center justify-between gap-2`}>
        <span>
          {isInspectingTomorrow
            ? t('Day {0} Plan (Tomorrow · Read-Only)', String(selectedDayNumber).padStart(2, '0'))
            : isInspectingFuture
            ? t('Day {0} Schedule (Read-Only)', String(selectedDayNumber).padStart(2, '0'))
            : isInspectingHistory
            ? t('Day {0} Execution (Read-Only)', String(selectedDayNumber).padStart(2, '0'))
            : t("Today's Execution")}
        </span>
        {isDisplayedDayClosed ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-complete px-2.5 py-0.5 text-[10px] font-bold text-[#0C1834]">
            <Lock className="h-3 w-3" /> {t('Locked')}
          </span>
        ) : isInspectingHistory ? (
          <span className="rounded-full bg-[var(--bg-card)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--text-primary)] border border-[var(--border-hairline)]">
            {displayedLogCount}/{totalPillars} {isInspectingFuture ? t('Planned') : t('Logged')}
          </span>
        ) : null}
      </div>
      {!isInspectingHistory && (
        <div className="col-span-4 flex items-center justify-between">
          <span>{t("Tomorrow's Proactive Plan")}</span>
          <span className="rounded-full bg-[var(--bg-card)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--text-primary)] border border-[var(--border-hairline)]">
            {tomorrowPlannedCount}/{totalPillars} {t('Planned')}
          </span>
        </div>
      )}
    </div>
  );
};

export const PillarRow: React.FC<PillarRowProps> = ({
  category,
  displayedAction,
  tomorrowAction,
  writes,
  drafts,
  selectedDayNumber,
  currentDayNumber,
  isInspectingHistory,
  isInspectingTomorrow,
  isInspectingFuture,
  canMutateDisplayedDay,
}) => {
  const { language, t } = useLanguage();
  const meta = getPillarMeta(category.name);
  const Icon = meta.icon;

  return (
    <div className="grid grid-cols-1 gap-4 px-4 py-4 transition-colors hover:bg-[var(--bg-sand)]/35 sm:px-6 lg:grid-cols-12 lg:items-center">
      {/* Zone 1: Pillar Identity */}
      <div className="flex items-center gap-3 lg:col-span-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors ${
            displayedAction?.isCompleted
              ? 'border-complete bg-complete text-[#0C1834]'
              : 'border-[var(--border-hairline)] bg-[var(--bg-sand)] text-[var(--text-primary)]'
          }`}
        >
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <h3 className="truncate text-[15px] font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
            {translatePillarText(language, category.name)}
          </h3>
          <p className="truncate text-xs text-[var(--text-secondary)]">
            {translatePillarText(language, category.description)}
          </p>
        </div>
      </div>

      {/* Zone 2: Today's Execution (or Inspected Day) */}
      <div className={isInspectingHistory ? 'lg:col-span-9' : 'lg:col-span-5'}>
        <div className="mb-1.5 font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)] lg:hidden">
          {isInspectingTomorrow
            ? t('Day {0} Plan (Tomorrow)', String(selectedDayNumber).padStart(2, '0'))
            : isInspectingHistory
            ? t('Day {0} Log', String(selectedDayNumber).padStart(2, '0'))
            : t("Today's Execution")}
        </div>

        {displayedAction ? (
          <GoalItem
            action={displayedAction}
            categoryName={category.name}
            variant="today"
            writes={writes}
            canMutate={canMutateDisplayedDay}
            isInspectingHistory={isInspectingHistory}
            isInspectingFuture={isInspectingFuture}
          />
        ) : canMutateDisplayedDay ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void writes.saveGoal(category.id, 'today', drafts.today);
            }}
            className="flex items-center gap-2"
          >
            <Input
              id={`today-input-${category.id}`}
              value={drafts.today}
              onChange={(e) => drafts.setToday(e.target.value)}
              placeholder={t("+ Set today's goal...")}
              className="h-10 text-xs"
            />
            {drafts.today.trim() && (
              <Button type="submit" size="sm" disabled={writes.busy}>
                <Plus className="h-3.5 w-3.5" />
              </Button>
            )}
          </form>
        ) : (
          <div className="rounded-full border border-dashed border-[var(--border-strong)] bg-hatch-fine px-4 py-2 text-xs italic text-[var(--text-muted)]">
            {isInspectingFuture
              ? t('No goal planned for this pillar yet')
              : isInspectingHistory
              ? t('No goal recorded for this pillar')
              : t('Day is closed')}
          </div>
        )}
      </div>

      {/* Zone 3: Tomorrow's Proactive Plan (Only shown when viewing Today) */}
      {!isInspectingHistory && (
        <div className="lg:col-span-4">
          <div className="mb-1.5 font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)] lg:hidden">
            {t("Tomorrow's Proactive Plan")}
          </div>

          {currentDayNumber >= 31 ? (
            <div className="flex items-center gap-2 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-sand)]/70 px-4 py-2 text-xs font-medium text-[var(--text-secondary)]">
              <Sparkles className="h-3.5 w-3.5 text-complete" />
              {t('Final Sprint Day — ready to complete!')}
            </div>
          ) : tomorrowAction ? (
            <GoalItem
              action={tomorrowAction}
              categoryName={category.name}
              variant="tomorrow"
              writes={writes}
            />
          ) : (
            <div className="space-y-2">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void writes.saveGoal(category.id, 'tomorrow', drafts.tomorrow);
                }}
                className="flex items-center gap-2"
              >
                <Input
                  id={`tomorrow-input-${category.id}`}
                  value={drafts.tomorrow}
                  onChange={(e) => drafts.setTomorrow(e.target.value)}
                  placeholder={t("+ Plan tomorrow's action...")}
                  className="h-10 border-dashed text-xs focus:border-solid"
                />
                {drafts.tomorrow.trim() && (
                  <Button type="submit" size="sm" variant="secondary" disabled={writes.busy}>
                    <Plus className="h-3.5 w-3.5 text-[#B86E08] dark:text-amber" />
                  </Button>
                )}
              </form>
              {!drafts.tomorrow.trim() && meta.suggestions.length > 0 && (
                <div
                  role="group"
                  aria-label={t('Suggestions for {0}', translatePillarText(language, category.name))}
                  className="flex flex-wrap gap-1.5"
                >
                  {meta.suggestions.map((suggestion) => {
                    const label = translatePillarText(language, suggestion);
                    return (
                      <button
                        key={suggestion}
                        type="button"
                        disabled={writes.busy}
                        onClick={() => void writes.saveGoal(category.id, 'tomorrow', label)}
                        className="inline-flex min-h-8 items-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-sand)]/70 px-3 py-1 text-left text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:pointer-events-none disabled:opacity-50"
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
