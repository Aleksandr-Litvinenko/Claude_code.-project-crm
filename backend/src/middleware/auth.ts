import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const DEV_SECRET = 'dev-secret-change-in-production';
const JWT_SECRET = process.env.JWT_SECRET || DEV_SECRET;

// Секрет по умолчанию лежит в открытом репозитории: с ним кто угодно
// подпишет токен на любого пользователя, включая ADMIN. В разработке это
// удобно, в проде — дыра, поэтому предупреждаем громко и при каждом старте.
if (JWT_SECRET === DEV_SECRET && process.env.NODE_ENV === 'production') {
  console.error(
    '\n[БЕЗОПАСНОСТЬ] JWT_SECRET не задан — используется секрет по умолчанию из репозитория.\n' +
      '               Любой может подписать токен администратора.\n' +
      '               Задайте JWT_SECRET (openssl rand -hex 32) и перезапустите сервис.\n',
  );
}

export interface AuthPayload {
  userId: string;
  email: string;
  role: string;
}

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  try {
    const token = header.slice(7);
    const payload = jwt.verify(token, JWT_SECRET) as AuthPayload;
    (req as any).user = payload;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

export function adminMiddleware(req: Request, res: Response, next: NextFunction) {
  const user = (req as any).user as AuthPayload;
  if (user?.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

export function signToken(payload: AuthPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '30d' });
}
