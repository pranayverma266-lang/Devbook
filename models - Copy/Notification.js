const mongoose = require('mongoose');

const { Schema } = mongoose;

const NotificationSchema = new Schema({
  to: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  from: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['like', 'comment', 'follow'], required: true },
  post: { type: Schema.Types.ObjectId, ref: 'Post', default: null },
  read: { type: Boolean, default: false },
}, { timestamps: true });

NotificationSchema.index({ to: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', NotificationSchema);
