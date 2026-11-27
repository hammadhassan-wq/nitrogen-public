require('dotenv').config();
const connectDB = require('./config/db');
const app = require('./app');
const { startReminderScheduler } = require('./utils/reminderScheduler');
const { ensureAdmin } = require('./utils/ensureAdmin');

if (!process.env.JWT_SECRET) {
  console.error('❌ JWT_SECRET is missing. Copy backend/.env.example to backend/.env first.');
  process.exit(1);
}

const PORT = process.env.PORT || 5000;

connectDB().then(async () => {
  await ensureAdmin();
  app.listen(PORT, () => {
    console.log(`🚀 Nitrogen API running on http://localhost:${PORT}`);
    startReminderScheduler();
  });
});
