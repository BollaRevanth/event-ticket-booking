const { z } = require('zod');

const positiveCount = z.int32().min(1);

const addSeatsSchema = z.object({ seats: positiveCount });
const bookTicketsSchema = z.object({ tickets: positiveCount });
const bookingIdSchema = z.object({
  id: z.string().regex(/^\d+$/).transform(Number).pipe(z.int32().positive()),
});

module.exports = { addSeatsSchema, bookTicketsSchema, bookingIdSchema };
