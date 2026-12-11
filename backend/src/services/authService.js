const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/env');
const userRepository = require('../repositories/userRepository');
const AppError = require('../utils/AppError');

const PASSWORD_HASH_ROUNDS = 12;
const TOKEN_TTL_SECONDS = 60 * 60;
const JWT_ALGORITHM = 'HS256';

async function register({ name, email, password }) {
  const passwordHash = await bcrypt.hash(password, PASSWORD_HASH_ROUNDS);
  return userRepository.createUser({ name, email, passwordHash });
}

async function login({ email, password }) {
  const record = await userRepository.findByEmail(email);

  if (!record || !(await bcrypt.compare(password, record.passwordHash))) {
    throw new AppError('Invalid email or password', 401);
  }

  const { id, name, email: userEmail, role } = record;
  const token = jwt.sign({}, JWT_SECRET, {
    algorithm: JWT_ALGORITHM,
    subject: String(id),
    expiresIn: TOKEN_TTL_SECONDS,
  });

  return { token, user: { id, name, email: userEmail, role } };
}

async function getAuthenticatedUser(token) {
  const { sub } = jwt.verify(token, JWT_SECRET, { algorithms: [JWT_ALGORITHM] });
  const id = Number(sub);

  if (typeof sub !== 'string' || !Number.isInteger(id) || id < 1 || id > 2147483647) {
    throw new AppError('Invalid token subject', 401);
  }

  const user = await userRepository.findById(id);
  if (!user) {
    throw new AppError('Authentication required', 401);
  }

  return user;
}

module.exports = { register, login, getAuthenticatedUser, TOKEN_TTL_SECONDS };
