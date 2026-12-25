import { Prisma } from '@prisma/client';
import type { Request, RequestHandler, Response } from 'express';
import logger from '../config/logger';

export function authed(
    failure: string,
    run: (req: Request, res: Response, userId: string) => Promise<unknown>
): RequestHandler {
    return async (req, res) => {
        const { userId } = req;
        if (!userId) {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }

        try {
            return await run(req, res, userId);
        } catch (error) {
            // Database diagnostics can include the user's goal text.
            const code = error instanceof Prisma.PrismaClientKnownRequestError ? error.code : 'unexpected';
            logger.error(`${failure} (${code})`);
            return res.status(500).json({ success: false, message: failure });
        }
    };
}
