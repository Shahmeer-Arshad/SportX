// utils/generateToken.js
const jwt = require('jsonwebtoken');

function generateToken(payload) {
  // payload can be user id or object. Use JWT_SECRET and JWT_EXPIRES_IN from .env
  const secret = process.env.JWT_SECRET;
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  if (!secret) throw new Error('JWT_SECRET not set in environment');
  return jwt.sign(payload, secret, { expiresIn });
}

module.exports = generateToken;
