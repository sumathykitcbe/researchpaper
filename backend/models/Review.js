const mongoose = require('mongoose');

const ReviewSchema = new mongoose.Schema({
  paperId: { type: mongoose.Schema.Types.ObjectId, ref: 'Paper', required: true },
  reviewerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  rating: { type: Number, min: 0, max: 5, required: true },
  comments: { type: String },
  suggestions: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('Review', ReviewSchema);
