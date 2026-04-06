// src/controllers/dashboard.controller.ts
import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const prisma = new PrismaClient();

const dateFilterSchema = z.object({
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});


const getDateFilter = (query: any) => {
  const parsed = dateFilterSchema.parse(query);
  const where: any = {};
  if (parsed.startDate || parsed.endDate) {
    where.date = {};
    if (parsed.startDate) where.date.gte = new Date(parsed.startDate);
    if (parsed.endDate) where.date.lte = new Date(parsed.endDate);
  }
  return where;
};


// GET /api/dashboard/summary (V, A, Ad)
 
export const getSummary = async (req: Request, res: Response): Promise<any> => {
  try {
    const where = getDateFilter(req.query);

    const aggregations = await prisma.transaction.groupBy({
      by: ['type'],
      where,
      _sum: { amount: true },
    });

    let totalIncome = 0;
    let totalExpenses = 0;

    aggregations.forEach((group) => {
      if (group.type === 'INCOME') totalIncome = group._sum.amount || 0;
      if (group.type === 'EXPENSE') totalExpenses = group._sum.amount || 0;
    });

    res.status(200).json({
      totalIncome,
      totalExpenses,
      netBalance: totalIncome - totalExpenses,
    });
  } catch (error) {
    console.error(error);
    res.status(400).json({ error: 'Invalid parameters or server error' });
  }
};

 
// GET /api/dashboard/categories (V, A, Ad)
 
export const getCategoryBreakdown = async (req: Request, res: Response): Promise<any> => {
  try {
    const where = getDateFilter(req.query);

    const categoryTotals = await prisma.transaction.groupBy({
      by: ['category', 'type'], 
      where,
      _sum: { amount: true },
      orderBy: { _sum: { amount: 'desc' } }
    });

    
    const formattedData: any = {};

    categoryTotals.forEach((c) => {
      if (!formattedData[c.category]) {
        formattedData[c.category] = {
          category: c.category,
          income: 0,
          expense: 0
        };
      }

      if (c.type === 'INCOME') {
        formattedData[c.category].income = c._sum.amount || 0;
      }

      if (c.type === 'EXPENSE') {
        formattedData[c.category].expense = c._sum.amount || 0;
      }
    });

    res.status(200).json(Object.values(formattedData));
  } catch (error) {
    console.error(error);
    res.status(400).json({ error: 'Invalid parameters or server error' });
  }
};
 
// GET /api/dashboard/trends (V, A, Ad)
 
export const getTrends = async (req: Request, res: Response): Promise<any> => {
  try {
    const where = getDateFilter(req.query);

    // Fetch transactions within the timeframe
    const transactions = await prisma.transaction.findMany({
      where,
      select: { amount: true, type: true, date: true },
      orderBy: { date: 'asc' }
    });

    // Group by Month  in memory 
    const trends = transactions.reduce((acc: any, curr) => {
      const monthYear = curr.date.toISOString().substring(0, 7); 
      
      if (!acc[monthYear]) {
        acc[monthYear] = { income: 0, expense: 0 };
      }

      if (curr.type === 'INCOME') acc[monthYear].income += curr.amount;
      if (curr.type === 'EXPENSE') acc[monthYear].expense += curr.amount;

      return acc;
    }, {});

    res.status(200).json(trends);
  } catch (error) {
    console.error(error);
    res.status(400).json({ error: 'Invalid parameters or server error' });
  }
};

 
// GET /api/dashboard/recent (V, A, Ad)
 
export const getRecentActivity = async (req: Request, res: Response): Promise<any> => {
  try {
    const limit = Number(req.query.limit) || 5;

    const recentRecords = await prisma.transaction.findMany({
      take: limit,
      orderBy: { date: 'desc' },
      select: {
        id: true,
        amount: true,
        type: true,
        category: true,
        date: true,
      }
    });

    res.status(200).json(recentRecords);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch recent activity' });
  }
};

 
// GET /api/dashboard/insights (A, Ad Only)
 
export const getInsights = async (req: Request, res: Response): Promise<any> => {
  try {
    const where = getDateFilter(req.query);

    // 1. Find the single largest expense
    const largestExpense = await prisma.transaction.findFirst({
      where: { ...where, type: 'EXPENSE' },
      orderBy: { amount: 'desc' },
      select: { amount: true, category: true, date: true, notes: true }
    });

    // 2. Calculate average transaction size (Income & Expense)
    const averages = await prisma.transaction.groupBy({
      by: ['type'],
      where,
      _avg: { amount: true }
    });

    let avgIncome = 0;
    let avgExpense = 0;
    averages.forEach(group => {
      if (group.type === 'INCOME') avgIncome = group._avg.amount || 0;
      if (group.type === 'EXPENSE') avgExpense = group._avg.amount || 0;
    });

    res.status(200).json({
      largestExpense,
      averageIncomePerTransaction: avgIncome,
      averageExpensePerTransaction: avgExpense,
    });
  } catch (error) {
    console.error(error);
    res.status(400).json({ error: 'Invalid parameters or server error' });
  }
};