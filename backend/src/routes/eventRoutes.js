const { Router } = require('express');
const eventController = require('../controllers/eventController');
const { authenticate, requireAdmin } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/asyncHandler');
const {
  createEventSchema, updateEventSchema, eventIdSchema, eventSearchSchema,
} = require('../validators/eventValidator');

const router = Router();

router.use(authenticate);
router.get('/', asyncHandler(eventController.listEvents));
router.get('/search', validate(eventSearchSchema, 'query'), asyncHandler(eventController.searchEvents));
router.post('/', requireAdmin, validate(createEventSchema), asyncHandler(eventController.createEvent));
router.put('/:id', requireAdmin, validate(eventIdSchema, 'params'), validate(updateEventSchema),
  asyncHandler(eventController.updateEvent));
router.delete('/:id', requireAdmin, validate(eventIdSchema, 'params'), asyncHandler(eventController.deleteEvent));

module.exports = router;
