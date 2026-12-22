import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // select: false keeps the hash out of every query that does not ask for it.
    passwordHash: { type: String, required: true, select: false },
  },
  { timestamps: true },
);

userSchema.statics.hashPassword = (password) => bcrypt.hash(password, 10);

userSchema.methods.checkPassword = function checkPassword(password) {
  return bcrypt.compare(password, this.passwordHash);
};

userSchema.methods.toPublic = function toPublic() {
  return { id: this.id, name: this.name, email: this.email };
};

export const User = mongoose.model('User', userSchema);
