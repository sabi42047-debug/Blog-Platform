import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import db, { seedInitialPublication } from './server/db.ts';

dotenv.config();

const PORT = 3000;
const TOKEN_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

const ALLOWED_CATEGORIES = new Set(['Technology', 'Design', 'Culture', 'Craft', 'Essays']);

export interface AuthUser {
  id: number;
  name: string;
  username: string;
  email: string;
  bio: string;
  created_at: string;
}

interface AuthedRequest extends Request {
  user?: AuthUser;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string | null): boolean {
  if (!storedHash || !storedHash.includes(':')) {
    return false;
  }
  const [salt, originalHex] = storedHash.split(':');
  if (!salt || !originalHex) {
    return false;
  }
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) {
    return false;
  }
  return crypto.timingSafeEqual(derived, original);
}

function signToken(userId: number): string {
  const payload = {
    sub: userId,
    exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

function verifyToken(token: string): { sub: number; exp: number } | null {
  const parts = token.split('.');
  if (parts.length !== 2) {
    return null;
  }
  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) {
    return null;
  }
  const expectedSig = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  const sigBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as {
      sub: unknown;
      exp: unknown;
    };
    if (
      typeof payload.sub !== 'number' ||
      !Number.isInteger(payload.sub) ||
      typeof payload.exp !== 'number' ||
      payload.exp < Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return { sub: payload.sub, exp: payload.exp };
  } catch {
    return null;
  }
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }

  const user = db
    .prepare('SELECT id, name, username, email, bio, created_at FROM users WHERE id = ?')
    .get(payload.sub) as AuthUser | undefined;

  if (!user) {
    res.status(401).json({ error: 'Account not found.' });
    return;
  }

  req.user = user;
  next();
}

