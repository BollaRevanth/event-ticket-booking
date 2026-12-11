const { z } = require('zod');

const requiredText = z.string().trim().min(1);
const createEventSchema = z.object({
  eventCode: z.string().refine((value) => value.trim().length > 0, {
    message: 'Event code is required',
  }),
  name: requiredText,
  venue: requiredText,
  category: requiredText,
  eventDate: z.iso.datetime({ offset: true }),
  ticketPrice: z.number().min(0).max(99999999.99).multipleOf(0.01),
  seatsAvailable: z.int32().min(0),
});

const updateEventSchema = createEventSchema;

const eventIdSchema = z.object({
  id: z.string().regex(/^\d+$/).transform(Number).pipe(z.int32().positive()),
});

module.exports = { createEventSchema, updateEventSchema, eventIdSchema };
