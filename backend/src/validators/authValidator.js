const { z } = require('zod');

const email = z.string().trim().toLowerCase().pipe(z.email());
const password = z.string().min(1).refine((value) => Buffer.byteLength(value, 'utf8') <= 72, {
  message: 'Password must be at most 72 bytes',
});

const loginSchema = z.object({ email, password });

const registerSchema = loginSchema.extend({
  name: z.string().trim().min(1),
  password: z.string().min(8).pipe(password),
});

module.exports = { registerSchema, loginSchema };
