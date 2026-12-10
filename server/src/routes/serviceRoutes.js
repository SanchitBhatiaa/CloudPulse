import { Router } from 'express';
import validateObjectId from '../middleware/validateObjectId.js';
import {
  listServices,
  getServiceById,
  createService,
  updateService,
  recordServiceCheck,
  deleteService,
} from '../controllers/serviceController.js';

const router = Router();

router.route('/').get(listServices).post(createService);

router
  .route('/:id')
  .all(validateObjectId('id'))
  .get(getServiceById)
  .put(updateService)
  .delete(deleteService);

router.post('/:id/check', validateObjectId('id'), recordServiceCheck);

export default router;
