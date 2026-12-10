import { Router } from 'express';
import validateObjectId from '../middleware/validateObjectId.js';
import {
  listIncidents,
  getIncidentById,
  createIncident,
  updateIncident,
  addIncidentUpdate,
  deleteIncident,
} from '../controllers/incidentController.js';

const router = Router();

router.route('/').get(listIncidents).post(createIncident);

router
  .route('/:id')
  .all(validateObjectId('id'))
  .get(getIncidentById)
  .put(updateIncident)
  .delete(deleteIncident);

router.post('/:id/updates', validateObjectId('id'), addIncidentUpdate);

export default router;
