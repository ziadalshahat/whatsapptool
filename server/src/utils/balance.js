import Customer from '../models/Customer.js';
import Transaction from '../models/Transaction.js';

/**
 * Recalculates all balances for a customer based on the formula:
 * Current Balance = Opening Balance + Total Goods - Total Payments + Adjustments
 * Also updates chronological balanceAfter for each active transaction.
 */
export const recalculateCustomerBalance = async (customerId) => {
  const customer = await Customer.findById(customerId);
  if (!customer) {
    throw new Error('Customer not found');
  }

  // Fetch all non-deleted transactions in chronological order
  const transactions = await Transaction.find({
    customerId,
    isDeleted: { $ne: true },
  }).sort({ date: 1, createdAt: 1 });

  let runningBalance = Number(customer.openingBalance || 0);
  let totalGoods = 0;
  let totalPayments = 0;
  let totalAdjustments = 0;

  for (const tx of transactions) {
    const amt = Number(tx.amount || 0);

    if (tx.type === 'SALE') {
      runningBalance += amt;
      totalGoods += amt;
    } else if (tx.type === 'PAYMENT') {
      runningBalance -= amt;
      totalPayments += amt;
    } else if (tx.type === 'ADJUSTMENT') {
      const sign = tx.adjustmentSign === -1 ? -1 : 1;
      const effectiveAdj = sign * amt;
      runningBalance += effectiveAdj;
      totalAdjustments += effectiveAdj;
    }

    // Save running balance snapshot on transaction if changed
    if (tx.balanceAfter !== runningBalance) {
      tx.balanceAfter = runningBalance;
      await tx.save();
    }
  }

  customer.currentBalance = runningBalance;
  customer.totalGoods = totalGoods;
  customer.totalPayments = totalPayments;
  customer.totalAdjustments = totalAdjustments;
  customer.updatedAt = new Date();

  await customer.save();

  return {
    customer,
    totalGoods,
    totalPayments,
    totalAdjustments,
    currentBalance: runningBalance,
  };
};

export default recalculateCustomerBalance;
