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

const searchText = requiredText.refine((value) => !value.includes('\0'), 'Invalid search text');
const searchPrice = z.string().trim().regex(
  /^(?:\d+(?:\.\d*)?|\.\d+)$/,
  'Expected a non-negative decimal price',
);
const searchDate = z.union([z.iso.date(), z.iso.datetime({ offset: true })]).refine(
  (value) => !value.startsWith('0000-') && !/[+-](?:1[6-9]|2[0-3]):\d{2}$/.test(value),
  'Expected an ISO date with a supported year and UTC offset',
);

const eventSearchSchema = z.object({
  name: searchText.optional(),
  venue: searchText.optional(),
  category: searchText.optional(),
  startDate: searchDate.transform((value) => (
    value.length === 10 ? value + 'T00:00:00Z' : value
  )).optional(),
  endDate: searchDate.transform((value) => (
    value.length === 10 ? value + 'T23:59:59.999999Z' : value
  )).optional(),
  minPrice: searchPrice.optional(),
  maxPrice: searchPrice.optional(),
});

module.exports = { createEventSchema, updateEventSchema, eventIdSchema, eventSearchSchema };
