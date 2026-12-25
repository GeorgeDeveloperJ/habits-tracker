import React from 'react';
import { CheckCircle2, Copy, Loader2, Lock, Sparkles } from 'lucide-react';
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
  const { categories, progress, todayLog, tomorrowLog, selectedDayNumber, repeatToday } = useHabits();

  const stats = progress?.stats;
  const currentDayNumber = stats?.currentDayNumber ?? 1;
  const totalPillars = categories.length || 8;
  const tomorrowPlannedCount = stats?.tomorrowPlannedCount ?? 0;
  const requiredPillars = stats?.requiredPillars ?? 0;
  const remainingToClose = Math.max(0, requiredPillars - tomorrowPlannedCount);
  const remainingToPerfect = Math.max(0, totalPillars - tomorrowPlannedCount);
  const canCloseToday = Boolean(stats?.canCloseToday) && !todayLog?.isClosed;
  const isTodayPerfect = Boolean(
    todayLog?.isClosed &&
      progress?.dailySeries?.some((point) => point.logId === todayLog.id && point.isPerfect)
  );
  const isTodayOnScreen = selectedDayNumber === null || selectedDayNumber === currentDayNumber;
  const todayPlannedCategoryIds = Array.from(
    new Set(
      (todayLog?.plans ?? [])
        .filter((plan) => plan.description.trim().length > 0)
        .map((plan) => plan.categoryId)
    )
  );
  const tomorrowPlannedCategoryIds = new Set(
    (tomorrowLog?.plans ?? [])
      .filter((plan) => plan.description.trim().length > 0)
      .map((plan) => plan.categoryId)
  );
  const canRepeatToday =
    isTodayOnScreen &&
    currentDayNumber < 31 &&
    !tomorrowLog?.isClosed &&
    todayPlannedCategoryIds.some((id) => !tomorrowPlannedCategoryIds.has(id));

  return (
    <div className="min-w-0 xl:col-span-4 flex flex-col justify-between rounded-[28px] bg-[#121212] p-5 sm:p-6 text-[#F4F4F2] dark:border dark:border-white/[0.06] dark:bg-[#171224] dark:text-[#F7F5FF]">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.14em] text-white/60">
            {t('Close Day Gatekeeper')}
          </span>
          {todayLog?.isClosed ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {isTodayPerfect && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#E6FA72] px-2.5 py-0.5 font-mono-tabular text-[10px] font-bold text-[#121212] dark:bg-orchid dark:text-[#0D0914]">
                  <Sparkles className="h-3 w-3" /> {t('Perfect day')}
                </span>
              )}
              <span className="inline-flex items-center gap-1 rounded-full bg-complete px-2.5 py-0.5 font-mono-tabular text-[10px] font-bold text-[#121212]">
                <Lock className="h-3 w-3" /> {t('CLOSED')}
              </span>
            </div>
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
            : !canCloseToday && stats
            ? t('Plan {0} more to close the day', remainingToClose)
            : canCloseToday && remainingToPerfect > 0
            ? t('Ready to close. Plan {0} more for a perfect day.', remainingToPerfect)
            : canCloseToday
            ? t('Ready to close. Tomorrow has all 8 pillars.')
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

      <div className="mt-5 flex flex-col gap-2">
        {canRepeatToday && (
          <Button
            id="repeat-today-btn"
            type="button"
            variant="secondary"
            disabled={writes.busy}
            onClick={() => {
              void writes.run({
                write: () => repeatToday(),
                matches: (snapshot) => {
                  const planned = new Set(
                    (snapshot.tomorrowLog?.plans ?? [])
                      .filter((plan) => plan.description.trim().length > 0)
                      .map((plan) => plan.categoryId)
                  );
                  return todayPlannedCategoryIds.every((id) => planned.has(id));
                },
                errorMessage: "Unable to repeat today's goals.",
                onSaved: () => writes.notify('success', 'Goals repeated for tomorrow.'),
              });
            }}
            className="w-full border border-white/15 bg-white/10 text-xs text-white hover:bg-white/20"
          >
            <Copy className="h-3.5 w-3.5" />
            {t("Repeat today's goals")}
          </Button>
        )}

        <Button
          id="close-today-btn"
          type="button"
          variant={canCloseToday ? 'emerald' : 'secondary'}
          disabled={!canCloseToday || !todayLog || writes.busy}
          onClick={() => {
            if (!todayLog) return;
            void writes.closeDay(
              todayLog,
              'Day {0} closed & tomorrow locked!',
              String(currentDayNumber).padStart(2, '0')
            );
          }}
          className={`w-full text-xs ${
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
    </div>
  );
};
