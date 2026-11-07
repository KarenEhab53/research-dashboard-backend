import mongoose from 'mongoose';

// One generic collection for all 14 sections. The shape of `data` is validated per
// section/category using the definitions in config/sections.js.
const recordSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // Copied from the researcher's department when the record is created (kept in sync if the researcher moves).
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true, index: true },
    section: { type: String, required: true },
    category: { type: String, required: true, default: 'default' },
    month: { type: Number, min: 1, max: 12, required: true },
    year: { type: Number, min: 2000, max: 2100, required: true },
    data: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, minimize: false }
);

recordSchema.index({ section: 1, department: 1, year: 1, month: 1 });
recordSchema.index({ section: 1, year: 1, month: 1, user: 1 });
recordSchema.index({ user: 1, section: 1, createdAt: -1 });

export const Record = mongoose.model('Record', recordSchema);
