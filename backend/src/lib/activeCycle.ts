import type { Cycle } from '@prisma/client';
import { prisma } from '../config/db';
import {
  dayNumber,
  type DayKey,
  SPRINT_DAYS,
  sprintToday,
  storedDayKey,
} from './days';

export async function findActiveCycle(
  userId: string,
  timeZone: string
): Promise<{ cycle: Cycle; todayKey: DayKey } | null> {
  const cycle = await prisma.cycle.findFirst({
    where: {
      userId,
      isActive: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  if (!cycle) return null;

  const startKey = storedDayKey(cycle.startDate);
  const todayKey = sprintToday(cycle.startDate, timeZone);

  if (dayNumber(startKey, todayKey) > SPRINT_DAYS) {
    return null;
  }

  return { cycle, todayKey };
}
