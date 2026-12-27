const mongoose = require('mongoose');

const MAX_PHOTO_CHARS = 1_000_000;

const playerSchema = new mongoose.Schema({
  fullName: { type: String, required: [true, 'Full name is required'], trim: true, maxlength: [80, 'Full name is too long'] },
  mobileNumber: { type: String, required: [true, 'Mobile number is required'], match: [/^[0-9]{10}$/, 'Mobile number must be 10 digits'] },
  playingRole: { type: String, required: true, enum: ['Batsman', 'Bowler', 'All-rounder', 'Wicket Keeper'] },
  battingStyle: { type: String, required: true, enum: ['Right Hand', 'Left Hand'] },
  bowlingStyle: {
    type: String,
    required: true,
    enum: ['None', 'Right Arm Fast', 'Right Arm Medium', 'Right Arm Spin', 'Left Arm Fast', 'Left Arm Spin']
  },
  jerseyNumber: {
    type: Number,
    required: [true, 'Jersey number is required'],
    min: [0, 'Jersey number must be 0 to 999'],
    max: [999, 'Jersey number must be 0 to 999'],
    validate: { validator: Number.isInteger, message: 'Jersey number must be a whole number' }
  },
  jerseySize: { type: String, required: true, enum: ['S', 'M', 'L', 'XL', 'XXL'] },
  photoBase64: {
    type: String,
    required: [true, 'Player photo is required'],
    maxlength: [MAX_PHOTO_CHARS, 'Photo is too large'],
    match: [/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/, 'Photo must be a JPEG, PNG or WebP image']
  },
  registeredAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Player', playerSchema);
