const mongoose = require('mongoose');

const PaperSchema = new mongoose.Schema({
  title: { type: String, required: true },
  abstract: { type: String },
  keywords: [{ type: String }],
  domain: { type: String },
  pdfUrl: { type: String, required: true },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  collaborators: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  assignedReviewers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  status: { type: String, enum: ['submitted', 'under_review', 'reviewed', 'accepted', 'rejected'], default: 'submitted' },
  version: { type: Number, default: 1 },
  versions: [{
    version: { type: Number },
    pdfUrl: { type: String },
    uploadedAt: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

module.exports = mongoose.model('Paper', PaperSchema);
