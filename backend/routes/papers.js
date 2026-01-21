const express = require('express');
const router = express.Router();
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const auth = require('../middleware/auth');
const Paper = require('../models/Paper');
const Review = require('../models/Review');
const User = require('../models/User');

const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + '-' + file.originalname);
  }
});

function fileFilter(req, file, cb) {
  if (file.mimetype === 'application/pdf') cb(null, true);
  else cb(new Error('Only PDFs are allowed'), false);
}

const upload = multer({ storage, fileFilter });

router.post('/upload', auth, upload.single('paper'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ msg: 'PDF file required' });
    const { title, abstract, keywords, domain, collaborators } = req.body;

    let collabs = [];
    if (collaborators) {
      if (Array.isArray(collaborators)) collabs = collaborators.map(String);
      else {
        try {
          const parsed = JSON.parse(collaborators);
          if (Array.isArray(parsed)) collabs = parsed.map(String);
        } catch (_) {
          collabs = String(collaborators).split(/[;,]/).map(s => s.trim()).filter(Boolean);
        }
      }
    }

    const ownerId = String(req.user.id);
    collabs = [...new Set(collabs.map(String))].filter(id => id && id !== ownerId);

    const paper = new Paper({
      title: title || req.file.originalname,
      abstract: abstract || '',
      keywords: keywords ? keywords.split(';').map(s => s.trim()) : [],
      domain: domain || '',
      pdfUrl: `/uploads/${req.file.filename}`,
      ownerId: ownerId,
      collaborators: collabs
    });
    await paper.save();
    res.json(paper);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

