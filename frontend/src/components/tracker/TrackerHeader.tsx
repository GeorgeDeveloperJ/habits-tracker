import React from 'react';
import { Flame, Loader2, Rocket } from 'lucide-react';
import { useLanguage } from '../../i18n/useLanguage';
import { formatStoredDay } from '../../lib/dates';
import type { Cycle, CycleStats } from '../../services/api';
import {
  ConcentricRing,
  DotMatrixRibbon,
  type DotMatrixDay,
} from '../charts/HardwareViz';
import { CommandDialGlyph } from '../icons/BrandMark';
import { SprintFinisherSeal } from '../icons/MilestoneBadges';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import type { TrackerWrites } from './useTrackerWrites';

interface TrackerHeaderProps {
  currentDayNumber: number;
  activeCycle: Cycle | null;
}

export const TrackerHeader: React.FC<TrackerHeaderProps> = ({
  currentDayNumber,
  activeCycle,
}) => {
  const { locale, t } = useLanguage();

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
          {t('31-Day Proactive Discipline · 8 Core Pillars')}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-4xl sm:text-[44px] font-semibold tracking-[-0.03em] leading-[1.06] text-[var(--text-primary)]">
            {t('Daily')}{' '}
            <span className="inline-flex align-middle items-center justify-center rounded-full bg-[#45CE7E] px-3.5 py-1 text-[#0C1834] dark:bg-orchid dark:text-[#071022]">
              <CommandDialGlyph className="h-5 w-5" />
            </span>{' '}
            {t('Command')}
          </h1>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0C1834] px-3.5 py-1 font-mono-tabular text-xs font-semibold text-[#45CE7E] dark:border dark:border-white/10 dark:bg-[#182D58] dark:text-orchid">
            {t('DAY')} {String(currentDayNumber).padStart(2, '0')} / 31
          </span>
        </div>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          {t("Execute today's commitments on the left and plan tomorrow's 8-pillar goals on the right.")}
        </p>
      </div>

      {activeCycle && (
        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-card)] px-4 py-2 font-mono-tabular text-[11px] font-medium text-[var(--text-secondary)]">
          <span className="h-1.5 w-1.5 rounded-full bg-complete" />
          {t('Started')} {formatStoredDay(activeCycle.startDate, locale)}
        </div>
      )}
    </div>
  );
};

interface Day31CelebrationProps {
  stats: CycleStats | undefined;
  writes: TrackerWrites;
}

export const Day31Celebration: React.FC<Day31CelebrationProps> = ({ stats, writes }) => {
  const { t } = useLanguage();
  const overallRate = stats?.overallCompletionRate ?? 0;

  return (
    <Card variant="emerald" className="p-6 sm:p-7">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
          <SprintFinisherSeal className="h-16 w-16 shrink-0" />
          <div>
            <p className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.14em] opacity-75">
              {t('Sprint Milestone Complete')}
            </p>
            <h2 className="mt-1 text-xl font-semibold tracking-[-0.02em]">
              {t('31-Day Sprint Completed!')}
            </h2>
            <p className="mt-1 text-sm opacity-85">
              {t(
                'You finished with {0}% completion ({1}/{2} actions) and a best streak of {3}d.',
                overallRate,
                stats?.completedActions ?? 0,
                stats?.totalActions ?? 0,
                stats?.bestStreak ?? 0
              )}
            </p>
          </div>
        </div>
        <Button
          type="button"
          size="lg"
          onClick={() => void writes.startNextSprint()}
          disabled={writes.busy}
          className="bg-[#0C1834] text-[#F2F6F8] hover:bg-[#162A56] dark:bg-complete dark:text-[#071022] dark:hover:bg-complete-hover"
        >
          {writes.startingSprint ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {t('Starting Next Sprint...')}
            </>
          ) : (
            <>
              <Rocket className="h-4 w-4" />
              {t('Start Next 31-Day Sprint')}
            </>
          )}
        </Button>
      </div>
    </Card>
  );
};

interface TrackerRibbonCardProps {
  ribbonDays: DotMatrixDay[];
  onSelectDay: (day: number) => void;
}

export const TrackerRibbonCard: React.FC<TrackerRibbonCardProps> = ({
  ribbonDays,
  onSelectDay,
}) => {
  const { t } = useLanguage();

  return (
    <div className="min-w-0 md:col-span-2 xl:col-span-5 flex flex-col justify-between rounded-[28px] border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
            {t('Sprint Progress')}
          </p>
          <h2 className="mt-0.5 text-base font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
            {t('Your 31 Days')}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2 font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas-warm)] px-2.5 py-1 dark:bg-[#091326]">
            <span className="h-2 w-2 rounded-full bg-complete" /> {t('Closed')}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas-warm)] px-2.5 py-1 dark:bg-[#091326]">
            <span className="h-2 w-2 rounded-full bg-[#0C1834] dark:bg-orchid" /> {t('Today')}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas-warm)] px-2.5 py-1 dark:bg-[#091326]">
            <span className="h-2 w-2 rounded-full bg-[#B86E08] dark:bg-amber" /> {t('Planned')}
          </span>
        </div>
      </div>
      <DotMatrixRibbon days={ribbonDays} onSelectDay={onSelectDay} />
    </div>
  );
};

interface TrackerAdherenceCardProps {
  stats: CycleStats | undefined;
  overallRate: number;
  todayCompletionRate: number;
}

export const TrackerAdherenceCard: React.FC<TrackerAdherenceCardProps> = ({
  stats,
  overallRate,
  todayCompletionRate,
}) => {
  const { t } = useLanguage();

  return (
    <div className="min-w-0 xl:col-span-3 flex flex-col items-center justify-between rounded-[28px] border border-[var(--border-hairline)] bg-[var(--bg-sand)] p-5 text-center">
      <div className="w-full text-left">
        <p className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
          {t('Adherence')}
        </p>
      </div>
      <div className="my-2">
        <ConcentricRing
          percentage={overallRate}
          secondaryPercentage={todayCompletionRate}
          size={108}
          strokeWidth={10}
          sublabel={t('CYCLE')}
        />
      </div>
      <div className="grid w-full grid-cols-2 gap-1.5 border-t border-[var(--border-hairline)] pt-3">
        <div className="min-w-0">
          <p className="font-mono-tabular text-sm font-bold text-[var(--text-primary)]">
            {stats?.daysLogged ?? 0}
          </p>
          <p className="truncate font-mono-tabular text-[9px] sm:text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
            {t('Logged')}
          </p>
        </div>
        <div className="min-w-0">
          <p className="inline-flex items-center justify-center gap-0.5 font-mono-tabular text-sm font-bold text-[#B86E08] dark:text-amber">
            <Flame className="h-3.5 w-3.5" />
            {stats?.currentStreak ?? 0}d
          </p>
          <p className="truncate font-mono-tabular text-[9px] sm:text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
            {t('Streak')}
          </p>
        </div>
      </div>
    </div>
  );
};
