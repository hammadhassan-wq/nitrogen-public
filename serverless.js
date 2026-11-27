/**
 * Serverless handler (used by Vercel via /api/index.js).
 * The React app (frontend/dist) is served by Vercel as static files.
 */
const mongoose = require('mongoose');
const app = require('./app');
const { ensureAdmin } = require('./utils/ensureAdmin');

let ready; // reused while the function stays warm
const init = async () => {
  if (mongoose.connection.readyState !== 1) {
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 15000 });
  }
  await ensureAdmin();
};

module.exports = async (req, res) => {
  try {
    ready = ready || init();
    await ready;
  } catch (err) {
    ready = null;
    console.error('Database connection failed:', err.message);
    return res.status(503).json({ success: false, message: 'Database is not reachable. Check MONGO_URI and Atlas Network Access.' });
  }
  return app(req, res);
};
