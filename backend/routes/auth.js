const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const auth = require('../middleware/auth');

router.post('/register', async (req, res) => {
  try {
    const { name, email, password, department, institution } = req.body;
    if (!name || !email || !password) return res.status(400).json({ msg: 'Please provide name, email and password' });
    const normalizedEmail = String(email).toLowerCase().trim();
    let user = await User.findOne({ email: normalizedEmail });
    if (user) return res.status(400).json({ msg: 'User already exists' });
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(password, salt);
    user = new User({ name, email: normalizedEmail, password: hash, department, institution });
    await user.save();
    const payload = { id: user._id, role: user.role };
    if (!process.env.JWT_SECRET) return res.status(500).json({ msg: 'Server configuration error' });
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' });
    const userSafe = { id: user._id, name: user.name, email: user.email, role: user.role, department: user.department, institution: user.institution, profileImage: user.profileImage };
    res.json({ token, user: userSafe });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ msg: 'Please provide email and password' });
    const normalizedEmail = String(email).toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) return res.status(400).json({ msg: 'Invalid credentials' });
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ msg: 'Invalid credentials' });
    const payload = { id: user._id, role: user.role };
    if (!process.env.JWT_SECRET) return res.status(500).json({ msg: 'Server configuration error' });
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' });
    const userSafe = { id: user._id, name: user.name, email: user.email, role: user.role, department: user.department, institution: user.institution, profileImage: user.profileImage };
    res.json({ token, user: userSafe });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

router.get('/profile-stats', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const Paper = require('../models/Paper');
    const Review = require('../models/Review');

    const [uploadedCount, reviewedCount, selectedCount, reviewsGivenCount] = await Promise.all([
      Paper.countDocuments({ ownerId: userId }),
      Paper.countDocuments({ ownerId: userId, status: { $in: ['reviewed', 'accepted', 'rejected'] } }),
      Paper.countDocuments({ ownerId: userId, status: 'accepted' }),
      Review.countDocuments({ reviewerId: userId })
    ]);

    res.json({
      uploadedCount,
      reviewedCount,
      selectedCount,
      reviewsGivenCount
    });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

const path = require('path');
const fs = require('fs');
const multer = require('multer');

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

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'), false);
    }
  }
});

// ... imports and other routes ...

router.put('/profile', auth, upload.single('profileImage'), async (req, res) => {
  try {
    const { name, password, currentPassword, removeProfileImage } = req.body;
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    if (req.file) {
      // Delete old image if exists
      if (user.profileImage) {
        const oldPath = path.join(process.cwd(), user.profileImage);
        if (fs.existsSync(oldPath)) {
          try { fs.unlinkSync(oldPath); } catch (e) { }
        }
      }
      user.profileImage = `/uploads/${req.file.filename}`;
    } else if (removeProfileImage === 'true' && user.profileImage) {
      // Remove existing image
      const oldPath = path.join(process.cwd(), user.profileImage);
      if (fs.existsSync(oldPath)) {
        try { fs.unlinkSync(oldPath); } catch (e) { }
      }
      user.profileImage = undefined;
    }

    if (name) user.name = name;
    if (password) {
      if (!currentPassword) {
        return res.status(400).json({ msg: 'Current password is required to set a new password' });
      }

      const isMatch = await bcrypt.compare(currentPassword, user.password);
      if (!isMatch) {
        return res.status(400).json({ msg: 'Invalid current password' });
      }

      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(password, salt);
    }

    await user.save();

    const userSafe = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
      institution: user.institution,
      profileImage: user.profileImage
    };

    res.json(userSafe);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// Search users for collaboration
router.get('/users', auth, async (req, res) => {
  try {
    // Exclude current user and admins
    const users = await User.find({
      _id: { $ne: req.user.id },
      role: { $ne: 'admin' }
    })
      .select('name email')
      .sort('name');
    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

module.exports = router;
