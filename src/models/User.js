import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    jobTitle: { type: String, trim: true, maxlength: 120 },
    role: { type: String, enum: ['admin', 'researcher'], default: 'researcher', index: true },
    // Every researcher belongs to exactly one department. Admins are not tied to a department.
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', index: true },
    password: { type: String, required: true, select: false },
    isActive: { type: Boolean, default: true },
    mustChangePassword: { type: Boolean, default: false },
    passwordChangedAt: Date,
    lastLoginAt: Date,
  },
  { timestamps: true }
);

userSchema.pre('validate', function () {
  if (this.role === 'researcher' && !this.department) this.invalidate('department', 'القسم مطلوب للباحث');
});

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
  if (!this.isNew) this.passwordChangedAt = new Date();
});

userSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = String(ret._id);
    delete ret._id;
    delete ret.__v;
    delete ret.password;
    return ret;
  },
});

export const User = mongoose.model('User', userSchema);
