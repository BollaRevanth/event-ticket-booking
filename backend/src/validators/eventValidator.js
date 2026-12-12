const { z } = require('zod');

const requiredText = z.string().trim().min(1);
const metadataText = z.string().trim().refine((value) => !value.includes('\0'), 'Invalid text');
const imageUrl = metadataText.pipe(z.union([
  z.literal('').transform(() => null),
  z.url({ protocol: /^https?$/ }).refine((value) => /^https?:\/\//i.test(value), 'Expected an HTTP(S) URL'),
])).nullish();
const validTimestamp = z.iso.datetime({ offset: true }).refine(
  (value) => !value.startsWith('0000-') && !/[+-](?:1[6-9]|2[0-3]):\d{2}$/.test(value),
  'Expected an ISO date with a supported year and UTC offset',
);

function timestamp(value) {
  return value instanceof Date ? value.getTime() : Date.parse(value);
}

function registrationDateIssues({ eventDate, bookingStartDate, bookingEndDate }) {
  const eventTime = timestamp(eventDate);
  const start = timestamp(bookingStartDate);
  const end = timestamp(bookingEndDate);
  const issues = [];
  if (start >= end) {
    issues.push({ path: ['bookingStartDate'], message: 'Must be before bookingEndDate' });
  }
  if (end > eventTime) {
    issues.push({ path: ['bookingEndDate'], message: 'Must be at or before eventDate' });
  }
  if (start >= eventTime) {
    issues.push({ path: ['bookingStartDate'], message: 'Must be before eventDate' });
  }
  return issues;
}

const eventBodySchema = z.object({
  eventCode: z.string().refine((value) => value.trim().length > 0, {
    message: 'Event code is required',
  }),
  name: requiredText,
  venue: requiredText,
  category: requiredText,
  eventDate: validTimestamp,
  ticketPrice: z.number().min(0).max(99999999.99).multipleOf(0.01),
  seatsAvailable: z.int32().min(0),
  description: metadataText.nullish(),
  imageUrl,
  isFeatured: z.boolean().optional(),
  artistName: metadataText.max(150).nullish(),
  artistRole: metadataText.max(100).nullish(),
  artistImageUrl: imageUrl,
  bookingStartDate: validTimestamp.nullish(),
  bookingEndDate: validTimestamp.nullish(),
}).superRefine((event, context) => {
  for (const issue of registrationDateIssues(event)) {
    context.addIssue({ code: 'custom', ...issue });
  }
});

const searchText = requiredText.refine((value) => !value.includes('\0'), 'Invalid search text');
const searchPrice = z.string().trim().regex(
  /^(?:\d+(?:\.\d*)?|\.\d+)$/,
  'Expected a non-negative decimal price',
);
const searchDate = z.union([z.iso.date(), validTimestamp]).refine(
  (value) => !value.startsWith('0000-'),
  'Expected a supported ISO year',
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

module.exports = { eventBodySchema, eventSearchSchema, registrationDateIssues };
