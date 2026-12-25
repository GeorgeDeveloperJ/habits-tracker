import { compare } from 'bcrypt';
import { prisma } from '../config/db';
import { authed } from '../lib/authed';
import { csvRow } from '../lib/csv';
import { dayNumber, storedDayKey } from '../lib/days';

const CSV_HEADER = 'sprint_start,day_number,date,pillar,goal,done,day_closed';

export const exportAccountCsv = authed(
  'Unable to export your data.',
  async (_req, res, userId) => {
    const actions = await prisma.plannedAction.findMany({
      where: { userId },
      include: {
        category: { select: { name: true } },
        dailyLog: {
          select: {
            date: true,
            isClosed: true,
            cycle: { select: { startDate: true } },
          },
        },
      },
      orderBy: [
        { dailyLog: { date: 'asc' } },
        { createdAt: 'asc' },
        { id: 'asc' },
      ],
    });

    const lines = [CSV_HEADER];
    for (const action of actions) {
      const sprintStart = storedDayKey(action.dailyLog.cycle.startDate);
      const date = storedDayKey(action.dailyLog.date);
      lines.push(
        csvRow([
          sprintStart,
          dayNumber(sprintStart, date),
          date,
          action.category.name,
          action.description,
          action.isCompleted,
          action.dailyLog.isClosed,
        ])
      );
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="kraken-habits.csv"');
    return res.status(200).send(`\uFEFF${lines.join('\n')}`);
  }
);

export const deleteAccount = authed(
  'Unable to delete your account.',
  async (req, res, userId) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, hashedPassword: true },
    });

    if (!user) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const isMatch = await compare(password, user.hashedPassword);
    if (!isMatch) {
      return res.status(403).json({ success: false, message: 'Incorrect password.' });
    }

    await prisma.$transaction(async (tx) => {
      await tx.emailVerificationChallenge.deleteMany({
        where: { OR: [{ userId: user.id }, { email: user.email }] },
      });
      await tx.passwordResetToken.deleteMany({ where: { userId: user.id } });
      await tx.plannedAction.deleteMany({ where: { userId: user.id } });
      await tx.dailyLog.deleteMany({ where: { userId: user.id } });
      await tx.cycle.deleteMany({ where: { userId: user.id } });
      await tx.user.delete({ where: { id: user.id } });
    });

    return res.status(200).json({ success: true, message: 'Account deleted.' });
  }
);
