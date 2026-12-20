// Fills the database with demo data for testing and the viva demo. Development only: it erases existing data.
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const Notification = require('../models/Notification');
const { extractTags } = require('../utils/helpers');

(async () => {
  await connectDB();
  await Promise.all([User.deleteMany({}), Post.deleteMany({}), Comment.deleteMany({}), Notification.deleteMany({})]);

  const [ana, rohan] = await User.create([
    { name: 'Ananya Sharma', email: 'ana@example.com', password: 'password123',
      profile: { status: 'Frontend developer', location: 'Bhopal', skills: ['React', 'CSS']} },
    { name: 'Rohan Verma', email: 'rohan@example.com', password: 'password123',
      profile: { status: 'Backend developer', location: 'Pune', skills: ['Node.js', 'MongoDB'] } },
  ]);

  const text = 'Just finished my first Express route with JWT auth #nodejs #backend';
  const post = await Post.create({ user: rohan._id, text, tags: extractTags(text) });
  await Comment.create({ post: post._id, user: ana._id, text: 'Nice! Did you use cookies or headers?' });
  await Post.updateOne({ _id: post._id }, { $addToSet: { likes: ana._id } });

  console.log('Seeded. Demo login: ana@example.com / password123');
  await mongoose.disconnect();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
