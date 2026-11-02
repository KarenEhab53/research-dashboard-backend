import crypto from 'crypto';
import { env } from '../config/env.js';

export const generateOtp = () => String(crypto.randomInt(100000, 1000000));

export const hashOtp = (otp) => crypto.createHmac('sha256', env.jwtSecret).update(String(otp)).digest('hex');

export const safeEqual = (a, b) => {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
};

const LOWER = 'abcdefghijkmnpqrstuvwxyz';
const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const DIGITS = '23456789';
const ALL = LOWER + UPPER + DIGITS;
const pick = (set) => set[crypto.randomInt(set.length)];

export function generateTempPassword(length = 12) {
  const chars = [pick(LOWER), pick(UPPER), pick(DIGITS)];
  while (chars.length < length) chars.push(pick(ALL));
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}