router.get('/approved', async (req, res) => {
  try {
    const papers = await Paper.find({ status: 'accepted' }).sort({ createdAt: -1 });
    res.json(papers);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

router.get('/', async (req, res) => {
  try {
    const papers = await Paper.find().sort({ createdAt: -1 })
      .populate('ownerId', '-password')
      .populate('collaborators', '-password')
      .populate('assignedReviewers', '-password');
    res.json(papers);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

router.get('/my', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const papers = await Paper.find({ $or: [{ ownerId: userId }, { collaborators: userId }] })
      .sort({ createdAt: -1 })
      .populate('ownerId', '-password')
      .populate('collaborators', '-password');
    res.json(papers);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

router.get('/assigned', auth, async (req, res) => {
  try {
    const papers = await Paper.find({ assignedReviewers: req.user.id }).sort({ createdAt: -1 }).populate('ownerId', '-password');
    res.json(papers);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

router.get('/reviewed', auth, async (req, res) => {
  try {
    const reviews = await Review.find({ reviewerId: req.user.id });
    const paperIds = [...new Set(reviews.map(r => r.paperId))];
    const papers = await Paper.find({ _id: { $in: paperIds } })
      .sort({ createdAt: -1 })
      .populate('ownerId', '-password');
    res.json(papers);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

router.post('/:id/assign', auth, async (req, res) => {
  try {
    const requester = await User.findById(req.user.id);
    if (!requester || requester.role !== 'admin') return res.status(403).json({ msg: 'Admin only' });
    const paper = await Paper.findById(req.params.id);
    if (!paper) return res.status(404).json({ msg: 'Paper not found' });
    const { reviewerId } = req.body;
    if (!reviewerId) return res.status(400).json({ msg: 'reviewerId required' });
    if (String(paper.ownerId) === String(reviewerId)) return res.status(400).json({ msg: 'Cannot assign owner as reviewer' });
    if ((paper.collaborators || []).map(String).includes(String(reviewerId))) return res.status(400).json({ msg: 'Cannot assign a collaborator as reviewer' });
    const reviewerUser = await User.findById(reviewerId);
    if (!reviewerUser) return res.status(404).json({ msg: 'Reviewer user not found' });
    if (!paper.assignedReviewers.map(String).includes(String(reviewerId))) {
      paper.assignedReviewers.push(reviewerId);
      paper.status = 'under_review';
      await paper.save();
    }
    res.json(paper);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

router.post('/:id/review', auth, async (req, res) => {
  try {
    const paper = await Paper.findById(req.params.id);
    if (!paper) return res.status(404).json({ msg: 'Paper not found' });
    const isAssigned = paper.assignedReviewers.map(String).includes(String(req.user.id));
    if (!isAssigned) return res.status(403).json({ msg: 'Not assigned to review this paper' });
    const { comments, suggestions, rating } = req.body;
    if (rating == null) return res.status(400).json({ msg: 'rating is required' });
    const review = new Review({ paperId: paper._id, reviewerId: req.user.id, comments, suggestions, rating });
    await review.save();
    const reviews = await Review.find({ paperId: paper._id });
    if (reviews.length > 0) {
      paper.status = 'reviewed';
      await paper.save();
    }
    res.json(review);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

router.put('/:id/collaborators', auth, async (req, res) => {
  try {
    const paper = await Paper.findById(req.params.id);
    if (!paper) return res.status(404).json({ msg: 'Paper not found' });

    if (String(paper.ownerId) !== String(req.user.id)) {
      return res.status(403).json({ msg: 'Not authorized' });
    }

    const { collaborators } = req.body;
    let newCollabs = [];
    if (Array.isArray(collaborators)) {
      newCollabs = collaborators;
    } else if (collaborators) {
      newCollabs = [collaborators];
    }

    // Filter valid IDs and ensure not owner
    const validCollabs = [];
    for (const id of newCollabs) {
      if (id && String(id) !== String(req.user.id)) {
        // Verify user exists
        const userExists = await User.findById(id);
        if (userExists) validCollabs.push(String(id));
      }
    }

    // Merge with existing or Replace?
    // "Add collaborators" usually means appending, but if I want to allow removing, replacing the list is easier for frontend state sync.
    // But if I only have "Add" UI, appending is safer.
    // However, the request implies "add", so I'll interpret "Add to existing".
    // But if I want to support "Edit", I should probably support replacement or specific add/remove APIs.
    // Let's implement "Add unique".

    const existing = paper.collaborators.map(String);
    const updated = [...new Set([...existing, ...validCollabs])];

    paper.collaborators = updated;
    await paper.save();

    // Return updated paper with populated fields
    const updatedPaper = await Paper.findById(paper._id)
      .populate('ownerId', '-password')
      .populate('collaborators', '-password')
      .populate('assignedReviewers', '-password');

    res.json(updatedPaper);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

router.get('/:id/reviews', async (req, res) => {
  try {
    const reviews = await Review.find({ paperId: req.params.id }).sort({ createdAt: -1 }).populate('reviewerId', '-password');
    res.json(reviews);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

router.get('/:id', async (req, res) => {
  try {
    const paper = await Paper.findById(req.params.id).populate('ownerId', '-password').populate('collaborators', '-password');
    if (!paper) return res.status(404).json({ msg: 'Paper not found' });
    res.json(paper);
  } catch (err) {
    console.error(err);
    if (err.kind === 'ObjectId') return res.status(404).json({ msg: 'Paper not found' });
    res.status(500).send('Server error');
  }
});

router.post('/:id/version', auth, upload.single('paper'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ msg: 'PDF file required' });
    const paper = await Paper.findById(req.params.id);
    if (!paper) return res.status(404).json({ msg: 'Paper not found' });

    const isOwner = String(paper.ownerId) === String(req.user.id);
    const isCollaborator = paper.collaborators && paper.collaborators.map(String).includes(String(req.user.id));

    if (!isOwner && !isCollaborator) {
      // Remove uploaded file to save space
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(403).json({ msg: 'Not authorized' });
    }

    // Save previous version
    paper.versions.push({
      version: paper.version || 1,
      pdfUrl: paper.pdfUrl,
      uploadedAt: paper.updatedAt || paper.createdAt
    });

    // Update to new version
    paper.pdfUrl = `/uploads/${req.file.filename}`;
    paper.version = (paper.version || 1) + 1;

    await paper.save();

    const updatedHelper = await Paper.findById(paper._id)
      .populate('ownerId', '-password')
      .populate('collaborators', '-password')
      .populate('assignedReviewers', '-password');

    res.json(updatedHelper);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// Delete a paper (owner or admin)
router.delete('/:id', auth, async (req, res) => {
  try {
    const paper = await Paper.findById(req.params.id);
    if (!paper) return res.status(404).json({ msg: 'Paper not found' });

    const requester = await User.findById(req.user.id);
    const isOwner = String(paper.ownerId) === String(req.user.id);
    const isAdmin = requester && requester.role === 'admin';
    if (!isOwner && !isAdmin) return res.status(403).json({ msg: 'Not authorized to delete this paper' });

    // delete associated reviews
    await Review.deleteMany({ paperId: paper._id });

    // attempt to delete uploaded file from disk
    try {
      const relPath = String(paper.pdfUrl || '').replace(/^\//, ''); // remove leading slash
      const filePath = path.join(process.cwd(), relPath);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    } catch (e) {
      // non-fatal
      console.warn('Failed to remove paper file:', e && e.message);
    }

    await Paper.deleteOne({ _id: paper._id });
    res.json({ msg: 'Paper deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

module.exports = router;
