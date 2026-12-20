const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { isEmail } = require('../utils/helpers');

const { Schema } = mongoose;
const BCRYPT_ROUNDS = 12;

const ExperienceSchema = new Schema({
  title: { type: String, required: true, trim: true, maxlength: 100 },
  company: { type: String, required: true, trim: true, maxlength: 100 },
  from: { type: String, required: true, trim: true, maxlength: 20 },
}, { _id: true });

const EducationSchema = new Schema({
  school: { type: String, required: true, trim: true, maxlength: 120 },
  degree: { type: String, required: true, trim: true, maxlength: 120 },
  from: { type: String, required: true, trim: true, maxlength: 20 },
  to: { type: String, required: true, trim: true, maxlength: 20 },
}, { _id: true });

const ProjectSchema = new Schema({
  title: { type: String, required: true, trim: true, maxlength: 100 },
  tech: { type: String, trim: true, maxlength: 200, default: '' },
  link: { type: String, trim: true, maxlength: 300, default: '' },
  shot: { type: String, trim: true, maxlength: 500, default: '' },
}, { _id: true });

const UserSchema = new Schema({
  name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: 60 },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    validate: { validator: isEmail, message: 'Enter a valid email' },
  },
  // select: false keeps the hash out of every query unless explicitly requested with .select('+password')
  password: { type: String, required: true, select: false },
  profile: {
    status: { type: String, trim: true, maxlength: 60, default: '' },
    company: { type: String, trim: true, maxlength: 100, default: '' },
    location: { type: String, trim: true, maxlength: 100, default: '' },
    bio: { type: String, trim: true, maxlength: 300, default: '' },
    skills: { type: [String], default: [] },
    github: { type: String, trim: true, maxlength: 200, default: '' },
    photo: { type: String, trim: true, maxlength: 500, default: '' },
    experience: { type: [ExperienceSchema], default: [] },
    education: { type: [EducationSchema], default: [] },
    projects: { type: [ProjectSchema], default: [] },
  },
  following: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  bookmarks: [{ type: Schema.Types.ObjectId, ref: 'Post' }],
}, { timestamps: true });

// Hash the password before it is saved. Runs only when the password is new or changed.
UserSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, BCRYPT_ROUNDS);
});

UserSchema.methods.comparePassword = function (plainText) {
  return bcrypt.compare(plainText, this.password);
};

// Never send the password hash or internal version key in any JSON response.
UserSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('User', UserSchema);
