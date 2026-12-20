const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isEmail = (value) => EMAIL_RE.test(value);

// Returns a trimmed string capped at `max` characters, or '' for non-strings.
const cleanText = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const paging = (query, max = 50) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(max, Math.max(1, parseInt(query.limit, 10) || 20));
  return { page, limit, skip: (page - 1) * limit };
};

// "#React and #nodejs" -> ["react", "nodejs"]
const extractTags = (text) => {
  const found = (text.match(/#[\p{L}\p{N}_]+/gu) || []).map((t) => t.slice(1).toLowerCase());
  return [...new Set(found)].slice(0, 10);
};

module.exports = { isEmail, cleanText, escapeRegex, paging, extractTags };
