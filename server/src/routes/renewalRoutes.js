import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import {
  createRenewalSchema,
  updateRenewalSchema,
  listRenewalsQuerySchema,
} from '../validators/renewalValidators.js';
import {
  listRenewals,
  getRenewalSummary,
  createRenewal,
  getRenewal,
  updateRenewal,
  deleteRenewal,
  renewRenewal,
} from '../controllers/renewalController.js';

const router = Router();

router.use(requireAuth);

router.get('/', validateQuery(listRenewalsQuerySchema), listRenewals);
router.get('/summary', getRenewalSummary);
router.post('/', validateBody(createRenewalSchema), createRenewal);
router.get('/:id', getRenewal);
router.put('/:id', validateBody(updateRenewalSchema), updateRenewal);
router.delete('/:id', deleteRenewal);
router.patch('/:id/renew', renewRenewal);

export default router;
