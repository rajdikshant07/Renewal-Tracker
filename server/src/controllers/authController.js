import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { signToken } from '../utils/jwt.js';

const SALT_ROUNDS = 10;

export function serializeUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function register(req, res) {
  const { name, email, password } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError(409, 'An account with this email already exists', {
      email: 'Email is already registered',
    });
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({ name, email, passwordHash });
  const token = signToken(user._id);

  return res.status(201).json({
    data: {
      token,
      user: serializeUser(user),
    },
  });
}

export async function login(req, res) {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw new AppError(401, 'Invalid email or password');
  }

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) {
    throw new AppError(401, 'Invalid email or password');
  }

  const token = signToken(user._id);

  return res.status(200).json({
    data: {
      token,
      user: serializeUser(user),
    },
  });
}

export async function getMe(req, res) {
  return res.status(200).json({
    data: {
      user: serializeUser(req.user),
    },
  });
}
