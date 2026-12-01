import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { query } from '../config/db.js';
import { authenticate, getJwtSecret } from '../middleware/auth.js';
import {
  validateLoginInput,
  validateRegisterInput,
} from '../utils/validation.js';

const router = express.Router();
const SALT_ROUNDS = 12;

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      name: user.name,
    },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

// POST /api/auth/register
router.post('/register', async (req, res, next) => {
  try {
    const { isValid, errors, data } = validateRegisterInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        message: Object.values(errors)[0],
        errors,
      });
    }

    const existing = await query(
      'SELECT id FROM users WHERE LOWER(email) = LOWER($1)',
      [data.email]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({
        message: 'An account with this email already exists.',
        errors: { email: 'Email is already registered.' },
      });
    }

    const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);
    const result = await query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, created_at`,
      [data.name, data.email, passwordHash]
    );

    const user = result.rows[0];
    const token = signToken(user);

    return res.status(201).json({
      message: 'Account created successfully.',
      token,
      user,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { isValid, errors, data } = validateLoginInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        message: Object.values(errors)[0],
        errors,
      });
    }

    const result = await query(
      'SELECT id, name, email, password_hash, created_at FROM users WHERE LOWER(email) = LOWER($1)',
      [data.email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        message: 'Invalid email or password.',
      });
    }

    const userRecord = result.rows[0];
    const passwordMatches = await bcrypt.compare(
      data.password,
      userRecord.password_hash
    );

    if (!passwordMatches) {
      return res.status(401).json({
        message: 'Invalid email or password.',
      });
    }

    const user = {
      id: userRecord.id,
      name: userRecord.name,
      email: userRecord.email,
      created_at: userRecord.created_at,
    };

    const token = signToken(user);

    return res.status(200).json({
      message: 'Logged in successfully.',
      token,
      user,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/logout
router.post('/logout', (_req, res) => {
  return res.status(200).json({
    message: 'Logged out successfully.',
  });
});

// GET /api/auth/me
router.get('/me', authenticate, (req, res) => {
  return res.status(200).json({
    user: req.user,
  });
});

export default router;
