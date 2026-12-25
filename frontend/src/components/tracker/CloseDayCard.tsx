import React from 'react';
import { CheckCircle2, Loader2, Lock } from 'lucide-react';
import { useHabits } from '../../context/useHabits';
import { useLanguage } from '../../i18n/useLanguage';
import { SegmentedBattery } from '../charts/HardwareViz';
import { Button } from '../ui/button';
import type { TrackerWrites } from './useTrackerWrites';

interface CloseDayCardProps {
  writes: TrackerWrites;
}

export const CloseDayCard: React.FC<CloseDayCardProps> = ({ writes }) => {
  const { t } = useLanguage();
  const { categories, progress, todayLog } = useHabits();

  const stats = progress?.stats;
  const currentDayNumber = stats?.currentDayNumber ?? 1;
  const totalPillars = categories.length || 8;
  const tomorrowPlannedCount = stats?.tomorrowPlannedCount ?? 0;
  const canCloseToday = Boolean(stats?.canCloseToday) && !todayLog?.isClosed;

  return (
    <div className="min-w-0 xl:col-span-4 flex flex-col justify-between rounded-[28px] bg-[#121212] p-5 sm:p-6 text-[#F4F4F2] dark:border dark:border-white/[0.06] dark:bg-[#171224] dark:text-[#F7F5FF]">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.14em] text-white/60">
            {t('Close Day Gatekeeper')}
          </span>
          {todayLog?.isClosed ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-complete px-2.5 py-0.5 font-mono-tabular text-[10px] font-bold text-[#121212]">
              <Lock className="h-3 w-3" /> {t('CLOSED')}
            </span>
          ) : (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono-tabular text-[10px] font-bold ${
                canCloseToday ? 'bg-complete text-[#121212]' : 'bg-amber text-[#121212]'
              }`}
            >
              {String(tomorrowPlannedCount).padStart(2, '0')} / {String(totalPillars).padStart(2, '0')}
            </span>
          )}
        </div>

        <p className="mt-3 text-base font-semibold tracking-[-0.015em]">
          {todayLog?.isClosed
            ? t('Day {0} is locked', String(currentDayNumber).padStart(2, '0'))
            : currentDayNumber >= 31
            ? t('Final Day 31 ready to close')
            : t('{0} of {1} Pillars Planned for Tomorrow', tomorrowPlannedCount, totalPillars)}
        </p>

        <div className="mt-4">
          <SegmentedBattery
            total={totalPillars}
            filled={
              todayLog?.isClosed || currentDayNumber >= 31
                ? totalPillars
                : tomorrowPlannedCount
            }
            label={t('Tomorrow Lock')}
            size="md"
            variant="contrast"
          />
        </div>
      </div>

      <Button
        id="close-today-btn"
        type="button"
        variant={canCloseToday ? 'emerald' : 'secondary'}
        disabled={!canCloseToday || writes.busy}
        onClick={() => void writes.closeDay()}
        className={`mt-5 w-full text-xs ${
          !canCloseToday
            ? 'border border-white/15 bg-white/10 text-white/75 hover:bg-white/10'
            : ''
        }`}
      >
        {writes.closing ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            {t('Closing Day...')}
          </>
        ) : todayLog?.isClosed ? (
          <>
            <Lock className="h-3.5 w-3.5" />
            {t('Today Closed & Tomorrow Locked')}
          </>
        ) : (
          <>
            <CheckCircle2 className="h-3.5 w-3.5" />
            {t('Close Today & Lock Tomorrow')}
          </>
        )}
      </Button>
    </div>
  );
};
