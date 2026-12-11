import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { NextFunction, Request, Response } from 'express';
import { Db } from './db';
import { HttpError } from './errors';

export interface AuthUser { id: number; role: 'user' | 'admin' }
export interface AuthConfig { jwtSecret: string; adminCode?: string }

/** Registers and logs in users, issuing JWTs. */
export class AuthService {
  constructor(private db: Db, private cfg: AuthConfig) {}

  register(input: any) {
    const { name, email, password, adminCode } = input ?? {};
    if (!name || !email || !password) throw new HttpError(400, 'name, email and password are required');
    if (!/^\S+@\S+\.\S+$/.test(email)) throw new HttpError(400, 'Email is not valid');
    if (String(password).length < 6) throw new HttpError(400, 'Password must be at least 6 characters');
    const exists = this.db.prepare('SELECT 1 FROM users WHERE email = ?').get(email);
    if (exists) throw new HttpError(409, 'An account with this email already exists');
    const role = this.cfg.adminCode && adminCode === this.cfg.adminCode ? 'admin' : 'user';
    const info = this.db
      .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
      .run(name, email, bcrypt.hashSync(password, 8), role);
    return this.session({ id: Number(info.lastInsertRowid), name, role });
  }

  login(input: any) {
    const { email, password } = input ?? {};
    const user: any = this.db.prepare('SELECT * FROM users WHERE email = ?').get(email ?? '');
    if (!user || !bcrypt.compareSync(String(password ?? ''), user.password_hash))
      throw new HttpError(401, 'Email or password is incorrect');
    return this.session(user);
  }

  private session(u: { id: number; name: string; role: string }) {
    const token = jwt.sign({ id: u.id, role: u.role }, this.cfg.jwtSecret, { expiresIn: '8h' });
    return { token, user: { id: u.id, name: u.name, role: u.role } };
  }
}

/** Express middleware: requires a valid Bearer token. */
export const requireAuth = (secret: string) => (req: Request, _res: Response, next: NextFunction) => {
  const header = req.headers.authorization ?? '';
  try {
    const payload = jwt.verify(header.replace(/^Bearer /, ''), secret) as AuthUser;
    (req as any).user = { id: payload.id, role: payload.role };
    next();
  } catch {
    next(new HttpError(401, 'Please log in to continue'));
  }
};


export const requireAdmin = (req: Request, _res: Response, next: NextFunction) =>
  (req as any).user?.role === 'admin' ? next() : next(new HttpError(403, 'Admins only'));
