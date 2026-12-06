import bcrypt from 'bcryptjs';
import { pool } from '../../config/db';
import { AppError } from '../../utils/appError';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../../config/env';

type SignupInput = {
  name: string;
  email: string;
  password: string;
  role?: 'attendee' | 'organizer';
};
type LoginInput = {
  email: string;
  password: string;
};


const signup = async (payload: SignupInput) => {
  const { name, email, password, role } = payload;

  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rows.length > 0) {
    throw new AppError(409, 'Email already registered');
  }



  const hashedPassword = await bcrypt.hash(password, 10);

  const result = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [name, email, hashedPassword, role ?? 'attendee']
  );

  return result.rows[0];
};

const login = async (payload: LoginInput) => {
    const { email, password } = payload;
    const result = await pool.query (
    'SELECT id, name, email, role, password FROM users WHERE email = $1',
    [email]
    );
    const user = result.rows[0];
    if(!user) {
        throw new AppError(401, 'Invalid email or password');
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if(!isMatch) {
        throw new AppError(401, 'Invalid email or password');
    }
  const token = jwt.sign(
    { id: user.id, role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'] }
    
  );

  return { token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role }
   }
};

export const authService = { signup , login };