const { Router } = require('express');
const eventController = require('../controllers/eventController');
const bookingController = require('../controllers/bookingController');
const { authenticate, requireAdmin } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/asyncHandler');
const { addSeatsSchema, bookTicketsSchema } = require('../validators/bookingValidator');
const {
  createEventSchema, updateEventSchema, eventIdSchema, eventSearchSchema,
} = require('../validators/eventValidator');

const router = Router();

router.use(authenticate);
router.get('/', asyncHandler(eventController.listEvents));
router.get('/search', validate(eventSearchSchema, 'query'), asyncHandler(eventController.searchEvents));
router.post('/', requireAdmin, validate(createEventSchema), asyncHandler(eventController.createEvent));
router.post('/:id/add-seats', requireAdmin, validate(eventIdSchema, 'params'), validate(addSeatsSchema),
  asyncHandler(bookingController.addSeats));
router.post('/:id/book', validate(eventIdSchema, 'params'), validate(bookTicketsSchema),
  asyncHandler(bookingController.bookTickets));
router.put('/:id', requireAdmin, validate(eventIdSchema, 'params'), validate(updateEventSchema),
  asyncHandler(eventController.updateEvent));
router.delete('/:id', requireAdmin, validate(eventIdSchema, 'params'), asyncHandler(eventController.deleteEvent));

module.exports = router;
