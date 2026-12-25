import React, { useCallback, useMemo, useState } from 'react';
import { useHabits } from '../context/useHabits';
import type { PlannedAction } from '../services/api';
import type { DotMatrixDay } from './charts/HardwareViz';
import { CloseDayCard } from './tracker/CloseDayCard';
import { DayInspector } from './tracker/DayInspector';
import { FinishYesterday } from './tracker/FinishYesterday';
import { MatrixHeader, PillarRow } from './tracker/PillarRow';
import {
  Day31Celebration,
  TrackerAdherenceCard,
  TrackerHeader,
  TrackerRibbonCard,
} from './tracker/TrackerHeader';
import { TrackerFeedback, TrackerNotices } from './tracker/TrackerNotices';
import { useTrackerWrites } from './tracker/useTrackerWrites';

const HabitGrid: React.FC = () => {
  const {
    categories,
    activeCycle,
    progress,
    yesterdayLog,
    todayLog,
    tomorrowLog,
    selectedDayNumber,
    selectedDayLog,
    setSelectedDayNumber,
  } = useHabits();

  const [todayDrafts, setTodayDrafts] = useState<Record<string, string>>({});
  const [tomorrowDrafts, setTomorrowDrafts] = useState<Record<string, string>>({});

  const stats = progress?.stats;
  const currentDayNumber = stats?.currentDayNumber ?? 1;
  const effectiveSelectedDay = selectedDayNumber ?? currentDayNumber;
  const isInspectingHistory = selectedDayNumber !== null && selectedDayNumber !== currentDayNumber;
  const isInspectingTomorrow = selectedDayNumber !== null && selectedDayNumber === currentDayNumber + 1;
  const isInspectingFuture = selectedDayNumber !== null && selectedDayNumber > currentDayNumber;

  const displayedLog = isInspectingHistory
    ? (selectedDayLog ?? (isInspectingTomorrow ? tomorrowLog : null))
    : todayLog;
  const isDisplayedDayClosed = Boolean(displayedLog?.isClosed);
  const canMutateDisplayedDay = !isInspectingHistory && Boolean(todayLog) && !todayLog?.isClosed;

  const totalPillars = categories.length || 8;
  const tomorrowPlannedCount = stats?.tomorrowPlannedCount ?? 0;
  const overallRate = stats?.overallCompletionRate ?? 0;
  const todayPlannedCount = stats?.todayPlannedCount ?? 0;
  const todayCompletedCount = stats?.todayCompletedCount ?? 0;
  const todayCompletionRate =
    todayPlannedCount > 0 ? Math.round((todayCompletedCount / todayPlannedCount) * 100) : 0;
  const isDay31Completed = currentDayNumber >= 31 && Boolean(todayLog?.isClosed);

  const onDraftSaved = useCallback(
    (categoryId: string, targetDate: 'today' | 'tomorrow', text: string) => {
      const clearDraft = (drafts: Record<string, string>) =>
        drafts[categoryId]?.trim() === text ? { ...drafts, [categoryId]: '' } : drafts;
      (targetDate === 'today' ? setTodayDrafts : setTomorrowDrafts)(clearDraft);
    },
    []
  );

  const {
    writes,
    feedback,
    dismissFeedback,
    pendingWrite,
    refreshingStatus,
    refreshWriteStatus,
    draftDay,
    rollover,
    acceptRollover,
  } = useTrackerWrites({ canMutateDisplayedDay, onDraftSaved });

  const handleSelectDay = useCallback(
    (day: number) => setSelectedDayNumber(day === currentDayNumber ? null : day),
    [currentDayNumber, setSelectedDayNumber]
  );

  const ribbonDays: DotMatrixDay[] = useMemo(() => {
    const daySeriesMap = new Map(
      (progress?.dailySeries ?? []).map((item) => [item.dayNumber, item])
    );
    return Array.from({ length: 31 }, (_, idx) => {
      const dayNumber = idx + 1;
      const info = daySeriesMap.get(dayNumber);
      return {
        dayNumber,
        isClosed: Boolean(info?.isClosed),
        isToday: dayNumber === currentDayNumber,
        isTomorrow: dayNumber === currentDayNumber + 1 && (info?.planned ?? 0) > 0,
        isLogged: Boolean(info),
        isSelected: dayNumber === effectiveSelectedDay,
        completionRate: info
          ? Math.round((info.completed / Math.max(1, info.planned)) * 100)
          : undefined,
      };
    });
  }, [progress, currentDayNumber, effectiveSelectedDay]);

  const displayedPlansByCategory = useMemo(
    () => new Map<string, PlannedAction>((displayedLog?.plans ?? []).map((p) => [p.categoryId, p])),
    [displayedLog]
  );

  const tomorrowPlansByCategory = useMemo(
    () => new Map<string, PlannedAction>((tomorrowLog?.plans ?? []).map((p) => [p.categoryId, p])),
    [tomorrowLog]
  );

  return (
    <div className="space-y-4">
      <TrackerNotices
        pendingWrite={pendingWrite}
        refreshingStatus={refreshingStatus}
        onRefreshStatus={() => void refreshWriteStatus()}
        draftDay={draftDay}
        rollover={rollover}
        onAcceptRollover={acceptRollover}
      />

      <TrackerHeader currentDayNumber={currentDayNumber} activeCycle={activeCycle} />

      <TrackerFeedback feedback={feedback} onDismiss={dismissFeedback} />

      {isDay31Completed && <Day31Celebration stats={stats} writes={writes} />}

      {/* Asymmetrical 12-Column Bento Telemetry Header */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12">
        <TrackerRibbonCard ribbonDays={ribbonDays} onSelectDay={handleSelectDay} />
        <TrackerAdherenceCard stats={stats} overallRate={overallRate} todayCompletionRate={todayCompletionRate} />
        <CloseDayCard writes={writes} />
      </div>

      {isInspectingHistory && (
        <DayInspector
          selectedDayNumber={selectedDayNumber}
          currentDayNumber={currentDayNumber}
          totalPillars={totalPillars}
          displayedLog={displayedLog}
          isPerfect={Boolean(
            displayedLog &&
              progress?.dailySeries?.some(
                (point) => point.logId === displayedLog.id && point.isPerfect
              )
          )}
          isInspectingTomorrow={isInspectingTomorrow}
          isInspectingFuture={isInspectingFuture}
          onReturnToToday={() => setSelectedDayNumber(null)}
        />
      )}

      {yesterdayLog && !yesterdayLog.isClosed && (
        <FinishYesterday yesterdayLog={yesterdayLog} writes={writes} />
      )}

      {/* Unified 8-Pillar Bento Matrix */}
      <div className="overflow-hidden rounded-[32px] border border-[var(--border-hairline)] bg-[var(--bg-card)]">
        <MatrixHeader
          selectedDayNumber={selectedDayNumber}
          totalPillars={totalPillars}
          displayedLogCount={displayedLog?.plans.length ?? 0}
          tomorrowPlannedCount={tomorrowPlannedCount}
          isDisplayedDayClosed={isDisplayedDayClosed}
          isInspectingHistory={isInspectingHistory}
          isInspectingTomorrow={isInspectingTomorrow}
          isInspectingFuture={isInspectingFuture}
        />

        <div className="divide-y divide-[var(--border-hairline)]">
          {categories.map((category) => (
            <PillarRow
              key={category.id}
              category={category}
              displayedAction={displayedPlansByCategory.get(category.id)}
              tomorrowAction={tomorrowPlansByCategory.get(category.id)}
              writes={writes}
              drafts={{
                today: todayDrafts[category.id] ?? '',
                tomorrow: tomorrowDrafts[category.id] ?? '',
                setToday: (value) => setTodayDrafts((prev) => ({ ...prev, [category.id]: value })),
                setTomorrow: (value) => setTomorrowDrafts((prev) => ({ ...prev, [category.id]: value })),
              }}
              selectedDayNumber={selectedDayNumber}
              currentDayNumber={currentDayNumber}
              isInspectingHistory={isInspectingHistory}
              isInspectingTomorrow={isInspectingTomorrow}
              isInspectingFuture={isInspectingFuture}
              canMutateDisplayedDay={canMutateDisplayedDay}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default HabitGrid;
