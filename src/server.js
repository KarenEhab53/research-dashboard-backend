import app from './app.js';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { ensureDepartments } from './services/departments.js';

async function start() {
  await connectDB();
  const created = await ensureDepartments();
  if (created) console.log(`Seeded ${created} department(s)`);
  app.listen(env.port, () => console.log(`API running on http://localhost:${env.port}/api (${env.nodeEnv})`));
}

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
