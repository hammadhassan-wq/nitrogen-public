const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const mongoose = require('mongoose');
const { notFound, errorHandler } = require('./middleware/error');

const app = express();
// Hosting platforms (Render, Railway…) sit behind a proxy — needed for correct IPs and rate limiting
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);

// ---------- Security & core middleware ----------
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' }, // needed for the "Sign in with Google" popup
    contentSecurityPolicy: false, // the React build loads Google Sign-In + Google Fonts
  })
);
app.use(cors({ origin: process.env.CLIENT_URL || true, credentials: true }));
app.use((req, res, next) => (req.path === '/api/food/scan' || req.path.startsWith('/api/coach/plan') ? next() : express.json({ limit: '1mb' })(req, res, next)));
app.use(express.urlencoded({ extended: true }));

// ---------- Logging (console + access.log file) ----------
if (process.env.NODE_ENV !== 'test' && process.env.VERCEL) {
  app.use(morgan('tiny')); // Vercel: read-only disk, logs go to the Vercel dashboard
} else if (process.env.NODE_ENV !== 'test') {
  const logDir = path.join(__dirname, 'logs');
  if (!fs.existsSync(logDir)) fs.mkdirSync(logDir);
  app.use(morgan('dev'));
  app.use(morgan('combined', { stream: fs.createWriteStream(path.join(logDir, 'access.log'), { flags: 'a' }) }));
}

// ---------- Static files (profile pictures) ----------
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ---------- Health check / monitoring ----------
app.get('/api/health', (_req, res) =>
  res.json({
    status: 'ok',
    uptime: Math.round(process.uptime()),
    db: ['disconnected', 'connected', 'connecting', 'disconnecting'][mongoose.connection.readyState],
    memoryMB: Math.round(process.memoryUsage().rss / 1048576),
    time: new Date(),
  })
);

// ---------- API routes ----------
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/workouts', require('./routes/workoutRoutes'));
app.use('/api/nutrition', require('./routes/nutritionRoutes'));
app.use('/api/progress', require('./routes/progressRoutes'));
app.use('/api/analytics', require('./routes/analyticsRoutes'));
app.use('/api/food', require('./routes/foodRoutes'));
app.use('/api/steps', require('./routes/stepRoutes'));
app.use('/api/coach', require('./routes/coachRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api', require('./routes/miscRoutes'));

// ---------- Serve React build in production ----------
const clientDist = path.join(__dirname, '..', 'frontend', 'dist');
if (process.env.NODE_ENV === 'production' && fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/^\/(?!api|uploads).*/, (_req, res) => res.sendFile(path.join(clientDist, 'index.html')));
}

app.use(notFound);
app.use(errorHandler);

module.exports = app;
