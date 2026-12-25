import { prisma } from '../config/db';
import { findActiveCycle } from '../lib/activeCycle';
import { authed } from '../lib/authed';
import {
    addDays,
    dayKeyToDate,
    dayNumber,
    dayRange,
    REQUIRED_PILLARS,
    resolveTimeZone,
    SPRINT_DAYS,
    sprintToday,
    storedDayKey
} from '../lib/days';

export const createDay = authed('Internal server error', async ( req, res, userId ) => {
        const { cycleId, targetDate } = req.body ?? {};
        const timeZone = resolveTimeZone(req.headers['x-timezone']);

        let activeCycle = null;
        let todayKey: string | null = null;

        if ( cycleId ) {
            activeCycle = await prisma.cycle.findFirst({
                where: { id: cycleId, userId }
            });
            if ( activeCycle ) {
                todayKey = sprintToday(activeCycle.startDate, timeZone);
            }
        } else {
            const active = await findActiveCycle(userId, timeZone);
            activeCycle = active?.cycle ?? null;
            todayKey = active?.todayKey ?? null;
        }

        if ( !activeCycle || !todayKey ) {
            return res.status( 400 ).json({
                success: false,
                message: 'No active cycle found'
            });
        }

        const targetKey = targetDate === 'tomorrow' ? addDays(todayKey, 1) : todayKey;
        const range = dayRange(targetKey);

        const existingDay = await prisma.dailyLog.findFirst({
            where: {
                userId,
                cycleId: activeCycle.id,
                date: range
            },
            include: { plans: true }
        });

        if ( existingDay ) {
            return res.status( 200 ).json({
                success: true,
                message: 'Daily log already exists',
                data: existingDay
            });
        }

        const day = await prisma.dailyLog.create({
            data: {
                userId,
                date: dayKeyToDate(targetKey),
                cycleId: activeCycle.id
            },
            include: { plans: true }
        });

        return res.status( 201 ).json({
            success: true,
            message: 'Daily log created successfully',
            data: day
        });
});

export const getDays = authed('Internal server error', async ( req, res, userId ) => {
        const cycleId = typeof req.query.cycleId === 'string' ? req.query.cycleId : undefined;

        const days = await prisma.dailyLog.findMany({
            where: {
                userId,
                ...(cycleId ? { cycleId } : {})
            },
            include: { plans: true },
            orderBy: { date: 'asc' }
        });

        return res.status( 200 ).json({
            success: true,
            data: days
        });
});

export const updateDay = authed('Internal server error', async ( req, res, userId ) => {
        const id = req.params.id as string;
        const { isClosed, forceClose } = req.body ?? {};

        const existingDay = await prisma.dailyLog.findFirst({
            where: { id, userId },
            include: {
                cycle: true,
                plans: true
            }
        });

        if ( !existingDay ) {
            return res.status( 404 ).json({
                success: false,
                message: 'Daily log not found'
            });
        }

        // Enforce Close Day Gatekeeper when closing a day
        if ( isClosed === true && !existingDay.isClosed && !forceClose ) {
            const startKey = storedDayKey(existingDay.cycle.startDate);
            const logKey = storedDayKey(existingDay.date);
            const dayNumFromLog = dayNumber(startKey, logKey);

            const isFinalDay = dayNumFromLog >= SPRINT_DAYS;

            if ( !isFinalDay ) {
                const nextKey = addDays(logKey, 1);
                const tomorrowLog = await prisma.dailyLog.findFirst({
                    where: {
                        userId,
                        cycleId: existingDay.cycleId,
                        date: dayRange(nextKey)
                    },
                    include: { plans: true }
                });

                const plannedPillarsCount = new Set(
                    (tomorrowLog?.plans ?? [])
                        .filter((p) => typeof p.description === 'string' && p.description.trim().length > 0)
                        .map((p) => p.categoryId)
                ).size;

                if ( plannedPillarsCount < REQUIRED_PILLARS ) {
                    return res.status( 400 ).json({
                        success: false,
                        message: 'Plan at least 3 pillars for the next day before closing this one.',
                        plannedPillarsCount,
                        requiredPillars: REQUIRED_PILLARS,
                        data: {
                            plannedPillarsCount,
                            requiredPillars: REQUIRED_PILLARS
                        }
                    });
                }
            }
        }

        const updateData: { isClosed?: boolean } = {};
        if ( typeof isClosed === 'boolean' ) {
            updateData.isClosed = isClosed;
        }

        const day = await prisma.dailyLog.update({
            where: { id },
            data: updateData,
            include: { plans: true }
        });

        return res.status( 200 ).json({
            success: true,
            message: 'Daily log updated successfully',
            data: day
        });
});

