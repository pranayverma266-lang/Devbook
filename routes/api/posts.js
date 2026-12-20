const router = require('express').Router();
const mongoose = require('mongoose');
const Post = require('../../models/Post');
const Comment = require('../../models/Comment');
const Notification = require('../../models/Notification');
const User = require('../../models/User');
const { ApiError, asyncHandler } = require('../../utils/errors');
const { protect, optionalAuth } = require('../../middleware/auth');
const { paging, cleanText, extractTags } = require('../../utils/helpers');
const { notify } = require('../../utils/notify');

const checkId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'Invalid id');
};

// GET /api/posts?tag=&sort=new|popular&page=&limit=   (feed, works for guests too)
router.get('/', optionalAuth, asyncHandler(async (req, res) => {
  const { page, limit, skip } = paging(req.query);
  const match = {};
  const tag = cleanText(req.query.tag, 30).toLowerCase().replace(/^#/, '');
  if (tag) match.tags = tag;

  const sort = req.query.sort === 'popular' ? { likesCount: -1, createdAt: -1 } : { createdAt: -1 };
  const uid = req.user ? req.user._id : null;

  const posts = await Post.aggregate([
    { $match: match },
    { $addFields: { likesCount: { $size: '$likes' }, likedByMe: uid ? { $in: [uid, '$likes'] } : false } },
    { $sort: sort },
    { $skip: skip },
    { $limit: limit },
    { $lookup: { from: 'users', localField: 'user', foreignField: '_id', as: 'author' } },
    { $unwind: '$author' },
    { $lookup: { from: 'comments', localField: '_id', foreignField: 'post', as: 'comments' } },
    {
      $project: {
        text: 1, tags: 1, createdAt: 1, likesCount: 1, likedByMe: 1,
        commentsCount: { $size: '$comments' },
        'author._id': 1, 'author.name': 1, 'author.profile.status': 1, 'author.profile.photo': 1,
      },
    },
  ]);

  const saved = new Set((req.user ? req.user.bookmarks : []).map(String));
  posts.forEach((p) => { p.bookmarkedByMe = saved.has(String(p._id)); });
  res.json({ posts, page });
}));

// POST /api/posts   (create; #hashtags are saved as tags)
router.post('/', protect, asyncHandler(async (req, res) => {
  const text = cleanText(req.body.text, 1000);
  if (!text) throw new ApiError(400, 'Post text is required');
  const post = await Post.create({ user: req.user._id, text, tags: extractTags(text) });
  res.status(201).json({ post });
}));

// DELETE /api/posts/:id   (owner only)
router.delete('/:id', protect, asyncHandler(async (req, res) => {
  checkId(req.params.id);
  const post = await Post.findById(req.params.id);
  if (!post) throw new ApiError(404, 'Post not found');
  if (String(post.user) !== String(req.user._id)) throw new ApiError(403, 'You can delete only your own posts');

  await Promise.all([
    post.deleteOne(),
    Comment.deleteMany({ post: post._id }),
    Notification.deleteMany({ post: post._id }),
    User.updateMany({ bookmarks: post._id }, { $pull: { bookmarks: post._id } }),
  ]);
  res.json({ message: 'Post deleted' });
}));

// POST /api/posts/:id/like   (toggle)
router.post('/:id/like', protect, asyncHandler(async (req, res) => {
  checkId(req.params.id);
  const post = await Post.findById(req.params.id).select('user likes');
  if (!post) throw new ApiError(404, 'Post not found');

  const liked = post.likes.some((id) => String(id) === String(req.user._id));
  await Post.updateOne(
    { _id: post._id },
    liked ? { $pull: { likes: req.user._id } } : { $addToSet: { likes: req.user._id } }
  );
  if (!liked) await notify({ to: post.user, from: req.user._id, type: 'like', post: post._id });

  const updated = await Post.findById(post._id).select('likes');
  res.json({ liked: !liked, likesCount: updated.likes.length });
}));

// POST /api/posts/:id/bookmark   (toggle)
router.post('/:id/bookmark', protect, asyncHandler(async (req, res) => {
  checkId(req.params.id);
  if (!(await Post.exists({ _id: req.params.id }))) throw new ApiError(404, 'Post not found');

  const saved = req.user.bookmarks.some((id) => String(id) === String(req.params.id));
  await User.updateOne(
    { _id: req.user._id },
    saved ? { $pull: { bookmarks: req.params.id } } : { $addToSet: { bookmarks: req.params.id } }
  );
  res.json({ bookmarked: !saved });
}));

// GET /api/posts/:id/comments
router.get('/:id/comments', asyncHandler(async (req, res) => {
  checkId(req.params.id);
  const comments = await Comment.find({ post: req.params.id })
    .sort({ createdAt: 1 })
    .populate('user', 'name profile.photo');
  res.json({ comments });
}));

// POST /api/posts/:id/comments
router.post('/:id/comments', protect, asyncHandler(async (req, res) => {
  checkId(req.params.id);
  const post = await Post.findById(req.params.id).select('user');
  if (!post) throw new ApiError(404, 'Post not found');

  const text = cleanText(req.body.text, 500);
  if (!text) throw new ApiError(400, 'Comment cannot be empty');

  const comment = await Comment.create({ post: post._id, user: req.user._id, text });
  await notify({ to: post.user, from: req.user._id, type: 'comment', post: post._id });
  await comment.populate('user', 'name profile.photo');
  res.status(201).json({ comment });
}));

// DELETE /api/posts/comments/:cid   (comment owner only)
router.delete('/comments/:cid', protect, asyncHandler(async (req, res) => {
  checkId(req.params.cid);
  const comment = await Comment.findById(req.params.cid);
  if (!comment) throw new ApiError(404, 'Comment not found');
  if (String(comment.user) !== String(req.user._id)) throw new ApiError(403, 'You can delete only your own comments');
  await comment.deleteOne();
  res.json({ message: 'Comment deleted' });
}));

module.exports = router;
