const authService = require('../services/authService');

const tokenCookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
};

async function register(req, res) {
  const user = await authService.register(req.body);
  res.status(201).json({ user });
}

async function login(req, res) {
  const { token, user } = await authService.login(req.body);
  res.cookie('token', token, {
    ...tokenCookieOptions,
    maxAge: authService.TOKEN_TTL_SECONDS * 1000,
  });
  res.json({ token, user });
}

function me(req, res) {
  res.json({ user: req.user });
}

function logout(req, res) {
  res.clearCookie('token', tokenCookieOptions);
  res.json({ message: 'Logged out' });
}

module.exports = { register, login, me, logout };
