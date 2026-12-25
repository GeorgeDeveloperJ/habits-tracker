import { prisma } from '../config/db';
import { authed } from '../lib/authed';

export const getCoreHabits = authed('Error fetching habits', async ( _req, res ) => {
    const habits = await prisma.habitCategory.findMany({
        orderBy: { createdAt: 'asc' }
    });
    return res.status( 200 ).json({
        success: true,
        data: habits
    });
});