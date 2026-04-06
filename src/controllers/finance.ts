// src/controllers/record.controller.ts
import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod'; 

const prisma = new PrismaClient();

 
// ZOD SCHEMAS
 
const createRecordSchema = z.object({
  amount: z.number().positive('Amount must be greater than zero'),
  type: z.enum(['INCOME', 'EXPENSE'], { required_error: 'Type must be INCOME or EXPENSE' }),
  category: z.string().min(2, 'Category must be at least 2 characters'),
  date: z.string().datetime({ message: 'Invalid datetime format (use ISO 8601)' }),
  notes: z.string().optional(),
});

// For PATCH requests, all fields are optional
const updateRecordSchema = createRecordSchema.partial();

 
// GET /api/records (V, A, Ad)
 
export const getRecords = async (req: Request, res: Response): Promise<any> => {
  try {
    const records = await prisma.transaction.findMany({
      orderBy: { date: 'desc' },
      include: { user: { select: { email: true } } } // Optional: include who created it
    });
    
    res.status(200).json(records);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch records' });
  }
};

 
// GET /api/records/:id (V, A, Ad)
 
export const getRecordById = async (req: Request, res: Response): Promise<any> => {
  try {
    const { id } = req.params;
    const record = await prisma.transaction.findUnique({
      where: { id }
    });

    if (!record) {
      return res.status(404).json({ error: 'Record not found' });
    }

    res.status(200).json(record);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch record' });
  }
};

 
// POST /api/records (Ad only)
 
export const createRecord = async (req: Request, res: Response): Promise<any> => {
  try {
    // 1. Zod Validation
    const parsedData = createRecordSchema.safeParse(req.body);
    if (!parsedData.success) {
      return res.status(400).json({ error: parsedData.error.errors });
    }

    // 2. Database Insertion
    const newRecord = await prisma.transaction.create({
      data: {
        ...parsedData.data,
        userId: req.user!.userId, // Links record to the Admin who created it
      }
    });

    res.status(201).json({ message: 'Record created successfully', record: newRecord });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to create record' });
  }
};

 
// PATCH /api/records/:id (Ad only)
 
export const updateRecord = async (req: Request, res: Response): Promise<any> => {
  try {
    const { id } = req.params;

    //  Zod Validation
    const parsedData = updateRecordSchema.safeParse(req.body);
    if (!parsedData.success) {
      return res.status(400).json({ error: parsedData.error.errors });
    }

    //  Database Update
    const updatedRecord = await prisma.transaction.update({
      where: { id },
      data: parsedData.data
    });

    res.status(200).json({ message: 'Record updated successfully', record: updatedRecord });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update record or record not found' });
  }
};

 
// DELETE /api/records/:id (Ad only)
 
export const deleteRecord = async (req: Request, res: Response): Promise<any> => {
  try {
    const { id } = req.params;

    await prisma.transaction.delete({
      where: { id }
    });

    res.status(200).json({ message: 'Record deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to delete record or record not found' });
  }
};