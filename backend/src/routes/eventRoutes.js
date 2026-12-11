const { Router } = require('express');
const eventController = require('../controllers/eventController');
const bookingController = require('../controllers/bookingController');
const { authenticate, requireAdmin } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/asyncHandler');
const { addSeatsSchema, bookTicketsSchema } = require('../validators/bookingValidator');
const { eventBodySchema, eventSearchSchema } = require('../validators/eventValidator');
const idParamSchema = require('../validators/idValidator');

const router = Router();
const validateId = validate(idParamSchema, 'params');

router.use(authenticate);
router.get('/', asyncHandler(eventController.listEvents));
router.get('/search', validate(eventSearchSchema, 'query'), asyncHandler(eventController.searchEvents));
router.post('/', requireAdmin, validate(eventBodySchema), asyncHandler(eventController.createEvent));
router.post('/:id/add-seats', requireAdmin, validateId, validate(addSeatsSchema),
  asyncHandler(bookingController.addSeats));
router.post('/:id/book', validateId, validate(bookTicketsSchema),
  asyncHandler(bookingController.bookTickets));
router.put('/:id', requireAdmin, validateId, validate(eventBodySchema),
  asyncHandler(eventController.updateEvent));
router.delete('/:id', requireAdmin, validateId, asyncHandler(eventController.deleteEvent));

module.exports = router;
