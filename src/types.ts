export type TransactionType = 'earning' | 'expense' | 'loan' | 'cooperative' | 'investment' | 'temp_movement';

export interface CreditCard {
  id: string;
  name: string; // e.g., "Nubank", "Itaú", "Bradesco"
  limit: number;
  closingDay: number; // Day of the month the invoice closes (1-31)
  dueDay: number; // Day of the month the invoice is due (1-31)
  color?: string; // Hex or gradient key
  lastDigits?: string; // e.g., "4321"
}

export interface CardPurchase {
  id: string;
  cardId: string;
  description: string;
  amount: number; // Total amount of purchase
  date: string; // YYYY-MM-DD
  installmentsCount: number; // Number of installments (1 for cash)
  category?: string;
  notes?: string;
  isRecurring?: boolean; // Monthly recurring subscription (e.g., Netflix, Spotify)
  isThirdParty?: boolean;
  thirdPartyName?: string;
  isThirdPartyPaid?: boolean;
  thirdPartyPaidDate?: string;
  thirdPartyPaidMonths?: string[]; // List of specific invoice months (YYYY-MM) paid by third party
}

export interface CardInvoicePayment {
  id: string;
  cardId: string;
  month: string; // "YYYY-MM"
  paidAmount: number;
  paidDate: string; // YYYY-MM-DD
  transactionId?: string; // Linked expense transaction ID
}

export interface Transaction {
  id: string;
  type: TransactionType;
  description: string;
  amount: number;
  date: string;
  category?: string;
  subCategory?: string;
  personName?: string;
  interestAmount?: number;
  totalToReceive?: number;
  isInstallment?: boolean;
  installmentsCount?: number;
  installmentNumber?: number;
  installmentsCovered?: number;
  installmentMode?: 'numbered' | 'monthly';
  loanId?: string;
  dueDate?: string;
  referenceMonth?: string;
  isReturned?: boolean;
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
  isCardInvoice?: boolean;
  cardId?: string;
  recurringGroupId?: string;
  installmentIndex?: number;
  totalInstallments?: number;
}

export interface FinancialState {
  transactions: Transaction[];
  debts: Debt[];
  creditCards?: CreditCard[];
  cardPurchases?: CardPurchase[];
  cardInvoicePayments?: CardInvoicePayment[];
}

