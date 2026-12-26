import React from 'react';
import { ArrowLeft, Clock } from 'lucide-react';
import { useLanguage } from '../../i18n/useLanguage';
import type { DailyLog } from '../../services/api';
import { Button } from '../ui/button';

interface DayInspectorProps {
  selectedDayNumber: number | null;
  currentDayNumber: number;
  totalPillars: number;
  displayedLog: DailyLog | null;
  isPerfect?: boolean;
  isInspectingTomorrow: boolean;
  isInspectingFuture: boolean;
  onReturnToToday: () => void;
}

export const DayInspector: React.FC<DayInspectorProps> = ({
  selectedDayNumber,
  currentDayNumber,
  totalPillars,
  displayedLog,
  isPerfect = false,
  isInspectingTomorrow,
  isInspectingFuture,
  onReturnToToday,
}) => {
  const { t } = useLanguage();

  return (
    <div className="flex flex-col justify-between gap-3 rounded-[24px] border border-[#0C1834]/15 bg-[var(--bg-sand)] px-5 py-4 sm:flex-row sm:items-center dark:border-orchid/35 dark:bg-[#132448]">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0C1834] text-[#45CE7E] dark:bg-orchid dark:text-[#071022]">
          <Clock className="h-4 w-4" />
        </div>
        <div>
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            {isInspectingTomorrow
              ? t("Inspecting Day {0} (Tomorrow's Plan)", String(selectedDayNumber).padStart(2, '0'))
              : isInspectingFuture
              ? t('Inspecting Day {0} (Upcoming Day)', String(selectedDayNumber).padStart(2, '0'))
              : t('Inspecting Day {0} (Read-Only History)', String(selectedDayNumber).padStart(2, '0'))}
          </p>
          <p className="font-mono-tabular text-xs text-[var(--text-secondary)]">
            {displayedLog
              ? isInspectingFuture
                ? t('{0} / {1} pillars planned', displayedLog.plans.length, totalPillars)
                : `${t('{0} / {1} actions completed', displayedLog.plans.filter((p) => p.isCompleted).length, displayedLog.plans.length)}${displayedLog.isClosed ? t(' · Day Closed') : ''}${displayedLog.isClosed && isPerfect ? ` · ${t('Perfect day')}` : ''}`
              : isInspectingFuture
              ? t('No actions planned for this day yet.')
              : t('No actions were logged on this day.')}
          </p>
        </div>
      </div>
      <Button type="button" variant="default" size="sm" onClick={onReturnToToday}>
        <ArrowLeft className="h-3.5 w-3.5" />
        {t('Return to Today (Day {0})', String(currentDayNumber).padStart(2, '0'))}
      </Button>
    </div>
  );
};
