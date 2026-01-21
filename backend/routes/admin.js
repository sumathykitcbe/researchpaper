const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Paper = require('../models/Paper');
const User = require('../models/User');
router.get('/papers', auth, async (req, res) => {
  try {
    const requester = await User.findById(req.user.id);
    if (!requester || requester.role !== 'admin') return res.status(403).json({ msg: 'Admin only' });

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

router.post('/papers/:id/assign', auth, async (req, res) => {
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

router.get('/users', auth, async (req, res) => {
  try {
    const requester = await User.findById(req.user.id);
    if (!requester || requester.role !== 'admin') return res.status(403).json({ msg: 'Admin only' });
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

router.put('/users/:id', auth, async (req, res) => {
  try {
    const requester = await User.findById(req.user.id);
    if (!requester || requester.role !== 'admin') return res.status(403).json({ msg: 'Admin only' });

    const { department, institution, role } = req.body;
    const updateData = {};
    if (department !== undefined) updateData.department = department;
    if (institution !== undefined) updateData.institution = institution;
    if (role !== undefined) updateData.role = role;

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $set: updateData },
      { new: true }
    ).select('-password');

    if (!user) return res.status(404).json({ msg: 'User not found' });
    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

router.delete('/users/:id', auth, async (req, res) => {
  try {
    const requester = await User.findById(req.user.id);
    if (!requester || requester.role !== 'admin') {
      return res.status(403).json({ msg: 'Admin only' });
    }

    const { id } = req.params;

    // Check if user is trying to delete themselves
    if (String(id) === String(req.user.id)) {
      return res.status(400).json({ msg: 'Cannot delete yourself' });
    }

    // Delete user's papers first
    await Paper.deleteMany({ ownerId: id });

    // Remove user from any paper collaborations/assignments
    await Paper.updateMany(
      { $or: [{ collaborators: id }, { assignedReviewers: id }] },
      { $pull: { collaborators: id, assignedReviewers: id } }
    );

    const user = await User.findByIdAndDelete(id);
    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    res.json({ msg: 'User deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

router.post('/assign-reviewer', auth, async (req, res) => {
  try {
    const requester = await User.findById(req.user.id);
    if (!requester || requester.role !== 'admin') return res.status(403).json({ msg: 'Admin only' });
    const { paperId, reviewerId } = req.body;
    if (!paperId || !reviewerId) return res.status(400).json({ msg: 'paperId and reviewerId are required' });
    const paper = await Paper.findById(paperId);
    if (!paper) return res.status(404).json({ msg: 'Paper not found' });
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

router.put('/papers/:id/status', auth, async (req, res) => {
  try {
    const requester = await User.findById(req.user.id);
    if (!requester || requester.role !== 'admin') {
      return res.status(403).json({ msg: 'Admin only' });
    }

    const { status } = req.body;
    if (!['submitted', 'under_review', 'reviewed', 'accepted', 'rejected'].includes(status)) {
      return res.status(400).json({ msg: 'Invalid status' });
    }

    const paper = await Paper.findById(req.params.id);
    if (!paper) {
      return res.status(404).json({ msg: 'Paper not found' });
    }

    paper.status = status;

    // If status is changed to reviewed, ensure the admin is listed as a reviewer if not already
    if (status === 'reviewed') {
      const adminId = req.user.id;
      if (!paper.assignedReviewers.map(String).includes(String(adminId))) {
        // Double check not owner/collaborator just in case, though admin overrides usually exist
        const isOwner = String(paper.ownerId) === String(adminId);
        const isCollaborator = (paper.collaborators || []).map(String).includes(String(adminId));

        if (!isOwner && !isCollaborator) {
          paper.assignedReviewers.push(adminId);
        }
      }
    }

    await paper.save();
    res.json(paper);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

module.exports = router;
