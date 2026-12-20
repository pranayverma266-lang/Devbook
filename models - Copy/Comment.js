const mongoose = require('mongoose');

const { Schema } = mongoose;

const CommentSchema = new Schema({
  post: { type: Schema.Types.ObjectId, ref: 'Post', required: true, index: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  text: { type: String, required: [true, 'Comment cannot be empty'], trim: true, maxlength: 500 },
}, { timestamps: true });

module.exports = mongoose.model('Comment', CommentSchema);
