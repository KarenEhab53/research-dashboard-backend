import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const signAccessToken = (user) =>
  jwt.sign({ id: String(user._id), role: user.role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

export const signResetToken = (resetId) =>
  jwt.sign({ rid: String(resetId), purpose: 'password-reset' }, env.jwtSecret, { expiresIn: '15m' });

export const verifyToken = (token) => jwt.verify(token, env.jwtSecret);
