const { z } = require('zod');

const positiveCount = z.int32().min(1);

const addSeatsSchema = z.object({ seats: positiveCount });
const bookTicketsSchema = z.object({ tickets: positiveCount });

module.exports = { addSeatsSchema, bookTicketsSchema };