function slugify(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 64);
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base || 'essay'}-${suffix}`;
}

function calculateReadTime(content: string): number {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

function isSafeImageUrl(url: string): boolean {
  if (!url) return true;
  if (url.startsWith('/src/assets/images/') && !url.includes('..')) {
    return true;
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function parsePositiveInt(raw: string | string[] | undefined): number | null {
  if (typeof raw !== 'string' || !/^\d+$/.test(raw)) {
    return null;
  }
  const num = Number(raw);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

async function startServer() {
  seedInitialPublication();

  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Register
  app.post('/api/auth/register', (req, res) => {
    const { name, username, email, password, bio } = req.body ?? {};

    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 60) {
      res.status(400).json({ error: 'Display name must be between 2 and 60 characters.' });
      return;
    }
    if (
      typeof username !== 'string' ||
      !/^[a-zA-Z0-9_]{3,24}$/.test(username.trim())
    ) {
      res.status(400).json({
        error: 'Username must be 3–24 characters using letters, numbers, or underscores.',
      });
      return;
    }
    if (
      typeof email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      email.trim().length > 120
    ) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }

    const cleanName = name.trim();
    const cleanUsername = username.trim().toLowerCase();
    const cleanEmail = email.trim().toLowerCase();
    const cleanBio = typeof bio === 'string' ? bio.trim().slice(0, 240) : '';

    const existing = db
      .prepare('SELECT id, username, email FROM users WHERE email = ? OR username = ?')
      .get(cleanEmail, cleanUsername) as { id: number; username: string; email: string } | undefined;

    if (existing) {
      const conflictField = existing.email === cleanEmail ? 'email address' : 'username';
      res.status(409).json({ error: `An account with this ${conflictField} already exists.` });
      return;
    }

    const passwordHash = hashPassword(password);
    const result = db
      .prepare(
        'INSERT INTO users (name, username, email, bio, password_hash) VALUES (?, ?, ?, ?, ?)'
      )
      .run(cleanName, cleanUsername, cleanEmail, cleanBio, passwordHash);

    const user = db
      .prepare('SELECT id, name, username, email, bio, created_at FROM users WHERE id = ?')
      .get(result.lastInsertRowid) as AuthUser;

    const token = signToken(user.id);
    res.status(201).json({ token, user });
  });

  // Login
  app.post('/api/auth/login', (req, res) => {
    const { identifier, password } = req.body ?? {};
    if (typeof identifier !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Email or username and password are required.' });
      return;
    }

    const cleanIdentifier = identifier.trim().toLowerCase();
    if (!cleanIdentifier || !password) {
      res.status(400).json({ error: 'Email or username and password are required.' });
      return;
    }

    const userRow = db
      .prepare(
        'SELECT id, name, username, email, bio, password_hash, created_at FROM users WHERE email = ? OR username = ?'
      )
      .get(cleanIdentifier, cleanIdentifier) as
      | (AuthUser & { password_hash: string | null })
      | undefined;

    if (!userRow || !verifyPassword(password, userRow.password_hash)) {
      res.status(401).json({ error: 'Invalid credentials. Please check your email and password.' });
      return;
    }

    const user: AuthUser = {
      id: userRow.id,
      name: userRow.name,
      username: userRow.username,
      email: userRow.email,
      bio: userRow.bio,
      created_at: userRow.created_at,
    };

    const token = signToken(user.id);
    res.json({ token, user });
  });

  // Current user profile
  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({ user: req.user });
  });

  // List posts with optional category and search filter
  app.get('/api/posts', (req, res) => {
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const authorUsername =
      typeof req.query.author === 'string' ? req.query.author.trim().toLowerCase() : '';

    const clauses: string[] = [];
    const params: (string | number)[] = [];

    if (category && category !== 'All') {
      clauses.push('p.category = ?');
      params.push(category);
    }

    if (authorUsername) {
      clauses.push('u.username = ?');
      params.push(authorUsername);
    }

    if (query) {
      clauses.push('(p.title LIKE ? OR p.subtitle LIKE ? OR p.content LIKE ? OR u.name LIKE ?)');
      const like = `%${query}%`;
      params.push(like, like, like, like);
    }

    const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';

    const posts = db
      .prepare(
        `SELECT
          p.id, p.author_id, p.title, p.slug, p.subtitle, p.category,
          p.cover_image, p.content, p.read_time, p.created_at, p.updated_at,
          u.name as author_name, u.username as author_username, u.bio as author_bio,
          (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) as comment_count
        FROM posts p
        JOIN users u ON u.id = p.author_id
        ${whereSql}
        ORDER BY p.created_at DESC, p.id DESC`
      )
      .all(...params);

    res.json({ posts });
  });

  // Get single post + comments
  app.get('/api/posts/:id', (req, res) => {
    const postId = parsePositiveInt(req.params.id);
    if (!postId) {
      res.status(400).json({ error: 'Invalid post identifier.' });
      return;
    }

    const post = db
      .prepare(
        `SELECT
          p.id, p.author_id, p.title, p.slug, p.subtitle, p.category,
          p.cover_image, p.content, p.read_time, p.created_at, p.updated_at,
          u.name as author_name, u.username as author_username, u.bio as author_bio,
          (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) as comment_count
        FROM posts p
        JOIN users u ON u.id = p.author_id
        WHERE p.id = ?`
      )
      .get(postId);

    if (!post) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }

    const comments = db
      .prepare(
        `SELECT
          c.id, c.post_id, c.author_id, c.body, c.created_at,
          u.name as author_name, u.username as author_username
        FROM comments c
        JOIN users u ON u.id = c.author_id
        WHERE c.post_id = ?
        ORDER BY c.created_at ASC, c.id ASC`
      )
      .all(postId);

    res.json({ post, comments });
  });

  // Create post
  app.post('/api/posts', requireAuth, (req: AuthedRequest, res) => {
    const { title, subtitle, category, cover_image, content } = req.body ?? {};

    if (typeof title !== 'string' || title.trim().length < 3 || title.trim().length > 160) {
      res.status(400).json({ error: 'Title must be between 3 and 160 characters.' });
      return;
    }
    if (typeof content !== 'string' || content.trim().length < 20 || content.trim().length > 50000) {
      res.status(400).json({ error: 'Essay content must be at least 20 characters.' });
      return;
    }

    const cleanCategory =
      typeof category === 'string' && ALLOWED_CATEGORIES.has(category.trim())
        ? category.trim()
        : 'Essays';
    const cleanSubtitle = typeof subtitle === 'string' ? subtitle.trim().slice(0, 280) : '';
    const cleanCover = typeof cover_image === 'string' ? cover_image.trim().slice(0, 500) : '';

    if (!isSafeImageUrl(cleanCover)) {
      res.status(400).json({ error: 'Cover image URL must use https://, http://, or a curated image.' });
      return;
    }

    const cleanTitle = title.trim();
    const cleanContent = content.trim();
    const slug = slugify(cleanTitle);
    const readTime = calculateReadTime(cleanContent);

    const result = db
      .prepare(
        `INSERT INTO posts (author_id, title, slug, subtitle, category, cover_image, content, read_time)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(req.user!.id, cleanTitle, slug, cleanSubtitle, cleanCategory, cleanCover, cleanContent, readTime);

    const created = db
      .prepare(
        `SELECT
          p.id, p.author_id, p.title, p.slug, p.subtitle, p.category,
          p.cover_image, p.content, p.read_time, p.created_at, p.updated_at,
          u.name as author_name, u.username as author_username, u.bio as author_bio,
          0 as comment_count
        FROM posts p
        JOIN users u ON u.id = p.author_id
        WHERE p.id = ?`
      )
      .get(result.lastInsertRowid);

    res.status(201).json({ post: created });
  });

  // Update post
  app.put('/api/posts/:id', requireAuth, (req: AuthedRequest, res) => {
    const postId = parsePositiveInt(req.params.id);
    if (!postId) {
      res.status(400).json({ error: 'Invalid post identifier.' });
      return;
    }

    const existing = db
      .prepare('SELECT id, author_id FROM posts WHERE id = ?')
      .get(postId) as { id: number; author_id: number } | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    if (existing.author_id !== req.user!.id) {
      res.status(403).json({ error: 'You can only edit posts you authored.' });
      return;
    }

    const { title, subtitle, category, cover_image, content } = req.body ?? {};
    if (typeof title !== 'string' || title.trim().length < 3 || title.trim().length > 160) {
      res.status(400).json({ error: 'Title must be between 3 and 160 characters.' });
      return;
    }
    if (typeof content !== 'string' || content.trim().length < 20 || content.trim().length > 50000) {
      res.status(400).json({ error: 'Essay content must be at least 20 characters.' });
      return;
    }

    const cleanCategory =
      typeof category === 'string' && ALLOWED_CATEGORIES.has(category.trim())
        ? category.trim()
        : 'Essays';
    const cleanSubtitle = typeof subtitle === 'string' ? subtitle.trim().slice(0, 280) : '';
    const cleanCover = typeof cover_image === 'string' ? cover_image.trim().slice(0, 500) : '';

    if (!isSafeImageUrl(cleanCover)) {
      res.status(400).json({ error: 'Cover image URL must use https://, http://, or a curated image.' });
      return;
    }

    const cleanTitle = title.trim();
    const cleanContent = content.trim();
    const readTime = calculateReadTime(cleanContent);

    db.prepare(
      `UPDATE posts
       SET title = ?, subtitle = ?, category = ?, cover_image = ?, content = ?, read_time = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(cleanTitle, cleanSubtitle, cleanCategory, cleanCover, cleanContent, readTime, postId);

    const updated = db
      .prepare(
        `SELECT
          p.id, p.author_id, p.title, p.slug, p.subtitle, p.category,
          p.cover_image, p.content, p.read_time, p.created_at, p.updated_at,
          u.name as author_name, u.username as author_username, u.bio as author_bio,
          (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) as comment_count
        FROM posts p
        JOIN users u ON u.id = p.author_id
        WHERE p.id = ?`
      )
      .get(postId);

    res.json({ post: updated });
  });

  // Delete post
  app.delete('/api/posts/:id', requireAuth, (req: AuthedRequest, res) => {
    const postId = parsePositiveInt(req.params.id);
    if (!postId) {
      res.status(400).json({ error: 'Invalid post identifier.' });
      return;
    }

    const existing = db
      .prepare('SELECT id, author_id FROM posts WHERE id = ?')
      .get(postId) as { id: number; author_id: number } | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    if (existing.author_id !== req.user!.id) {
      res.status(403).json({ error: 'You can only delete posts you authored.' });
      return;
    }

    db.prepare('DELETE FROM posts WHERE id = ?').run(postId);
    res.json({ deleted: true, id: postId });
  });

  // List comments for a post
  app.get('/api/posts/:id/comments', (req, res) => {
    const postId = parsePositiveInt(req.params.id);
    if (!postId) {
      res.status(400).json({ error: 'Invalid post identifier.' });
      return;
    }

    const comments = db
      .prepare(
        `SELECT
          c.id, c.post_id, c.author_id, c.body, c.created_at,
          u.name as author_name, u.username as author_username
        FROM comments c
        JOIN users u ON u.id = c.author_id
        WHERE c.post_id = ?
        ORDER BY c.created_at ASC, c.id ASC`
      )
      .all(postId);

    res.json({ comments });
  });

  // Create comment
  app.post('/api/posts/:id/comments', requireAuth, (req: AuthedRequest, res) => {
    const postId = parsePositiveInt(req.params.id);
    if (!postId) {
      res.status(400).json({ error: 'Invalid post identifier.' });
      return;
    }

    const postExists = db.prepare('SELECT id FROM posts WHERE id = ?').get(postId);
    if (!postExists) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }

    const { body } = req.body ?? {};
    if (typeof body !== 'string' || body.trim().length < 2 || body.trim().length > 2000) {
      res.status(400).json({ error: 'Comment must be between 2 and 2,000 characters.' });
      return;
    }

    const result = db
      .prepare('INSERT INTO comments (post_id, author_id, body) VALUES (?, ?, ?)')
      .run(postId, req.user!.id, body.trim());

    const created = db
      .prepare(
        `SELECT
          c.id, c.post_id, c.author_id, c.body, c.created_at,
          u.name as author_name, u.username as author_username
        FROM comments c
        JOIN users u ON u.id = c.author_id
        WHERE c.id = ?`
      )
      .get(result.lastInsertRowid);

    res.status(201).json({ comment: created });
  });

  // Delete comment
  app.delete('/api/comments/:id', requireAuth, (req: AuthedRequest, res) => {
    const commentId = parsePositiveInt(req.params.id);
    if (!commentId) {
      res.status(400).json({ error: 'Invalid comment identifier.' });
      return;
    }

    const existing = db
      .prepare('SELECT id, author_id FROM comments WHERE id = ?')
      .get(commentId) as { id: number; author_id: number } | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Comment not found.' });
      return;
    }
    if (existing.author_id !== req.user!.id) {
      res.status(403).json({ error: 'You can only delete your own comments.' });
      return;
    }

    db.prepare('DELETE FROM comments WHERE id = ?').run(commentId);
    res.json({ deleted: true, id: commentId });
  });

  // Mount Vite middleware in development or serve static build in production
  const isProduction = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(process.cwd(), 'dist'));
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Folio server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Folio server:', err);
  process.exit(1);
});
