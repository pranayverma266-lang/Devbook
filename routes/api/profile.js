const router = require('express').Router();
const User = require('../../models/User');
const { ApiError, asyncHandler } = require('../../utils/errors');
const { protect } = require('../../middleware/auth');
const { cleanText } = require('../../utils/helpers');

const GITHUB_RE = /^https:\/\/(www\.)?github\.com\/[A-Za-z0-9-]{1,39}\/?$/i;
const HTTPS_RE = /^https:\/\/\S+$/;

// Checks shared by projects, experience and education inputs.
const checkUrlField = (key, value) => {
  if (!value) return;
  if (key === 'shot' && !HTTPS_RE.test(value)) throw new ApiError(400, 'Screenshot must be an https image URL');
  if (key === 'link' && !/^https?:\/\/\S+$/i.test(value)) throw new ApiError(400, 'Project link must start with http:// or https://');
};

// GET /api/profile/me
router.get('/me', protect, (req, res) => res.json({ user: req.user }));

// PUT /api/profile/me   (send only the fields to change)
router.put('/me', protect, asyncHandler(async (req, res) => {
  const b = req.body || {};
  const set = {};

  if ('status' in b) set['profile.status'] = cleanText(b.status, 60);
  if ('company' in b) set['profile.company'] = cleanText(b.company, 100);
  if ('location' in b) set['profile.location'] = cleanText(b.location, 100);
  if ('bio' in b) set['profile.bio'] = cleanText(b.bio, 300);
  if ('github' in b) {
    const gh = cleanText(b.github, 200);
    if (gh && !GITHUB_RE.test(gh)) throw new ApiError(400, 'GitHub URL must look like https://github.com/username');
    set['profile.github'] = gh;
  }
  if ('photo' in b) {
    const photo = cleanText(b.photo, 500);
    if (photo && !HTTPS_RE.test(photo)) throw new ApiError(400, 'Photo must be an https image URL');
    set['profile.photo'] = photo;
  }
  if ('skills' in b) {
    const list = Array.isArray(b.skills) ? b.skills : String(b.skills || '').split(',');
    const skills = [...new Set(list.map((s) => cleanText(s, 30)).filter(Boolean))].slice(0, 20);
    if (!skills.length) throw new ApiError(400, 'Add at least one skill');
    set['profile.skills'] = skills;
  }

  const user = await User.findByIdAndUpdate(req.user._id, { $set: set }, { new: true, runValidators: true });
  res.json({ user });
}));

// Projects, experience and education are lists inside the profile.
// Each list gets POST (add) and DELETE /:sid (remove by subdocument id).
function subListRoutes(path, field, spec) {
  router.post(`/me/${path}`, protect, asyncHandler(async (req, res) => {
    const item = {};
    for (const [key, max, required] of spec) {
      item[key] = cleanText(req.body[key], max);
      if (required && !item[key]) throw new ApiError(400, `${key} is required`);
      checkUrlField(key, item[key]);
    }
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $push: { [`profile.${field}`]: item } },
      { new: true, runValidators: true }
    );
    res.status(201).json({ user });
  }));

  router.delete(`/me/${path}/:sid`, protect, asyncHandler(async (req, res) => {
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $pull: { [`profile.${field}`]: { _id: req.params.sid } } },
      { new: true }
    );
    res.json({ user });
  }));
}

subListRoutes('projects', 'projects', [
  ['title', 100, true], ['tech', 200, false], ['link', 300, false], ['shot', 500, false],
]);
subListRoutes('experience', 'experience', [
  ['title', 100, true], ['company', 100, true], ['from', 20, true],
]);
subListRoutes('education', 'education', [
  ['school', 120, true], ['degree', 120, true], ['from', 20, true], ['to', 20, true],
]);

module.exports = router;
