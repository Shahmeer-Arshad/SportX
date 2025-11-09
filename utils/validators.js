// utils/validators.js
const validator = require('validator');

function isEmailValid(email) {
  return validator.isEmail(String(email || '').toLowerCase());
}

function isPasswordStrong(password) {
  // Minimum 8 chars, at least 1 uppercase, 1 lowercase, 1 number
  if (!password || typeof password !== 'string') return false;
  return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(password);
}

function isContactNumberValid(number) {
  // Accept digits, optional +, length between 7 and 15 digits (basic international check)
  if (!number || typeof number !== 'string') return false;
  const cleaned = number.replace(/\s|-/g, '');
  return /^(\+)?\d{7,15}$/.test(cleaned);
}

function isGenderValid(gender) {
  if (!gender || typeof gender !== 'string') return false;
  const g = String(gender).toLowerCase();
  return ['male', 'female', 'other'].includes(g);
}

module.exports = {
  isEmailValid,
  isPasswordStrong,
  isContactNumberValid,
  isGenderValid
};
