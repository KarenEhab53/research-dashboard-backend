// Creates the first admin account:  npm run seed:admin
// Reads ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD from .env. Safe to run again (it never duplicates).
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { ensureDepartments } from '../services/departments.js';

const name = process.env.ADMIN_NAME || 'مسؤول النظام';
const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || '';

async function run() {
  if (!email || password.length < 8) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (at least 8 characters) in .env first.');
  }
  await connectDB();
  const created = await ensureDepartments();
  console.log(created ? `Seeded ${created} department(s)` : 'Departments already exist');

  const existing = await User.findOne({ email });
  if (existing) {
    console.log(`An account with ${email} already exists (role: ${existing.role}). Nothing changed.`);
  } else {
    await User.create({ name, email, password, role: 'admin', mustChangePassword: false });
    console.log(`Admin created: ${email}`);
  }
}

run()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
