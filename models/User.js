const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  fullName: { type: String, required: [true, 'Full name is required'] },
  email: { type: String, required: [true, 'Email required'], unique: true, lowercase: true },
  password: { type: String, required: [true, 'Password required'] },
  contactNumber: { type: String, required: [true, 'Contact number required'] },
  gender: { type: String, enum: ['male', 'female', 'other'], required: [true, 'Gender required'] },
  isVerified: { type: Boolean, default: false },
  otp: { type: String },
  otpExpires: { type: Date },
  createdAt: { type: Date, default: Date.now },
});

// hide sensitive info
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.otp;
  delete obj.otpExpires;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
