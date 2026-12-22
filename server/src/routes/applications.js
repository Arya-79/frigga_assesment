import { Router } from 'express';
import * as controller from '../controllers/applicationController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import * as schemas from '../validators/schemas.js';

const router = Router();
router.use(requireAuth);

router.get('/', validateQuery(schemas.listQuerySchema), controller.list);
router.post('/', validateBody(schemas.createApplicationSchema), controller.create);
router.get('/stats', controller.stats); // must stay above /:id

router.get('/:id', controller.getOne);
router.patch('/:id', validateBody(schemas.updateApplicationSchema), controller.update);
router.delete('/:id', controller.remove);
router.patch('/:id/status', validateBody(schemas.statusSchema), controller.changeStatus);

router.post('/:id/rounds', validateBody(schemas.createRoundSchema), controller.addRound);
router.patch('/:id/rounds/:roundId', validateBody(schemas.updateRoundSchema), controller.updateRound);
router.delete('/:id/rounds/:roundId', controller.removeRound);

export default router;
