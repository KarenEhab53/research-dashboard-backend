import { DEPARTMENTS } from '../config/departments.js';
import { Department } from '../models/Department.js';

// Idempotent: creates missing departments; renames old default names to the current ones
// (never touches a name the admin edited by hand).
export async function ensureDepartments() {
  let created = 0;
  for (const { legacyNameAr, ...d } of DEPARTMENTS) {
    const res = await Department.updateOne({ code: d.code }, { $setOnInsert: { ...d, isActive: true } }, { upsert: true });
    if (res.upsertedCount) {
      created += 1;
      continue;
    }
    if (legacyNameAr) {
      await Department.updateOne(
        { code: d.code, nameAr: legacyNameAr },
        { $set: { nameAr: d.nameAr, name: d.name, order: d.order } }
      );
    }
    await Department.updateOne({ code: d.code, order: { $ne: d.order } }, { $set: { order: d.order } });
  }
  return created;
}

export const departmentPublic = (d) =>
  d && d._id ? { id: String(d._id), code: d.code, name: d.name, nameAr: d.nameAr || null } : null;
