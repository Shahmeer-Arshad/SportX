// controllers/authController.js
const User = require('../models/User');
const bcrypt = require('bcryptjs');

// Import utils
const generateOtp = require('../utils/generateOtp');
const generateToken = require('../utils/generateToken');
const sendEmail = require('../utils/sendEmail');
const {
  isEmailValid,
  isPasswordStrong,
  isContactNumberValid,
  isGenderValid
} = require('../utils/validators');

// ------------------- SIGNUP (WITH OTP) -------------------
exports.signup = async (req, res) => {
  try {
    const { fullName, email, password, contactNumber, gender } = req.body;

    // Validate required fields
    if (!fullName || !email || !password || !contactNumber || !gender)
      return res.status(400).json({ message: 'All fields are required.' });

    if (!isEmailValid(email))
      return res.status(400).json({ message: 'Invalid email format.' });
    if (!isPasswordStrong(password))
      return res.status(400).json({ message: 'Password must include uppercase, lowercase, and number (min 8 chars).' });
    if (!isContactNumberValid(contactNumber))
      return res.status(400).json({ message: 'Invalid contact number.' });
    if (!isGenderValid(gender))
      return res.status(400).json({ message: 'Gender must be male, female, or other.' });

    // Check existing user
    const existingUser = await User.findOne({ email });
    if (existingUser) return res.status(400).json({ message: 'Email already registered.' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const otp = generateOtp();

    const user = new User({
      fullName,
      email,
      password: hashedPassword,
      contactNumber,
      gender,
      otp,
      otpExpires: Date.now() + process.env.OTP_EXPIRE_MINUTES * 60 * 1000,
    });

    await user.save();

    await sendEmail({
      to: email,
      subject: 'Verify Your Email',
      text: `Your OTP code is ${otp}`,
      html: `<p>Your OTP code is <b>${otp}</b>. It expires in ${process.env.OTP_EXPIRE_MINUTES} minutes.</p>`
    });

    res.status(201).json({ message: 'OTP sent to your email. Please verify to complete signup.' });
  } catch (err) {
    console.error('Signup Error:', err);
    res.status(500).json({ message: 'Server error during signup.' });
  }
};

// ------------------- VERIFY OTP -------------------
exports.verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: 'User not found.' });

    if (user.isVerified) return res.status(400).json({ message: 'User already verified.' });

    if (user.otp !== otp || user.otpExpires < Date.now())
      return res.status(400).json({ message: 'Invalid or expired OTP.' });

    user.isVerified = true;
    user.otp = undefined;
    user.otpExpires = undefined;
    await user.save();

    res.status(200).json({ message: 'Email verified successfully!' });
  } catch (err) {
    console.error('Verify OTP Error:', err);
    res.status(500).json({ message: 'Server error during OTP verification.' });
  }
};

// ------------------- RESEND OTP -------------------
exports.resendOtp = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: 'User not found.' });
    if (user.isVerified) return res.status(400).json({ message: 'User already verified.' });

    const newOtp = generateOtp();
    user.otp = newOtp;
    user.otpExpires = Date.now() + process.env.OTP_EXPIRE_MINUTES * 60 * 1000;
    await user.save();

    await sendEmail({
      to: email,
      subject: 'New OTP Code',
      text: `Your new OTP is ${newOtp}`,
      html: `<p>Your new OTP is <b>${newOtp}</b>. It expires in ${process.env.OTP_EXPIRE_MINUTES} minutes.</p>`
    });

    res.status(200).json({ message: 'New OTP sent successfully.' });
  } catch (err) {
    console.error('Resend OTP Error:', err);
    res.status(500).json({ message: 'Server error while resending OTP.' });
  }
};

// ------------------- LOGIN (JWT) -------------------
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ message: 'Email and password are required.' });

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: 'User not found.' });
    if (!user.isVerified)
      return res.status(401).json({ message: 'Please verify your email before login.' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Invalid password.' });

    const token = generateToken({ id: user._id });

    res.status(200).json({
      message: 'Login successful',
      token,
      user: user.toJSON(),
    });
  } catch (err) {
    console.error('Login Error:', err);
    res.status(500).json({ message: 'Server error during login.' });
  }
};

// ------------------- FORGOT PASSWORD (SEND RESET OTP) -------------------
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) return res.status(400).json({ message: 'Email is required.' });

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: 'User not found.' });

    const otp = generateOtp();
    user.otp = otp;
    user.otpExpires = Date.now() + process.env.OTP_EXPIRE_MINUTES * 60 * 1000;
    await user.save();

    await sendEmail({
      to: email,
      subject: 'Password Reset OTP',
      text: `Your OTP code for password reset is ${otp}`,
      html: `<p>Your OTP code is <b>${otp}</b>. It expires in ${process.env.OTP_EXPIRE_MINUTES} minutes.</p>`
    });

    res.status(200).json({ message: 'OTP sent to your email for password reset.' });
  } catch (err) {
    console.error('Forgot Password Error:', err);
    res.status(500).json({ message: 'Server error sending password reset OTP.' });
  }
};

// ------------------- RESET PASSWORD (USING OTP) -------------------
exports.resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword)
      return res.status(400).json({ message: 'Email, OTP, and new password are required.' });

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: 'User not found.' });

    if (user.otp !== otp || user.otpExpires < Date.now())
      return res.status(400).json({ message: 'Invalid or expired OTP.' });

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    user.otp = undefined;
    user.otpExpires = undefined;
    await user.save();

    res.status(200).json({ message: 'Password reset successfully!' });
  } catch (err) {
    console.error('Reset Password Error:', err);
    res.status(500).json({ message: 'Server error during password reset.' });
  }
};
