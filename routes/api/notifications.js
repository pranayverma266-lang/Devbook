const router = require('express').Router();
const Notification = require('../../models/Notification');
const { ApiError, asyncHandler } = require('../../utils/errors');
const { protect } = require('../../middleware/auth');

// GET /api/notifications   (latest 50 for the logged-in user)
router.get('/', protect, asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ to: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50)
    .populate('from', 'name profile.photo')
    .populate('post', 'text');
  const unreadCount = await Notification.countDocuments({ to: req.user._id, read: false });
  res.json({ notifications, unreadCount });
}));

// PATCH /api/notifications/read-all
router.patch('/read-all', protect, asyncHandler(async (req, res) => {
  await Notification.updateMany({ to: req.user._id, read: false }, { $set: { read: true } });
  res.json({ message: 'All notifications marked as read' });
}));

// PATCH /api/notifications/:id/read
router.patch('/:id/read', protect, asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, to: req.user._id },
    { $set: { read: true } },
    { new: true }
  );
  if (!notification) throw new ApiError(404, 'Notification not found');
  res.json({ notification });
}));

module.exports = router;
