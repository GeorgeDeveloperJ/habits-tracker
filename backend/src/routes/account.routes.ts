import { Router } from 'express';
import { deleteAccount, exportAccountCsv } from '../controllers/account.controller';
import { authMiddleware } from '../middlewares/authMiddleware';
import { authRateLimit } from '../middlewares/authRateLimit';
import { deleteAccountSchema, validate } from '../middlewares/validate';

const router = Router();

router.get('/export', authMiddleware, exportAccountCsv);
router.delete(
  '/',
  authMiddleware,
  authRateLimit('delete-account', 60),
  validate(deleteAccountSchema),
  deleteAccount
);

export default router;
