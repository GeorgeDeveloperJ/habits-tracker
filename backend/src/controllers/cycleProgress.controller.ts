import { prisma } from '../config/db';
import { findActiveCycle } from '../lib/activeCycle';
import { authed } from '../lib/authed';
import {
    addDays,
    dayNumber as calcDayNumber,
    REQUIRED_PILLARS,
    resolveTimeZone,
    SPRINT_DAYS,
    sprintToday,
    storedDayKey
} from '../lib/days';
import { countStreaks } from '../lib/streaks';

export const getCycleProgress = authed('Internal server error', async ( req, res, userId ) => {
        const paramCycleId = req.params.cycleId as string | undefined;
        const timeZone = resolveTimeZone(req.headers['x-timezone']);
        const logsInclude = {
            where: { userId },
            include: {
                plans: {
                    include: { category: true }
                }
            },
            orderBy: { date: 'asc' as const }
        };

        const isCurrentQuery = !paramCycleId || paramCycleId === 'current';
        const [activeMatch, explicitCycle, categories] = await Promise.all([
            isCurrentQuery ? findActiveCycle(userId, timeZone) : Promise.resolve(null),
            isCurrentQuery
                ? Promise.resolve(null)
                : prisma.cycle.findFirst({
                      where: {
                          id: paramCycleId,
                          userId
                      },
                      include: { logs: logsInclude }
                  }),
            prisma.habitCategory.findMany({
                orderBy: { createdAt: 'asc' }
            })
        ]);

        const targetCycle = isCurrentQuery
            ? activeMatch
                ? await prisma.cycle.findFirst({
                      where: { id: activeMatch.cycle.id, userId },
                      include: { logs: logsInclude }
                  })
                : null
            : explicitCycle;

        if ( !targetCycle ) {
            const status = isCurrentQuery ? 400 : 404;
            return res.status( status ).json({
                success: false,
                message:
                    status === 400
                        ? 'No active cycle found to calculate stats.'
                        : 'Cycle not found.'
            });
        }

        const { logs } = targetCycle;

        const startKey = storedDayKey(targetCycle.startDate);
        const lastDayKey = addDays(startKey, SPRINT_DAYS - 1);
        const rawTodayKey = activeMatch?.todayKey ?? sprintToday(targetCycle.startDate, timeZone);
        const isEnded = calcDayNumber(startKey, rawTodayKey) > SPRINT_DAYS;
        const todayKey = isEnded ? lastDayKey : rawTodayKey;
        const tomorrowKey = addDays(todayKey, 1);
        const yesterdayKey = addDays(todayKey, -1);
        const currentDayNumber = Math.min(SPRINT_DAYS, Math.max(1, calcDayNumber(startKey, todayKey)));

        let todayLog: (typeof logs)[number] | null = null;
        let tomorrowLog: (typeof logs)[number] | null = null;
        let yesterdayLog: (typeof logs)[number] | null = null;

        let totalActions = 0;
        let completedActions = 0;
        let closedDays = 0;
        let perfectDays = 0;
        const countedDays = new Set<string>();

        const pillarAccumulators = new Map<string, {
            plannedCount: number;
            completedCount: number;
            currentStreak: number;
        }>();
        const usedDayNumbers = new Set<number>();
        const dailySeries: Array<{
            dayNumber: number;
            date: string;
            logId: string;
            isClosed: boolean;
            isToday: boolean;
            isTomorrow: boolean;
            isPerfect: boolean;
            planned: number;
            completed: number;
            skipped: number;
            completionRate: number;
        }> = [];
        const allPlanEntries: Array<{
            updatedAtMs: number;
            plan: (typeof logs)[number]['plans'][number];
            logId: string;
            logDateIso: string;
        }> = [];

        logs.forEach((log, index) => {
            const logKey = storedDayKey(log.date);
            const isToday = logKey === todayKey;
            const isTomorrow = logKey === tomorrowKey;
            const isYesterday = currentDayNumber > 1 && logKey === yesterdayKey;
            const logDateIso = log.date.toISOString();

            if (!todayLog && isToday) todayLog = log;
            if (!tomorrowLog && isTomorrow) tomorrowLog = log;
            if (!yesterdayLog && isYesterday) yesterdayLog = log;
            if (log.isClosed) closedDays++;

            const planned = log.plans.length;
            let completed = 0;
            const distinctPlannedPillars = new Set<string>();
            const logCategoryCounts = new Map<string, { planned: number; completed: number }>();

            for (const p of log.plans) {
                if (p.isCompleted) completed++;
                if (typeof p.description === 'string' && p.description.trim().length > 0) {
                    distinctPlannedPillars.add(p.categoryId);
                }

                let catCounts = logCategoryCounts.get(p.categoryId);
                if (!catCounts) {
                    catCounts = { planned: 0, completed: 0 };
                    logCategoryCounts.set(p.categoryId, catCounts);
                }
                catCounts.planned++;
                if (p.isCompleted) catCounts.completed++;

                allPlanEntries.push({
                    updatedAtMs: p.updatedAt.getTime(),
                    plan: p,
                    logId: log.id,
                    logDateIso
                });
            }

            const isPerfect = log.isClosed && distinctPlannedPillars.size >= 8;
            if (isPerfect) perfectDays++;

            totalActions += planned;
            completedActions += completed;

            if (logKey <= todayKey && (log.isClosed || completed > 0)) {
                countedDays.add(logKey);
            }

            for (const [categoryId, counts] of logCategoryCounts) {
                let acc = pillarAccumulators.get(categoryId);
                if (!acc) {
                    acc = { plannedCount: 0, completedCount: 0, currentStreak: 0 };
                    pillarAccumulators.set(categoryId, acc);
                }
                acc.plannedCount += counts.planned;
                acc.completedCount += counts.completed;

                if (logKey <= todayKey) {
                    if (counts.completed > 0) {
                        acc.currentStreak++;
                    } else if (counts.planned > 0 && logKey < todayKey) {
                        acc.currentStreak = 0;
                    }
                }
            }

            const rawDayNum = Math.min(
                SPRINT_DAYS,
                Math.max(1, calcDayNumber(startKey, logKey))
            );
            let dayNumber = rawDayNum;
            if (usedDayNumbers.has(dayNumber)) {
                dayNumber = Math.min(SPRINT_DAYS, index + 1);
            }
            usedDayNumbers.add(dayNumber);

            const skipped = Math.max(0, planned - completed);
            const completionRate = planned > 0 ? Math.round((completed / planned) * 100) : 0;

            dailySeries.push({
                dayNumber,
                date: logDateIso,
                logId: log.id,
                isClosed: log.isClosed,
                isToday,
                isTomorrow,
                isPerfect,
                planned,
                completed,
                skipped,
                completionRate
            });
        });

        const { current: currentStreak, best: bestStreak } = countStreaks(
            countedDays,
            startKey,
            todayKey
        );
        const skippedActions = Math.max(0, totalActions - completedActions);
        const overallCompletionRate = totalActions > 0
            ? Math.round((completedActions / totalActions) * 100)
            : 0;

        const todayLogValue = todayLog as (typeof logs)[number] | null;
        const tomorrowLogValue = tomorrowLog as (typeof logs)[number] | null;
        const yesterdayLogValue = currentDayNumber > 1
            ? (yesterdayLog as (typeof logs)[number] | null)
            : null;

        const todayPlannedCount = todayLogValue
            ? new Set(todayLogValue.plans.map((p) => p.categoryId)).size
            : 0;
        const todayCompletedCount = todayLogValue
            ? todayLogValue.plans.filter((p) => p.isCompleted).length
            : 0;
        const tomorrowPlannedCount = tomorrowLogValue
            ? new Set(
                  tomorrowLogValue.plans
                      .filter((p) => typeof p.description === 'string' && p.description.trim().length > 0)
                      .map((p) => p.categoryId)
              ).size
            : 0;

        const canCloseToday =
            !todayLogValue?.isClosed &&
            (currentDayNumber >= SPRINT_DAYS || tomorrowPlannedCount >= REQUIRED_PILLARS);

        const stats = {
            cycleId: targetCycle.id,
            startDate: targetCycle.startDate.toISOString(),
            endDate: targetCycle.endDate.toISOString(),
            isActive: targetCycle.isActive,
            currentDayNumber,
            totalDays: SPRINT_DAYS,
            daysLogged: logs.length,
            closedDays,
            perfectDays,
            requiredPillars: REQUIRED_PILLARS,
            totalActions,
            completedActions,
            skippedActions,
            overallCompletionRate,
            currentStreak,
            bestStreak,
            todayPlannedCount,
            todayCompletedCount,
            tomorrowPlannedCount,
            canCloseToday
        };

        // Compute per-pillar statistics across all 8 core categories
        const pillarStats = categories.map((cat) => {
            const acc = pillarAccumulators.get(cat.id);
            const plannedCount = acc?.plannedCount ?? 0;
            const completedCount = acc?.completedCount ?? 0;
            const skippedCount = Math.max(0, plannedCount - completedCount);
            const completionRate = plannedCount > 0
                ? Math.round((completedCount / plannedCount) * 100)
                : 0;

            return {
                categoryId: cat.id,
                categoryName: cat.name,
                description: cat.description,
                plannedCount,
                completedCount,
                skippedCount,
                completionRate,
                currentStreak: acc?.currentStreak ?? 0
            };
        });

        // Recent activity feed
        allPlanEntries.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
        const recentActivity = allPlanEntries.slice(0, 12).map(({ plan: p, logId, logDateIso }) => ({
            id: p.id,
            type: (p.isCompleted ? 'completed' : 'planned') as 'completed' | 'planned',
            description: p.description,
            categoryId: p.categoryId,
            categoryName: p.category?.name ?? 'Habit',
            isCompleted: p.isCompleted,
            logId,
            date: logDateIso,
            timestamp: p.updatedAt.toISOString()
        }));

        const payload = {
            stats,
            logs,
            todayLog: todayLogValue,
            tomorrowLog: tomorrowLogValue,
            yesterdayLog: yesterdayLogValue,
            pillarStats,
            dailySeries,
            recentActivity
        };

        return res.status( 200 ).json({
            success: true,
            data: payload
        });
});
