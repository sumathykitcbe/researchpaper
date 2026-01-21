const Paper = require('../models/Paper');

module.exports = async function (req, res, next) {
  try {
    const paperId = req.params.id || req.body.paperId || req.body.id || req.query.paperId || req.query.id;
    if (!paperId) return res.status(400).json({ msg: 'Paper id required' });

    const paper = await Paper.findById(paperId);
    if (!paper) return res.status(404).json({ msg: 'Paper not found' });

    const userId = String(req.user && req.user.id);
    if (!userId) return res.status(401).json({ msg: 'Unauthorized' });

    const isOwner = String(paper.ownerId) === userId;
    const isCollaborator = (paper.collaborators || []).map(String).includes(userId);

    if (!isOwner && !isCollaborator) return res.status(403).json({ msg: 'Access denied' });

    req.paper = paper;
    next();
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};
