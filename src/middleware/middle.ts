// src/middlewares/auth.middleware.ts
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import prisma from '../db.js';

const JWT_SECRET = process.env.JWT_SECRET || 'default_secret';

// 1. Tell TypeScript we are adding a 'user' property to the Express Request
declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string;
        role: string;
      };
    }
  }
}

// 2. Authentication Middleware 
export const authenticateToken = async(req: Request, res: Response, next: NextFunction): void => {
  // Get the token from the "Authorization" header
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1]; // Format: "Bearer <token>"

  if (!token) {
     res.status(401).json({ error: 'Access denied. No token provided.' });
     return;
  }

  try {
    // Verify the token
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string; role: string };
    
     const user = await prisma.user.findUnique({ where: { id: decoded.userId } });

    if (!user || user.isDeleted || !user.isActive) {
      res.status(403).json({ error: 'Your account is deleted or inactive.' });
      return;
    }
    
    req.user = decoded;
    
    next();
  } catch (error) {
     res.status(403).json({ error: 'Invalid or expired token.' });
     return;
  }
};

// 3. Authorization Middleware 
export const requireRole = (allowedRoles: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const user = req.user;

    if (!user) {
      res.status(401).json({ error: 'Unauthorized. Please log in.' });
      return;
    }

    if (!allowedRoles.includes(user.role)) {
      res.status(403).json({ error: 'Forbidden. You do not have permission to perform this action.' });
      return;
    }

   
    next();
  };
};



