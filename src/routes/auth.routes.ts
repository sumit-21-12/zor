import { Router} from "express";
import { signup,login } from "../controllers/auth.js";
import { authenticateToken, requireRole} from "../middleware/middle.js";
import { getUsers,createUser,updateUserRole,updateUserStatus,deleteUser } from "../controllers/user.js";
import { getRecords,getRecordById,createRecord,updateRecord,deleteRecord } from "../controllers/finance.js";
import { getSummary,getCategoryBreakdown,getInsights,getRecentActivity,getTrends } from "../controllers/dashboard.js";
const router=Router();

router.post("/signup",signup);
router.post("/login",login);

router.get("/user",authenticateToken,requireRole(['ADMIN']),getUsers);
router.get("/user",authenticateToken,requireRole(['ADMIN']),createUser);
router.post("/user",authenticateToken,requireRole(['ADMIN']),createUser);
router.patch("/user/:id/role",authenticateToken,requireRole(['ADMIN']),updateUserRole);
router.patch("/user/:id/status",authenticateToken,requireRole(['ADMIN']),updateUserStatus);
router.patch("/user/:id/delete",authenticateToken,requireRole(['ADMIN']),deleteUser);



router.get('/records',authenticateToken, requireRole(['VIEWER', 'ANALYST', 'ADMIN']), getRecords);
router.get('/records/:id',authenticateToken, requireRole(['VIEWER', 'ANALYST', 'ADMIN']), getRecordById);
router.post('/records',authenticateToken, requireRole(['ADMIN']), createRecord);
router.patch('/records/:id',authenticateToken, requireRole(['ADMIN']), updateRecord);
router.delete('/records/:id',authenticateToken, requireRole(['ADMIN']), deleteRecord); 

 

router.get('/dashboard/summary', authenticateToken,requireRole(['VIEWER', 'ANALYST', 'ADMIN']), getSummary);
router.get('/dashboard/categories',authenticateToken, requireRole(['VIEWER', 'ANALYST', 'ADMIN']), getCategoryBreakdown);
router.get('/dashboard/trends', authenticateToken,requireRole(['VIEWER', 'ANALYST', 'ADMIN']), getTrends);
router.get('/dashboard/recent', authenticateToken,requireRole(['VIEWER', 'ANALYST', 'ADMIN']), getRecentActivity);
router.get('/dashboard/insights',authenticateToken, requireRole(['ANALYST', 'ADMIN']), getInsights);

export default router;