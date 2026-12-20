const Notification = require('../models/Notification');

// Creates a notification unless the user acted on their own content.
async function notify({ to, from, type, post }) {
  if (String(to) === String(from)) return;
  await Notification.create({ to, from, type, post });
}

module.exports = { notify };
