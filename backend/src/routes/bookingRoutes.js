const { Router } = require('express');
const bookingController = require('../controllers/bookingController');
const { authenticate } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/asyncHandler');
const idParamSchema = require('../validators/idValidator');

const router = Router();

router.use(authenticate);
router.get('/me', asyncHandler(bookingController.listMyBookings));
router.post('/:id/cancel', validate(idParamSchema, 'params'), asyncHandler(bookingController.cancelBooking));

module.exports = router;
