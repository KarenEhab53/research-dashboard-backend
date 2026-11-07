import { DEPARTMENTS } from '../config/departments.js';
import { Department } from '../models/Department.js';

// Idempotent: creates missing departments and never overwrites edits made by the admin.
export async function ensureDepartments() {
  let created = 0;
  for (const d of DEPARTMENTS) {
    const res = await Department.updateOne({ code: d.code }, { $setOnInsert: { ...d, isActive: true } }, { upsert: true });
    if (res.upsertedCount) created += 1;
  }
  return created;
}

export const departmentPublic = (d) =>
  d && d._id ? { id: String(d._id), code: d.code, name: d.name, nameAr: d.nameAr || null } : null;
