export type TransactionType = 'earning' | 'expense' | 'loan' | 'cooperative' | 'investment';

export interface Transaction {
  id: string;
  type: TransactionType;
  description: string;
  amount: number;
  date: string;
  category?: string;
  personName?: string;
  interestAmount?: number;
  totalToReceive?: number;
  isInstallment?: boolean;
  installmentsCount?: number;
  installmentNumber?: number;
  dueDate?: string;
  referenceMonth?: string;
}

export interface Debt {
  id: string;
  description: string;
  amount: number;
  dueDate: string;
  recurrenceMonths: number;
  isPaid: boolean;
  paidDate?: string;
  month: string; // Format "YYYY-MM"
}

export interface FinancialState {
  transactions: Transaction[];
  debts: Debt[];
}
