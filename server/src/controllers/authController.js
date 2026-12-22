import { signToken } from '../middleware/auth.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';

const session = (user) => ({ token: signToken(user.id), user: user.toPublic() });

export async function register(req, res) {
  const { name, email, password } = req.body;
  const passwordHash = await User.hashPassword(password);
  // A duplicate email fails on the unique index and becomes a 409.
  const user = await User.create({ name, email, passwordHash });
  res.status(201).json(session(user));
}

export async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  // The same message for both cases, so it does not reveal which emails exist.
  if (!user || !(await user.checkPassword(password))) {
    throw new AppError(401, 'Incorrect email or password');
  }
  res.json(session(user));
}

export function me(req, res) {
  res.json({ user: req.user.toPublic() });
}
