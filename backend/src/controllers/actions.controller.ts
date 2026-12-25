import { prisma } from '../config/db';
import { findActiveCycle } from '../lib/activeCycle';
import { authed } from '../lib/authed';
import { addDays, dayKeyToDate, dayRange, resolveTimeZone } from '../lib/days';

export const createAction = authed('Error creating action', async ( req, res, userId ) => {
        const { categoryId, description, targetDate, logId } = req.body ?? {};
        const trimmedDescription = typeof description === 'string' ? description.trim() : '';
        const trimmedCategoryId = typeof categoryId === 'string' ? categoryId.trim() : '';

        if ( !trimmedCategoryId || !trimmedDescription ) {
            return res.status( 400 ).json({
                success: false,
                message: 'Category ID and a non-empty description are required'
            });
        }

        let targetLog = null;
        let createdNewLog = false;

        if ( logId ) {
            const [category, foundLog] = await Promise.all([
                prisma.habitCategory.findUnique({
                    where: { id: trimmedCategoryId }
                }).catch(() => null),
                prisma.dailyLog.findFirst({
                    where: { id: logId, userId }
                })
            ]);

            if ( !category ) {
                return res.status( 400 ).json({
                    success: false,
                    message: 'Invalid habit category'
                });
            }

            if ( !foundLog ) {
                return res.status( 404 ).json({
                    success: false,
                    message: 'Daily log not found'
                });
            }

            targetLog = foundLog;
        } else {
            const timeZone = resolveTimeZone(req.headers['x-timezone']);

            const [category, active] = await Promise.all([
                prisma.habitCategory.findUnique({
                    where: { id: trimmedCategoryId }
                }).catch(() => null),
                findActiveCycle(userId, timeZone)
            ]);

            if ( !category ) {
                return res.status( 400 ).json({
                    success: false,
                    message: 'Invalid habit category'
                });
            }

            if ( active ) {
                const targetKey = targetDate === 'tomorrow' ? addDays(active.todayKey, 1) : active.todayKey;
                targetLog = await prisma.dailyLog.findFirst({
                    where: {
                        userId,
                        cycleId: active.cycle.id,
                        date: dayRange(targetKey)
                    }
                });

                if ( !targetLog ) {
                    targetLog = await prisma.dailyLog.create({
                        data: {
                            userId,
                            cycleId: active.cycle.id,
                            date: dayKeyToDate(targetKey),
                            isClosed: false
                        }
                    });
                    createdNewLog = true;
                }
            } else {
                targetLog = await prisma.dailyLog.findFirst({
                    where: { userId },
                    orderBy: { date: 'desc' }
                });
            }
        }

        if ( !targetLog ) {
            return res.status( 400 ).json({
                success: false,
                message: 'No daily log found to associate the action with'
            });
        }

        if ( targetLog.isClosed ) {
            return res.status( 400 ).json({
                success: false,
                message: 'Cannot add or modify actions on a closed day'
            });
        }

        const existingAction = createdNewLog
            ? null
            : await prisma.plannedAction.findFirst({
                  where: {
                      userId,
                      logId: targetLog.id,
                      categoryId: trimmedCategoryId
                  }
              });

        const action = existingAction
            ? await prisma.plannedAction.update({
                  where: { id: existingAction.id },
                  data: { description: trimmedDescription }
              })
            : await prisma.plannedAction.create({
                  data: {
                      userId,
                      logId: targetLog.id,
                      categoryId: trimmedCategoryId,
                      description: trimmedDescription
                  }
              });

        return res.status( 201 ).json({
            success: true,
            message: 'Action created successfully',
            data: action
        });
});

export const updateAction = authed('Error updating action', async ( req, res, userId ) => {
        const id = req.params.id as string;
        const { description, isCompleted } = req.body ?? {};

        const existing = await prisma.plannedAction.findFirst({
            where: { id, userId },
            include: { dailyLog: true }
        });

        if ( !existing ) {
            return res.status( 404 ).json({
                success: false,
                message: 'Action not found'
            });
        }

        if ( existing.dailyLog.isClosed ) {
            return res.status( 400 ).json({
                success: false,
                message: 'Cannot modify action on a closed day'
            });
        }

        const updateData: { description?: string; isCompleted?: boolean } = {};

        if ( description !== undefined ) {
            if ( typeof description !== 'string' || !description.trim() ) {
                return res.status( 400 ).json({
                    success: false,
                    message: 'Description cannot be empty'
                });
            }
            updateData.description = description.trim();
        }

        if ( isCompleted !== undefined ) {
            if ( typeof isCompleted !== 'boolean' ) {
                return res.status( 400 ).json({
                    success: false,
                    message: 'isCompleted must be a boolean'
                });
            }
            updateData.isCompleted = isCompleted;
        }

        if ( Object.keys(updateData).length === 0 ) {
            return res.status( 400 ).json({
                success: false,
                message: 'No valid update fields provided'
            });
        }

        const action = await prisma.plannedAction.update({
            where: { id },
            data: updateData
        });

        return res.status( 200 ).json({
            success: true,
            message: 'Action updated successfully',
            data: action
        });
});

export const deleteAction = authed('Error deleting action', async ( req, res, userId ) => {
        const id = req.params.id as string;

        const existing = await prisma.plannedAction.findFirst({
            where: { id, userId },
            include: { dailyLog: true }
        });

        if ( !existing ) {
            return res.status( 404 ).json({
                success: false,
                message: 'Action not found'
            });
        }

        if ( existing.dailyLog.isClosed ) {
            return res.status( 400 ).json({
                success: false,
                message: 'Cannot delete action on a closed day'
            });
        }

        await prisma.plannedAction.delete({
            where: { id }
        });

        return res.status( 200 ).json({
            success: true,
            message: 'Action deleted successfully',
            data: { id }
        });
});