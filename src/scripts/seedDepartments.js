// Creates the ERI departments if missing:  npm run seed:departments
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { ensureDepartments } from '../services/departments.js';

connectDB()
  .then(ensureDepartments)
  .then((n) => console.log(n ? `Seeded ${n} department(s)` : 'Departments already exist'))
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
