// src/controllers/user.controller.ts
import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import { z } from 'zod';

const prisma = new PrismaClient();

// Validation Schemas
const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(['VIEWER', 'ANALYST', 'ADMIN']).default('VIEWER'),
});

const updateRoleSchema = z.object({
  role: z.enum(['VIEWER', 'ANALYST', 'ADMIN']),
});

const updateStatusSchema = z.object({
  isActive: z.boolean(),
});

// GET /api/users - List all users
export const getUsers = async (req: Request, res: Response): Promise<any> => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' }
    });
    
    res.status(200).json(users);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
};

// POST /api/users - Admin explicitly creates a new user
export const createUser = async (req: Request, res: Response): Promise<any> => {
  try {
    const parsedData = createUserSchema.safeParse(req.body);
    if (!parsedData.success) {
      return res.status(400).json({ error: parsedData.error.errors });
    }

    const { email, password, role } = parsedData.data;

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ error: 'User with this email already exists' });
    }

    const hashed = await bcrypt.hash(password, 10);

    const newUser = await prisma.user.create({
      data: {
        email,
        passwordHash: hashed, // Matching the schema field name
        role,
      },
      select: { id: true, email: true, role: true, isActive: true }
    });

    res.status(201).json({ message: 'User created successfully', user: newUser });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to create user' });
  }
};

// PATCH /api/users/:id/role - Update user role
export const updateUserRole = async (req: Request, res: Response): Promise<any> => {
  try {
    const { id } = req.params;
    const parsedData = updateRoleSchema.safeParse(req.body);

    if (!parsedData.success) {
      return res.status(400).json({ error: 'Invalid role provided' });
    }

    //  Prevent Admin from demoting themselves
    if (req.user?.userId === id) {
      return res.status(400).json({ error: 'You cannot change your own role' });
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: { role: parsedData.data.role },
      select: { id: true, email: true, role: true, isActive: true }
    });

    res.status(200).json({ message: 'Role updated successfully', user: updatedUser });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update role or user not found' });
  }
};

// PATCH /api/users/:id/status - Update user status(Active/Inactive)
export const updateUserStatus = async (req: Request, res: Response): Promise<any> => {
  try {
    const { id } = req.params;
    const parsedData = updateStatusSchema.safeParse(req.body);

    if (!parsedData.success) {
      return res.status(400).json({ error: 'Invalid status provided. Must be a boolean.' });
    }

    // Prevent Admin from deactivating themselves
    if (req.user?.userId === id && !parsedData.data.isActive) {
      return res.status(400).json({ error: 'You cannot deactivate your own account' });
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: { isActive: parsedData.data.isActive },
      select: { id: true, email: true, role: true, isActive: true }
    });

    res.status(200).json({ message: 'Status updated successfully', user: updatedUser });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update status or user not found' });
  }
};

// PATCH /api/users/:id - Soft delete a user
export const deleteUser = async (req: Request, res: Response): Promise<any> => {
  try {
    const { id } = req.params;

    // Prevent user from deleting themselves
    if (req.user?.userId === id) {
      return res.status(400).json({ error: 'You cannot delete your own account' });
    }

    // Check if user exists
    const user = await prisma.user.findUnique({ where: { id } });

    if (!user || user.isDeleted) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Soft delete by setting isDeleted = true
    await prisma.user.update({
      where: { id },
      data: {
        isDeleted: true
      }
    });

    res.status(200).json({ message: 'User deleted successfully (soft delete)' });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to delete user' });
  }
};