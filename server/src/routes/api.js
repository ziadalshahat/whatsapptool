import express from 'express';
import multer from 'multer';
import authMiddleware from '../middleware/auth.js';
import * as authController from '../controllers/authController.js';
import * as customerController from '../controllers/customerController.js';
import * as transactionController from '../controllers/transactionController.js';
import * as reconciliationController from '../controllers/reconciliationController.js';
import * as dashboardController from '../controllers/dashboardController.js';
import * as settingsController from '../controllers/settingsController.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 }, // 25MB limit
});

const router = express.Router();

// ==================== AUTH ROUTES ====================
router.post('/auth/login', authController.login);
router.get('/auth/me', authMiddleware, authController.getMe);
router.post('/auth/change-password', authMiddleware, authController.changePassword);

// ==================== DASHBOARD ROUTES ====================
router.get('/dashboard', dashboardController.getDashboardData);

// ==================== CUSTOMER ROUTES ====================
router.get('/customers/export-excel', customerController.exportCustomersExcel);
router.post('/customers/import-excel', upload.single('file'), customerController.importCustomersExcel);
router.get('/customers', customerController.getCustomers);
router.post('/customers', customerController.createCustomer);
router.get('/customers/:id', customerController.getCustomerById);
router.put('/customers/:id', customerController.updateCustomer);
router.post('/customers/:id/archive', customerController.toggleArchiveCustomer);
router.delete('/customers/:id', customerController.deleteCustomer);

// ==================== TRANSACTION ROUTES ====================
router.get('/customers/:customerId/transactions/export-excel', transactionController.exportCustomerTransactionsExcel);
router.get('/customers/:customerId/transactions', transactionController.getTransactions);
router.post('/customers/:customerId/transactions', transactionController.createTransaction);
router.put('/transactions/:id', transactionController.updateTransaction);
router.delete('/transactions/:id', transactionController.deleteTransaction);

// ==================== RECONCILIATION ROUTES ====================
router.post('/reconciliation/prepare', reconciliationController.prepareReconciliation);
router.post('/reconciliation/log', reconciliationController.recordReconciliationLog);
router.put('/reconciliation/status/:id', reconciliationController.updateReconciliationStatus);
router.get('/reconciliation/history/export-excel', reconciliationController.exportReconciliationHistoryExcel);
router.get('/reconciliation/history', reconciliationController.getReconciliationHistory);

// ==================== SETTINGS & BACKUP ====================
router.get('/settings', settingsController.getSettings);
router.put('/settings', settingsController.updateSettings);
router.get('/settings/backup/export', settingsController.exportDatabaseBackup);
router.post('/settings/backup/restore', upload.single('file'), settingsController.restoreDatabaseBackup);

export default router;
