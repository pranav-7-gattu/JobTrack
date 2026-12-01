import dotenv from 'dotenv';
import { createApp } from './app.js';
import { initDatabase } from './db/init.js';
import { getJwtSecret } from './middleware/auth.js';

dotenv.config();

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    // Fail fast on missing critical config
    getJwtSecret();
    await initDatabase();

    const app = createApp();
    app.listen(PORT, () => {
      console.log(`JobTrack backend running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start JobTrack backend:', err.message);
    process.exit(1);
  }
}

startServer();
