import { Router } from 'express';
import { auth } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { createEventSchema } from './event.validation';
import { eventController } from './event.controller';

const router = Router();

router.post('/', auth('organizer'), validate(createEventSchema), eventController.createEvent);
router.get('/', eventController.getAllEvents);

export const eventRoutes = router;