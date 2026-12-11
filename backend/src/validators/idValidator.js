const { z } = require('zod');

const idParamSchema = z.object({
  id: z.string().regex(/^\d+$/).transform(Number).pipe(z.int32().positive()),
});

module.exports = idParamSchema;
