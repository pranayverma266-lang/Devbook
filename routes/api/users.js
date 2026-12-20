const router = require('express').Router();
const User = require('../../models/User');
const Post = require('../../models/Post');
const Comment = require('../../models/Comment');
const Notification = require('../../models/Notification');
const { ApiError, asyncHandler } = require('../../utils/errors');
const { protect } = require('../../middleware/auth');
const { clearAuthCookie } = require('../../utils/token');
const { escapeRegex, paging, cleanText } = require('../../utils/helpers');
const { notify } = require('../../utils/notify');

const PUBLIC_FIELDS = '-password -bookmarks';

// GET /api/users?q=&skill=&page=&limit=   (public developer directory)
router.get('/', asyncHandler(async (req, res) => {
  const { page, limit, skip } = paging(req.query);
  const filter = {};

  const q = cleanText(req.query.q, 60);
  if (q) {
    const re = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: re }, { 'profile.status': re }, { 'profile.location': re }, { 'profile.company': re }];
  }
  const skill = cleanText(req.query.skill, 30);
  if (skill) filter['profile.skills'] = new RegExp(`^${escapeRegex(skill)}$`, 'i');

  const [users, total] = await Promise.all([
    User.find(filter).select(PUBLIC_FIELDS).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);
  res.json({ users, page, total });
}));

// GET /api/users/:id   (public profile)
router.get('/:id', asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select(PUBLIC_FIELDS);
  if (!user) throw new ApiError(404, 'User not found');
  const followers = await User.countDocuments({ following: user._id });
  res.json({ user, followers });
}));

// POST /api/users/:id/follow   (toggle)
router.post('/:id/follow', protect, asyncHandler(async (req, res) => {
  const target = await User.findById(req.params.id).select('_id');
  if (!target) throw new ApiError(404, 'User not found');
  if (String(target._id) === String(req.user._id)) throw new ApiError(400, 'You cannot follow yourself');

  const already = req.user.following.some((id) => String(id) === String(target._id));
  await User.updateOne(
    { _id: req.user._id },
    already ? { $pull: { following: target._id } } : { $addToSet: { following: target._id } }
  );
  if (!already) await notify({ to: target._id, from: req.user._id, type: 'follow' });

  const followers = await User.countDocuments({ following: target._id });
  res.json({ following: !already, followers });
}));

// DELETE /api/users/me   (delete own account and everything linked to it)
router.delete('/me', protect, asyncHandler(async (req, res) => {
  const uid = req.user._id;
  const myPosts = await Post.find({ user: uid }).select('_id');
  const postIds = myPosts.map((p) => p._id);

  await Promise.all([
    Comment.deleteMany({ $or: [{ user: uid }, { post: { $in: postIds } }] }),
    Notification.deleteMany({ $or: [{ to: uid }, { from: uid }] }),
    Post.deleteMany({ user: uid }),
    Post.updateMany({ likes: uid }, { $pull: { likes: uid } }),
    User.updateMany({ following: uid }, { $pull: { following: uid } }),
    User.deleteOne({ _id: uid }),
  ]);
  clearAuthCookie(res);
  res.json({ message: 'Account deleted' });
}));

module.exports = router;