export const repeatToday = authed('Internal server error', async ( req, res, userId ) => {
        const timeZone = resolveTimeZone(req.headers['x-timezone']);

        const result = await prisma.$transaction(async (tx) => {
            await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;

            const cycle = await tx.cycle.findFirst({
                where: {
                    userId,
                    isActive: true
                },
                orderBy: { createdAt: 'desc' }
            });

            if ( !cycle ) {
                return { status: 400 as const, message: 'No active cycle found' };
            }

            const startKey = storedDayKey(cycle.startDate);
            const todayKey = sprintToday(cycle.startDate, timeZone);
            const currentDayNum = dayNumber(startKey, todayKey);

            if ( currentDayNum > SPRINT_DAYS ) {
                return { status: 400 as const, message: 'No active cycle found' };
            }

            if ( currentDayNum >= SPRINT_DAYS ) {
                return {
                    status: 400 as const,
                    message: 'This sprint ends today, so there is nothing to plan for tomorrow.'
                };
            }

            const todayLog = await tx.dailyLog.findFirst({
                where: {
                    userId,
                    cycleId: cycle.id,
                    date: dayRange(todayKey)
                },
                include: { plans: true }
            });

            const todayPlans = (todayLog?.plans ?? []).filter(
                (p) => typeof p.description === 'string' && p.description.trim().length > 0
            );

            if ( todayPlans.length === 0 ) {
                return { status: 200 as const, copied: 0 };
            }

            const tomorrowKey = addDays(todayKey, 1);
            let tomorrowLog = await tx.dailyLog.findFirst({
                where: {
                    userId,
                    cycleId: cycle.id,
                    date: dayRange(tomorrowKey)
                },
                include: { plans: true }
            });

            if ( tomorrowLog?.isClosed ) {
                return {
                    status: 400 as const,
                    message: 'Cannot add or modify actions on a closed day'
                };
            }

            const seenCategories = new Set(
                (tomorrowLog?.plans ?? [])
                    .filter((p) => typeof p.description === 'string' && p.description.trim().length > 0)
                    .map((p) => p.categoryId)
            );

            const toCopy: typeof todayPlans = [];
            for ( const plan of todayPlans ) {
                if ( !seenCategories.has(plan.categoryId) ) {
                    seenCategories.add(plan.categoryId);
                    toCopy.push(plan);
                }
            }

            if ( toCopy.length === 0 ) {
                return { status: 200 as const, copied: 0 };
            }

            if ( !tomorrowLog ) {
                tomorrowLog = await tx.dailyLog.create({
                    data: {
                        userId,
                        cycleId: cycle.id,
                        date: dayKeyToDate(tomorrowKey)
                    },
                    include: { plans: true }
                });
            }

            await tx.plannedAction.createMany({
                data: toCopy.map((plan) => ({
                    userId,
                    logId: tomorrowLog.id,
                    categoryId: plan.categoryId,
                    description: plan.description,
                    isCompleted: false
                }))
            });

            return { status: 200 as const, copied: toCopy.length };
        });

        if ( result.status !== 200 ) {
            return res.status( result.status ).json({
                success: false,
                message: result.message
            });
        }

        return res.status( 200 ).json({
            success: true,
            data: { copied: result.copied }
        });
});