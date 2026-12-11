import React, { useState, useMemo, Component } from 'react';
import { 
  PlusCircle, 
  MinusCircle, 
  Wallet, 
  TrendingUp, 
  TrendingDown, 
  HandCoins, 
  Users, 
  History,
  X,
  ArrowUpRight,
  ArrowDownLeft,
  Calendar,
  DollarSign,
  Menu,
  FileText,
  AlertCircle,
  CreditCard as CreditCardIcon,
  Search,
  Calculator,
  CheckCircle,
  Pencil,
  Trash2,
  Download,
  Upload,
  HardDrive,
  Copy,
  Check,
  FileJson,
  FolderUp,
  RefreshCw,
  Clock,
  Bell,
  BellRing,
  AlertTriangle,
  ShoppingBag,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format, isSameDay, parseISO, addDays, addMonths, differenceInDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area
} from 'recharts';
import type { Transaction, TransactionType, Debt, CreditCard, CardPurchase, CardInvoicePayment } from './types';
import { loadState, saveState, requestPersistentStorage, type FinancasState } from './storage';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Converte um texto digitado em número, usando o fallback somente quando
// o texto não é um número válido (vazio, inválido etc). Diferente de
// `parseFloat(texto) || fallback`, não descarta o valor quando o usuário
// digita 0 de propósito, já que 0 é "falsy" em JavaScript.
function parseNum(text: string, fallback: number): number {
  const parsed = parseFloat(text);
  return isNaN(parsed) ? fallback : parsed;
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: any;
}

class ErrorBoundary extends Component<any, any> {
  constructor(props: any) {
    super(props);
    (this as any).state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
  }

  render() {
    const self = this as any;
    if (self.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
          <div className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full text-center space-y-4 border border-slate-200">
            <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto">
              <AlertCircle className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold text-slate-800">Ops! Algo deu errado.</h2>
            <p className="text-slate-600 text-sm">
              Ocorreu um erro inesperado no aplicativo. Tente recarregar a página.
            </p>
            <button 
              onClick={() => window.location.reload()}
              className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all"
            >
              Recarregar Aplicativo
            </button>
            {self.state.error && (
              <div className="mt-4 p-3 bg-slate-100 rounded-lg text-left overflow-auto max-h-32">
                <p className="text-[10px] font-mono text-slate-500 break-all">
                  {self.state.error.toString()}
                </p>
              </div>
            )}
          </div>
        </div>
      );
    }

    return self.props.children;
  }
}
export default function App() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [initialBalance, setInitialBalance] = useState(0);
  const [initialLoanBalance, setInitialLoanBalance] = useState(0);
  const [isInitialBalanceModalOpen, setIsInitialBalanceModalOpen] = useState(false);
  const [isInitialLoanBalanceModalOpen, setIsInitialLoanBalanceModalOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeView, setActiveView] = useState<'dashboard' | 'history' | 'reports' | 'loanControl' | 'dailyBalance' | 'debts' | 'coop' | 'investments' | 'calculator' | 'cards'>('dashboard');
  const [investmentYearFilter, setInvestmentYearFilter] = useState(format(new Date(), 'yyyy'));
  const [investmentMonthFilter, setInvestmentMonthFilter] = useState('all');
  const [debts, setDebts] = useState<Debt[]>([]);
  const [isDebtModalOpen, setIsDebtModalOpen] = useState(false);
  const [debtRecurrence, setDebtRecurrence] = useState('1');
  const [selectedDebtId, setSelectedDebtId] = useState<string | null>(null);
  const [debtMonthFilter, setDebtMonthFilter] = useState(format(new Date(), 'yyyy-MM'));
  const [selectedPerson, setSelectedPerson] = useState<string | null>(null);
  const [modalType, setModalType] = useState<TransactionType | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingDebtId, setEditingDebtId] = useState<string | null>(null);
  const [selectedDailyDate, setSelectedDailyDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [coopInitialBalance, setCoopInitialBalance] = useState(0);
  const [coopMonthFilter, setCoopMonthFilter] = useState(format(new Date(), 'yyyy-MM'));
  const [isCoopInitialBalanceModalOpen, setIsCoopInitialBalanceModalOpen] = useState(false);
  const [isCoopHistoryModalOpen, setIsCoopHistoryModalOpen] = useState(false);
  const [expandedLoanGroupId, setExpandedLoanGroupId] = useState<string | null>(null);

  // Credit Cards state
  const [creditCards, setCreditCards] = useState<CreditCard[]>([]);
  const [cardPurchases, setCardPurchases] = useState<CardPurchase[]>([]);
  const [cardInvoicePayments, setCardInvoicePayments] = useState<CardInvoicePayment[]>([]);
  const [isStateLoaded, setIsStateLoaded] = useState(false);

  // Credit Card Modals & Form states
  const [isCardModalOpen, setIsCardModalOpen] = useState(false);
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [cardName, setCardName] = useState('');
  const [cardLimit, setCardLimit] = useState('');
  const [cardClosingDay, setCardClosingDay] = useState('25');
  const [cardDueDay, setCardDueDay] = useState('5');
  const [cardColor, setCardColor] = useState('from-purple-600 to-indigo-700');
  const [cardLastDigits, setCardLastDigits] = useState('');

  const [isCardPurchaseModalOpen, setIsCardPurchaseModalOpen] = useState(false);
  const [editingCardPurchaseId, setEditingCardPurchaseId] = useState<string | null>(null);
  const [selectedCardId, setSelectedCardId] = useState<string>('');
  const [cardPurchaseDescription, setCardPurchaseDescription] = useState('');
  const [cardPurchaseAmount, setCardPurchaseAmount] = useState('');
  const [cardPurchaseDate, setCardPurchaseDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [cardPurchaseInstallments, setCardPurchaseInstallments] = useState('1');
  const [cardPurchaseCategory, setCardPurchaseCategory] = useState('Geral');
  const [isRecurringPurchase, setIsRecurringPurchase] = useState(false);
  const [isThirdPartyPurchase, setIsThirdPartyPurchase] = useState(false);
  const [thirdPartyName, setThirdPartyName] = useState('');

  // Invoice Filter state
  const [selectedCardIdForFilter, setSelectedCardIdForFilter] = useState<string>('all');
  const [cardInvoiceMonthFilter, setCardInvoiceMonthFilter] = useState(format(new Date(), 'yyyy-MM'));

  // Pay Invoice Modal state
  const [isPayInvoiceModalOpen, setIsPayInvoiceModalOpen] = useState(false);
  const [payInvoiceCard, setPayInvoiceCard] = useState<CreditCard | null>(null);
  const [payInvoiceMonth, setPayInvoiceMonth] = useState<string>('');
  const [payInvoiceTotalAmount, setPayInvoiceTotalAmount] = useState<number>(0);
  const [payInvoiceCustomAmount, setPayInvoiceCustomAmount] = useState<string>('');

  // Deleted Debt IDs state
  const [deletedDebtIds, setDeletedDebtIds] = useState<string[]>([]);

  // Confirmation Modal state
  const [confirmModalState, setConfirmModalState] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    variant?: 'danger' | 'primary';
    onConfirm: () => void;
  } | null>(null);

  // Debt Notifications state
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  // Backup states
  const [isBackupModalOpen, setIsBackupModalOpen] = useState(false);
  const [backupPastedText, setBackupPastedText] = useState('');
  const [showPasteArea, setShowPasteArea] = useState(false);
  const [pendingBackupData, setPendingBackupData] = useState<{
    transactions: Transaction[];
    debts: Debt[];
    initialBalance: number;
    initialLoanBalance: number;
    coopInitialBalance: number;
    creditCards?: CreditCard[];
    cardPurchases?: CardPurchase[];
    cardInvoicePayments?: CardInvoicePayment[];
    exportDate?: string;
  } | null>(null);
  const [backupMessage, setBackupMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isCopied, setIsCopied] = useState(false);

  // Backup & Restore Handlers
  const handleExportBackup = () => {
    try {
      const backupData = {
        version: 1,
        exportDate: new Date().toISOString(),
        appName: "FinançasPro",
        initialBalance,
        initialLoanBalance,
        coopInitialBalance,
        transactions,
        debts,
        creditCards,
        cardPurchases,
        cardInvoicePayments
      };

      const jsonString = JSON.stringify(backupData, null, 2);
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const dateStr = format(new Date(), 'yyyy-MM-dd_HH-mm');
      const a = document.createElement('a');
      a.href = url;
      a.download = `financas_backup_${dateStr}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setBackupMessage({
        type: 'success',
        text: 'Arquivo de backup baixado com sucesso!'
      });
    } catch (err: any) {
      setBackupMessage({
        type: 'error',
        text: 'Erro ao gerar arquivo de backup.'
      });
    }
  };

  const handleCopyBackup = () => {
    try {
      const backupData = {
        version: 1,
        exportDate: new Date().toISOString(),
        appName: "FinançasPro",
        initialBalance,
        initialLoanBalance,
        coopInitialBalance,
        transactions,
        debts,
        creditCards,
        cardPurchases,
        cardInvoicePayments
      };

      const jsonString = JSON.stringify(backupData, null, 2);
      navigator.clipboard.writeText(jsonString).then(() => {
        setIsCopied(true);
        setBackupMessage({
          type: 'success',
          text: 'Dados de backup copiados para a área de transferência!'
        });
        setTimeout(() => setIsCopied(false), 3000);
      }).catch(() => {
        setBackupMessage({
          type: 'error',
          text: 'Não foi possível copiar automaticamente. Utilize o botão de baixar arquivo.'
        });
      });
    } catch (err: any) {
      setBackupMessage({
        type: 'error',
        text: 'Erro ao processar dados de backup.'
      });
    }
  };

  const isOtherEarning = (t: Transaction) => {
    const cat = (t.category || '').trim().toLowerCase();
    return t.type === 'earning' && (cat === 'outros' || cat === 'outros recebimentos');
  };

  const sanitizeRestoredTransactions = (list: Transaction[]): Transaction[] =>
    list.map((t) => (isOtherEarning(t) ? { ...t, description: '' } : t));

  const parseBackupText = (text: string) => {
    try {
      const parsed = JSON.parse(text);
      let newTransactions: Transaction[] = [];
      let newDebts: Debt[] = [];
      let newInitBal = 0;
      let newInitLoanBal = 0;
      let newCoopInitBal = 0;
      let newCreditCards: CreditCard[] = [];
      let newCardPurchases: CardPurchase[] = [];
      let newCardInvoicePayments: CardInvoicePayment[] = [];
      let exportDate = parsed?.exportDate;

      if (Array.isArray(parsed)) {
        newTransactions = parsed;
      } else if (typeof parsed === 'object' && parsed !== null) {
        if (Array.isArray(parsed.transactions)) newTransactions = parsed.transactions;
        if (Array.isArray(parsed.debts)) newDebts = parsed.debts;
        if (typeof parsed.initialBalance === 'number') newInitBal = parsed.initialBalance;
        if (typeof parsed.initialLoanBalance === 'number') newInitLoanBal = parsed.initialLoanBalance;
        if (typeof parsed.coopInitialBalance === 'number') newCoopInitBal = parsed.coopInitialBalance;
        if (Array.isArray(parsed.creditCards)) newCreditCards = parsed.creditCards;
        if (Array.isArray(parsed.cardPurchases)) newCardPurchases = parsed.cardPurchases;
        if (Array.isArray(parsed.cardInvoicePayments)) newCardInvoicePayments = parsed.cardInvoicePayments;
      } else {
        throw new Error("Formato de arquivo inválido.");
      }

      setPendingBackupData({
        transactions: sanitizeRestoredTransactions(newTransactions),
        debts: newDebts,
        initialBalance: newInitBal,
        initialLoanBalance: newInitLoanBal,
        coopInitialBalance: newCoopInitBal,
        creditCards: newCreditCards,
        cardPurchases: newCardPurchases,
        cardInvoicePayments: newCardInvoicePayments,
        exportDate
      });
      setBackupMessage(null);
    } catch (e: any) {
      setBackupMessage({
        type: 'error',
        text: 'O arquivo ou texto fornecido não é um JSON de backup válido.'
      });
      setPendingBackupData(null);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        parseBackupText(content);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const applyRestore = (mode: 'replace' | 'merge') => {
    if (!pendingBackupData) return;

    const restoredTransactions = sanitizeRestoredTransactions(pendingBackupData.transactions);

    if (mode === 'replace') {
      setTransactions(restoredTransactions);
      setDebts(pendingBackupData.debts);
      setInitialBalance(pendingBackupData.initialBalance);
      setInitialLoanBalance(pendingBackupData.initialLoanBalance);
      setCoopInitialBalance(pendingBackupData.coopInitialBalance);
      if (pendingBackupData.creditCards?.length) setCreditCards(pendingBackupData.creditCards);
      if (pendingBackupData.cardPurchases?.length) setCardPurchases(pendingBackupData.cardPurchases);
      if (pendingBackupData.cardInvoicePayments?.length) setCardInvoicePayments(pendingBackupData.cardInvoicePayments);
      
      setBackupMessage({
        type: 'success',
        text: `Dados restaurados e substituídos com sucesso! (${pendingBackupData.transactions.length} transações e ${pendingBackupData.debts.length} dívidas)`
      });
    } else {
      // Merge
      const existingTxIds = new Set(transactions.map(t => t.id));
      const newTxs = restoredTransactions.filter(t => !existingTxIds.has(t.id));
      
      const existingDebtIds = new Set(debts.map(d => d.id));
      const newDebtsList = pendingBackupData.debts.filter(d => !existingDebtIds.has(d.id));

      setTransactions([...transactions, ...newTxs].sort((a, b) => b.date.localeCompare(a.date)));
      setDebts([...debts, ...newDebtsList]);
      if (pendingBackupData.initialBalance) setInitialBalance(pendingBackupData.initialBalance);
      if (pendingBackupData.initialLoanBalance) setInitialLoanBalance(pendingBackupData.initialLoanBalance);
      if (pendingBackupData.coopInitialBalance) setCoopInitialBalance(pendingBackupData.coopInitialBalance);

      if (pendingBackupData.creditCards?.length) {
        const cardIds = new Set(creditCards.map(c => c.id));
        const extraCards = pendingBackupData.creditCards.filter(c => !cardIds.has(c.id));
        setCreditCards([...creditCards, ...extraCards]);
      }

      if (pendingBackupData.cardPurchases?.length) {
        const cpIds = new Set(cardPurchases.map(cp => cp.id));
        const extraCP = pendingBackupData.cardPurchases.filter(cp => !cpIds.has(cp.id));
        setCardPurchases([...cardPurchases, ...extraCP]);
      }

      setBackupMessage({
        type: 'success',
        text: `Dados mesclados com sucesso! (+${newTxs.length} novas transações, +${newDebtsList.length} novas dívidas)`
      });
    }

    setPendingBackupData(null);
    setBackupPastedText('');
    setShowPasteArea(false);
  };

// Carrega o estado salvo (IndexedDB, migrando do localStorage se precisar)
// uma única vez, quando o app abre.
React.useEffect(() => {
  let cancelled = false;

  loadState().then((state) => {
    if (cancelled) return;
    setTransactions(state.transactions);
    setDebts(state.debts);
    setInitialBalance(state.initialBalance);
    setInitialLoanBalance(state.initialLoanBalance);
    setCoopInitialBalance(state.coopInitialBalance);
    setCreditCards(state.creditCards);
    setCardPurchases(state.cardPurchases);
    setCardInvoicePayments(state.cardInvoicePayments);
    setIsStateLoaded(true);
  });

  requestPersistentStorage();

  return () => { cancelled = true; };
}, []);

// Salva no IndexedDB sempre que algo mudar, com um pequeno atraso
// (debounce) para não gravar a cada tecla digitada.
React.useEffect(() => {
  if (!isStateLoaded) return; // evita sobrescrever antes de carregar

  const timeoutId = setTimeout(() => {
    saveState({
      transactions,
      debts,
      initialBalance,
      initialLoanBalance,
      coopInitialBalance,
      creditCards,
      cardPurchases,
      cardInvoicePayments,
    });
  }, 400);

  return () => clearTimeout(timeoutId);
}, [isStateLoaded, transactions, debts, initialBalance, initialLoanBalance, coopInitialBalance, creditCards, cardPurchases, cardInvoicePayments]);

  // Investment Classification Helpers
  const isInvestmentTx = (t: Transaction) => {
    if (t.type !== 'investment') return false;
    if (t.category === 'Resgate' || t.category === 'ResgateInvest') return false;
    if (t.description && t.description.toLowerCase().startsWith('resgate')) return false;
    return true;
  };

  const isRedemptionTx = (t: Transaction) => {
    if (t.type !== 'investment') return false;
    if (t.category === 'Resgate' || t.category === 'ResgateInvest') return true;
    if (t.description && t.description.toLowerCase().startsWith('resgate')) return true;
    return false;
  };

  const getInvestmentAsset = (t: Transaction): string => {
    if (t.subCategory && t.subCategory.trim()) {
      return t.subCategory.trim();
    }
    if (t.description && t.description.includes(':')) {
      const parts = t.description.split(':');
      if (parts.length > 1) {
        const assetPart = parts[1].split('-')[0].trim();
        if (assetPart) return assetPart;
      }
    }
    if (t.category && t.category !== 'Investimento' && t.category !== 'ResgateInvest' && t.category !== 'Resgate') {
      return t.category;
    }
    return 'Outros';
  };

  // Card Invoice Calculations
  const getAdjustedCardDueDate = (dueDay: number, targetMonth: string): string => {
    if (!targetMonth || !dueDay) return format(new Date(), 'yyyy-MM-dd');
    const parts = targetMonth.split('-');
    if (parts.length < 2) return format(new Date(), 'yyyy-MM-dd');
    
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1; // 0-indexed month for Date
    
    // 1. Cap day to total days in target month (proportional day: e.g. 31 -> 30 for Sept, 28/29 for Feb)
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const actualDay = Math.min(Math.max(1, dueDay), daysInMonth);
    
    let dateObj = new Date(year, month, actualDay);
    
    // 2. Business day rule for credit cards: If due date falls on Saturday or Sunday, shift to Monday
    const dayOfWeek = dateObj.getDay(); // 0 = Sunday, 6 = Saturday
    if (dayOfWeek === 6) {
      dateObj = addDays(dateObj, 2);
    } else if (dayOfWeek === 0) {
      dateObj = addDays(dateObj, 1);
    }
    
    return format(dateObj, 'yyyy-MM-dd');
  };

  const getInvoiceMonthForPurchase = (
    purchaseDateStr: string,
    closingDay: number,
    dueDay: number,
    installmentIndex: number = 0
  ): string => {
    if (!purchaseDateStr) return format(new Date(), 'yyyy-MM');
    const parts = purchaseDateStr.split('-');
    if (parts.length < 3) return format(new Date(), 'yyyy-MM');
    
    let year = parseInt(parts[0], 10);
    let month = parseInt(parts[1], 10);
    const day = parseInt(parts[2], 10);

    // 1) Se a compra foi feita após o dia do fechamento do cartão, cai no ciclo do mês seguinte
    if (day > closingDay) {
      month += 1;
      if (month > 12) {
        month = 1;
        year += 1;
      }
    }

    // 2) Se o dia de vencimento for menor ou igual ao dia de fechamento (ex: fecha dia 25, vence dia 5),
    // a fatura correspondente a esse fechamento vence no MÊS SEGUINTE ao fechamento.
    if (dueDay <= closingDay) {
      month += 1;
      if (month > 12) {
        month = 1;
        year += 1;
      }
    }

    month += installmentIndex;
    while (month > 12) {
      month -= 12;
      year += 1;
    }

    return `${year}-${month.toString().padStart(2, '0')}`;
  };

  const getCardInvoiceSummary = (card: CreditCard, targetMonth: string) => {
    const purchasesForCard = cardPurchases.filter(p => p.cardId === card.id);
    
    interface InvoiceItem {
      purchaseId: string;
      description: string;
      date: string;
      category?: string;
      installmentNumber: number;
      installmentsTotal: number;
      amount: number;
      isRecurring?: boolean;
      isThirdParty?: boolean;
      thirdPartyName?: string;
      isThirdPartyPaid?: boolean;
      thirdPartyPaidDate?: string;
    }

    const items: InvoiceItem[] = [];
    let totalAmount = 0;
    let thirdPartyTotalAmount = 0;

    purchasesForCard.forEach(p => {
      if (p.isRecurring) {
        const firstInvMonth = getInvoiceMonthForPurchase(p.date, card.closingDay, card.dueDay, 0);
        if (targetMonth >= firstInvMonth) {
          if (!p.isThirdParty) {
            totalAmount += p.amount;
          } else {
            thirdPartyTotalAmount += p.amount;
          }

          const isItemThirdPartyPaid = p.thirdPartyPaidMonths 
            ? p.thirdPartyPaidMonths.includes(targetMonth)
            : !!p.isThirdPartyPaid;

          items.push({
            purchaseId: p.id,
            description: p.description,
            date: p.date,
            category: p.category,
            installmentNumber: 1,
            installmentsTotal: 1,
            amount: p.amount,
            isRecurring: true,
            isThirdParty: p.isThirdParty,
            thirdPartyName: p.thirdPartyName,
            isThirdPartyPaid: isItemThirdPartyPaid,
            thirdPartyPaidDate: isItemThirdPartyPaid ? (p.thirdPartyPaidDate || format(new Date(), 'yyyy-MM-dd')) : undefined
          });
        }
      } else {
        const count = p.installmentsCount || 1;
        const installmentAmount = p.amount / count;

        for (let i = 0; i < count; i++) {
          const invMonth = getInvoiceMonthForPurchase(p.date, card.closingDay, card.dueDay, i);
          if (invMonth === targetMonth) {
            if (!p.isThirdParty) {
              totalAmount += installmentAmount;
            } else {
              thirdPartyTotalAmount += installmentAmount;
            }

            const isItemThirdPartyPaid = p.thirdPartyPaidMonths 
              ? p.thirdPartyPaidMonths.includes(targetMonth)
              : (count === 1 ? !!p.isThirdPartyPaid : false);

            items.push({
              purchaseId: p.id,
              description: p.description,
              date: p.date,
              category: p.category,
              installmentNumber: i + 1,
              installmentsTotal: count,
              amount: installmentAmount,
              isThirdParty: p.isThirdParty,
              thirdPartyName: p.thirdPartyName,
              isThirdPartyPaid: isItemThirdPartyPaid,
              thirdPartyPaidDate: isItemThirdPartyPaid ? (p.thirdPartyPaidDate || format(new Date(), 'yyyy-MM-dd')) : undefined
            });
          }
        }
      }
    });

    const payment = cardInvoicePayments.find(p => p.cardId === card.id && p.month === targetMonth);
    const isPaid = !!payment;

    // Organizar as compras/itens por data, da mais recente para a mais antiga (descendente)
    items.sort((a, b) => b.date.localeCompare(a.date));

    return {
      card,
      targetMonth,
      totalAmount,
      thirdPartyTotalAmount,
      items,
      isPaid,
      paidDate: payment?.paidDate,
      paidAmount: payment?.paidAmount
    };
  };

  // Card Available Limit Calculation (Total Limit minus total unpaid purchases across invoices)
  const getCardAvailableLimit = (card: CreditCard) => {
    const purchasesForCard = cardPurchases.filter(p => p.cardId === card.id);
    const paymentsForCard = cardInvoicePayments.filter(pay => pay.cardId === card.id);

    // Map of month -> total paid amount
    const paidAmountByMonth: Record<string, number> = {};
    paymentsForCard.forEach(pay => {
      paidAmountByMonth[pay.month] = (paidAmountByMonth[pay.month] || 0) + (pay.paidAmount || 0);
    });

    interface MonthBreakdown {
      userPurchases: number;
      thirdPartyPurchases: number;
      thirdPartyPaid: number;
    }

    const monthBreakdowns: Record<string, MonthBreakdown> = {};

    const getOrInitMonth = (m: string): MonthBreakdown => {
      if (!monthBreakdowns[m]) {
        monthBreakdowns[m] = { userPurchases: 0, thirdPartyPurchases: 0, thirdPartyPaid: 0 };
      }
      return monthBreakdowns[m];
    };

    purchasesForCard.forEach(p => {
      if (p.isRecurring) {
        const firstInvMonth = getInvoiceMonthForPurchase(p.date, card.closingDay, card.dueDay, 0);
        const currentMonth = format(new Date(), 'yyyy-MM');
        if (currentMonth >= firstInvMonth) {
          const entry = getOrInitMonth(currentMonth);
          if (p.isThirdParty) {
            entry.thirdPartyPurchases += p.amount;
            const isPaidThisMonth = p.thirdPartyPaidMonths 
              ? p.thirdPartyPaidMonths.includes(currentMonth) 
              : !!p.isThirdPartyPaid;
            if (isPaidThisMonth) {
              entry.thirdPartyPaid += p.amount;
            }
          } else {
            entry.userPurchases += p.amount;
          }
        }
      } else {
        const count = p.installmentsCount || 1;
        const installmentAmount = p.amount / count;

        for (let i = 0; i < count; i++) {
          const invMonth = getInvoiceMonthForPurchase(p.date, card.closingDay, card.dueDay, i);
          if (invMonth) {
            const entry = getOrInitMonth(invMonth);
            if (p.isThirdParty) {
              entry.thirdPartyPurchases += installmentAmount;
              const isPaidThisMonth = p.thirdPartyPaidMonths 
                ? p.thirdPartyPaidMonths.includes(invMonth) 
                : (count === 1 ? !!p.isThirdPartyPaid : false);
              if (isPaidThisMonth) {
                entry.thirdPartyPaid += installmentAmount;
              }
            } else {
              entry.userPurchases += installmentAmount;
            }
          }
        }
      }
    });

    let usedLimit = 0;

    Object.keys(monthBreakdowns).forEach(month => {
      const { userPurchases, thirdPartyPurchases, thirdPartyPaid } = monthBreakdowns[month];
      const monthPaid = paidAmountByMonth[month] || 0;

      // When the full invoice for the month is paid by the user:
      // Both user's purchases and third-party purchases for that month are fully restored to the limit!
      const isFullInvoicePaid = (userPurchases > 0 && monthPaid >= userPurchases) || 
                               (userPurchases === 0 && (monthPaid >= thirdPartyPurchases || thirdPartyPaid >= thirdPartyPurchases));

      if (isFullInvoicePaid) {
        usedLimit += 0;
      } else {
        const userUnpaid = Math.max(0, userPurchases - monthPaid);
        const thirdPartyUnpaid = Math.max(0, thirdPartyPurchases - thirdPartyPaid);
        usedLimit += (userUnpaid + thirdPartyUnpaid);
      }
    });

    return Math.max(0, card.limit - usedLimit);
  };

  // Combined Debts (Manual Debts + Dynamic Credit Card Invoices)
  const allDebts = useMemo(() => {
    const monthsSet = new Set<string>();
    
    // Always include current month and active filter month
    monthsSet.add(format(new Date(), 'yyyy-MM'));
    if (debtMonthFilter) {
      monthsSet.add(debtMonthFilter);
    }

    // Collect all invoice months from purchases
    creditCards.forEach(card => {
      const purchasesForCard = cardPurchases.filter(p => p.cardId === card.id);
      purchasesForCard.forEach(p => {
        const count = p.installmentsCount || 1;
        for (let i = 0; i < count; i++) {
          const invMonth = getInvoiceMonthForPurchase(p.date, card.closingDay, card.dueDay, i);
          if (invMonth) monthsSet.add(invMonth);
        }
      });
    });

    // Collect all months from card invoice payments
    cardInvoicePayments.forEach(p => {
      if (p.month) monthsSet.add(p.month);
    });

    const cardInvoiceDebts: Debt[] = [];

    creditCards.forEach(card => {
      monthsSet.forEach(targetMonth => {
        const summary = getCardInvoiceSummary(card, targetMonth);
        if (summary.totalAmount > 0 || summary.isPaid) {
          const dueDateStr = getAdjustedCardDueDate(card.dueDay || 5, targetMonth);

          cardInvoiceDebts.push({
            id: `card-invoice-${card.id}-${targetMonth}`,
            description: `Fatura ${card.name}`,
            amount: summary.totalAmount,
            dueDate: dueDateStr,
            recurrenceMonths: 1,
            isPaid: summary.isPaid,
            paidDate: summary.paidDate,
            month: targetMonth,
            isCardInvoice: true,
            cardId: card.id
          });
        }
      });
    });

    const existingManualIds = new Set(debts.map(d => d.id));
    const uniqueCardDebts = cardInvoiceDebts.filter(cd => !existingManualIds.has(cd.id));

    const deletedSet = new Set(deletedDebtIds);
    return [...debts, ...uniqueCardDebts].filter(d => !deletedSet.has(d.id));
  }, [debts, creditCards, cardPurchases, cardInvoicePayments, debtMonthFilter, deletedDebtIds]);

  // Debt Notifications Memo
  const debtNotifications = useMemo(() => {
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const in7DaysStr = format(addDays(new Date(), 7), 'yyyy-MM-dd');

    const unpaidDebts = allDebts.filter(d => !d.isPaid);

    const overdue = unpaidDebts.filter(d => d.dueDate < todayStr);
    const dueToday = unpaidDebts.filter(d => d.dueDate === todayStr);
    const dueSoon = unpaidDebts.filter(d => d.dueDate > todayStr && d.dueDate <= in7DaysStr);

    return {
      overdue,
      dueToday,
      dueSoon,
      totalAlerts: overdue.length + dueToday.length + dueSoon.length
    };
  }, [allDebts]);

  // Card & Purchase Handlers
  const handleSaveCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardName) return;

    const numLimit = parseNum(cardLimit, 0);
    const closing = parseInt(cardClosingDay, 10) || 25;
    const due = parseInt(cardDueDay, 10) || 5;

    if (editingCardId) {
      setCreditCards(prev => prev.map(c => c.id === editingCardId ? {
        ...c,
        name: cardName,
        limit: numLimit,
        closingDay: closing,
        dueDay: due,
        color: cardColor,
        lastDigits: cardLastDigits
      } : c));
    } else {
      const newCard: CreditCard = {
        id: `card-${Date.now()}`,
        name: cardName,
        limit: numLimit,
        closingDay: closing,
        dueDay: due,
        color: cardColor,
        lastDigits: cardLastDigits || '1234'
      };
      setCreditCards(prev => [...prev, newCard]);
    }

    setIsCardModalOpen(false);
    setEditingCardId(null);
    setCardName('');
    setCardLimit('');
    setCardClosingDay('25');
    setCardDueDay('5');
    setCardLastDigits('');
  };

  const handleStartEditCard = (card: CreditCard) => {
    setEditingCardId(card.id);
    setCardName(card.name);
    setCardLimit(card.limit.toString());
    setCardClosingDay(card.closingDay.toString());
    setCardDueDay(card.dueDay.toString());
    setCardColor(card.color || 'from-purple-600 to-indigo-700');
    setCardLastDigits(card.lastDigits || '');
    setIsCardModalOpen(true);
  };

  const handleDeleteCard = (cardId: string) => {
    if (!cardId) return;
    const cardToDelete = creditCards.find(c => c.id === cardId);
    const cardName = cardToDelete ? cardToDelete.name : 'este cartão';
    
    setConfirmModalState({
      isOpen: true,
      title: 'Excluir Cartão de Crédito',
      message: `Tem certeza que deseja excluir o cartão "${cardName}"? Todas as compras e faturas vinculadas a ele serão removidas permanentemente.`,
      confirmText: 'Sim, Excluir Cartão',
      variant: 'danger',
      onConfirm: () => {
        setCreditCards(prev => prev.filter(c => c.id !== cardId));
        setCardPurchases(prev => prev.filter(p => p.cardId !== cardId));
        setCardInvoicePayments(prev => prev.filter(p => p.cardId !== cardId));

        if (selectedCardId === cardId) setSelectedCardId('');
        if (selectedCardIdForFilter === cardId) setSelectedCardIdForFilter('all');
        if (editingCardId === cardId) setEditingCardId(null);
        setIsCardModalOpen(false);
        setConfirmModalState(null);
      }
    });
  };

  const handleStartEditCardPurchase = (purchase: CardPurchase) => {
    setEditingCardPurchaseId(purchase.id);
    setSelectedCardId(purchase.cardId);
    setCardPurchaseDescription(purchase.description);
    setCardPurchaseAmount(purchase.amount.toString());
    setCardPurchaseDate(purchase.date);
    setCardPurchaseInstallments((purchase.installmentsCount || 1).toString());
    setCardPurchaseCategory(purchase.category || 'Geral');
    setIsRecurringPurchase(!!purchase.isRecurring);
    setIsThirdPartyPurchase(!!purchase.isThirdParty);
    setThirdPartyName(purchase.thirdPartyName || '');
    setIsCardPurchaseModalOpen(true);
  };

  const handleToggleThirdPartyPaid = (purchaseId: string, targetMonth?: string, installmentNumber?: number) => {
    setCardPurchases(prev => prev.map(p => {
      if (p.id === purchaseId) {
        const card = creditCards.find(c => c.id === p.cardId);
        const closingDay = card?.closingDay || 25;
        const dueDay = card?.dueDay || 5;

        const effectiveMonth = targetMonth || (installmentNumber !== undefined
          ? getInvoiceMonthForPurchase(p.date, closingDay, dueDay, installmentNumber - 1)
          : getInvoiceMonthForPurchase(p.date, closingDay, dueDay, 0));

        const currentMonths = new Set(
          p.thirdPartyPaidMonths 
            ? p.thirdPartyPaidMonths 
            : (p.isThirdPartyPaid && (p.installmentsCount === 1 || p.isRecurring) ? [effectiveMonth] : [])
        );

        const isCurrentlyPaid = currentMonths.has(effectiveMonth);
        if (isCurrentlyPaid) {
          currentMonths.delete(effectiveMonth);
        } else {
          currentMonths.add(effectiveMonth);
        }

        const updatedArray = Array.from(currentMonths);
        const totalCount = p.isRecurring ? 999 : (p.installmentsCount || 1);
        const isAllPaid = !p.isRecurring && updatedArray.length >= totalCount;

        return {
          ...p,
          thirdPartyPaidMonths: updatedArray,
          isThirdPartyPaid: isAllPaid,
          thirdPartyPaidDate: !isCurrentlyPaid ? format(new Date(), 'yyyy-MM-dd') : p.thirdPartyPaidDate
        };
      }
      return p;
    }));
  };

  const handleSaveCardPurchase = (e: React.FormEvent) => {
    e.preventDefault();
    const targetCardId = selectedCardId || creditCards[0]?.id;
    if (!targetCardId || !cardPurchaseDescription || !cardPurchaseAmount) return;

    const numAmount = parseNum(cardPurchaseAmount, 0);
    const numInstallments = parseInt(cardPurchaseInstallments, 10) || 1;

    if (editingCardPurchaseId) {
      setCardPurchases(prev => prev.map(p => p.id === editingCardPurchaseId ? {
        ...p,
        cardId: targetCardId,
        description: cardPurchaseDescription,
        amount: numAmount,
        date: cardPurchaseDate,
        installmentsCount: isRecurringPurchase ? 1 : numInstallments,
        category: cardPurchaseCategory,
        isRecurring: isRecurringPurchase,
        isThirdParty: isThirdPartyPurchase,
        thirdPartyName: isThirdPartyPurchase ? thirdPartyName.trim() : undefined,
      } : p));
    } else {
      const newPurchase: CardPurchase = {
        id: `cp-${Date.now()}`,
        cardId: targetCardId,
        description: cardPurchaseDescription,
        amount: numAmount,
        date: cardPurchaseDate,
        installmentsCount: isRecurringPurchase ? 1 : numInstallments,
        category: cardPurchaseCategory,
        isRecurring: isRecurringPurchase,
        isThirdParty: isThirdPartyPurchase,
        thirdPartyName: isThirdPartyPurchase ? thirdPartyName.trim() : undefined,
        isThirdPartyPaid: false
      };
      setCardPurchases(prev => [newPurchase, ...prev]);
    }

    setIsCardPurchaseModalOpen(false);
    setEditingCardPurchaseId(null);
    setCardPurchaseDescription('');
    setCardPurchaseAmount('');
    setCardPurchaseDate(format(new Date(), 'yyyy-MM-dd'));
    setCardPurchaseInstallments('1');
    setIsRecurringPurchase(false);
    setIsThirdPartyPurchase(false);
    setThirdPartyName('');
  };

  const handleDeleteCardPurchase = (purchaseId: string) => {
    const purchase = cardPurchases.find(p => p.id === purchaseId);
    const desc = purchase ? `"${purchase.description}"` : 'esta compra';

    setConfirmModalState({
      isOpen: true,
      title: 'Excluir Compra do Cartão',
      message: `Tem certeza que deseja excluir ${desc} do cartão de crédito?`,
      confirmText: 'Sim, Excluir',
      variant: 'danger',
      onConfirm: () => {
        setCardPurchases(prev => prev.filter(p => p.id !== purchaseId));
        if (editingCardPurchaseId === purchaseId) {
          setIsCardPurchaseModalOpen(false);
          setEditingCardPurchaseId(null);
        }
        setConfirmModalState(null);
      }
    });
  };

  const handlePayInvoice = (card: CreditCard, month: string, totalAmount: number) => {
    if (totalAmount <= 0) return;
    setPayInvoiceCard(card);
    setPayInvoiceMonth(month);
    setPayInvoiceTotalAmount(totalAmount);
    setPayInvoiceCustomAmount(totalAmount.toString());
    setIsPayInvoiceModalOpen(true);
  };

  const handleConfirmPayInvoice = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!payInvoiceCard || !payInvoiceMonth) return;

    const paidAmountNum = parseNum(payInvoiceCustomAmount, payInvoiceTotalAmount);
    if (paidAmountNum <= 0) return;

    const payId = `pay-${Date.now()}`;
    const payDate = format(new Date(), 'yyyy-MM-dd');

    const newTransaction: Transaction = {
      id: `tx-${Date.now()}`,
      type: 'expense',
      description: `Fatura ${payInvoiceCard.name} (${payInvoiceMonth})`,
      amount: paidAmountNum,
      date: payDate,
      category: 'Fixa',
      subCategory: 'Fatura de Cartão'
    };

    setTransactions(prev => insertTransactionSorted(prev, newTransaction));

    // Give baixa to matching manual debt or card invoice debt
    setDebts(prev => prev.map(d => {
      if (d.month === payInvoiceMonth && (d.cardId === payInvoiceCard.id || d.description.toLowerCase().includes(payInvoiceCard.name.toLowerCase()))) {
        return { ...d, isPaid: true, paidDate: payDate, amount: paidAmountNum };
      }
      return d;
    }));

    const newPayment: CardInvoicePayment = {
      id: payId,
      cardId: payInvoiceCard.id,
      month: payInvoiceMonth,
      paidAmount: paidAmountNum,
      paidDate: payDate,
      transactionId: newTransaction.id
    };

    setCardInvoicePayments(prev => [...prev, newPayment]);
    setIsPayInvoiceModalOpen(false);
    setPayInvoiceCard(null);
  };

  // Report state
  const [reportType, setReportType] = useState<'earning' | 'expense' | 'loan' | 'investment' | 'profit' | null>(null);
  const [reportYear, setReportYear] = useState<string | null>(null);
  const [reportMonth, setReportMonth] = useState<string | null>(null);
  const [reportSearch, setReportSearch] = useState('');
  
  // Filter state
  const [filterSearch, setFilterSearch] = useState<string>('');
  const [filterType, setFilterType] = useState<TransactionType | 'all'>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterDate, setFilterDate] = useState<string>('');
  const [historyPage, setHistoryPage] = useState(1);
  const HISTORY_PAGE_SIZE = 50;
  
  // Calculator state
  const [calcPrincipal, setCalcPrincipal] = useState('');
  const [calcMonths, setCalcMonths] = useState('');
  const [calcRate, setCalcRate] = useState('');
  const [calcInstallment, setCalcInstallment] = useState('');
  const [calcResult, setCalcResult] = useState<{
    totalPaid: number;
    totalInterest: number;
    installment: number;
    months: number;
    principal: number;
    rate: number;
  } | null>(null);

  // Form state
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [category, setCategory] = useState('');
  const [subCategory, setSubCategory] = useState('');
  const [personName, setPersonName] = useState('');
  const [interestAmount, setInterestAmount] = useState('');
  const [totalToReceive, setTotalToReceive] = useState('');
  const [isInstallment, setIsInstallment] = useState(false);
  const [installmentMode, setInstallmentMode] = useState<'numbered' | 'monthly'>('numbered');
  const [installmentsCount, setInstallmentsCount] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [referenceMonth, setReferenceMonth] = useState(format(new Date(), 'yyyy-MM'));
  const [selectedTempTxId, setSelectedTempTxId] = useState<string | null>(null);
  const [adjustmentDirection, setAdjustmentDirection] = useState<'Entrada' | 'Saída'>('Entrada');
  const [selectedLoanId, setSelectedLoanId] = useState<string>('');
  const [manualInstallmentNumber, setManualInstallmentNumber] = useState<string>('');
  const [isMultiLoanMode, setIsMultiLoanMode] = useState(false);
  const [selectedLoanIds, setSelectedLoanIds] = useState<string[]>([]);

  const formatCurrencyInput = (value: string | number) => {
    if (value === undefined || value === null || value === '') return '';
    const num = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(num)) return '';
    return num.toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const handleCurrencyInputChange = (e: React.ChangeEvent<HTMLInputElement>, setter: (v: any) => void, isNumber: boolean = false) => {
    const value = e.target.value;
    const digits = value.replace(/\D/g, '');
    if (!digits) {
      setter(isNumber ? 0 : '');
      return;
    }
    const num = parseInt(digits, 10) / 100;
    setter(isNumber ? num : num.toFixed(2));
  };

  React.useEffect(() => {
    if (modalType === 'loan') {
      const p = parseNum(amount, 0);
      const i = parseNum(interestAmount, 0);
      setTotalToReceive((p + i).toString());
    }
  }, [amount, interestAmount, modalType]);

  type LoanGroup = {
    id: string;
    loan: Transaction | null;
    items: Transaction[];
    totalLent: number;
    totalPaid: number;
    pending: number;
    installmentsCount: number;
    isSettled: boolean;
  };

  const LOAN_MONTH_NAMES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

  const buildPersonLoanGroups = (targetName: string, excludeTxId?: string | null): LoanGroup[] => {
    const normalized = targetName.trim().toLowerCase();
    if (!normalized) return [];

    const sortedPersonTx = transactions
      .filter(t =>
        t.id !== excludeTxId &&
        (t.type === 'loan' || (t.type === 'earning' && t.category === 'Empréstimo')) &&
        t.personName?.trim().toLowerCase() === normalized
      )
      .sort((a, b) => a.date.localeCompare(b.date));

    const loanGroups: LoanGroup[] = [];
    const groupMap = new Map<string, LoanGroup>();

    sortedPersonTx.forEach(t => {
      if (t.type === 'loan' && t.category === 'Emprestado') {
        const group: LoanGroup = {
          id: t.id,
          loan: t,
          items: [t],
          totalLent: t.amount + (t.interestAmount || 0),
          totalPaid: 0,
          pending: 0,
          installmentsCount: t.installmentsCount || 0,
          isSettled: false
        };
        loanGroups.push(group);
        groupMap.set(group.id, group);
      }
    });

    const chronologicalLoanGroups = [...loanGroups];
    const orphanGroups: LoanGroup[] = [];

    sortedPersonTx.forEach(t => {
      if (t.type === 'loan' && t.category === 'Emprestado') return;

      let targetGroup: LoanGroup | undefined;
      if (t.loanId && groupMap.has(t.loanId)) {
        targetGroup = groupMap.get(t.loanId);
      } else {
        // Fallback para registros antigos sem loanId: vincula ao empréstimo
        // mais recente feito até a data do pagamento.
        for (let i = chronologicalLoanGroups.length - 1; i >= 0; i--) {
          const g = chronologicalLoanGroups[i];
          if (g.loan && g.loan.date <= t.date) {
            targetGroup = g;
            break;
          }
        }
      }

      if (targetGroup) {
        targetGroup.items.push(t);
        if (t.category !== 'Recebimento de Juros') {
          targetGroup.totalPaid += t.amount;
        }
      } else {
        orphanGroups.push({
          id: `orphan-${t.id}`,
          loan: null,
          items: [t],
          totalLent: 0,
          totalPaid: t.category !== 'Recebimento de Juros' ? t.amount : 0,
          pending: 0,
          installmentsCount: 0,
          isSettled: false
        });
      }
    });

    const allGroups = [...orphanGroups, ...loanGroups];
    allGroups.forEach(g => {
      g.pending = Math.max(0, g.totalLent - g.totalPaid);
      g.isSettled = g.totalLent > 0 && g.totalPaid >= g.totalLent - 0.01;
    });

    return allGroups.reverse();
  };

  const getLoanInstallmentSuggestion = (group: LoanGroup) => {
    const rawPayments = group.items
      .filter(t => t.type === 'loan' && t.category === 'Recebimento')
      .sort((a, b) => a.date.localeCompare(b.date));

    const coveredNumbers = new Set<number>();
    const partialNumbers = new Set<number>();
    const partialAmountByNumber = new Map<number, number>();
    const displayMetaById = new Map<string, { number: number; covered: number }>();

    const legacyPayments = rawPayments.filter(p => !p.loanId);
    const linkedPayments = rawPayments.filter(p => p.loanId === group.id);

    const mode = group.loan?.installmentMode || 'numbered';
    const formatInstallmentLabel = (num: number) =>
      mode === 'monthly'
        ? `${LOAN_MONTH_NAMES[(num - 1) % 12] || `Parcela ${num}`} (Parc. ${num})`
        : `Parcela ${num}`;

    if (group.installmentsCount > 0) {
      const installmentValue = group.totalLent / group.installmentsCount;

      // Para pagamentos antigos sem loanId, calcula as parcelas exclusivamente
      // pelo total pago dentro deste empréstimo (ignorando installmentNumber antigo
      // que possa ter vindo do histórico total de todos os empréstimos).
      let legacyAccumulated = 0;
      legacyPayments.forEach((p) => {
        const beforeFull = Math.floor((legacyAccumulated + 0.001) / installmentValue);
        legacyAccumulated += p.amount;
        const afterFull = Math.floor((legacyAccumulated + 0.001) / installmentValue);
        const firstTouched = Math.min(group.installmentsCount, beforeFull + 1);
        const lastTouched = Math.min(group.installmentsCount, Math.max(firstTouched, afterFull));
        const covered = Math.max(0, afterFull - beforeFull);

        displayMetaById.set(p.id, { number: lastTouched, covered });

        if (covered > 0) {
          for (let k = beforeFull + 1; k <= Math.min(group.installmentsCount, afterFull); k++) {
            coveredNumbers.add(k);
          }
        }
      });

      const legacyFullyCovered = Math.floor((legacyAccumulated + 0.001) / installmentValue);
      const legacyRemainder = legacyAccumulated - legacyFullyCovered * installmentValue;
      if (legacyRemainder > 0.01 && legacyFullyCovered < group.installmentsCount) {
        const openInst = legacyFullyCovered + 1;
        partialNumbers.add(openInst);
        partialAmountByNumber.set(openInst, (partialAmountByNumber.get(openInst) || 0) + legacyRemainder);
      }

      // Para pagamentos vinculados explicitamente a este empréstimo (loanId === group.id),
      // respeita o número da parcela escolhido para este empréstimo.
      linkedPayments.forEach((p, idx) => {
        const num = p.installmentNumber || (legacyFullyCovered + idx + 1);
        const covered = p.installmentsCovered ?? 1;
        displayMetaById.set(p.id, { number: num, covered });

        if (covered === 0) {
          partialNumbers.add(num);
          partialAmountByNumber.set(num, (partialAmountByNumber.get(num) || 0) + p.amount);
        } else if (covered > 1) {
          const start = Math.max(1, num - covered + 1);
          for (let k = start; k <= num; k++) {
            coveredNumbers.add(k);
          }
        } else {
          coveredNumbers.add(num);
        }
      });

      let suggestedNumber = group.installmentsCount;
      for (let n = 1; n <= group.installmentsCount; n++) {
        if (!coveredNumbers.has(n)) {
          suggestedNumber = n;
          break;
        }
      }

      const partialPaidOnSuggested = !coveredNumbers.has(suggestedNumber)
        ? (partialAmountByNumber.get(suggestedNumber) || 0)
        : 0;
      const suggestedAmount = Math.max(0, installmentValue - partialPaidOnSuggested);

      const payments = [...rawPayments].sort((a, b) => {
        const numA = displayMetaById.get(a.id)?.number || 999;
        const numB = displayMetaById.get(b.id)?.number || 999;
        return numA - numB || a.date.localeCompare(b.date);
      });

      return {
        payments,
        coveredNumbers,
        partialNumbers,
        partialAmountByNumber,
        displayMetaById,
        suggestedNumber,
        installmentValue,
        suggestedAmount,
        isPartialInProgress: partialNumbers.has(suggestedNumber) && !coveredNumbers.has(suggestedNumber),
        formatInstallmentLabel
      };
    }

    // Empréstimo sem número fixo de parcelas: numera sequencialmente
    // apenas os pagamentos pertencentes a este empréstimo.
    legacyPayments.forEach((p, idx) => {
      const num = idx + 1;
      displayMetaById.set(p.id, { number: num, covered: 1 });
      coveredNumbers.add(num);
    });

    let nextSequential = legacyPayments.length + 1;
    linkedPayments.forEach((p) => {
      const num = p.installmentNumber || nextSequential;
      const covered = p.installmentsCovered ?? 1;
      displayMetaById.set(p.id, { number: num, covered });
      if (covered === 0) {
        partialNumbers.add(num);
      } else {
        coveredNumbers.add(num);
      }
      nextSequential = Math.max(nextSequential, num + 1);
    });

    let suggestedNumber = 1;
    while (coveredNumbers.has(suggestedNumber)) {
      suggestedNumber += 1;
    }

    const payments = [...rawPayments].sort((a, b) => {
      const numA = displayMetaById.get(a.id)?.number || 999;
      const numB = displayMetaById.get(b.id)?.number || 999;
      return numA - numB || a.date.localeCompare(b.date);
    });

    return {
      payments,
      coveredNumbers,
      partialNumbers,
      partialAmountByNumber,
      displayMetaById,
      suggestedNumber,
      installmentValue: 0,
      suggestedAmount: group.pending,
      isPartialInProgress: false,
      formatInstallmentLabel
    };
  };

  const modalPersonLoans = useMemo(() => {
    if (!isModalOpen || modalType !== 'loan' || category !== 'Recebimento' || !personName.trim()) {
      return [];
    }
    return buildPersonLoanGroups(personName, editingId).filter(
      g => g.loan !== null && (!g.isSettled || (!!editingId && g.id === selectedLoanId))
    );
  }, [isModalOpen, modalType, category, personName, transactions, editingId, selectedLoanId]);

  React.useEffect(() => {
    if (!isModalOpen || modalType !== 'loan' || category !== 'Recebimento') return;

    if (modalPersonLoans.length === 0) {
      if (selectedLoanId) setSelectedLoanId('');
      if (!editingId && manualInstallmentNumber) setManualInstallmentNumber('');
      return;
    }

    const currentValid = modalPersonLoans.find(g => g.id === selectedLoanId);
    if (!currentValid) {
      const preferred = modalPersonLoans.find(g => !g.isSettled) || modalPersonLoans[0];
      setSelectedLoanId(preferred.id);
      if (!editingId) {
        const sug = getLoanInstallmentSuggestion(preferred);
        setManualInstallmentNumber(String(sug.suggestedNumber));
      }
    } else if (!editingId && !manualInstallmentNumber) {
      const sug = getLoanInstallmentSuggestion(currentValid);
      setManualInstallmentNumber(String(sug.suggestedNumber));
    }
  }, [isModalOpen, modalType, category, modalPersonLoans, selectedLoanId, editingId]);

  React.useEffect(() => {
    if (!isMultiLoanMode) return;
    if (!isModalOpen || modalType !== 'loan' || category !== 'Recebimento' || modalPersonLoans.length <= 1) {
      setIsMultiLoanMode(false);
      setSelectedLoanIds([]);
      return;
    }
    const entered = parseNum(amount, 0);
    const primaryLoan = (selectedLoanIds[0] && modalPersonLoans.find(g => g.id === selectedLoanIds[0]))
      || modalPersonLoans.find(g => g.id === selectedLoanId)
      || modalPersonLoans[0];
    if (!primaryLoan || entered <= primaryLoan.pending + 0.01) {
      setIsMultiLoanMode(false);
      setSelectedLoanIds([]);
    }
  }, [amount, isMultiLoanMode, isModalOpen, modalType, category, editingId, modalPersonLoans, selectedLoanId, selectedLoanIds]);

  const multiLoanAllocations = useMemo(() => {
    if (!isMultiLoanMode || selectedLoanIds.length === 0) return [];
    let remaining = parseNum(amount, 0);
    const activeLoans = selectedLoanIds
      .map(id => modalPersonLoans.find(g => g.id === id))
      .filter((g): g is LoanGroup => Boolean(g));

    return activeLoans.map((group, idx) => {
      const isLast = idx === activeLoans.length - 1;
      const rawAllocated = remaining <= 0.001
        ? 0
        : isLast
          ? remaining
          : Math.min(remaining, Math.max(0, group.pending));
      const allocated = Math.round(rawAllocated * 100) / 100;
      remaining = Math.max(0, Math.round((remaining - allocated) * 100) / 100);
      const newPending = Math.max(0, Math.round((group.pending - allocated) * 100) / 100);
      return {
        group,
        allocated,
        newPending,
        willSettle: allocated >= group.pending - 0.01
      };
    });
  }, [isMultiLoanMode, selectedLoanIds, modalPersonLoans, amount]);

  const today = new Date();

  const getFinancialStats = (targetDate: Date) => {
    const todayTransactions = transactions.filter(t => isSameDay(parseISO(t.date), targetDate));
    
    const earningsBase = todayTransactions
      .filter(t => t.type === 'earning')
      .reduce((acc, t) => acc + t.amount, 0);
      
    const loansProfitToday = todayTransactions
      .filter(t => t.type === 'loan' && (t.category === 'Lucro Empréstimo' || t.category === 'Recebimento de Juros'))
      .reduce((acc, t) => acc + t.amount, 0);

    const loansInterestToday = todayTransactions
      .filter(t => t.type === 'loan' && t.category === 'Emprestado')
      .reduce((acc, t) => acc + (t.interestAmount || 0), 0);

    const earnings = earningsBase + loansProfitToday + loansInterestToday;
      
    const expenses = todayTransactions
      .filter(t => t.type === 'expense')
      .reduce((acc, t) => acc + t.amount, 0);
      
    const loans = todayTransactions
      .filter(t => t.type === 'loan')
      .reduce((acc, t) => acc + t.amount, 0);

    const coop = todayTransactions
      .filter(t => t.type === 'cooperative')
      .reduce((acc, t) => acc + t.amount, 0);

    const investment = todayTransactions
      .filter(t => t.type === 'investment')
      .reduce((acc, t) => acc + t.amount, 0);

    const loansIn = todayTransactions
      .filter(t => t.type === 'loan' && t.category === 'Recebimento')
      .reduce((acc, t) => acc + t.amount, 0);
    const loansOut = todayTransactions
      .filter(t => t.type === 'loan' && t.category === 'Emprestado')
      .reduce((acc, t) => acc + t.amount, 0);

    const coopIn = todayTransactions
      .filter(t => t.type === 'cooperative' && t.category === 'Entrada')
      .reduce((acc, t) => acc + t.amount, 0);
    const coopOut = todayTransactions
      .filter(t => t.type === 'cooperative' && t.category === 'Saída')
      .reduce((acc, t) => acc + t.amount, 0);

    const investIn = todayTransactions
      .filter(t => t.type === 'investment' && isRedemptionTx(t))
      .reduce((acc, t) => acc + t.amount, 0);
    const investOut = todayTransactions
      .filter(t => t.type === 'investment' && isInvestmentTx(t))
      .reduce((acc, t) => acc + t.amount, 0);

    const tempIn = todayTransactions
      .filter(t => t.type === 'temp_movement' && (t.category === 'Entrada Temporária' || t.category === 'Entrada'))
      .reduce((acc, t) => acc + t.amount, 0);
    const tempOut = todayTransactions
      .filter(t => t.type === 'temp_movement' && (t.category === 'Saída Temporária' || t.category === 'Saída'))
      .reduce((acc, t) => acc + t.amount, 0);

    const allTransactionsBeforeToday = transactions.filter(t => {
      const tDate = parseISO(t.date);
      tDate.setHours(0, 0, 0, 0);
      const todayDate = new Date(targetDate);
      todayDate.setHours(0, 0, 0, 0);
      return tDate < todayDate;
    });

    const calculateBalance = (txs: Transaction[]) => {
      return txs.reduce((acc, t) => {
        if (t.type === 'earning') return acc + t.amount;
        if (t.type === 'expense') return acc - t.amount;
        if (t.type === 'loan') {
          if (t.category === 'Recebimento' || t.category === 'Lucro Empréstimo' || t.category === 'Recebimento de Juros') return acc + t.amount;
          if (t.category === 'Emprestado') return acc - t.amount;
        }
        if (t.type === 'cooperative') {
          if (t.category === 'Entrada') return acc + t.amount;
          if (t.category === 'Saída') return acc - t.amount;
        }
        if (t.type === 'investment') {
          if (isRedemptionTx(t)) return acc + t.amount;
          if (isInvestmentTx(t)) return acc - t.amount;
        }
        if (t.type === 'temp_movement') {
          if (t.category === 'Entrada Temporária' || t.category === 'Entrada') return acc + t.amount;
          if (t.category === 'Saída Temporária' || t.category === 'Saída') return acc - t.amount;
        }
        return acc;
      }, 0);
    };

    const cashBeforeToday = initialBalance + calculateBalance(allTransactionsBeforeToday);
    
    const allLoansBeforeToday = allTransactionsBeforeToday.filter(t => t.type === 'loan');
    const globalEmprestadoBefore = allLoansBeforeToday.filter(t => t.category === 'Emprestado').reduce((acc, t) => acc + t.amount + (t.interestAmount || 0), 0);
    const globalRecebidoBefore = allLoansBeforeToday.filter(t => t.category === 'Recebimento' || t.category === 'Lucro Empréstimo').reduce((acc, t) => acc + t.amount, 0) +
      allTransactionsBeforeToday.filter(t => t.type === 'earning' && t.category === 'Empréstimo').reduce((acc, t) => acc + t.amount, 0);
    const pendenciasEmprestBeforeToday = initialLoanBalance + globalEmprestadoBefore - globalRecebidoBefore;

    const saldoAnterior = cashBeforeToday + pendenciasEmprestBeforeToday;
    const lucroDoDia = earnings - expenses;
    const dinheiroDisponivel = cashBeforeToday + (earningsBase + loansProfitToday) - expenses + loansIn + coopIn + investIn + tempIn - loansOut - coopOut - investOut - tempOut;

    const allTransactionsUntilTarget = transactions.filter(t => {
      const tDate = parseISO(t.date);
      tDate.setHours(0, 0, 0, 0);
      const todayDate = new Date(targetDate);
      todayDate.setHours(0, 0, 0, 0);
      return tDate <= todayDate;
    });

    const allLoansUntilTarget = allTransactionsUntilTarget.filter(t => t.type === 'loan');
    const globalEmprestado = allLoansUntilTarget.filter(t => t.category === 'Emprestado').reduce((acc, t) => acc + t.amount + (t.interestAmount || 0), 0);
    const globalRecebido = allLoansUntilTarget.filter(t => t.category === 'Recebimento' || t.category === 'Lucro Empréstimo').reduce((acc, t) => acc + t.amount, 0) +
      allTransactionsUntilTarget.filter(t => t.type === 'earning' && t.category === 'Empréstimo').reduce((acc, t) => acc + t.amount, 0);
    const pendenciasEmprest = initialLoanBalance + globalEmprestado - globalRecebido;

    const saldoDoDia = dinheiroDisponivel + pendenciasEmprest;
    const balance = earnings - expenses;

    return { 
      earnings, expenses, balance, loans, coop, 
      saldoDoDia, dinheiroDisponivel, pendenciasEmprest, lucroDoDia, saldoAnterior,
      loansIn, loansOut, coopIn, coopOut, investIn, investOut, tempIn, tempOut,
      todayTransactions
    };
  };

  const dashboardStats = useMemo(() => getFinancialStats(new Date()), [transactions, initialBalance, initialLoanBalance]);
  const dailyStats = useMemo(() => getFinancialStats(parseISO(selectedDailyDate)), [transactions, initialBalance, initialLoanBalance, selectedDailyDate]);

  const loanStats = useMemo(() => {
    const loanTransactions = transactions.filter(t => t.type === 'loan');
    const earningLoanRepayments = transactions.filter(t => t.type === 'earning' && t.category === 'Empréstimo');
    
    // Group by person
    const peopleMap: Record<string, { 
      name: string, 
      pending: number, 
      totalLent: number, 
      totalPaid: number,
      installmentsPaid: number,
      lastPaymentDate?: string,
      onTimeCount: number,
      lateCount: number,
      transactions: Transaction[]
    }> = {};
    
    const allLoanRelated = [...loanTransactions, ...earningLoanRepayments].sort((a, b) => parseISO(a.date).getTime() - parseISO(b.date).getTime());

    allLoanRelated.forEach(t => {
      if (!t.personName) return;
      const name = t.personName.trim();
      if (!peopleMap[name]) {
        peopleMap[name] = { 
          name, 
          pending: 0, 
          totalLent: 0, 
          totalPaid: 0, 
          installmentsPaid: 0,
          onTimeCount: 0,
          lateCount: 0,
          transactions: []
        };
      }
      
      peopleMap[name].transactions.push(t);

      if (t.type === 'loan' && t.category === 'Emprestado') {
        const amountWithInterest = t.amount + (t.interestAmount || 0);
        peopleMap[name].pending += amountWithInterest;
        peopleMap[name].totalLent += amountWithInterest;
      } else if (t.type === 'loan' && t.category === 'Recebimento de Juros') {
        // Interest only payment doesn't reduce pending principal+interest
        peopleMap[name].totalPaid += t.amount;
        peopleMap[name].lastPaymentDate = t.date;
      } else {
        // It's a repayment (loan:Recebimento, loan:Lucro Empréstimo, or earning:Empréstimo)
        peopleMap[name].pending -= t.amount;
        peopleMap[name].totalPaid += t.amount;
        peopleMap[name].installmentsPaid += 1;
        peopleMap[name].lastPaymentDate = t.date;

        // Check if on time
        // Prefer the linked loan when available; otherwise fall back to the most recent loan before this payment
        const linkedLoan = t.loanId
          ? loanTransactions.find(lt => lt.id === t.loanId && lt.dueDate)
          : undefined;
        const relevantLoan = linkedLoan || [...loanTransactions]
          .filter(lt => lt.personName === t.personName && lt.category === 'Emprestado' && lt.dueDate && parseISO(lt.date) <= parseISO(t.date))
          .sort((a, b) => parseISO(b.date).getTime() - parseISO(a.date).getTime())[0];

        if (relevantLoan && relevantLoan.dueDate) {
          if (parseISO(t.date) <= parseISO(relevantLoan.dueDate)) {
            peopleMap[name].onTimeCount += 1;
          } else {
            peopleMap[name].lateCount += 1;
          }
        }
      }
    });
    
    const people = Object.values(peopleMap).sort((a, b) => b.pending - a.pending);
    const totalPendenteCalculated = people.reduce((acc, p) => acc + p.pending, 0);
    const totalPendente = initialLoanBalance + totalPendenteCalculated;

    const totalEmprestado = loanTransactions.filter(t => t.category === 'Emprestado').reduce((acc, t) => acc + t.amount, 0);
    const totalRecebido = loanTransactions.filter(t => t.category === 'Recebimento' || t.category === 'Lucro Empréstimo' || t.category === 'Recebimento de Juros').reduce((acc, t) => acc + t.amount, 0) +
      earningLoanRepayments.reduce((acc, t) => acc + t.amount, 0);
    const totalLucro = loanTransactions.reduce((acc, t) => {
      if (t.category === 'Lucro Empréstimo' || t.category === 'Recebimento de Juros') return acc + t.amount;
      if (t.category === 'Emprestado') return acc + (t.interestAmount || 0);
      return acc;
    }, 0) + earningLoanRepayments.reduce((acc, t) => acc + t.amount, 0);
    const balance = totalRecebido - (totalEmprestado + (loanTransactions.filter(t => t.category === 'Emprestado').reduce((acc, t) => acc + (t.interestAmount || 0), 0)));
    
    return { 
      totalEmprestado, 
      totalRecebido, 
      totalLucro, 
      balance, 
      transactions: loanTransactions,
      people,
      totalPendente
    };
  }, [transactions, initialLoanBalance]);

  const filteredTransactions = useMemo(() => {
    const searchTerm = filterSearch.trim().toLowerCase();

    return transactions
      .filter(t => {
        const matchSearch = !searchTerm ||
          (t.description && t.description.toLowerCase().includes(searchTerm)) ||
          (t.category && t.category.toLowerCase().includes(searchTerm)) ||
          (t.subCategory && t.subCategory.toLowerCase().includes(searchTerm)) ||
          (t.personName && t.personName.toLowerCase().includes(searchTerm));

        const matchType = filterType === 'all' || t.type === filterType;
        const matchCategory = filterCategory === 'all' || t.category === filterCategory;
        const matchDate = !filterDate || t.date === filterDate;

        return matchSearch && matchType && matchCategory && matchDate;
      })
      // Ordenado por data (mais recentes primeiro)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, filterSearch, filterType, filterCategory, filterDate]);

  const filteredTransactionsSummary = useMemo(() => {
    return filteredTransactions.reduce(
      (acc, t) => {
        const isIncome =
          t.type === 'earning' ||
          (t.type === 'loan' &&
            (t.category === 'Recebimento' ||
              t.category === 'Lucro Empréstimo' ||
              t.category === 'Recebimento de Juros')) ||
          (t.type === 'cooperative' && t.category === 'Entrada') ||
          (t.type === 'temp_movement' &&
            (t.category === 'Entrada Temporária' || t.category === 'Entrada')) ||
          (t.type === 'investment' &&
            (t.category === 'ResgateInvest' || t.category === 'Resgate'));

        if (isIncome) {
          acc.income += t.amount;
          acc.net += t.amount;
        } else {
          acc.expense += t.amount;
          acc.net -= t.amount;
        }

        return acc;
      },
      { income: 0, expense: 0, net: 0 }
    );
  }, [filteredTransactions]);

  // Volta para a página 1 sempre que um filtro muda, para não ficar
  // numa página vazia depois de filtrar.
  React.useEffect(() => {
    setHistoryPage(1);
  }, [filterSearch, filterType, filterCategory, filterDate]);

  // Rola para o topo sempre que a tela principal muda, para que a posição
  // de rolagem de uma tela (ex: Controle Empréstimo) não "vaze" para a
  // próxima (ex: Saldo Diário) — cada tela sempre abre do início.
  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeView]);

  const historyTotalPages = Math.max(1, Math.ceil(filteredTransactions.length / HISTORY_PAGE_SIZE));

  const paginatedTransactions = useMemo(() => {
    const start = (historyPage - 1) * HISTORY_PAGE_SIZE;
    return filteredTransactions.slice(start, start + HISTORY_PAGE_SIZE);
  }, [filteredTransactions, historyPage]);

  const calculateFinance = () => {
    const p = parseFloat(calcPrincipal);
    const n = parseFloat(calcMonths);
    const r = parseFloat(calcRate) / 100; // monthly rate
    const pmt = parseFloat(calcInstallment);

    let resP = p;
    let resN = n;
    let resR = r;
    let resPMT = pmt;

    const inputs = [
      { name: 'p', val: p },
      { name: 'n', val: n },
      { name: 'r', val: r },
      { name: 'pmt', val: pmt }
    ].filter(i => !isNaN(i.val) && i.val > 0);

    if (inputs.length < 3) return;

    if (isNaN(pmt)) {
      // Calculate PMT
      if (r === 0) resPMT = p / n;
      else resPMT = p * (r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
      setCalcInstallment(resPMT.toFixed(2));
    } else if (isNaN(p)) {
      // Calculate P
      if (r === 0) resP = pmt * n;
      else resP = pmt * (Math.pow(1 + r, n) - 1) / (r * Math.pow(1 + r, n));
      setCalcPrincipal(resP.toFixed(2));
    } else if (isNaN(n)) {
      // Calculate n
      if (r === 0) resN = p / pmt;
      else resN = Math.log(pmt / (pmt - p * r)) / Math.log(1 + r);
      setCalcMonths(Math.round(resN).toString());
    } else if (isNaN(r)) {
      // Calculate r (Iterative)
      if (Math.abs(p / n - pmt) < 0.01) {
        resR = 0;
      } else {
        let low = 0;
        let high = 1;
        for (let i = 0; i < 100; i++) {
          let mid = (low + high) / 2;
          let testPMT = p * (mid * Math.pow(1 + mid, n)) / (Math.pow(1 + mid, n) - 1);
          if (testPMT > pmt) high = mid;
          else low = mid;
        }
        resR = low;
      }
      setCalcRate((resR * 100).toFixed(2));
    }

    setCalcResult({
      principal: resP,
      months: resN,
      installment: resPMT,
      rate: resR * 100,
      totalPaid: resPMT * resN,
      totalInterest: (resPMT * resN) - resP
    });
  };

  const getRemainingMonthsInYear = (dateStr: string) => {
    if (!dateStr) return 12;
    try {
      const d = parseISO(dateStr);
      if (isNaN(d.getTime())) return 12;
      return 12 - d.getMonth();
    } catch {
      return 12;
    }
  };

  const handleAddDebt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !description || !date) return;

    const cleanTitle = description.replace(/\s*\(\d+\/\d+\)$/, '').trim();

    if (editingDebtId) {
      setDebts(prev => {
        const currentDebt = prev.find(d => d.id === editingDebtId);
        const monthsCount = parseInt(debtRecurrence) || 1;

        // If it belongs to a recurring group, update description and amount across all debts in that group!
        if (currentDebt?.recurringGroupId) {
          return prev.map(d => {
            if (d.recurringGroupId === currentDebt.recurringGroupId) {
              return {
                ...d,
                description: cleanTitle,
                amount: parseFloat(amount)
              };
            }
            return d;
          });
        }

        const baseDate = parseISO(date);
        const updatedDebts = prev.map(d => d.id === editingDebtId ? {
          ...d,
          description: cleanTitle,
          amount: parseFloat(amount),
          dueDate: date,
          recurrenceMonths: monthsCount,
          month: format(baseDate, 'yyyy-MM')
        } : d);

        if (monthsCount > 1) {
          const recurringGroupId = `rec-${Date.now()}`;
          const additionalDebts: Debt[] = [];
          for (let i = 1; i < monthsCount; i++) {
            const d = addMonths(baseDate, i);
            
            const debt: Debt = {
              id: crypto.randomUUID(),
              description: cleanTitle,
              amount: parseFloat(amount),
              dueDate: format(d, 'yyyy-MM-dd'),
              recurrenceMonths: monthsCount,
              isPaid: false,
              month: format(d, 'yyyy-MM'),
              recurringGroupId,
              installmentIndex: i + 1,
              totalInstallments: monthsCount
            };
            additionalDebts.push(debt);
          }
          return [...additionalDebts, ...updatedDebts];
        }
        return updatedDebts;
      });
    } else {
      const baseDate = parseISO(date);
      const monthsCount = parseInt(debtRecurrence) || 1;
      const recurringGroupId = monthsCount > 1 ? `rec-${Date.now()}` : undefined;
      const newDebts: Debt[] = [];

      for (let i = 0; i < monthsCount; i++) {
        const d = addMonths(baseDate, i);
        
        const debt: Debt = {
          id: crypto.randomUUID(),
          description: cleanTitle,
          amount: parseFloat(amount),
          dueDate: format(d, 'yyyy-MM-dd'),
          recurrenceMonths: monthsCount,
          isPaid: false,
          month: format(d, 'yyyy-MM'),
          recurringGroupId,
          installmentIndex: i + 1,
          totalInstallments: monthsCount
        };
        newDebts.push(debt);
      }

      setDebts(prev => [...newDebts, ...prev]);
    }

    setIsDebtModalOpen(false);
    setEditingDebtId(null);
    setAmount('');
    setDescription('');
    setDate(format(new Date(), 'yyyy-MM-dd'));
    setDebtRecurrence('1');
  };

  const deleteDebt = (id: string) => {
    const targetDebt = debts.find(d => d.id === id);
    if (!targetDebt) {
      setDebts(prev => prev.filter(d => d.id !== id));
      setDeletedDebtIds(prev => [...prev, id]);
      return;
    }

    let matchingIds: string[] = [targetDebt.id];

    if (targetDebt.recurringGroupId) {
      const groupDebts = debts.filter(d => 
        d.recurringGroupId === targetDebt.recurringGroupId && 
        (d.installmentIndex || 1) >= (targetDebt.installmentIndex || 1)
      );
      if (groupDebts.length > 0) {
        matchingIds = groupDebts.map(d => d.id);
      }
    } else {
      const match = targetDebt.description.match(/^(.*?)\s*\((\d+)\/(\d+)\)$/);
      const baseTitle = match ? match[1].trim() : targetDebt.description.trim();

      const matchingSeries = debts.filter(d => {
        const cleanDesc = d.description.replace(/\s*\(\d+\/\d+\)$/, '').trim();
        return cleanDesc === baseTitle && d.dueDate >= targetDebt.dueDate;
      });

      if (matchingSeries.length > 1) {
        matchingIds = matchingSeries.map(d => d.id);
      }
    }

    if (matchingIds.length > 1) {
      setConfirmModalState({
        isOpen: true,
        title: 'Excluir Dívida Recorrente',
        message: `Esta dívida possui recorrência. Deseja excluir "${targetDebt.description}" e todas as parcelas/recorrências dos meses subsequentes (${matchingIds.length} ao total)?`,
        confirmText: 'Excluir Esta e Subsequentes',
        variant: 'danger',
        onConfirm: () => {
          const idsSet = new Set(matchingIds);
          setDebts(prev => prev.filter(d => !idsSet.has(d.id)));
          setDeletedDebtIds(prev => [...prev, ...matchingIds]);
          setConfirmModalState(null);
        }
      });
    } else {
      setConfirmModalState({
        isOpen: true,
        title: 'Excluir Dívida',
        message: `Tem certeza que deseja excluir a dívida "${targetDebt.description}"?`,
        confirmText: 'Sim, Excluir',
        variant: 'danger',
        onConfirm: () => {
          setDebts(prev => prev.filter(d => d.id !== id));
          setDeletedDebtIds(prev => [...prev, id]);
          setConfirmModalState(null);
        }
      });
    }
  };

  const startEditDebt = (d: Debt) => {
    setEditingDebtId(d.id);
    const cleanTitle = d.description.replace(/\s*\(\d+\/\d+\)$/, '').trim();
    setDescription(cleanTitle);
    setAmount(d.amount.toString());
    setDate(d.dueDate);
    setDebtRecurrence(d.recurrenceMonths?.toString() || '1');
    setIsDebtModalOpen(true);
  };

  const deleteTransaction = (id: string) => {
    setTransactions(prev => prev.filter(t => t.id !== id));
    setCardInvoicePayments(prev => prev.filter(p => p.transactionId !== id));
  };

  const confirmDeleteTransaction = (t: Transaction) => {
    setConfirmModalState({
      isOpen: true,
      title: 'Excluir Transação',
      message: `Tem certeza que deseja excluir "${t.description}"?`,
      confirmText: 'Sim, Excluir',
      variant: 'danger',
      onConfirm: () => {
        deleteTransaction(t.id);
        setConfirmModalState(null);
      }
    });
  };

  const toggleTransactionReturned = (id: string) => {
    setTransactions(prev => prev.map(t => t.id === id ? { ...t, isReturned: !t.isReturned } : t));
  };

  const startEditTransaction = (t: Transaction) => {
    setEditingId(t.id);
    setModalType(t.type);
    if (t.type === 'investment') {
      const isInvest = isInvestmentTx(t);
      setCategory(isInvest ? 'Investimento' : 'Resgate');
      setSubCategory(t.subCategory || getInvestmentAsset(t));
      let userNote = t.description || '';
      if (userNote.includes(' - ')) {
        userNote = userNote.split(' - ').slice(1).join(' - ');
      } else if (userNote.includes(':')) {
        userNote = '';
      }
      setDescription(userNote);
    } else {
      setDescription(t.description);
      setCategory(t.category || '');
      setSubCategory(t.subCategory || '');
    }
    setAmount(t.amount.toString());
    setDate(t.date);
    setPersonName(t.personName || '');
    setInterestAmount(t.interestAmount?.toString() || '');
    setTotalToReceive(t.totalToReceive?.toString() || '');
    setIsInstallment(t.isInstallment || false);
    setInstallmentsCount(t.installmentsCount?.toString() || '');
    setInstallmentMode(t.installmentMode || 'numbered');
    setSelectedLoanId(t.loanId || '');
    setManualInstallmentNumber(t.installmentNumber ? t.installmentNumber.toString() : '');
    setIsMultiLoanMode(false);
    setSelectedLoanIds([]);
    setDueDate(t.dueDate || '');
    setIsModalOpen(true);
  };

  // Insere uma transação na lista já ordenada por data (mais recente
  // primeiro), em vez de sempre no início. Assim, uma transação com
  // data retroativa aparece junto das outras da mesma data, e não no
  // topo do histórico por ter sido a última a ser criada.
  const insertTransactionSorted = (list: Transaction[], tx: Transaction): Transaction[] => {
    const result = [...list];
    const index = result.findIndex(t => t.date.localeCompare(tx.date) <= 0);
    if (index === -1) {
      result.push(tx);
    } else {
      result.splice(index, 0, tx);
    }
    return result;
  };

  const handleAddTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalType || !amount) return;
    if (modalType === 'loan' && category === 'Recebimento' && isMultiLoanMode && selectedLoanIds.length === 0) {
      return;
    }

    const isInvestment = modalType === 'investment';
    const isInvestOp = isInvestment && (category === 'Investimento' || !category);

    let formattedDescription = description;
    if (isInvestment) {
      const opLabel = isInvestOp ? 'Investimento' : 'Resgate';
      const assetLabel = subCategory || 'Outros';
      let userNote = description;
      if (userNote.includes(' - ')) {
        userNote = userNote.split(' - ').slice(1).join(' - ');
      } else if (userNote.includes(':')) {
        userNote = '';
      }
      formattedDescription = userNote ? `${opLabel}: ${assetLabel} - ${userNote}` : `${opLabel}: ${assetLabel}`;
    }

    const transactionData: Partial<Transaction> = {
      description: formattedDescription.trim(),
      amount: parseFloat(amount),
      date,
      category: isInvestment ? (isInvestOp ? 'Investimento' : 'ResgateInvest') : category || undefined,
      subCategory: isInvestment ? (subCategory || 'Outros') : subCategory || undefined,
      personName: (modalType === 'loan' || (modalType === 'earning' && category === 'Empréstimo')) ? personName : undefined,
      interestAmount: modalType === 'loan' ? parseNum(interestAmount, 0) : undefined,
      totalToReceive: modalType === 'loan' ? parseNum(totalToReceive, 0) : undefined,
      isInstallment: modalType === 'loan' && category === 'Emprestado' ? isInstallment : undefined,
      installmentsCount: modalType === 'loan' && category === 'Emprestado' && isInstallment ? parseInt(installmentsCount) || 0 : undefined,
      installmentMode: modalType === 'loan' && category === 'Emprestado' && isInstallment ? installmentMode : undefined,
      loanId: modalType === 'loan' && category === 'Recebimento' ? (selectedLoanId || undefined) : undefined,
      dueDate: modalType === 'loan' && category === 'Emprestado' ? dueDate : undefined,
      referenceMonth: (modalType === 'cooperative' || modalType === 'temp_movement') ? referenceMonth : undefined,
    };

    if ((modalType === 'temp_movement' || modalType === 'cooperative') && category === 'Ajuste de Caixa') {
      transactionData.category = adjustmentDirection === 'Saída' ? 'Saída Temporária' : 'Entrada Temporária';
    }

    const activeTxId = editingId || crypto.randomUUID();

    const computeRepaymentInstallmentMeta = (
      paymentAmount: number,
      excludeId?: string | null,
      overrideLoanId?: string,
      useManualNumber: boolean = true
    ) => {
      const personGroups = buildPersonLoanGroups(personName, excludeId).filter(g => g.loan !== null);
      const effectiveLoanId = overrideLoanId || selectedLoanId;
      const targetGroup = (effectiveLoanId ? personGroups.find(g => g.id === effectiveLoanId) : undefined)
        || personGroups.find(g => !g.isSettled)
        || personGroups[0];

      const targetLoan = targetGroup?.loan || null;
      const targetPayments = targetGroup
        ? targetGroup.items.filter(t => t.type === 'loan' && t.category === 'Recebimento')
        : [];
      const suggestion = targetGroup ? getLoanInstallmentSuggestion(targetGroup) : null;
      const parsedManual = useManualNumber ? parseInt(manualInstallmentNumber, 10) : NaN;
      const chosenNum = Number.isFinite(parsedManual) && parsedManual >= 1
        ? parsedManual
        : (suggestion?.suggestedNumber || (targetPayments.length + 1));

      const installmentValue = targetLoan?.installmentsCount
        ? (targetLoan.totalToReceive || (targetLoan.amount + (targetLoan.interestAmount || 0))) / targetLoan.installmentsCount
        : 0;

      if (installmentValue > 0) {
        const partialPaidOnChosen = !suggestion?.coveredNumbers.has(chosenNum)
          ? (suggestion?.partialAmountByNumber.get(chosenNum) || 0)
          : 0;
        const effectiveAmount = partialPaidOnChosen + paymentAmount;
        const covered = Math.floor((effectiveAmount + 0.001) / installmentValue);

        if (covered <= 0) {
          return {
            loanId: targetLoan?.id,
            installmentNumber: chosenNum,
            installmentsCovered: 0
          };
        }
        if (covered === 1) {
          return {
            loanId: targetLoan?.id,
            installmentNumber: chosenNum,
            installmentsCovered: 1
          };
        }
        return {
          loanId: targetLoan?.id,
          installmentNumber: chosenNum + covered - 1,
          installmentsCovered: covered
        };
      }

      return {
        loanId: targetLoan?.id,
        installmentNumber: chosenNum,
        installmentsCovered: 1
      };
    };

    if (editingId && modalType === 'loan' && category === 'Recebimento' && personName && isMultiLoanMode && multiLoanAllocations.length > 0) {
      // Editando um recebimento e dividindo entre vários empréstimos:
      // a transação original é reaproveitada para a primeira alocação
      // (mantém o id e a posição no histórico) e as demais viram
      // novas transações.
      const allocationsToSave = multiLoanAllocations.filter(a => a.allocated > 0.001);
      if (allocationsToSave.length > 0) {
        const [firstAlloc, ...restAllocs] = allocationsToSave;
        setTransactions(prev => {
          let next = prev.map(t => {
            if (t.id !== editingId) return t;
            const meta = computeRepaymentInstallmentMeta(
              firstAlloc.allocated,
              editingId,
              firstAlloc.group.id,
              allocationsToSave.length === 1
            );
            return {
              ...t,
              ...transactionData,
              amount: firstAlloc.allocated,
              loanId: meta.loanId,
              installmentNumber: meta.installmentNumber,
              installmentsCovered: meta.installmentsCovered,
            };
          });
          restAllocs.forEach((alloc) => {
            const meta = computeRepaymentInstallmentMeta(
              alloc.allocated,
              editingId,
              alloc.group.id,
              false
            );
            const splitTx: Transaction = {
              id: crypto.randomUUID(),
              type: modalType,
              ...transactionData,
              amount: alloc.allocated,
              loanId: meta.loanId,
              installmentNumber: meta.installmentNumber,
              installmentsCovered: meta.installmentsCovered,
            } as Transaction;
            next = insertTransactionSorted(next, splitTx);
          });
          return next;
        });
      }
    } else if (editingId) {
      let updatedData = { ...transactionData };
      if (modalType === 'loan' && category === 'Recebimento' && personName) {
        const meta = computeRepaymentInstallmentMeta(parseNum(amount, 0), editingId);
        updatedData = { ...updatedData, ...meta };
      }
      setTransactions(prev => prev.map(t => t.id === editingId ? { ...t, ...updatedData } : t));
    } else if (modalType === 'loan' && category === 'Recebimento' && personName && isMultiLoanMode && multiLoanAllocations.length > 0) {
      const allocationsToSave = multiLoanAllocations.filter(a => a.allocated > 0.001);
      if (allocationsToSave.length > 0) {
        setTransactions(prev => {
          let next = prev;
          allocationsToSave.forEach((alloc) => {
            const meta = computeRepaymentInstallmentMeta(
              alloc.allocated,
              null,
              alloc.group.id,
              allocationsToSave.length === 1
            );
            const splitTx: Transaction = {
              id: crypto.randomUUID(),
              type: modalType,
              ...transactionData,
              amount: alloc.allocated,
              loanId: meta.loanId,
              installmentNumber: meta.installmentNumber,
              installmentsCovered: meta.installmentsCovered,
            } as Transaction;
            next = insertTransactionSorted(next, splitTx);
          });
          return next;
        });
      }
    } else {
      const newTransaction: Transaction = {
        id: activeTxId,
        type: modalType,
        ...transactionData
      } as Transaction;

      if (modalType === 'loan' && category === 'Recebimento' && personName) {
        const meta = computeRepaymentInstallmentMeta(newTransaction.amount);
        newTransaction.loanId = meta.loanId;
        newTransaction.installmentNumber = meta.installmentNumber;
        newTransaction.installmentsCovered = meta.installmentsCovered;
      }

      setTransactions(prev => insertTransactionSorted(prev, newTransaction));
    }

    if (selectedTempTxId) {
      setTransactions(prev => prev.map(t => t.id === selectedTempTxId ? { ...t, isReturned: true } : t));
      setSelectedTempTxId(null);
    }

    if (selectedDebtId) {
      const targetDebt = allDebts.find(d => d.id === selectedDebtId);
      if (targetDebt) {
        if (targetDebt.isCardInvoice && targetDebt.cardId && targetDebt.month) {
          const payId = `pay-${Date.now()}`;
          const paidAmountNum = parseNum(amount, targetDebt.amount);
          const newPayment: CardInvoicePayment = {
            id: payId,
            cardId: targetDebt.cardId,
            month: targetDebt.month,
            paidAmount: paidAmountNum,
            paidDate: date,
            transactionId: activeTxId
          };
          setCardInvoicePayments(prev => [...prev.filter(p => !(p.cardId === targetDebt.cardId && p.month === targetDebt.month)), newPayment]);

          // Also give baixa to any manual debt created for this card/month if any exists
          setDebts(prev => prev.map(d => {
            if (d.month === targetDebt.month && (d.cardId === targetDebt.cardId || d.description.toLowerCase().includes(targetDebt.description.toLowerCase()))) {
              return { ...d, isPaid: true, paidDate: date, amount: paidAmountNum };
            }
            return d;
          }));
        } else {
          setDebts(prev => prev.map(d => d.id === selectedDebtId ? { ...d, isPaid: true, paidDate: date } : d));
        }
      }
      setSelectedDebtId(null);
    }

    closeModal();
  };

  const openModal = (type: TransactionType) => {
    setModalType(type);
    if (type === 'loan') {
      setCategory('Emprestado');
    } else if (type === 'temp_movement') {
      setCategory('Entrada Temporária');
    } else if (type === 'investment') {
      setCategory('Investimento');
      setSubCategory('Caixinha');
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
    setModalType(null);
    setDescription('');
    setAmount('');
    setCategory('');
    setSubCategory('');
    setPersonName('');
    setInterestAmount('');
    setTotalToReceive('');
    setIsInstallment(false);
    setInstallmentMode('numbered');
    setInstallmentsCount('');
    setDueDate('');
    setSelectedTempTxId(null);
    setSelectedLoanId('');
    setManualInstallmentNumber('');
    setIsMultiLoanMode(false);
    setSelectedLoanIds([]);
    setAdjustmentDirection('Entrada');
    setReferenceMonth(format(new Date(), 'yyyy-MM'));
    setDate(format(new Date(), 'yyyy-MM-dd'));
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const getIconForType = (type: TransactionType) => {
    switch (type) {
      case 'earning': return <ArrowUpRight className="text-emerald-500" />;
      case 'expense': return <ArrowDownLeft className="text-rose-500" />;
      case 'loan': return <HandCoins className="text-amber-500" />;
      case 'cooperative': return <Users className="text-indigo-500" />;
      case 'investment': return <ArrowUpRight className="text-blue-500" />;
      case 'temp_movement': return <Clock className="text-purple-500" />;
    }
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#F8F9FA] text-slate-900 font-sans pb-12">
      {/* Sidebar Overlay */}
      <AnimatePresence>
        {isSidebarOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSidebarOpen(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 left-0 bottom-0 w-72 bg-white shadow-2xl z-50 p-6 flex flex-col"
            >
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
                    <Wallet className="text-white w-5 h-5" />
                  </div>
                  <h1 className="font-bold text-lg tracking-tight">Menu</h1>
                </div>
                <button onClick={() => setIsSidebarOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>

              <nav className="space-y-2 flex-1">
                <button 
                  onClick={() => { setActiveView('dashboard'); setIsSidebarOpen(false); setSelectedPerson(null); }}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium",
                    activeView === 'dashboard' ? "bg-indigo-50 text-indigo-600" : "text-slate-600 hover:bg-slate-50"
                  )}
                >
                  <Wallet className="w-5 h-5" />
                  Início
                </button>
                <button 
                  onClick={() => { setActiveView('history'); setIsSidebarOpen(false); setSelectedPerson(null); }}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium",
                    activeView === 'history' ? "bg-indigo-50 text-indigo-600" : "text-slate-600 hover:bg-slate-50"
                  )}
                >
                  <History className="w-5 h-5" />
                  Histórico
                </button>
                <button 
                  onClick={() => { setActiveView('dailyBalance'); setIsSidebarOpen(false); setSelectedPerson(null); }}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium",
                    activeView === 'dailyBalance' ? "bg-indigo-50 text-indigo-600" : "text-slate-600 hover:bg-slate-50"
                  )}
                >
                  <DollarSign className="w-5 h-5" />
                  Saldo Diário
                </button>
                <button 
                  onClick={() => { setActiveView('reports'); setIsSidebarOpen(false); setReportType(null); setReportYear(null); setReportMonth(null); setSelectedPerson(null); }}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium",
                    activeView === 'reports' ? "bg-indigo-50 text-indigo-600" : "text-slate-600 hover:bg-slate-50"
                  )}
                >
                  <FileText className="w-5 h-5" />
                  Relatórios
                </button>
                <button 
                  onClick={() => { setActiveView('loanControl'); setIsSidebarOpen(false); setSelectedPerson(null); }}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium",
                    activeView === 'loanControl' ? "bg-indigo-50 text-indigo-600" : "text-slate-600 hover:bg-slate-50"
                  )}
                >
                  <HandCoins className="w-5 h-5" />
                  Controle Empréstimo
                </button>
                <button 
                  onClick={() => { setActiveView('debts'); setIsSidebarOpen(false); setSelectedPerson(null); }}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium",
                    activeView === 'debts' ? "bg-indigo-50 text-indigo-600" : "text-slate-600 hover:bg-slate-50"
                  )}
                >
                  <AlertCircle className="w-5 h-5" />
                  Dívidas
                </button>
                <button
                  onClick={() => { setActiveView('coop'); setIsSidebarOpen(false); setSelectedPerson(null); }}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium whitespace-nowrap",
                    activeView === 'coop' ? "bg-indigo-50 text-indigo-600" : "text-slate-600 hover:bg-slate-50"
                  )}
                >
                  <Clock className="w-5 h-5 shrink-0" />
                  Movimentação Temporária
                </button>
                <button 
                  onClick={() => { setActiveView('investments'); setIsSidebarOpen(false); setSelectedPerson(null); }}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium",
                    activeView === 'investments' ? "bg-indigo-50 text-indigo-600" : "text-slate-600 hover:bg-slate-50"
                  )}
                >
                  <TrendingUp className="w-5 h-5" />
                  Investimentos
                </button>
                <button 
                  onClick={() => { setActiveView('cards'); setIsSidebarOpen(false); setSelectedPerson(null); }}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium",
                    activeView === 'cards' ? "bg-indigo-50 text-indigo-600" : "text-slate-600 hover:bg-slate-50"
                  )}
                >
                  <CreditCardIcon className="w-5 h-5" />
                  Cartões & Faturas
                </button>
                <button 
                  onClick={() => { setActiveView('calculator'); setIsSidebarOpen(false); setSelectedPerson(null); }}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium",
                    activeView === 'calculator' ? "bg-indigo-50 text-indigo-600" : "text-slate-600 hover:bg-slate-50"
                  )}
                >
                  <Calculator className="w-5 h-5" />
                  Calculadora Financeira
                </button>

                <div className="mt-4 pt-4 border-t border-slate-100">
                  <p className="px-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Dados e Armazenamento</p>
                  <button 
                    onClick={() => { setIsSidebarOpen(false); setIsBackupModalOpen(true); setBackupMessage(null); setPendingBackupData(null); }}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium text-indigo-600 hover:bg-indigo-50"
                  >
                    <HardDrive className="w-5 h-5" />
                    Backup e Restauração
                  </button>
                </div>
              </nav>

              <div className="pt-6 border-t border-slate-100 text-center">
                <p className="text-xs text-slate-400">FinançasPro v1.0</p>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <Menu className="w-6 h-6 text-slate-600" />
            </button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
                <Wallet className="text-white w-5 h-5" />
              </div>
              <h1 className="font-bold text-lg tracking-tight">FinançasPro</h1>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            {/* Debt Notifications Bell */}
            <div className="relative">
              <button
                onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                className="relative p-2 bg-slate-100 hover:bg-slate-200 active:scale-95 rounded-xl transition-all text-slate-600"
                title="Notificações de Dívidas"
              >
                <Bell className="w-5 h-5" />
                {debtNotifications.totalAlerts > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse shadow-md">
                    {debtNotifications.totalAlerts}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {isNotificationsOpen && (
                  <>
                    <div 
                      className="fixed inset-0 z-20" 
                      onClick={() => setIsNotificationsOpen(false)} 
                    />
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-100 p-4 z-30 space-y-3"
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                        <div className="flex items-center gap-2">
                          <BellRing className="w-4 h-4 text-indigo-600" />
                          <h3 className="font-bold text-sm text-slate-800">Notificações de Contas</h3>
                        </div>
                        <button 
                          onClick={() => setIsNotificationsOpen(false)}
                          className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      {debtNotifications.totalAlerts === 0 ? (
                        <div className="py-6 text-center text-slate-500 text-sm flex flex-col items-center gap-2">
                          <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                          <p>Nenhuma conta atrasada ou vencendo nos próximos 7 dias!</p>
                        </div>
                      ) : (
                        <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                          {debtNotifications.overdue.map(debt => (
                            <div key={debt.id} className="p-3 bg-rose-50 border border-rose-100 rounded-xl flex items-center justify-between text-xs">
                              <div>
                                <span className="font-bold text-rose-800 block">{debt.description}</span>
                                <span className="text-rose-600 font-semibold">{formatCurrency(debt.amount)} • Venceu em {format(parseISO(debt.dueDate), 'dd/MM/yyyy')}</span>
                              </div>
                              <button
                                onClick={() => {
                                  setSelectedDebtId(debt.id);
                                  setActiveView('debts');
                                  setIsNotificationsOpen(false);
                                }}
                                className="px-2.5 py-1 bg-rose-600 text-white font-semibold rounded-lg hover:bg-rose-700 transition-colors"
                              >
                                Ver
                              </button>
                            </div>
                          ))}

                          {debtNotifications.dueToday.map(debt => (
                            <div key={debt.id} className="p-3 bg-amber-50 border border-amber-100 rounded-xl flex items-center justify-between text-xs">
                              <div>
                                <span className="font-bold text-amber-800 block">{debt.description}</span>
                                <span className="text-amber-600 font-semibold">{formatCurrency(debt.amount)} • Vence HOJE</span>
                              </div>
                              <button
                                onClick={() => {
                                  setSelectedDebtId(debt.id);
                                  setActiveView('debts');
                                  setIsNotificationsOpen(false);
                                }}
                                className="px-2.5 py-1 bg-amber-600 text-white font-semibold rounded-lg hover:bg-amber-700 transition-colors"
                              >
                                Ver
                              </button>
                            </div>
                          ))}

                          {debtNotifications.dueSoon.map(debt => (
                            <div key={debt.id} className="p-3 bg-blue-50 border border-blue-100 rounded-xl flex items-center justify-between text-xs">
                              <div>
                                <span className="font-bold text-blue-800 block">{debt.description}</span>
                                <span className="text-blue-600 font-semibold">{formatCurrency(debt.amount)} • Vence em {format(parseISO(debt.dueDate), 'dd/MM/yyyy')}</span>
                              </div>
                              <button
                                onClick={() => {
                                  setSelectedDebtId(debt.id);
                                  setActiveView('debts');
                                  setIsNotificationsOpen(false);
                                }}
                                className="px-2.5 py-1 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors"
                              >
                                Ver
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="pt-2 border-t border-slate-100 text-center">
                        <button
                          onClick={() => {
                            setActiveView('debts');
                            setIsNotificationsOpen(false);
                          }}
                          className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center justify-center gap-1 w-full py-1"
                        >
                          <span>Gerenciar Todas as Dívidas</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            <button
              onClick={() => { setIsBackupModalOpen(true); setBackupMessage(null); setPendingBackupData(null); }}
              className="flex items-center gap-2 px-3.5 py-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 active:scale-95 rounded-xl text-xs font-bold transition-all border border-indigo-100 shadow-sm"
              title="Fazer Backup ou Restaurar Dados"
            >
              <HardDrive className="w-4 h-4 text-indigo-600" />
              <span>Backup</span>
            </button>
            <div className="text-sm font-medium text-slate-500 hidden sm:block">
              {format(today, "EEEE, d 'de' MMMM", { locale: ptBR })}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-8">
        {activeView === 'dashboard' ? (
          <>
            {/* Summary Cards */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between"
              >
                <div className="flex justify-between items-start mb-4">
                  <span className="text-sm font-medium text-slate-500 uppercase tracking-wider">Saldo do Dia</span>
                  <Wallet className={cn("w-5 h-5", dashboardStats.balance >= 0 ? "text-emerald-500" : "text-rose-500")} />
                </div>
                <div className={cn("text-2xl font-bold", dashboardStats.balance >= 0 ? "text-emerald-600" : "text-rose-600")}>
                  {formatCurrency(dashboardStats.balance)}
                </div>
              </motion.div>

              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between"
              >
                <div className="flex justify-between items-start mb-4">
                  <span className="text-sm font-medium text-slate-500 uppercase tracking-wider">Ganhos do Dia</span>
                  <TrendingUp className="text-blue-500 w-5 h-5" />
                </div>
                <div className="text-2xl font-bold text-blue-600">
                  {formatCurrency(dashboardStats.earnings)}
                </div>
              </motion.div>

              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between"
              >
                <div className="flex justify-between items-start mb-4">
                  <span className="text-sm font-medium text-slate-500 uppercase tracking-wider">Despesas do Dia</span>
                  <TrendingDown className="text-blue-500 w-5 h-5" />
                </div>
                <div className="text-2xl font-bold text-blue-600">
                  {formatCurrency(dashboardStats.expenses)}
                </div>
              </motion.div>
            </section>

            {/* Action Buttons */}
            <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <button 
                onClick={() => openModal('earning')}
                className="flex flex-col items-center justify-center gap-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 p-6 rounded-2xl transition-all border border-emerald-100 group"
              >
                <PlusCircle className="w-8 h-8 group-hover:scale-110 transition-transform" />
                <span className="font-semibold text-sm">Ganho</span>
              </button>
              
              <button 
                onClick={() => openModal('expense')}
                className="flex flex-col items-center justify-center gap-3 bg-rose-50 hover:bg-rose-100 text-rose-700 p-6 rounded-2xl transition-all border border-rose-100 group"
              >
                <MinusCircle className="w-8 h-8 group-hover:scale-110 transition-transform" />
                <span className="font-semibold text-sm">Despesa</span>
              </button>

              <button 
                onClick={() => setIsDebtModalOpen(true)}
                className="flex flex-col items-center justify-center gap-3 bg-orange-50 hover:bg-orange-100 text-orange-700 p-6 rounded-2xl transition-all border border-orange-100 group"
              >
                <AlertCircle className="w-8 h-8 group-hover:scale-110 transition-transform" />
                <span className="font-semibold text-sm">Dívida</span>
              </button>

              <button 
                onClick={() => openModal('loan')}
                className="flex flex-col items-center justify-center gap-3 bg-amber-50 hover:bg-amber-100 text-amber-700 p-6 rounded-2xl transition-all border border-amber-100 group"
              >
                <HandCoins className="w-8 h-8 group-hover:scale-110 transition-transform" />
                <span className="font-semibold text-sm">Empréstimo</span>
              </button>

              <button 
                onClick={() => openModal('temp_movement')}
                className="flex flex-col items-center justify-center gap-3 bg-purple-50 hover:bg-purple-100 text-purple-700 p-6 rounded-2xl transition-all border border-purple-100 group"
              >
                <Clock className="w-8 h-8 group-hover:scale-110 transition-transform" />
                <span className="font-semibold text-sm">Movimentação temporária</span>
              </button>

              <button 
                onClick={() => openModal('investment')}
                className="flex flex-col items-center justify-center gap-3 bg-blue-50 hover:bg-blue-100 text-blue-700 p-6 rounded-2xl transition-all border border-blue-100 group"
              >
                <ArrowUpRight className="w-8 h-8 group-hover:scale-110 transition-transform" />
                <span className="font-semibold text-sm">Investimento</span>
              </button>

              <button 
                onClick={() => {
                  if (creditCards.length === 0) {
                    setIsCardModalOpen(true);
                  } else {
                    if (!selectedCardId) setSelectedCardId(creditCards[0].id);
                    setIsCardPurchaseModalOpen(true);
                  }
                }}
                className="col-span-2 sm:col-span-1 flex flex-col items-center justify-center gap-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 p-6 rounded-2xl transition-all border border-indigo-100 group"
              >
                <CreditCardIcon className="w-8 h-8 group-hover:scale-110 transition-transform text-indigo-600" />
                <span className="font-semibold text-sm">Compras Cartão</span>
              </button>

              {/* Saldo Diário Button - sempre em sua própria linha, ocupando toda a largura do grid */}
              <button
                onClick={() => { setActiveView('dailyBalance'); setSelectedPerson(null); }}
                className="col-span-2 sm:col-span-4 flex items-center justify-center gap-4 bg-slate-900 hover:bg-slate-800 text-white p-6 rounded-2xl transition-all border border-slate-800 group shadow-xl shadow-slate-200"
              >
                <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                  <DollarSign className="w-6 h-6 text-white" />
                </div>
                <div className="text-left">
                  <span className="block font-bold text-lg leading-tight">Saldo Diário</span>
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Fluxo Total de Caixa</span>
                </div>
              </button>
            </section>
          </>
        ) : activeView === 'history' ? (
          <motion.section 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-4"
          >
            {/* Filters */}
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <History className="text-indigo-500 w-5 h-5" />
                <h2 className="font-bold text-slate-800 text-lg">Filtros de Histórico</h2>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Word Search Filter */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase">Buscar Palavra</label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                    <input 
                      type="text"
                      value={filterSearch}
                      onChange={(e) => setFilterSearch(e.target.value)}
                      placeholder="Digite uma palavra..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                    />
                  </div>
                </div>

                {/* Type Filter */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase">Tipo</label>
                  <select 
                    value={filterType}
                    onChange={(e) => { setFilterType(e.target.value as any); setFilterCategory('all'); }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                  >
                    <option value="all">Todos</option>
                    <option value="earning">Ganhos</option>
                    <option value="expense">Despesas</option>
                    <option value="loan">Empréstimos</option>
                    <option value="cooperative">Cooperativa</option>
                  </select>
                </div>

                {/* Category Filter */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase">Categoria</label>
                  <select 
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                  >
                    <option value="all">Todas</option>
                    {filterType === 'earning' && (
                      <>
                        <option value="Lotação">Lotação</option>
                        <option value="Cartões">Cartões</option>
                        <option value="Empréstimo">Empréstimo</option>
                        <option value="Rendimento">Rendimento</option>
                        <option value="Outros">Outros</option>
                      </>
                    )}
                    {filterType === 'expense' && (
                      <>
                        <option value="Gasolina">Gasolina</option>
                        <option value="Mercado">Mercado</option>
                        <option value="Fixa">Fixa</option>
                        <option value="Variável">Variável</option>
                        <option value="Comida">Comida</option>
                      </>
                    )}
                    {filterType === 'loan' && (
                      <>
                        <option value="Emprestado">Emprestado</option>
                        <option value="Lucro Empréstimo">Lucro Empréstimo</option>
                        <option value="Recebimento">Recebimento</option>
                      </>
                    )}
                    {filterType === 'cooperative' && (
                      <>
                        <option value="Entrada">Entrada</option>
                        <option value="Saída">Saída</option>
                      </>
                    )}
                    {filterType === 'investment' && (
                      <>
                        <option value="Investimento">Investimento</option>
                        <option value="ResgateInvest">ResgateInvest</option>
                      </>
                    )}
                  </select>
                </div>

                {/* Date Filter */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase">Data</label>
                  <input 
                    type="date"
                    value={filterDate}
                    onChange={(e) => setFilterDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button 
                  onClick={() => {
                    setFilterSearch('');
                    setFilterType('all');
                    setFilterCategory('all');
                    setFilterDate('');
                  }}
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-700 uppercase tracking-wider"
                >
                  Limpar Filtros
                </button>
              </div>
            </div>

            {/* List */}
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
              <div className="p-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2">
                    <History className="text-slate-400 w-5 h-5" />
                    <h2 className="font-bold text-slate-800">
                      Resultados ({filteredTransactions.length})
                    </h2>
                  </div>

                  {filteredTransactions.length > 0 && (
                    <span
                      className={cn(
                        "px-3 py-1 rounded-full text-xs font-extrabold border",
                        filteredTransactionsSummary.net > 0
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : filteredTransactionsSummary.net < 0
                          ? "bg-rose-50 text-rose-700 border-rose-200"
                          : "bg-slate-100 text-slate-700 border-slate-200"
                      )}
                    >
                      {filteredTransactionsSummary.net > 0
                        ? `+ ${formatCurrency(filteredTransactionsSummary.net)}`
                        : filteredTransactionsSummary.net < 0
                        ? `- ${formatCurrency(Math.abs(filteredTransactionsSummary.net))}`
                        : formatCurrency(0)}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  {transactions.length > 0 && (
                    <button
                      onClick={() => {
                        setConfirmModalState({
                          isOpen: true,
                          title: 'Limpar Todo o Histórico',
                          message: `Tem certeza que deseja apagar todos os ${transactions.length} lançamentos do histórico? Esta ação não pode ser desfeita (faça um backup antes se desejar guardar seus dados).`,
                          confirmText: 'Sim, Limpar Tudo',
                          variant: 'danger',
                          onConfirm: () => {
                            const txIds = new Set(transactions.map(t => t.id));
                            setTransactions([]);
                            setCardInvoicePayments(prev => prev.filter(p => !p.transactionId || !txIds.has(p.transactionId)));
                            setHistoryPage(1);
                            setConfirmModalState(null);
                          }
                        });
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Limpar Histórico</span>
                    </button>
                  )}

                  <button 
                    onClick={() => setActiveView('dashboard')}
                    className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
                  >
                    Voltar ao Início
                  </button>
                </div>
              </div>
              
              <div className="divide-y divide-slate-50">
                {filteredTransactions.length === 0 ? (
                  <div className="p-12 text-center text-slate-400">
                    <p>Nenhuma transação encontrada com os filtros selecionados.</p>
                  </div>
                ) : (
                  paginatedTransactions.map((t) => (
                    <div
                      key={t.id}
                      className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center">
                          {getIconForType(t.type)}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-800">
                            {t.type === 'loan' && t.personName
                              ? (t.description ? `${t.personName} - ` : t.personName)
                              : ''}
                            {t.type === 'cooperative'
                              ? 'Cooperativa'
                              : isOtherEarning(t)
                                ? (t.category || 'Outros')
                                : (t.description || (t.type !== 'loan' || !t.personName ? (t.category || 'Sem descrição') : ''))}
                            {t.type === 'cooperative' && t.description && t.description !== 'Cooperativa' && (
                              <span className="ml-1 text-slate-500 font-normal text-sm">({t.description})</span>
                            )}
                            {t.category && <span className="ml-2 text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-500 uppercase">{t.category}</span>}
                          </p>
                          <p className="text-xs text-slate-400 flex items-center gap-1 flex-wrap">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {format(parseISO(t.date), "d 'de' MMM 'de' yyyy", { locale: ptBR })}
                            </span>
                            {t.type === 'loan' && t.interestAmount !== undefined && t.interestAmount > 0 && (
                              <span className="ml-2 text-amber-600 font-medium">• Juros: {formatCurrency(t.interestAmount)}</span>
                            )}
                          </p>
                        </div>
                      </div>
                        <div className={cn(
                          "font-bold text-right",
                          (t.type === 'earning' || 
                           (t.type === 'loan' && (t.category === 'Recebimento' || t.category === 'Lucro Empréstimo')) || 
                           (t.type === 'cooperative' && t.category === 'Entrada') ||
                           (t.type === 'investment' && t.category === 'ResgateInvest')) ? "text-emerald-600" : "text-rose-600"
                        )}>
                          <div className="flex items-center justify-end gap-2 mb-1">
                            <button 
                              onClick={() => startEditTransaction(t)}
                              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-indigo-600 transition-colors"
                              title="Editar"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button 
                              onClick={() => confirmDeleteTransaction(t)}
                              className="p-1.5 hover:bg-rose-50 rounded-lg text-slate-400 hover:text-rose-600 transition-colors"
                              title="Excluir"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          {(t.type === 'earning' || 
                            (t.type === 'loan' && (t.category === 'Recebimento' || t.category === 'Lucro Empréstimo')) || 
                            (t.type === 'cooperative' && t.category === 'Entrada') ||
                            (t.type === 'investment' && t.category === 'ResgateInvest')) ? '+' : '-'} {formatCurrency(t.amount)}
                        </div>
                    </div>
                  ))
                )}
              </div>

              {/* Paginação */}
              {filteredTransactions.length > HISTORY_PAGE_SIZE && (
                <div className="p-4 border-t border-slate-100 flex items-center justify-between">
                  <p className="text-xs text-slate-400">
                    Página {historyPage} de {historyTotalPages}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setHistoryPage(p => Math.max(1, p - 1))}
                      disabled={historyPage === 1}
                      className="px-3 py-1.5 rounded-lg text-sm font-medium border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      Anterior
                    </button>
                    <button
                      onClick={() => setHistoryPage(p => Math.min(historyTotalPages, p + 1))}
                      disabled={historyPage === historyTotalPages}
                      className="px-3 py-1.5 rounded-lg text-sm font-medium border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      Próxima
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.section>
        ) : activeView === 'dailyBalance' ? (
          <motion.section 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="space-y-6 pb-20"
          >
            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-slate-800">Saldo Diário</h2>
                <p className="text-slate-500 text-sm">Resumo detalhado do seu fluxo de caixa</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="bg-white px-4 py-2 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-2 text-sm font-medium text-slate-600">
                  <Calendar className="w-4 h-4 text-indigo-500" />
                  <input 
                    type="date"
                    value={selectedDailyDate}
                    onChange={(e) => setSelectedDailyDate(e.target.value)}
                    className="bg-transparent border-none outline-none text-slate-800 font-bold cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* Main Balance Card */}
            <div className="bg-slate-900 rounded-[2.5rem] p-8 text-white shadow-2xl shadow-slate-200 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full -mr-20 -mt-20 blur-3xl" />
              <div className="relative z-10 space-y-8">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="bg-white/10 p-6 rounded-3xl backdrop-blur-md relative group border border-white/10">
                    <div className="flex items-center gap-2 text-slate-400 mb-2">
                      <Wallet className="w-4 h-4" />
                      <p className="text-xs font-bold uppercase tracking-widest">Dinheiro Disponível</p>
                    </div>
                    <p className="text-4xl font-black tracking-tighter">{formatCurrency(dailyStats.dinheiroDisponivel)}</p>
                    <button 
                      onClick={() => setIsInitialBalanceModalOpen(true)}
                      className="absolute top-4 right-4 p-2 bg-white/20 text-white rounded-xl opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white/30"
                      title="Ajustar Dinheiro Anterior"
                    >
                      <PlusCircle className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="bg-white/10 p-6 rounded-3xl backdrop-blur-md relative group border border-white/10">
                    <div className="flex items-center gap-2 text-slate-400 mb-2">
                      <HandCoins className="w-4 h-4" />
                      <p className="text-xs font-bold uppercase tracking-widest">Pendências Emprét.</p>
                    </div>
                    <p className="text-4xl font-black tracking-tighter">{formatCurrency(dailyStats.pendenciasEmprest)}</p>
                    <button 
                      onClick={() => setIsInitialLoanBalanceModalOpen(true)}
                      className="absolute top-4 right-4 p-2 bg-white/20 text-white rounded-xl opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white/30"
                      title="Ajustar Pendências Anteriores"
                    >
                      <PlusCircle className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="pt-6 border-t border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-slate-400">
                    <TrendingUp className="w-4 h-4" />
                    <span className="text-xs font-bold uppercase tracking-widest">Saldo Total do Dia</span>
                  </div>
                  <h3 className="text-2xl font-bold tracking-tight text-indigo-300">
                    {formatCurrency(dailyStats.saldoDoDia)}
                  </h3>
                </div>
              </div>
            </div>

            {/* Secondary Stats Grid */}
            <div className="grid grid-cols-2 gap-4">
              <div className={cn(
                "p-5 rounded-3xl border shadow-sm transition-all",
                dailyStats.lucroDoDia < 0 ? "bg-rose-50 border-rose-100" : "bg-emerald-50 border-emerald-100"
              )}>
                <p className={cn(
                  "text-[10px] font-bold uppercase tracking-wider mb-1",
                  dailyStats.lucroDoDia < 0 ? "text-rose-500" : "text-emerald-500"
                )}>Lucro do Dia</p>
                <p className={cn(
                  "text-xl font-black",
                  dailyStats.lucroDoDia < 0 ? "text-rose-700" : "text-emerald-700"
                )}>{formatCurrency(dailyStats.lucroDoDia)}</p>
              </div>

              <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm relative group">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Saldo Anterior</p>
                <p className="text-xl font-black text-slate-800">{formatCurrency(dailyStats.saldoAnterior)}</p>
                <button 
                  onClick={() => setIsInitialBalanceModalOpen(true)}
                  className="absolute top-4 right-4 p-1.5 bg-slate-50 text-slate-400 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:text-indigo-600 hover:bg-indigo-50"
                  title="Ajustar Saldo Inicial"
                >
                  <PlusCircle className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Detailed Breakdown */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Entradas */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <ArrowUpRight className="w-4 h-4 text-emerald-500" />
                  Entradas
                </h3>
                <div className="bg-white rounded-3xl border border-slate-100 shadow-sm divide-y divide-slate-50">
                  {/* Ganhos */}
                  <div className="p-4 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-slate-600 font-medium">Ganhos</span>
                      <span className="font-bold text-emerald-600">+{formatCurrency(dailyStats.earnings)}</span>
                    </div>
                    <div className="pl-4 space-y-1 border-l-2 border-emerald-100">
                      {dailyStats.todayTransactions.filter(t => t.type === 'earning').map(t => (
                        <div key={t.id} className="flex justify-between items-center text-[10px]">
                          <span className="text-slate-500 truncate max-w-[150px]">{t.category || t.description}</span>
                          <span className="font-medium text-emerald-500">+{formatCurrency(t.amount)}</span>
                        </div>
                      ))}
                      {dailyStats.todayTransactions.filter(t => t.type === 'loan' && (t.category === 'Lucro Empréstimo' || t.category === 'Recebimento de Juros')).map(t => (
                        <div key={t.id} className="flex justify-between items-center text-[10px]">
                          <span className="text-slate-500 truncate max-w-[150px]">{t.category}</span>
                          <span className="font-medium text-emerald-500">+{formatCurrency(t.amount)}</span>
                        </div>
                      ))}
                      {dailyStats.todayTransactions.filter(t => t.type === 'loan' && t.category === 'Emprestado' && (t.interestAmount || 0) > 0).map(t => (
                        <div key={`${t.id}-interest`} className="flex justify-between items-center text-[10px]">
                          <span className="text-slate-500 truncate max-w-[150px]">Juros: {t.personName || t.description || 'Empréstimo'}</span>
                          <span className="font-medium text-emerald-500">+{formatCurrency(t.interestAmount || 0)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Recebimento Empréstimo */}
                  <div className="p-4 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-slate-600 font-medium">Recebimento Emprét.</span>
                      <span className="font-bold text-emerald-600">+{formatCurrency(dailyStats.loansIn)}</span>
                    </div>
                    <div className="pl-4 space-y-1 border-l-2 border-emerald-100">
                      {dailyStats.todayTransactions.filter(t => t.type === 'loan' && t.category === 'Recebimento').map(t => (
                        <div key={t.id} className="flex justify-between items-center text-[10px]">
                          <span className="text-slate-500 truncate max-w-[150px]">{t.personName || t.description}</span>
                          <span className="font-medium text-emerald-500">+{formatCurrency(t.amount)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Entrada Temporária */}
                  <div className="p-4 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-slate-600 font-medium">Entrada Temporária</span>
                      <span className="font-bold text-emerald-600">+{formatCurrency(dailyStats.tempIn)}</span>
                    </div>
                    <div className="pl-4 space-y-1 border-l-2 border-emerald-100">
                      {dailyStats.todayTransactions.filter(t => (t.type === 'temp_movement' || t.type === 'cooperative') && (t.category === 'Entrada Temporária' || t.category === 'Entrada')).map(t => (
                        <div key={t.id} className="flex justify-between items-center text-[10px]">
                          <span className="text-slate-500 truncate max-w-[150px]">{t.description || 'Entrada Temporária'}</span>
                          <span className="font-medium text-emerald-500">+{formatCurrency(t.amount)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Resgate Investimento */}
                  <div className="p-4 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-slate-600 font-medium">Resgate Invest.</span>
                      <span className="font-bold text-emerald-600">+{formatCurrency(dailyStats.investIn)}</span>
                    </div>
                    <div className="pl-4 space-y-1 border-l-2 border-emerald-100">
                      {dailyStats.todayTransactions.filter(t => t.type === 'investment' && t.category === 'ResgateInvest').map(t => (
                        <div key={t.id} className="flex justify-between items-center text-[10px]">
                          <span className="text-slate-500 truncate max-w-[150px]">{t.description}</span>
                          <span className="font-medium text-emerald-500">+{formatCurrency(t.amount)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Saídas */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <ArrowDownLeft className="w-4 h-4 text-rose-500" />
                  Saídas
                </h3>
                <div className="bg-white rounded-3xl border border-slate-100 shadow-sm divide-y divide-slate-50">
                  {/* Despesas */}
                  <div className="p-4 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-slate-600 font-medium">Despesas</span>
                      <span className="font-bold text-rose-600">-{formatCurrency(dailyStats.expenses)}</span>
                    </div>
                    <div className="pl-4 space-y-1 border-l-2 border-rose-100">
                      {dailyStats.todayTransactions.filter(t => t.type === 'expense').map(t => (
                        <div key={t.id} className="flex justify-between items-center text-[10px]">
                          <span className="text-slate-500 truncate max-w-[150px]">{t.description || t.category || 'Despesa'}</span>
                          <span className="font-medium text-rose-500">-{formatCurrency(t.amount)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Capital Emprestado */}
                  <div className="p-4 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-slate-600 font-medium">Capital Emprestado</span>
                      <span className="font-bold text-rose-600">-{formatCurrency(dailyStats.loansOut)}</span>
                    </div>
                    <div className="pl-4 space-y-1 border-l-2 border-rose-100">
                      {dailyStats.todayTransactions.filter(t => t.type === 'loan' && t.category === 'Emprestado').map(t => (
                        <div key={t.id} className="flex justify-between items-center text-[10px]">
                          <span className="text-slate-500 truncate max-w-[150px]">{t.personName || t.description || 'Empréstimo'}</span>
                          <span className="font-medium text-rose-500">-{formatCurrency(t.amount)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Saída Temporária */}
                  <div className="p-4 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-slate-600 font-medium">Saída Temporária</span>
                      <span className="font-bold text-rose-600">-{formatCurrency(dailyStats.tempOut)}</span>
                    </div>
                    <div className="pl-4 space-y-1 border-l-2 border-rose-100">
                      {dailyStats.todayTransactions.filter(t => (t.type === 'temp_movement' || t.type === 'cooperative') && (t.category === 'Saída Temporária' || t.category === 'Saída')).map(t => (
                        <div key={t.id} className="flex justify-between items-center text-[10px]">
                          <span className="text-slate-500 truncate max-w-[150px]">{t.description || 'Saída Temporária'}</span>
                          <span className="font-medium text-rose-500">-{formatCurrency(t.amount)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Investimento */}
                  <div className="p-4 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-slate-600 font-medium">Investimento</span>
                      <span className="font-bold text-rose-600">-{formatCurrency(dailyStats.investOut)}</span>
                    </div>
                    <div className="pl-4 space-y-1 border-l-2 border-rose-100">
                      {dailyStats.todayTransactions.filter(t => t.type === 'investment' && t.category === 'Investimento').map(t => (
                        <div key={t.id} className="flex justify-between items-center text-[10px]">
                          <span className="text-slate-500 truncate max-w-[150px]">{t.description}</span>
                          <span className="font-medium text-rose-500">-{formatCurrency(t.amount)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <button 
              onClick={() => setActiveView('dashboard')}
              className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold transition-all shadow-lg hover:bg-slate-800 flex items-center justify-center gap-2"
            >
              Voltar ao Painel
            </button>
          </motion.section>
        ) : activeView === 'loanControl' ? (
          <motion.section 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            {selectedPerson ? (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <button 
                    onClick={() => setSelectedPerson(null)}
                    className="flex items-center gap-2 text-slate-500 font-bold hover:text-slate-800 transition-colors"
                  >
                    <ArrowDownLeft className="w-5 h-5 rotate-90" />
                    Voltar para Lista
                  </button>
                  <h2 className="text-2xl font-black text-slate-800">{selectedPerson}</h2>
                </div>

                {(() => {
                  const person = loanStats.people.find(p => p.name === selectedPerson);
                  if (!person) return null;

                  const loanGroups = buildPersonLoanGroups(selectedPerson);

                  const reliability = person.totalPaid > 0 
                    ? Math.round((person.onTimeCount / (person.onTimeCount + person.lateCount || 1)) * 100)
                    : null;

                  const latestGroup = loanGroups[0];
                  const latestGroupPending = latestGroup ? Math.max(0, latestGroup.totalLent - latestGroup.totalPaid) : 0;

                  return (
                    <div className="space-y-8">
                      {/* Último empréstimo feito para esta pessoa */}
                      {latestGroup?.loan && (
                        <div className="bg-slate-900 rounded-3xl p-6 text-white shadow-xl shadow-slate-200">
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">
                            Último Empréstimo • {format(parseISO(latestGroup.loan.date), "dd/MM/yyyy")}
                          </p>
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-[10px] text-slate-400 uppercase font-bold">Valor Emprestado</p>
                              <p className="text-2xl font-black">{formatCurrency(latestGroup.loan.amount)}</p>
                            </div>
                            <div className="text-right">
                              <p className="text-[10px] text-slate-400 uppercase font-bold">Falta Receber</p>
                              <p className="text-2xl font-black text-amber-400">{formatCurrency(latestGroupPending)}</p>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Summary Cards */}
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Total Emprestado</p>
                          <p className="text-2xl font-black text-slate-800">{formatCurrency(person.totalLent)}</p>
                        </div>
                        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Total Pago</p>
                          <p className="text-2xl font-black text-emerald-600">{formatCurrency(person.totalPaid)}</p>
                        </div>
                        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Saldo Restante</p>
                          <p className="text-2xl font-black text-rose-600">{formatCurrency(person.pending)}</p>
                        </div>
                        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Confiabilidade</p>
                          <div className="flex items-center gap-2">
                            <p className={cn(
                              "text-2xl font-black",
                              reliability === null ? "text-slate-400" :
                              reliability >= 80 ? "text-emerald-600" :
                              reliability >= 50 ? "text-amber-600" : "text-rose-600"
                            )}>
                              {reliability === null ? 'N/A' : `${reliability}%`}
                            </p>
                            {reliability !== null && (
                              <span className="text-[10px] font-bold text-slate-400">em dia</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        {/* Transaction History */}
                        <div className="space-y-4">
                          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                            <History className="w-4 h-4" />
                            Histórico de Movimentações
                          </h3>
                          <div className="space-y-3">
                            {loanGroups.map((group) => {
                              const isExpanded = expandedLoanGroupId === group.id;
                              const mode = group.loan?.installmentMode || 'numbered';
                              const suggestion = getLoanInstallmentSuggestion(group);
                              const payments = suggestion.payments;

                              return (
                                <div key={group.id} className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
                                  <button
                                    onClick={() => setExpandedLoanGroupId(isExpanded ? null : group.id)}
                                    className="w-full p-4 flex justify-between items-center hover:bg-slate-50 transition-colors text-left"
                                  >
                                    <div>
                                      <div className="flex items-center gap-2">
                                        <p className="font-bold text-slate-800 text-sm">
                                          {group.loan ? formatCurrency(group.loan.amount) : 'Movimentações'}
                                        </p>
                                        {group.isSettled && (
                                          <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-600">Quitado</span>
                                        )}
                                        {!group.isSettled && group.loan && (
                                          <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-50 text-amber-600">Em andamento</span>
                                        )}
                                      </div>
                                      <div className="flex items-center gap-2 mt-1">
                                        {group.loan && (
                                          <span className="text-[10px] text-slate-400">
                                            Emprestado em {format(parseISO(group.loan.date), "dd/MM/yyyy")}
                                          </span>
                                        )}
                                        {group.installmentsCount > 0 && (
                                          <span className="text-[10px] text-slate-400">• {group.installmentsCount} parcelas</span>
                                        )}
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <div className="text-right">
                                        <p className="font-black text-slate-700 text-sm">{formatCurrency(group.totalPaid)} pago</p>
                                        {group.totalLent > 0 && (
                                          <p className="text-[10px] text-slate-400">de {formatCurrency(group.totalLent)}</p>
                                        )}
                                      </div>
                                      {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                                    </div>
                                  </button>

                                  {isExpanded && (
                                    <div className="border-t border-slate-100">
                                      {/* Resumo do empréstimo, no estilo da planilha: Data / Valor / Total a Receber */}
                                      {group.loan && (
                                        <div className="grid grid-cols-3 gap-2 p-4 bg-slate-50 border-b border-slate-100">
                                          <div>
                                            <p className="text-[10px] text-slate-400 font-bold uppercase">Data</p>
                                            <p className="text-sm font-bold text-slate-700">{format(parseISO(group.loan.date), "dd/MM/yyyy")}</p>
                                          </div>
                                          <div>
                                            <p className="text-[10px] text-slate-400 font-bold uppercase">Valor</p>
                                            <p className="text-sm font-bold text-slate-700">{formatCurrency(group.loan.amount)}</p>
                                          </div>
                                          <div>
                                            <p className="text-[10px] text-slate-400 font-bold uppercase">Total a Receber</p>
                                            <p className="text-sm font-bold text-slate-700">{formatCurrency(group.totalLent)}</p>
                                          </div>
                                        </div>
                                      )}

                                      {/* Parcelas, uma embaixo da outra: pagas e, na sequência, as que faltam */}
                                      {group.installmentsCount > 0 ? (
                                        (() => {
                                          const installmentValue = group.installmentsCount > 0 ? group.totalLent / group.installmentsCount : 0;
                                          const missingNumbers: number[] = [];
                                          for (let n = 1; n <= group.installmentsCount; n++) {
                                            if (!suggestion.coveredNumbers.has(n)) {
                                              missingNumbers.push(n);
                                            }
                                          }
                                          const labelFor = (num: number) => mode === 'monthly'
                                            ? (LOAN_MONTH_NAMES[(num - 1) % 12] || `Parcela ${num}`)
                                            : `Parcela ${num}`;
                                          const paymentDisplayLabel = (num: number, covered?: number) => {
                                            if (covered === 0) return `${labelFor(num)} (parcial)`;
                                            if (covered && covered > 1) {
                                              const startNum = Math.max(1, num - covered + 1);
                                              return mode === 'monthly'
                                                ? `${labelFor(startNum)} – ${labelFor(num)}`
                                                : `Parcelas ${startNum}-${num}`;
                                            }
                                            return labelFor(num);
                                          };
                                          return (
                                            <div className="divide-y divide-slate-50">
                                              {payments.map((t, idx) => {
                                                const meta = suggestion.displayMetaById.get(t.id);
                                                const installmentNum = meta?.number ?? (t.installmentNumber || (idx + 1));
                                                const installmentsCovered = meta?.covered ?? t.installmentsCovered;
                                                return (
                                                  <div key={t.id} className="p-3.5 flex justify-between items-center">
                                                    <div>
                                                      <p className="font-bold text-slate-700 text-sm">{paymentDisplayLabel(installmentNum, installmentsCovered)}</p>
                                                      <p className="text-[10px] text-slate-400">{format(parseISO(t.date), "dd/MM/yyyy")}</p>
                                                    </div>
                                                    <p className="font-black text-emerald-600 text-sm">+ {formatCurrency(t.amount)}</p>
                                                  </div>
                                                );
                                              })}
                                              {missingNumbers.map(num => (
                                                <div key={`missing-${num}`} className="p-3.5 flex justify-between items-center opacity-60">
                                                  <div>
                                                    <p className="font-bold text-slate-500 text-sm">{labelFor(num)}</p>
                                                    <p className="text-[10px] text-slate-400">
                                                      {suggestion.partialNumbers.has(num) ? 'Parcialmente paga' : 'Pendente'}
                                                    </p>
                                                  </div>
                                                  <p className="font-black text-slate-400 text-sm">{formatCurrency(installmentValue)}</p>
                                                </div>
                                              ))}
                                            </div>
                                          );
                                        })()
                                      ) : payments.length === 0 ? (
                                        <p className="p-4 text-xs text-slate-400 text-center italic">Nenhuma parcela paga ainda.</p>
                                      ) : (
                                        <div className="divide-y divide-slate-50">
                                          {payments.map((t, idx) => {
                                            const meta = suggestion.displayMetaById.get(t.id);
                                            const installmentNum = meta?.number ?? (t.installmentNumber || (idx + 1));
                                            const label = mode === 'monthly'
                                              ? (LOAN_MONTH_NAMES[(installmentNum - 1) % 12] || `Parcela ${installmentNum}`)
                                              : `Parcela ${installmentNum}`;
                                            return (
                                              <div key={t.id} className="p-3.5 flex justify-between items-center">
                                                <div>
                                                  <p className="font-bold text-slate-700 text-sm">{label}</p>
                                                  <p className="text-[10px] text-slate-400">{format(parseISO(t.date), "dd/MM/yyyy")}</p>
                                                </div>
                                                <p className="font-black text-emerald-600 text-sm">+ {formatCurrency(t.amount)}</p>
                                              </div>
                                            );
                                          })}
                                        </div>
                                      )}

                                      {/* Outras movimentações do grupo (juros avulso, etc.) */}
                                      {group.items.some(t => t.type === 'loan' && t.category !== 'Emprestado' && t.category !== 'Recebimento') && (
                                        <div className="divide-y divide-slate-50 border-t border-slate-100">
                                          {group.items
                                            .filter(t => t.type === 'loan' && t.category !== 'Emprestado' && t.category !== 'Recebimento')
                                            .map(t => (
                                              <div key={t.id} className="p-3.5 flex justify-between items-center">
                                                <div>
                                                  <p className="font-bold text-slate-700 text-sm">{t.description || t.category}</p>
                                                  <p className="text-[10px] text-slate-400">{format(parseISO(t.date), "dd/MM/yyyy")}</p>
                                                </div>
                                                <p className="font-black text-emerald-600 text-sm">+ {formatCurrency(t.amount)}</p>
                                              </div>
                                            ))}
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Installment Summary */}
                        <div className="space-y-4">
                          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                            <CreditCardIcon className="w-4 h-4" />
                            Resumo de Parcelas
                          </h3>
                          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="text-xs text-slate-400 font-bold uppercase">Parcelas Pagas</p>
                                <p className="text-3xl font-black text-slate-800">{person.installmentsPaid}</p>
                              </div>
                              <div className="text-right">
                                <p className="text-xs text-slate-400 font-bold uppercase">Último Pagamento</p>
                                <p className="text-lg font-bold text-slate-600">
                                  {person.lastPaymentDate ? format(parseISO(person.lastPaymentDate), "dd/MM/yyyy") : 'Nenhum'}
                                </p>
                              </div>
                            </div>

                            <div className="space-y-3">
                              <p className="text-xs text-slate-400 font-bold uppercase">Estatísticas de Pagamento</p>
                              <div className="flex gap-2">
                                <div className="flex-1 bg-emerald-50 p-3 rounded-2xl border border-emerald-100">
                                  <p className="text-[10px] font-bold text-emerald-600 uppercase">No Prazo</p>
                                  <p className="text-xl font-black text-emerald-700">{person.onTimeCount}</p>
                                </div>
                                <div className="flex-1 bg-rose-50 p-3 rounded-2xl border border-rose-100">
                                  <p className="text-[10px] font-bold text-rose-600 uppercase">Atrasadas</p>
                                  <p className="text-xl font-black text-rose-700">{person.lateCount}</p>
                                </div>
                              </div>
                            </div>

                            <div className="space-y-3">
                              <p className="text-xs text-slate-400 font-bold uppercase">Últimos Pagamentos</p>
                              <div className="space-y-2">
                                {person.transactions
                                  .filter(t => t.type === 'earning' || (t.type === 'loan' && t.category !== 'Emprestado'))
                                  .slice(-3)
                                  .reverse()
                                  .map((p, idx) => (
                                    <div key={idx} className="flex justify-between items-center p-2 bg-slate-50 rounded-xl border border-slate-100">
                                      <span className="text-xs font-bold text-slate-600">{format(parseISO(p.date), "dd/MM/yyyy")}</span>
                                      <span className="text-xs font-black text-emerald-600">{formatCurrency(p.amount)}</span>
                                    </div>
                                  ))}
                                {person.installmentsPaid === 0 && (
                                  <p className="text-xs text-slate-400 italic">Nenhum pagamento realizado.</p>
                                )}
                              </div>
                            </div>

                            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                              <div className="flex items-center gap-2 text-amber-600 mb-2">
                                <AlertCircle className="w-4 h-4" />
                                <span className="text-xs font-bold uppercase">Observação</span>
                              </div>
                              <p className="text-xs text-slate-500 leading-relaxed">
                                {reliability === null ? 'Ainda não há pagamentos registrados para este cliente.' :
                                 reliability >= 90 ? 'Este cliente possui um excelente histórico de pagamentos pontuais.' :
                                 reliability >= 70 ? 'Este cliente costuma pagar em dia, com poucos atrasos registrados.' :
                                 'Atenção: Este cliente possui um histórico frequente de atrasos nos pagamentos.'}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-amber-100 rounded-2xl flex items-center justify-center">
                      <HandCoins className="text-amber-600 w-6 h-6" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-slate-800">Controle de Empréstimos</h2>
                      <p className="text-slate-500 text-sm">Gestão de valores pendentes e recebimentos</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => openModal('loan')}
                    className="bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-xl font-bold transition-all shadow-lg shadow-amber-200 flex items-center gap-2"
                  >
                    <PlusCircle className="w-4 h-4" />
                    Novo Registro
                  </button>
                </div>

                {/* Total Pending Card */}
                <div className="bg-slate-900 rounded-[2.5rem] p-8 text-white shadow-2xl shadow-slate-200 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/10 rounded-full -mr-20 -mt-20 blur-3xl" />
                  <div className="relative z-10 text-center">
                    <div className="flex items-center justify-center gap-2 text-slate-400 mb-2">
                      <DollarSign className="w-5 h-5" />
                      <span className="text-xs font-bold uppercase tracking-widest">Total Pendente a Receber</span>
                    </div>
                    <h3 className="text-6xl font-black tracking-tighter text-amber-400">
                      {formatCurrency(loanStats.totalPendente)}
                    </h3>
                    <div className="mt-4 flex items-center justify-center gap-6 text-sm text-slate-400">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-emerald-500" />
                        <span>Total Recebido: {formatCurrency(loanStats.totalRecebido)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-indigo-500" />
                        <span>Lucro Total: {formatCurrency(loanStats.totalLucro)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {(() => {
                  const peopleWithPending = loanStats.people.filter(p => p.pending > 0.01);
                  const cardColors = [
                    { bg: 'bg-amber-50 hover:bg-amber-100', border: 'border-amber-100', text: 'text-amber-700', circle: 'bg-amber-200 text-amber-800' },
                    { bg: 'bg-indigo-50 hover:bg-indigo-100', border: 'border-indigo-100', text: 'text-indigo-700', circle: 'bg-indigo-200 text-indigo-800' },
                    { bg: 'bg-rose-50 hover:bg-rose-100', border: 'border-rose-100', text: 'text-rose-700', circle: 'bg-rose-200 text-rose-800' },
                    { bg: 'bg-emerald-50 hover:bg-emerald-100', border: 'border-emerald-100', text: 'text-emerald-700', circle: 'bg-emerald-200 text-emerald-800' },
                    { bg: 'bg-purple-50 hover:bg-purple-100', border: 'border-purple-100', text: 'text-purple-700', circle: 'bg-purple-200 text-purple-800' },
                    { bg: 'bg-blue-50 hover:bg-blue-100', border: 'border-blue-100', text: 'text-blue-700', circle: 'bg-blue-200 text-blue-800' },
                  ];
                  return (
                    <div className="space-y-4">
                      <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                        <Users className="w-4 h-4" />
                        Pessoas com Pendências
                      </h3>
                      {peopleWithPending.length === 0 ? (
                        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-12 text-center text-slate-400">
                          <p>Nenhuma pessoa com pendência encontrada.</p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                          {peopleWithPending.map((person, idx) => {
                            const colors = cardColors[idx % cardColors.length];
                            return (
                              <button
                                key={person.name}
                                onClick={() => setSelectedPerson(person.name)}
                                className={cn(
                                  "flex flex-col items-center justify-center gap-2 p-6 rounded-2xl transition-all border group",
                                  colors.bg, colors.border, colors.text
                                )}
                              >
                                <div className={cn("w-10 h-10 rounded-full flex items-center justify-center font-black text-sm group-hover:scale-110 transition-transform", colors.circle)}>
                                  {person.name.charAt(0).toUpperCase()}
                                </div>
                                <span className="font-bold text-sm truncate max-w-full">{person.name}</span>
                                <span className="font-black text-base">{formatCurrency(person.pending)}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })()}

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Recent Loan Transactions */}
                  <div className="lg:col-span-3 space-y-4">
                    <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                      <History className="w-4 h-4" />
                      Últimos Lançamentos
                    </h3>
                    <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
                      <div className="divide-y divide-slate-50">
                        {loanStats.transactions.slice(0, 5).map((t) => (
                          <div key={t.id} className="p-4 hover:bg-slate-50 transition-colors">
                            <div className="flex justify-between items-start mb-1">
                              <p className="font-bold text-slate-800 text-sm truncate max-w-[120px]">
                                {t.personName || 'Sem Nome'}
                              </p>
                              <span className={cn(
                                "text-xs font-bold",
                                t.category === 'Emprestado' ? "text-rose-600" : "text-emerald-600"
                              )}>
                                {t.category === 'Emprestado' ? '-' : '+'} {formatCurrency(t.amount)}
                              </span>
                            </div>
                            <div className="flex justify-between items-center">
                              <div className="flex items-center gap-1">
                                <span className="text-[10px] text-slate-400 font-bold uppercase">{t.category}</span>
                                {t.isInstallment && <span className="text-[8px] bg-indigo-50 text-indigo-600 px-1 rounded font-bold">Parcelado ({t.installmentsCount})</span>}
                                {t.installmentNumber && (
                                  <span className="text-[8px] bg-emerald-50 text-emerald-600 px-1 rounded font-bold">
                                    {t.installmentsCovered === 0
                                      ? `Parc. ${t.installmentNumber} (parcial)`
                                      : t.installmentsCovered && t.installmentsCovered > 1
                                        ? `Parc. ${t.installmentNumber - t.installmentsCovered + 1}-${t.installmentNumber}`
                                        : `Parc. ${t.installmentNumber}`}
                                  </span>
                                )}
                              </div>
                              <span className="text-[10px] text-slate-400">{format(parseISO(t.date), "dd/MM/yy")}</span>
                            </div>
                          </div>
                        ))}
                        {loanStats.transactions.length > 5 && (
                          <button 
                            onClick={() => setActiveView('history')}
                            className="w-full p-3 text-xs font-bold text-indigo-600 hover:bg-slate-50 transition-colors"
                          >
                            Ver Histórico Completo
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </motion.section>
        ) : activeView === 'reports' ? (
          <motion.section 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-indigo-100 rounded-2xl flex items-center justify-center">
                  <FileText className="text-indigo-600 w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-slate-800">Relatórios</h2>
                  <p className="text-slate-500 text-sm">Análise detalhada de suas finanças</p>
                </div>
              </div>
              {(reportType || reportYear || reportMonth) && (
                <button 
                  onClick={() => {
                    if (reportMonth) setReportMonth(null);
                    else if (reportYear) setReportYear(null);
                    else if (reportType) setReportType(null);
                    setReportSearch('');
                  }}
                  className="text-sm font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
                >
                  <ArrowDownLeft className="w-4 h-4 rotate-90" />
                  Voltar
                </button>
              )}
            </div>

            {!reportType ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <button 
                  onClick={() => setReportType('earning')}
                  className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-all flex flex-col items-center gap-4 group"
                >
                  <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                    <TrendingUp className="text-emerald-500 w-8 h-8" />
                  </div>
                  <span className="font-bold text-slate-700">Ganhos</span>
                </button>
                <button 
                  onClick={() => setReportType('expense')}
                  className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-all flex flex-col items-center gap-4 group"
                >
                  <div className="w-16 h-16 bg-rose-50 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                    <TrendingDown className="text-rose-500 w-8 h-8" />
                  </div>
                  <span className="font-bold text-slate-700">Despesas</span>
                </button>
                <button 
                  onClick={() => setReportType('loan')}
                  className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-all flex flex-col items-center gap-4 group"
                >
                  <div className="w-16 h-16 bg-amber-50 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                    <HandCoins className="text-amber-500 w-8 h-8" />
                  </div>
                  <span className="font-bold text-slate-700">Empréstimos</span>
                </button>
                <button 
                  onClick={() => setReportType('investment')}
                  className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-all flex flex-col items-center gap-4 group"
                >
                  <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                    <TrendingUp className="text-blue-500 w-8 h-8" />
                  </div>
                  <span className="font-bold text-slate-700">Investimentos</span>
                </button>
                <button 
                  onClick={() => setReportType('profit')}
                  className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-all flex flex-col items-center gap-4 group"
                >
                  <div className="w-16 h-16 bg-indigo-50 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Calculator className="text-indigo-500 w-8 h-8" />
                  </div>
                  <span className="font-bold text-slate-700">Resumo de Lucro</span>
                </button>
              </div>
            ) : !reportYear ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {['2026', '2027', '2028', '2029', '2030'].map(year => (
                  <button 
                    key={year}
                    onClick={() => setReportYear(year)}
                    className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:border-indigo-200 hover:bg-indigo-50/30 transition-all font-bold text-slate-700 text-lg"
                  >
                    {year}
                  </button>
                ))}
              </div>
            ) : !reportMonth && reportType !== 'profit' ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { id: '01', name: 'Janeiro' }, { id: '02', name: 'Fevereiro' },
                  { id: '03', name: 'Março' }, { id: '04', name: 'Abril' },
                  { id: '05', name: 'Maio' }, { id: '06', name: 'Junho' },
                  { id: '07', name: 'Julho' }, { id: '08', name: 'Agosto' },
                  { id: '09', name: 'Setembro' }, { id: '10', name: 'Outubro' },
                  { id: '11', name: 'Novembro' }, { id: '12', name: 'Dezembro' }
                ].map(month => (
                  <button 
                    key={month.id}
                    onClick={() => setReportMonth(month.id)}
                    className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm hover:border-indigo-200 hover:bg-indigo-50/30 transition-all font-semibold text-slate-700"
                  >
                    {month.name}
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-y-6">
                {/* Search Filter */}
                {reportType !== 'profit' && (
                  <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-3">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                      <input 
                        type="text"
                        placeholder="Pesquisar por nome ou descrição..."
                        value={reportSearch}
                        onChange={(e) => setReportSearch(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                    {reportSearch && (
                      <button 
                        onClick={() => setReportSearch('')}
                        className="text-xs font-bold text-slate-400 hover:text-slate-600 uppercase"
                      >
                        Limpar
                      </button>
                    )}
                  </div>
                )}

                {/* Summary Card */}
                {(() => {
                  if (reportType === 'profit') {
                    const monthlyData = [
                      { id: '01', name: 'Jan' }, { id: '02', name: 'Fev' },
                      { id: '03', name: 'Mar' }, { id: '04', name: 'Abr' },
                      { id: '05', name: 'Mai' }, { id: '06', name: 'Jun' },
                      { id: '07', name: 'Jul' }, { id: '08', name: 'Ago' },
                      { id: '09', name: 'Set' }, { id: '10', name: 'Out' },
                      { id: '11', name: 'Nov' }, { id: '12', name: 'Dez' }
                    ].map(m => {
                      const monthTransactions = transactions.filter(t => {
                        const d = parseISO(t.date);
                        return d.getFullYear().toString() === reportYear && 
                               (d.getMonth() + 1).toString().padStart(2, '0') === m.id;
                      });

                      const earnings = monthTransactions.reduce((acc, t) => {
                        if (t.type === 'earning') return acc + t.amount;
                        if (t.type === 'loan') {
                          if (t.category === 'Lucro Empréstimo' || t.category === 'Recebimento de Juros') return acc + t.amount;
                          if (t.category === 'Emprestado') return acc + (t.interestAmount || 0);
                        }
                        return acc;
                      }, 0);

                      const expenses = monthTransactions.reduce((acc, t) => {
                        return t.type === 'expense' ? acc + t.amount : acc;
                      }, 0);

                      const loans = monthTransactions.reduce((acc, t) => {
                        return t.type === 'loan' ? acc + t.amount : acc;
                      }, 0);

                      const earningsByCategory = monthTransactions
                        .filter(t => t.type === 'earning' || (t.type === 'loan' && (t.category === 'Lucro Empréstimo' || t.category === 'Recebimento de Juros' || (t.category === 'Emprestado' && t.interestAmount && t.interestAmount > 0))))
                        .reduce((acc, t) => {
                          let cat = t.category || 'Outros';
                          let amt = t.amount;
                          if (t.type === 'loan') {
                            cat = 'Empréstimo';
                            amt = t.category === 'Emprestado' ? (t.interestAmount || 0) : t.amount;
                          }
                          acc[cat] = (acc[cat] || 0) + amt;
                          return acc;
                        }, {} as Record<string, number>);

                      const expensesByCategory = monthTransactions
                        .filter(t => t.type === 'expense')
                        .reduce((acc, t) => {
                          const cat = t.category || 'Outros';
                          acc[cat] = (acc[cat] || 0) + t.amount;
                          return acc;
                        }, {} as Record<string, number>);

                      return {
                        month: m.name,
                        monthId: m.id,
                        earnings,
                        expenses,
                        loans,
                        profit: earnings - expenses,
                        earningsByCategory,
                        expensesByCategory
                      };
                    });

                    const annualEarnings = monthlyData.reduce((acc, m) => acc + m.earnings, 0);
                    const annualExpenses = monthlyData.reduce((acc, m) => acc + m.expenses, 0);
                    const annualProfit = annualEarnings - annualExpenses;

                    // Annual Category Breakdown
                    const annualEarningsByCategory = transactions
                      .filter(t => {
                        const d = parseISO(t.date);
                        if (d.getFullYear().toString() !== reportYear) return false;
                        return t.type === 'earning' || (t.type === 'loan' && (t.category === 'Lucro Empréstimo' || t.category === 'Recebimento de Juros' || (t.category === 'Emprestado' && t.interestAmount && t.interestAmount > 0)));
                      })
                      .reduce((acc, t) => {
                        let cat = t.category || 'Outros';
                        let amt = t.amount;
                        if (t.type === 'loan') {
                          cat = 'Empréstimo';
                          amt = t.category === 'Emprestado' ? (t.interestAmount || 0) : t.amount;
                        }
                        acc[cat] = (acc[cat] || 0) + amt;
                        return acc;
                      }, {} as Record<string, number>);

                    const annualExpensesByCategory = transactions
                      .filter(t => {
                        const d = parseISO(t.date);
                        return d.getFullYear().toString() === reportYear && t.type === 'expense';
                      })
                      .reduce((acc, t) => {
                        const cat = t.category || 'Outros';
                        acc[cat] = (acc[cat] || 0) + t.amount;
                        return acc;
                      }, {} as Record<string, number>);

                    return (
                      <div className="space-y-8">
                        {/* Annual Summary */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
                            <div>
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Ganhos Anuais ({reportYear})</p>
                              <p className="text-2xl font-black text-emerald-600">{formatCurrency(annualEarnings)}</p>
                            </div>
                            <div className="pt-4 border-t border-slate-50 space-y-1">
                              {Object.entries(annualEarningsByCategory).sort((a, b) => (b[1] as number) - (a[1] as number)).map(([cat, val]) => (
                                <div key={cat} className="flex justify-between items-center text-[10px]">
                                  <span className="text-slate-500">{cat}</span>
                                  <span className="font-bold text-emerald-600">+{formatCurrency(val as number)}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
                            <div>
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Despesas Anuais ({reportYear})</p>
                              <p className="text-2xl font-black text-rose-600">{formatCurrency(annualExpenses)}</p>
                            </div>
                            <div className="pt-4 border-t border-slate-50 space-y-1">
                              {Object.entries(annualExpensesByCategory).sort((a, b) => (b[1] as number) - (a[1] as number)).map(([cat, val]) => (
                                <div key={cat} className="flex justify-between items-center text-[10px]">
                                  <span className="text-slate-500">{cat}</span>
                                  <span className="font-bold text-rose-600">-{formatCurrency(val as number)}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm bg-indigo-50/30 border-indigo-100">
                            <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest mb-1">Lucro Anual ({reportYear})</p>
                            <p className={cn("text-2xl font-black", annualProfit >= 0 ? "text-indigo-600" : "text-rose-600")}>
                              {formatCurrency(annualProfit)}
                            </p>
                          </div>
                        </div>

                        {/* Monthly Breakdown */}
                        <div className="space-y-4">
                          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Detalhamento Mensal</h3>
                          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
                            <div className="overflow-x-auto">
                              <table className="w-full text-left border-collapse">
                                <thead>
                                  <tr className="bg-slate-50 border-b border-slate-100">
                                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Mês</th>
                                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Ganhos</th>
                                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Despesas</th>
                                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Lucro</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                  {monthlyData.map(m => (
                                    <tr key={m.monthId} className="hover:bg-slate-50 transition-colors">
                                      <td className="px-6 py-4 font-bold text-slate-700">{m.month}</td>
                                      <td className="px-6 py-4">
                                        <div className="text-emerald-600 font-semibold">{formatCurrency(m.earnings)}</div>
                                        <div className="mt-1 space-y-0.5">
                                          {Object.entries(m.earningsByCategory).sort((a, b) => (b[1] as number) - (a[1] as number)).map(([cat, val]) => (
                                            <div key={cat} className="text-[9px] text-slate-400 flex justify-between gap-2">
                                              <span>{cat}</span>
                                              <span>{formatCurrency(val as number)}</span>
                                            </div>
                                          ))}
                                        </div>
                                      </td>
                                      <td className="px-6 py-4">
                                        <div className="text-rose-600 font-semibold">{formatCurrency(m.expenses)}</div>
                                        <div className="mt-1 space-y-0.5">
                                          {Object.entries(m.expensesByCategory).sort((a, b) => (b[1] as number) - (a[1] as number)).map(([cat, val]) => (
                                            <div key={cat} className="text-[9px] text-slate-400 flex justify-between gap-2">
                                              <span>{cat}</span>
                                              <span>{formatCurrency(val as number)}</span>
                                            </div>
                                          ))}
                                        </div>
                                      </td>
                                      <td className="px-6 py-4">
                                        <span className={cn(
                                          "px-3 py-1 rounded-full text-xs font-bold",
                                          m.profit >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                                        )}>
                                          {formatCurrency(m.profit)}
                                        </span>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  }

                  const filtered = transactions.filter(t => {
                    const tDate = parseISO(t.date);
                    const matchesYear = tDate.getFullYear().toString() === reportYear;
                    const matchesMonth = (tDate.getMonth() + 1).toString().padStart(2, '0') === reportMonth;
                    const matchesSearch = reportSearch === '' || 
                      (t.personName && t.personName.toLowerCase().includes(reportSearch.toLowerCase())) ||
                      (t.description && t.description.toLowerCase().includes(reportSearch.toLowerCase())) ||
                      (t.category && t.category.toLowerCase().includes(reportSearch.toLowerCase()));
                    
                    if (!matchesYear || !matchesMonth || !matchesSearch) return false;

                    if (reportType === 'earning') {
                      return t.type === 'earning' || 
                             (t.type === 'loan' && (t.category === 'Lucro Empréstimo' || t.category === 'Recebimento de Juros' || (t.category === 'Emprestado' && t.interestAmount && t.interestAmount > 0)));
                    }
                    if (reportType === 'loan') {
                      return t.type === 'loan' || (t.type === 'earning' && t.category === 'Empréstimo');
                    }
                    return t.type === reportType;
                  });
                  
                  const total = filtered.reduce((acc, t) => {
                    if (reportType === 'earning') {
                      if (t.type === 'loan' && t.category === 'Emprestado') return acc + (t.interestAmount || 0);
                      return acc + t.amount;
                    }
                    if (reportType === 'loan') {
                      return acc + (t.category === 'Emprestado' ? -t.amount : t.amount);
                    }
                    if (reportType === 'investment') {
                      return acc + (t.category === 'Investimento' ? -t.amount : t.amount);
                    }
                    return acc + t.amount;
                  }, 0);
                  
                  // Specific Loan Stats
                  let loanProfit = 0;
                  let totalLent = 0;
                  let totalReceived = 0;
                  
                  if (reportType === 'loan') {
                    filtered.forEach(t => {
                      if (t.category === 'Emprestado') {
                        totalLent += t.amount;
                        loanProfit += (t.interestAmount || 0);
                      } else if (t.category === 'Recebimento' || (t.type === 'earning' && t.category === 'Empréstimo')) {
                        totalReceived += t.amount;
                      } else if (t.category === 'Lucro Empréstimo' || t.category === 'Recebimento de Juros') {
                        loanProfit += t.amount;
                        totalReceived += t.amount;
                      }
                    });
                  }

                  // Group by category
                  const byCategory = filtered.reduce((acc, t) => {
                    let cat = t.category || 'Outros';
                    let amt = t.amount;

                    if (reportType === 'earning') {
                      if (t.type === 'loan') {
                        cat = 'Empréstimo';
                        amt = t.category === 'Emprestado' ? (t.interestAmount || 0) : t.amount;
                      }
                    }

                    acc[cat] = (acc[cat] || 0) + amt;
                    return acc;
                  }, {} as Record<string, number>);

                  // Group by person (for loan)
                  const byPerson = filtered.reduce((acc, t) => {
                    if (t.personName) {
                      acc[t.personName] = (acc[t.personName] || 0) + (t.category === 'Emprestado' ? -t.amount : t.amount);
                    }
                    return acc;
                  }, {} as Record<string, number>);

                  // Group by date
                  const byDate = filtered.reduce((acc, t) => {
                    acc[t.date] = acc[t.date] || [];
                    acc[t.date].push(t);
                    return acc;
                  }, {} as Record<string, Transaction[]>);

                  const sortedDates = Object.keys(byDate).sort((a, b) => b.localeCompare(a));

                  return (
                    <>
                      {reportType !== 'loan' && (
                        <div className="bg-slate-900 p-8 rounded-[2.5rem] text-white shadow-xl relative overflow-hidden">
                          <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl" />
                          <div className="relative z-10 space-y-6">
                            <div>
                              <p className="text-slate-400 font-bold uppercase tracking-widest text-xs mb-2">
                                Total {reportType === 'earning' ? 'Ganhos' : 
                                       reportType === 'expense' ? 'Despesas' : 
                                       reportType === 'loan' ? 'Empréstimos' : 'Investimentos'} - {reportMonth}/{reportYear}
                              </p>
                              <h3 className="text-5xl font-black tracking-tighter">
                                {formatCurrency(total)}
                              </h3>
                            </div>
                            
                            <div className="pt-6 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2">
                              {Object.entries(byCategory).sort((a, b) => (b[1] as number) - (a[1] as number)).map(([cat, val]) => (
                                <div key={cat} className="flex justify-between items-center text-xs">
                                  <span className="text-slate-400 font-medium">{cat}</span>
                                  <span className={cn("font-bold", reportType === 'expense' ? "text-rose-400" : "text-emerald-400")}>
                                    {reportType === 'expense' ? '-' : '+'} {formatCurrency(val as number)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      {reportType === 'loan' && (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm">
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Total Emprestado</p>
                            <p className="text-xl font-black text-rose-600">{formatCurrency(totalLent)}</p>
                          </div>
                          <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm">
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Lucro de Empréstimos</p>
                            <p className="text-xl font-black text-emerald-600">{formatCurrency(loanProfit)}</p>
                          </div>
                          <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm">
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Total de Recebimentos</p>
                            <p className="text-xl font-black text-indigo-600">{formatCurrency(totalReceived)}</p>
                          </div>
                        </div>
                      )}

                      {reportType === 'loan' && Object.keys(byPerson).length > 0 && (
                        <div className="space-y-4">
                          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Resumo por Pessoa</h3>
                          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
                            <div className="divide-y divide-slate-50">
                              {Object.entries(byPerson).map(([name, val]) => (
                                <div key={name} className="p-4 flex justify-between items-center">
                                  <span className="font-bold text-slate-700">{name}</span>
                                  <span className={cn("font-black", (val as number) < 0 ? "text-rose-600" : "text-emerald-600")}>
                                    {(val as number) < 0 ? '-' : '+'} {formatCurrency(Math.abs(val as number))}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="space-y-4">
                        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Detalhamento por Data</h3>
                        {sortedDates.length === 0 ? (
                          <div className="bg-white p-12 rounded-3xl border border-slate-100 text-center text-slate-400">
                            Nenhum registro encontrado para este período.
                          </div>
                        ) : (
                          sortedDates.map(dateStr => (
                            <div key={dateStr} className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
                              <div className="bg-slate-50 px-6 py-3 border-b border-slate-100 flex justify-between items-center">
                                <span className="font-bold text-slate-500 text-sm">
                                  {format(parseISO(dateStr), "d 'de' MMMM", { locale: ptBR })}
                                </span>
                                <span className="font-bold text-slate-800">
                                  {formatCurrency(byDate[dateStr].reduce((acc, t) => acc + t.amount, 0))}
                                </span>
                              </div>
                              <div className="divide-y divide-slate-50">
                                {byDate[dateStr].map(t => (
                                  <div key={t.id} className="p-4 flex justify-between items-center">
                                    <div>
                                      <p className="font-semibold text-slate-800">
                                        {t.type === 'loan' && t.personName ? `${t.personName} - ` : ''}
                                        {t.description || t.category}
                                      </p>
                                      <div className="flex items-center gap-2">
                                        {t.description && t.category && t.type !== 'investment' && <p className="text-xs text-slate-400">{t.category}</p>}
                                        {t.type === 'loan' && t.interestAmount !== undefined && t.interestAmount > 0 && (
                                          <span className="text-[10px] bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded font-bold">Juros: {formatCurrency(t.interestAmount)}</span>
                                        )}
                                      </div>
                                    </div>
                                    <span className={cn(
                                      "font-bold",
                                      (t.type === 'expense' || (t.type === 'loan' && t.category === 'Emprestado') || (t.type === 'investment' && t.category === 'Investimento')) ? "text-rose-600" : "text-emerald-600"
                                    )}>
                                      {(t.type === 'expense' || (t.type === 'loan' && t.category === 'Emprestado') || (t.type === 'investment' && t.category === 'Investimento')) ? '-' : '+'} {formatCurrency(t.amount)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </>
                  );
                })()}
              </div>
            )}
          </motion.section>
        ) : activeView === 'calculator' ? (
          <motion.section 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6 pb-20"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-slate-800">Calculadora Financeira</h2>
                <p className="text-slate-500 text-sm">Simule financiamentos e empréstimos</p>
              </div>
              <button 
                onClick={() => {
                  setCalcPrincipal('');
                  setCalcMonths('');
                  setCalcRate('');
                  setCalcInstallment('');
                  setCalcResult(null);
                }}
                className="text-sm font-bold text-indigo-600 hover:text-indigo-700"
              >
                Limpar
              </button>
            </div>

            <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-600 uppercase tracking-wider">Valor do Financiamento (R$)</label>
                  <input 
                    type="text" 
                    inputMode="decimal"
                    value={formatCurrencyInput(calcPrincipal)}
                    onChange={(e) => handleCurrencyInputChange(e, setCalcPrincipal)}
                    placeholder="0,00"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-600 uppercase tracking-wider">Tempo (Meses)</label>
                  <input 
                    type="number" 
                    inputMode="numeric"
                    value={calcMonths}
                    onChange={(e) => setCalcMonths(e.target.value)}
                    placeholder="Ex: 12"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-600 uppercase tracking-wider">Taxa de Juros (% ao mês)</label>
                  <input 
                    type="number" 
                    inputMode="decimal"
                    value={calcRate}
                    onChange={(e) => setCalcRate(e.target.value)}
                    placeholder="Ex: 2.5"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-600 uppercase tracking-wider">Valor da Parcela (R$)</label>
                  <input 
                    type="text" 
                    inputMode="decimal"
                    value={formatCurrencyInput(calcInstallment)}
                    onChange={(e) => handleCurrencyInputChange(e, setCalcInstallment)}
                    placeholder="0,00"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  />
                </div>
              </div>

              <button 
                onClick={calculateFinance}
                className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold text-lg hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100"
              >
                Calcular
              </button>
            </div>

            {calcResult && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-6"
              >
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Resumo do Financiamento</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-slate-900 p-6 rounded-3xl text-white shadow-xl">
                    <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-1">Montante Total</p>
                    <p className="text-3xl font-black">{formatCurrency(calcResult.totalPaid)}</p>
                  </div>
                  <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                    <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-1">Total de Juros</p>
                    <p className="text-3xl font-black text-rose-600">{formatCurrency(calcResult.totalInterest)}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
                    <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-1">Valor Financiado</p>
                    <p className="text-xl font-bold text-slate-800">{formatCurrency(calcResult.principal)}</p>
                  </div>
                  <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
                    <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-1">Valor da Parcela</p>
                    <p className="text-xl font-bold text-slate-800">{formatCurrency(calcResult.installment)}</p>
                  </div>
                  <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
                    <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-1">Total de Parcelas</p>
                    <p className="text-xl font-bold text-slate-800">{calcResult.months}x</p>
                  </div>
                </div>
              </motion.div>
            )}
          </motion.section>
        ) : activeView === 'debts' ? (
          <motion.section 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6 pb-20"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-800">Dívidas</h2>
                <p className="text-slate-500 text-sm">Gerencie suas contas e faturas dos cartões de crédito</p>
              </div>
              <div className="flex items-center gap-3">
                <input 
                  type="month" 
                  value={debtMonthFilter}
                  onChange={(e) => setDebtMonthFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button 
                  onClick={() => {
                    setEditingDebtId(null);
                    setDescription('');
                    setAmount('');
                    setDate(format(new Date(), 'yyyy-MM-dd'));
                    setDebtRecurrence('1');
                    setIsDebtModalOpen(true);
                  }}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl transition-all shadow-md shadow-indigo-100 flex items-center gap-2 shrink-0"
                >
                  <PlusCircle className="w-4 h-4" />
                  Nova Dívida
                </button>
              </div>
            </div>

            {(() => {
              const monthDebts = allDebts.filter(d => d.month === debtMonthFilter);
              const pending = monthDebts
                .filter(d => !d.isPaid)
                .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
              const paid = monthDebts.filter(d => d.isPaid);

              const totalPending = pending.reduce((acc, d) => acc + d.amount, 0);
              const totalPaid = paid.reduce((acc, d) => acc + d.amount, 0);

              return (
                <div className="space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Total Pendente</p>
                      <p className="text-2xl font-black text-rose-600">{formatCurrency(totalPending)}</p>
                    </div>
                    <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Total Pago</p>
                      <p className="text-2xl font-black text-emerald-600">{formatCurrency(totalPaid)}</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Pendentes ({pending.length})</h3>
                    {pending.length === 0 ? (
                      <div className="bg-white p-8 rounded-3xl border border-dashed border-slate-200 text-center text-slate-400">
                        Nenhuma dívida pendente para este mês.
                      </div>
                    ) : (
                      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden divide-y divide-slate-50">
                        {pending.map(d => (
                          <div key={d.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                            <div className="flex items-center gap-4">
                              {d.isCardInvoice ? (
                                <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center shrink-0">
                                  <CreditCardIcon className="text-purple-600 w-5 h-5" />
                                </div>
                              ) : (
                                <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center shrink-0">
                                  <AlertCircle className="text-rose-500 w-5 h-5" />
                                </div>
                              )}
                              <div>
                                <div className="flex items-center gap-2">
                                  <p className="font-bold text-slate-800">{d.description}</p>
                                  {d.isCardInvoice && (
                                    <span className="bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-bold text-[10px]">
                                      Fatura de Cartão
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-slate-400">Vence em {format(parseISO(d.dueDate), "d 'de' MMMM", { locale: ptBR })}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-black text-rose-600 mr-2">{formatCurrency(d.amount)}</span>
                              {d.isCardInvoice ? (
                                <button 
                                  onClick={() => setActiveView('cards')}
                                  className="p-2 text-slate-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                                  title="Ver Compras do Cartão"
                                >
                                  <CreditCardIcon className="w-4 h-4" />
                                </button>
                              ) : (
                                <>
                                  <button 
                                    onClick={() => startEditDebt(d)}
                                    className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                                    title="Editar"
                                  >
                                    <Pencil className="w-4 h-4" />
                                  </button>
                                  <button 
                                    onClick={() => deleteDebt(d.id)}
                                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                    title="Excluir"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </>
                              )}
                              <button 
                                onClick={() => {
                                  if (d.isCardInvoice && d.cardId) {
                                    const card = creditCards.find(c => c.id === d.cardId);
                                    if (card) {
                                      handlePayInvoice(card, d.month, d.amount);
                                    }
                                  } else {
                                    setModalType('expense');
                                    setCategory('Fixa');
                                    setDescription(d.description);
                                    setAmount(d.amount.toString());
                                    setSelectedDebtId(d.id);
                                    setIsModalOpen(true);
                                  }
                                }}
                                className="px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-lg text-xs font-bold hover:bg-emerald-100 transition-colors ml-2"
                              >
                                Pagar
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Pagas ({paid.length})</h3>
                    {paid.length === 0 ? (
                      <div className="bg-white p-8 rounded-3xl border border-dashed border-slate-200 text-center text-slate-400">
                        Nenhuma dívida paga para este mês.
                      </div>
                    ) : (
                      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden divide-y divide-slate-50 opacity-60">
                        {paid.map(d => (
                          <div key={d.id} className="p-4 flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0">
                                <CheckCircle className="text-emerald-500 w-5 h-5" />
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <p className="font-bold text-slate-800 line-through">{d.description}</p>
                                  {d.isCardInvoice && (
                                    <span className="bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-bold text-[10px]">
                                      Fatura Paga
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-slate-400">Pago em {d.paidDate ? format(parseISO(d.paidDate), "d/MM/yyyy") : '-'}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-black text-slate-400 mr-2">{formatCurrency(d.amount)}</span>
                              <button 
                                onClick={() => deleteDebt(d.id)}
                                className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                title="Excluir Dívida"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </motion.section>
        ) : activeView === 'coop' ? (
          <motion.section 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6 pb-20"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                  <Clock className="w-6 h-6 text-purple-600" />
                  Movimentação Temporária
                </h2>
                <p className="text-slate-500 text-sm">Demonstrativo de valores retirados ou adicionados ao caixa temporariamente</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-xl border border-slate-200 shadow-sm">
                  <Calendar className="w-4 h-4 text-slate-400" />
                  <input 
                    type="month" 
                    value={coopMonthFilter}
                    onChange={(e) => setCoopMonthFilter(e.target.value)}
                    className="text-sm font-bold text-slate-700 outline-none bg-transparent"
                  />
                </div>
                <button 
                  onClick={() => setIsCoopInitialBalanceModalOpen(true)}
                  className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-xl text-sm font-bold hover:bg-indigo-100 transition-colors flex items-center gap-2"
                >
                  <PlusCircle className="w-4 h-4" />
                  Saldo Anterior
                </button>
              </div>
            </div>

            {(() => {
              const tempTransactions = transactions.filter(t => 
                (t.type === 'temp_movement' || t.type === 'cooperative') && 
                (t.referenceMonth || format(parseISO(t.date), 'yyyy-MM')) === coopMonthFilter
              );

              const totalEntries = tempTransactions
                .filter(t => t.category === 'Entrada Temporária' || t.category === 'Entrada')
                .reduce((acc, t) => acc + t.amount, 0);
              
              const totalExits = tempTransactions
                .filter(t => t.category === 'Saída Temporária' || t.category === 'Saída')
                .reduce((acc, t) => acc + t.amount, 0);

              const currentBalance = coopInitialBalance + totalEntries - totalExits;

              const returnedEntries = tempTransactions
                .filter(t => (t.category === 'Entrada Temporária' || t.category === 'Entrada') && t.isReturned)
                .reduce((acc, t) => acc + t.amount, 0);

              const returnedExits = tempTransactions
                .filter(t => (t.category === 'Saída Temporária' || t.category === 'Saída') && t.isReturned)
                .reduce((acc, t) => acc + t.amount, 0);

              const pendingExits = totalExits - returnedExits;

              return (
                <div className="space-y-8">
                  {/* Summary Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Entradas Temporárias (+)</p>
                      <p className="text-2xl font-black text-emerald-600">{formatCurrency(totalEntries)}</p>
                    </div>
                    <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Saídas Temporárias (-)</p>
                      <p className="text-2xl font-black text-rose-600">{formatCurrency(totalExits)}</p>
                    </div>
                    <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Saldo Líquido no Mês</p>
                      <p className={cn("text-2xl font-black", totalEntries - totalExits >= 0 ? "text-indigo-600" : "text-rose-600")}>
                        {formatCurrency(totalEntries - totalExits)}
                      </p>
                    </div>
                    <div className="bg-slate-900 p-6 rounded-3xl text-white shadow-xl">
                      <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-1">Saldo Acumulado</p>
                      <p className="text-2xl font-black">{formatCurrency(currentBalance)}</p>
                    </div>
                  </div>

                  {/* Return / Settlement Summary Card */}
                  <div className="bg-gradient-to-r from-purple-50 via-indigo-50 to-blue-50 border border-purple-100 rounded-3xl p-6 shadow-sm">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <span className="text-xs font-bold text-purple-600 uppercase tracking-wider flex items-center gap-1.5">
                          <RefreshCw className="w-4 h-4 text-purple-600" />
                          Situação de Devolução ao Caixa
                        </span>
                        <h3 className="text-lg font-bold text-slate-800">
                          {totalExits === totalEntries 
                            ? "Fluxo equilibrado neste mês (Entradas = Saídas)"
                            : totalExits > totalEntries 
                            ? `Saídas superam Entradas em ${formatCurrency(totalExits - totalEntries)}`
                            : `Entradas superam Saídas em ${formatCurrency(totalEntries - totalExits)}`
                          }
                        </h3>
                        <p className="text-xs text-slate-600">
                          {pendingExits > 0 ? (
                            <span className="text-rose-700 font-semibold">
                              * Há {formatCurrency(pendingExits)} em saídas temporárias aguardando devolução ao caixa.
                            </span>
                          ) : (
                            <span className="text-emerald-700 font-semibold">
                              ✓ Todas as saídas temporárias deste mês foram devolvidas/marcadas como concluídas.
                            </span>
                          )}
                        </p>
                      </div>

                      <div className="flex items-center gap-4 bg-white/80 backdrop-blur-sm p-4 rounded-2xl border border-purple-100/50">
                        <div className="text-center px-2">
                          <p className="text-[10px] text-slate-400 font-bold uppercase">Saídas Devolvidas</p>
                          <p className="text-base font-black text-emerald-600">{formatCurrency(returnedExits)}</p>
                        </div>
                        <div className="h-8 w-px bg-slate-200" />
                        <div className="text-center px-2">
                          <p className="text-[10px] text-slate-400 font-bold uppercase">Aguardando Devolução</p>
                          <p className="text-base font-black text-amber-600">{formatCurrency(pendingExits)}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Transactions List */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Lançamentos Temporários do Mês</h3>
                      <button 
                        onClick={() => {
                          setModalType('temp_movement');
                          setCategory('Entrada Temporária');
                          setDate(format(new Date(), 'yyyy-MM-dd'));
                          setReferenceMonth(coopMonthFilter);
                          setAmount('');
                          setDescription('');
                          setIsModalOpen(true);
                        }}
                        className="text-xs font-bold text-purple-600 flex items-center gap-1 hover:underline"
                      >
                        <PlusCircle className="w-3 h-3" />
                        Nova Movimentação
                      </button>
                    </div>

                    {tempTransactions.length === 0 ? (
                      <div className="bg-white p-12 rounded-3xl border border-dashed border-slate-200 text-center text-slate-400">
                        Nenhuma movimentação temporária registrada para este mês.
                      </div>
                    ) : (
                      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden divide-y divide-slate-50">
                        {tempTransactions
                          .sort((a, b) => b.date.localeCompare(a.date))
                          .map(t => {
                            const isEntry = t.category === 'Entrada Temporária' || t.category === 'Entrada';
                            return (
                              <div key={t.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50 transition-colors">
                                <div className="flex items-center gap-4">
                                  <div className={cn(
                                    "w-10 h-10 rounded-xl flex items-center justify-center shrink-0",
                                    isEntry ? "bg-emerald-50 text-emerald-500" : "bg-rose-50 text-rose-500"
                                  )}>
                                    {isEntry ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
                                  </div>
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <p className="font-bold text-slate-800">{t.description || (isEntry ? 'Entrada Temporária' : 'Saída Temporária')}</p>
                                      <span className={cn(
                                        "text-[10px] font-bold px-2 py-0.5 rounded-full",
                                        isEntry ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                                      )}>
                                        {isEntry ? 'Entrada (+)' : 'Saída (-)'}
                                      </span>
                                    </div>
                                    <p className="text-xs text-slate-400">{format(parseISO(t.date), "dd/MM/yyyy")}</p>
                                  </div>
                                </div>

                                <div className="flex items-center justify-between sm:justify-end gap-3">
                                  <span className={cn(
                                    "font-black text-base",
                                    isEntry ? "text-emerald-600" : "text-rose-600"
                                  )}>
                                    {isEntry ? '+' : '-'} {formatCurrency(t.amount)}
                                  </span>

                                  {/* Return status badge button */}
                                  <button
                                    onClick={() => toggleTransactionReturned(t.id)}
                                    className={cn(
                                      "px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all",
                                      t.isReturned
                                        ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200"
                                        : "bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200"
                                    )}
                                    title="Clique para alternar o status de devolução/retorno ao caixa"
                                  >
                                    {t.isReturned ? (
                                      <>
                                        <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                                        <span>{isEntry ? 'Devolvido ao Dono' : 'Devolvido ao Caixa'}</span>
                                      </>
                                    ) : (
                                      <>
                                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                                        <span>{isEntry ? 'No Caixa' : 'Aguardando Devolução'}</span>
                                      </>
                                    )}
                                  </button>

                                  <div className="flex items-center gap-1">
                                    <button 
                                      onClick={() => {
                                        setEditingId(t.id);
                                        setModalType(t.type === 'cooperative' ? 'cooperative' : 'temp_movement');
                                        setCategory(t.category || 'Entrada Temporária');
                                        setAmount(t.amount.toString());
                                        setDescription(t.description || '');
                                        setDate(t.date);
                                        setReferenceMonth(t.referenceMonth || format(parseISO(t.date), 'yyyy-MM'));
                                        setIsModalOpen(true);
                                      }}
                                      className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button 
                                      onClick={() => confirmDeleteTransaction(t)}
                                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </motion.section>
        ) : activeView === 'investments' ? (
          <motion.section 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6 pb-20"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-800">Investimentos</h2>
                <p className="text-slate-500 text-sm">Resumo de aplicações e resgates</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-xl border border-slate-200 shadow-sm">
                  <Calendar className="w-4 h-4 text-slate-400" />
                  <select 
                    value={investmentYearFilter}
                    onChange={(e) => setInvestmentYearFilter(e.target.value)}
                    className="text-sm font-bold text-slate-700 outline-none bg-transparent"
                  >
                    {['2024', '2025', '2026', '2027', '2028', '2029', '2030'].map(y => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-xl border border-slate-200 shadow-sm">
                  <select 
                    value={investmentMonthFilter}
                    onChange={(e) => setInvestmentMonthFilter(e.target.value)}
                    className="text-sm font-bold text-slate-700 outline-none bg-transparent"
                  >
                    <option value="all">Todos os Meses</option>
                    {Array.from({ length: 12 }, (_, i) => {
                      const m = (i + 1).toString().padStart(2, '0');
                      return <option key={m} value={m}>{format(new Date(2024, i, 1), 'MMMM', { locale: ptBR })}</option>;
                    })}
                  </select>
                </div>
              </div>
            </div>

            {(() => {
              const investmentTransactions = transactions.filter(t => {
                const date = parseISO(t.date);
                const year = format(date, 'yyyy');
                const month = format(date, 'MM');
                const matchesYear = year === investmentYearFilter;
                const matchesMonth = investmentMonthFilter === 'all' || month === investmentMonthFilter;
                return t.type === 'investment' && matchesYear && matchesMonth;
              });

              const summaryByCategory = investmentTransactions.reduce((acc, t) => {
                const asset = getInvestmentAsset(t);
                if (!acc[asset]) {
                  acc[asset] = { invested: 0, redeemed: 0 };
                }
                if (isInvestmentTx(t)) {
                  acc[asset].invested += t.amount;
                } else if (isRedemptionTx(t)) {
                  acc[asset].redeemed += t.amount;
                }
                return acc;
              }, {} as Record<string, { invested: number, redeemed: number }>);

              const totalInvested = investmentTransactions
                .filter(isInvestmentTx)
                .reduce((acc, t) => acc + t.amount, 0);
              
              const totalRedeemed = investmentTransactions
                .filter(isRedemptionTx)
                .reduce((acc, t) => acc + t.amount, 0);

              const netBalance = totalInvested - totalRedeemed;

              // Data for evolution chart
              const monthlyData = Array.from({ length: 12 }, (_, i) => {
                const month = (i + 1).toString().padStart(2, '0');
                const monthTransactions = transactions.filter(t => {
                  const date = parseISO(t.date);
                  return t.type === 'investment' && format(date, 'yyyy') === investmentYearFilter && format(date, 'MM') === month;
                });
                return {
                  name: format(new Date(2024, i, 1), 'MMM', { locale: ptBR }),
                  investido: monthTransactions.filter(isInvestmentTx).reduce((acc, t) => acc + t.amount, 0),
                  resgatado: monthTransactions.filter(isRedemptionTx).reduce((acc, t) => acc + t.amount, 0),
                };
              });

              return (
                <div className="space-y-8">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Total Investido</p>
                      <p className="text-2xl font-black text-blue-600">{formatCurrency(totalInvested)}</p>
                    </div>
                    <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Total Resgatado</p>
                      <p className="text-2xl font-black text-rose-600">{formatCurrency(totalRedeemed)}</p>
                    </div>
                    <div className="bg-slate-900 p-6 rounded-3xl text-white shadow-xl">
                      <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-1">Saldo Líquido</p>
                      <p className="text-2xl font-black">{formatCurrency(netBalance)}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
                      <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Resumo por Categoria</h3>
                      <div className="space-y-3">
                        {Object.entries(summaryByCategory).length === 0 ? (
                          <p className="text-center text-slate-400 py-8">Nenhum investimento encontrado para este período.</p>
                        ) : (
                          Object.entries(summaryByCategory).map(([category, values]) => {
                            const v = values as { invested: number, redeemed: number };
                            return (
                              <div key={category} className="p-4 bg-slate-50 rounded-2xl flex items-center justify-between">
                                <div>
                                  <p className="font-bold text-slate-800">{category}</p>
                                  <p className="text-xs text-slate-400">Investido: {formatCurrency(v.invested)}</p>
                                </div>
                                <div className="text-right">
                                  <p className="text-sm font-bold text-rose-600">Resgatado: {formatCurrency(v.redeemed)}</p>
                                  <p className="text-sm font-black text-slate-800">Saldo: {formatCurrency(v.invested - v.redeemed)}</p>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>

                    <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
                      <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Evolução Mensal ({investmentYearFilter})</h3>
                      <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={monthlyData}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8' }} tickFormatter={(value) => `R$ ${value}`} />
                            <Tooltip 
                              contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                              formatter={(value: number) => formatCurrency(value)}
                            />
                            <Legend />
                            <Bar dataKey="investido" name="Investido" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="resgatado" name="Resgatado" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Movimentações Detalhadas</h3>
                      <button 
                        onClick={() => openModal('investment')}
                        className="text-xs font-bold text-blue-600 flex items-center gap-1 hover:underline"
                      >
                        <PlusCircle className="w-3.5 h-3.5" />
                        Novo Investimento/Resgate
                      </button>
                    </div>

                    {investmentTransactions.length === 0 ? (
                      <div className="bg-white p-12 rounded-3xl border border-dashed border-slate-200 text-center text-slate-400">
                        Nenhuma movimentação registrada para este período.
                      </div>
                    ) : (
                      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden divide-y divide-slate-50">
                        {investmentTransactions
                          .sort((a, b) => b.date.localeCompare(a.date))
                          .map(t => {
                            const isInvest = isInvestmentTx(t);
                            const asset = getInvestmentAsset(t);
                            return (
                              <div key={t.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                                <div className="flex items-center gap-4">
                                  <div className={cn(
                                    "w-10 h-10 rounded-xl flex items-center justify-center",
                                    isInvest ? "bg-blue-50 text-blue-500" : "bg-rose-50 text-rose-500"
                                  )}>
                                    {isInvest ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
                                  </div>
                                  <div>
                                    <p className="font-bold text-slate-800">{asset} ({isInvest ? 'Investimento' : 'Resgate'})</p>
                                    <p className="text-xs text-slate-400">
                                      {format(parseISO(t.date), "dd/MM/yyyy")}{t.description ? ` • ${t.description}` : ''}
                                    </p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-3">
                                  <span className={cn(
                                    "font-black",
                                    isInvest ? "text-blue-600" : "text-rose-600"
                                  )}>
                                    {isInvest ? '+' : '-'} {formatCurrency(t.amount)}
                                  </span>
                                  <div className="flex items-center gap-1">
                                    <button 
                                      onClick={() => startEditTransaction(t)}
                                      className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button 
                                      onClick={() => confirmDeleteTransaction(t)}
                                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </motion.section>
        ) : activeView === 'cards' ? (
          <motion.section 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6 pb-20"
          >
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-800">Cartões de Crédito & Faturas</h2>
                <p className="text-slate-500 text-sm">Acompanhe limites, faturas e parcelamentos em tempo real</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={() => {
                    setEditingCardId(null);
                    setCardName('');
                    setCardLimit('');
                    setCardClosingDay('25');
                    setCardDueDay('5');
                    setCardLastDigits('');
                    setIsCardModalOpen(true);
                  }}
                  className="px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-sm rounded-xl transition-all shadow-sm flex items-center gap-2"
                >
                  <PlusCircle className="w-4 h-4 text-indigo-600" />
                  <span>Novo Cartão</span>
                </button>
                <button
                  onClick={() => {
                    if (creditCards.length === 0) {
                      setIsCardModalOpen(true);
                    } else {
                      setEditingCardPurchaseId(null);
                      if (!selectedCardId) setSelectedCardId(creditCards[0].id);
                      setCardPurchaseDescription('');
                      setCardPurchaseAmount('');
                      setCardPurchaseDate(format(new Date(), 'yyyy-MM-dd'));
                      setCardPurchaseInstallments('1');
                      setIsRecurringPurchase(false);
                      setIsThirdPartyPurchase(false);
                      setThirdPartyName('');
                      setIsCardPurchaseModalOpen(true);
                    }
                  }}
                  className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl transition-all shadow-md shadow-indigo-100 flex items-center gap-2"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Nova Compra</span>
                </button>
              </div>
            </div>

            {/* Credit Cards Grid */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Meus Cartões ({creditCards.length})</h3>
              {creditCards.length === 0 ? (
                <div className="bg-white p-8 rounded-3xl border border-dashed border-slate-200 text-center text-slate-400 space-y-3">
                  <CreditCardIcon className="w-10 h-10 mx-auto text-slate-300" />
                  <p>Você ainda não possui cartões cadastrados.</p>
                  <button
                    onClick={() => setIsCardModalOpen(true)}
                    className="px-4 py-2 bg-indigo-50 text-indigo-600 font-bold text-xs rounded-xl hover:bg-indigo-100 transition-colors"
                  >
                    Cadastrar Primeiro Cartão
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {creditCards.map(card => {
                    const cardSummary = getCardInvoiceSummary(card, cardInvoiceMonthFilter);
                    const isSelected = selectedCardIdForFilter === card.id;

                    return (
                      <div
                        key={card.id}
                        className={cn(
                          "relative rounded-3xl p-6 text-white shadow-xl transition-all cursor-pointer overflow-hidden bg-gradient-to-br border",
                          card.color || 'from-purple-600 to-indigo-700',
                          isSelected ? "ring-4 ring-indigo-500 scale-[1.02]" : "hover:scale-[1.01]"
                        )}
                        onClick={() => setSelectedCardIdForFilter(isSelected ? 'all' : card.id)}
                      >
                        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-10 -mt-10 blur-xl pointer-events-none" />
                        
                        <div className="flex justify-between items-start mb-6">
                          <div>
                            <span className="text-[10px] font-bold text-white/70 uppercase tracking-widest block">Cartão de Crédito</span>
                            <h4 className="text-xl font-black">{card.name}</h4>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="bg-black/20 backdrop-blur-md px-2.5 py-1 rounded-full text-xs font-bold">
                              <span>•••• {card.lastDigits || '4321'}</span>
                            </div>
                            <div className="flex items-center gap-1 bg-black/40 backdrop-blur-md rounded-xl p-1">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleStartEditCard(card);
                                }}
                                className="p-1.5 hover:bg-white/20 rounded-lg text-white transition-colors"
                                title="Editar Dados do Cartão (Fechamento/Vencimento)"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteCard(card.id);
                                }}
                                className="p-1.5 hover:bg-rose-500/80 rounded-lg text-white transition-colors"
                                title="Excluir Cartão"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-3">
                          {(() => {
                            const avail = getCardAvailableLimit(card);
                            const used = Math.max(0, card.limit - avail);
                            const percentUsed = card.limit > 0 ? Math.min(100, Math.round((used / card.limit) * 100)) : 0;

                            return (
                              <>
                                <div className="grid grid-cols-2 gap-2 text-xs text-white/90">
                                  <div>
                                    <span className="text-[10px] text-white/70 block uppercase tracking-wider">Limite Total</span>
                                    <span className="font-bold">{formatCurrency(card.limit)}</span>
                                  </div>
                                  <div className="text-right">
                                    <span className="text-[10px] text-white/70 block uppercase tracking-wider">Fatura {cardInvoiceMonthFilter}</span>
                                    <span className="font-bold">{formatCurrency(cardSummary.totalAmount)}</span>
                                  </div>
                                </div>

                                <div className="bg-black/20 rounded-xl p-3 backdrop-blur-sm space-y-1.5 border border-white/10">
                                  <div className="flex justify-between text-xs text-white">
                                    <span className="text-white/80 font-medium">Limite Disponível:</span>
                                    <span className="font-black text-emerald-300">{formatCurrency(avail)}</span>
                                  </div>
                                  <div className="w-full bg-white/20 h-1.5 rounded-full overflow-hidden">
                                    <div 
                                      className={cn(
                                        "h-full transition-all duration-500", 
                                        percentUsed > 90 ? "bg-rose-400" : percentUsed > 70 ? "bg-amber-400" : "bg-emerald-400"
                                      )} 
                                      style={{ width: `${percentUsed}%` }} 
                                    />
                                  </div>
                                  <div className="flex justify-between text-[10px] text-white/70">
                                    <span>Utilizado: {formatCurrency(used)} ({percentUsed}%)</span>
                                    <span className="text-emerald-200">Livre: {formatCurrency(avail)}</span>
                                  </div>
                                </div>
                              </>
                            );
                          })()}

                          <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-white/90 font-medium">
                            <div>
                              <span>Fecha dia <strong className="font-bold">{card.closingDay}</strong></span>
                              <span className="mx-1.5">•</span>
                              {(() => {
                                const adjustedDueDate = getAdjustedCardDueDate(card.dueDay || 5, cardInvoiceMonthFilter);
                                const parsedDue = parseISO(adjustedDueDate);
                                const formattedDay = format(parsedDue, "dd/MM");
                                return (
                                  <span>Vence dia <strong className="font-bold">{card.dueDay}</strong> <span className="text-[10px] opacity-80">({formattedDay})</span></span>
                                );
                              })()}
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleStartEditCard(card);
                              }}
                              className="px-2.5 py-1 bg-white/20 hover:bg-white/30 active:scale-95 rounded-lg text-[10px] font-bold transition-all text-white flex items-center gap-1 shadow-sm"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>Editar</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Invoices Organization Section */}
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-2xl">
                    <CalendarDays className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-base">Organização de Faturas</h3>
                    <p className="text-xs text-slate-400">Selecione o mês para visualizar o detalhamento das parcelas</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="month"
                    value={cardInvoiceMonthFilter}
                    onChange={(e) => setCardInvoiceMonthFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                  />

                  <select
                    value={selectedCardIdForFilter}
                    onChange={(e) => setSelectedCardIdForFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                  >
                    <option value="all">Todos os Cartões</option>
                    {creditCards.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {(() => {
                const targetCards = selectedCardIdForFilter === 'all'
                  ? creditCards
                  : creditCards.filter(c => c.id === selectedCardIdForFilter);

                if (targetCards.length === 0) {
                  return (
                    <div className="py-8 text-center text-slate-400 text-sm">
                      Nenhum cartão selecionado.
                    </div>
                  );
                }

                return (
                  <div className="space-y-6">
                    {targetCards.map(card => {
                      const summary = getCardInvoiceSummary(card, cardInvoiceMonthFilter);

                      return (
                        <div key={card.id} className="bg-slate-50/50 rounded-2xl p-5 border border-slate-100 space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200/60">
                            <div className="flex items-center gap-3">
                              <div className={cn("w-3 h-3 rounded-full bg-gradient-to-br", card.color)} />
                              <div>
                                <h4 className="font-bold text-slate-800 text-base">{card.name}</h4>
                                {(() => {
                                  const adjustedDueDate = getAdjustedCardDueDate(card.dueDay || 5, summary.targetMonth);
                                  const parsedDue = parseISO(adjustedDueDate);
                                  const formattedDate = format(parsedDue, "dd/MM/yyyy");
                                  const dayOfWeek = format(parsedDue, "EEEE", { locale: ptBR });
                                  const isShifted = card.dueDay !== parsedDue.getDate();

                                  return (
                                    <span className="text-xs text-slate-400 flex items-center gap-1.5 flex-wrap">
                                      <span>Fatura de {summary.targetMonth}</span>
                                      <span>•</span>
                                      <span>Vencimento: <strong className="text-slate-700 font-bold">{formattedDate} ({dayOfWeek})</strong></span>
                                      {isShifted && (
                                        <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-2 py-0.5 rounded-md">
                                          Ajustado (dia útil/proporcional)
                                        </span>
                                      )}
                                    </span>
                                  );
                                })()}
                              </div>
                            </div>

                            <div className="flex items-center gap-3">
                              <span className={cn(
                                "text-xs font-bold px-3 py-1 rounded-full",
                                summary.isPaid ? "bg-emerald-100 text-emerald-800 border border-emerald-200" : "bg-amber-100 text-amber-800 border border-amber-200"
                              )}>
                                {summary.isPaid ? `Paga em ${summary.paidDate ? format(parseISO(summary.paidDate), 'dd/MM/yyyy') : ''}` : 'Aguardando Pagamento'}
                              </span>

                              {!summary.isPaid && summary.totalAmount > 0 && (
                                <button
                                  onClick={() => handlePayInvoice(card, summary.targetMonth, summary.totalAmount)}
                                  className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-all shadow-sm"
                                >
                                  Pagar Fatura ({formatCurrency(summary.totalAmount)})
                                </button>
                              )}
                            </div>
                          </div>

                          {summary.items.length === 0 ? (
                            <p className="text-xs text-slate-400 italic py-2">
                              Nenhuma compra ou parcela lançada para esta fatura.
                            </p>
                          ) : (
                            <div className="bg-white rounded-xl border border-slate-100 divide-y divide-slate-100 overflow-hidden">
                              {summary.items.map(item => (
                                <div key={`${item.purchaseId}-${item.installmentNumber}`} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 transition-colors text-xs">
                                  <div className="flex items-center gap-3">
                                    <div className={cn(
                                      "p-2 rounded-lg",
                                      item.isThirdParty ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-500"
                                    )}>
                                      {item.isThirdParty ? <Users className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
                                    </div>
                                    <div>
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="font-bold text-slate-800">{item.description}</span>
                                        {item.isRecurring ? (
                                          <span className="bg-purple-100 text-purple-800 border border-purple-200 px-2 py-0.5 rounded-full font-bold text-[10px] flex items-center gap-1">
                                            <RefreshCw className="w-3 h-3 text-purple-600" /> Recorrente / Assinatura
                                          </span>
                                        ) : (
                                          <span className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full font-bold text-[10px]">
                                            {item.installmentsTotal > 1 ? `Parcela ${item.installmentNumber}/${item.installmentsTotal}` : 'À vista'}
                                          </span>
                                        )}
                                        {item.isThirdParty && (
                                          <span className="bg-amber-100 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full font-bold text-[10px] flex items-center gap-1">
                                            <Users className="w-3 h-3" /> Terceiro: {item.thirdPartyName || 'Sem nome'}
                                          </span>
                                        )}
                                      </div>
                                      <div className="flex items-center gap-2 mt-0.5 text-[10px] text-slate-400">
                                        <span>Data da compra: {format(parseISO(item.date), 'dd/MM/yyyy')}</span>
                                        {item.isThirdParty && (
                                          <span className="text-amber-600 font-semibold italic">(Não entra na fatura)</span>
                                        )}
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                                    <div className="text-right">
                                      <span className={cn(
                                        "font-black text-sm block",
                                        item.isThirdParty ? "text-amber-700" : "text-slate-800"
                                      )}>
                                        {formatCurrency(item.amount)}
                                      </span>
                                    </div>

                                    {item.isThirdParty && (
                                      <div>
                                        {item.isThirdPartyPaid ? (
                                          <div className="flex items-center gap-1">
                                            <span className="bg-emerald-100 text-emerald-800 border border-emerald-200 px-2.5 py-1 rounded-xl font-bold text-[10px] flex items-center gap-1">
                                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                              Pago
                                            </span>
                                            <button
                                              onClick={() => handleToggleThirdPartyPaid(item.purchaseId, summary.targetMonth, item.installmentNumber)}
                                              className="p-1 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                                              title="Desmarcar parcela como paga"
                                            >
                                              <RefreshCw className="w-3.5 h-3.5" />
                                            </button>
                                          </div>
                                        ) : (
                                          <button
                                            onClick={() => handleToggleThirdPartyPaid(item.purchaseId, summary.targetMonth, item.installmentNumber)}
                                            className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 active:scale-95 text-white font-bold text-[11px] rounded-xl transition-all shadow-sm flex items-center gap-1"
                                            title="Marcar que o terceiro pagou esta parcela desta fatura"
                                          >
                                            <Check className="w-3.5 h-3.5" />
                                            <span>Marcar Pago</span>
                                          </button>
                                        )}
                                      </div>
                                    )}

                                    <div className="flex items-center gap-1">
                                      <button
                                        onClick={() => {
                                          const orig = cardPurchases.find(p => p.id === item.purchaseId);
                                          if (orig) handleStartEditCardPurchase(orig);
                                        }}
                                        className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                                        title="Editar Compra"
                                      >
                                        <Pencil className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        onClick={() => handleDeleteCardPurchase(item.purchaseId)}
                                        className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                        title="Excluir Compra"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
                              <div className="flex items-center gap-2 text-slate-500 font-medium">
                                <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg font-bold">
                                  {summary.items.length} {summary.items.length === 1 ? 'item lançado' : 'itens lançados'}
                                </span>
                              </div>

                              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                                <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 rounded-xl border border-slate-200/70 text-slate-700">
                                  <span className="font-medium text-slate-500">Subtotal Fatura:</span>
                                  <span className="font-bold text-slate-800">{formatCurrency(summary.totalAmount)}</span>
                                </div>

                                {summary.thirdPartyTotalAmount > 0 && (
                                  <div className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 rounded-xl border border-amber-200/80 text-amber-900">
                                    <Users className="w-3.5 h-3.5 text-amber-600" />
                                    <span className="font-medium text-amber-700">Terceiros:</span>
                                    <span className="font-bold">{formatCurrency(summary.thirdPartyTotalAmount)}</span>
                                  </div>
                                )}

                                <div className="flex items-center gap-2 px-3.5 py-1.5 bg-indigo-50 border border-indigo-200 rounded-xl text-indigo-950">
                                  <span className="font-bold text-indigo-700">Total (Fatura + Terceiros):</span>
                                  <span className="font-black text-indigo-700 text-sm">
                                    {formatCurrency(summary.totalAmount + summary.thirdPartyTotalAmount)}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          </motion.section>
        ) : (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-white p-12 rounded-3xl border border-slate-100 text-center space-y-4"
          >
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto">
              <FileText className="text-slate-300 w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold text-slate-800 capitalize">Página não encontrada</h2>
            <p className="text-slate-500">A visualização selecionada não existe ou está em construção.</p>
            <button 
              onClick={() => setActiveView('dashboard')}
              className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 transition-colors"
            >
              Voltar ao Início
            </button>
          </motion.div>
        )}
      </main>

      {/* Coop Initial Balance Modal */}
      <AnimatePresence>
        {isCoopInitialBalanceModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCoopInitialBalanceModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white w-full max-w-sm rounded-3xl shadow-2xl relative z-10 overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-xl font-bold text-slate-800">Saldo Anterior Cooperativa</h3>
                <button onClick={() => setIsCoopInitialBalanceModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <p className="text-sm text-slate-500">
                  Defina o saldo que a cooperativa possuía antes do mês de referência atual.
                </p>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-slate-600">Saldo Anterior (R$)</label>
                  <div className="relative">
                    <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                    <input 
                      type="text" 
                      value={formatCurrencyInput(coopInitialBalance)}
                      onChange={(e) => handleCurrencyInputChange(e, setCoopInitialBalance, true)}
                      placeholder="0,00"
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                      autoFocus
                    />
                  </div>
                </div>

                <button 
                  onClick={() => setIsCoopInitialBalanceModalOpen(false)}
                  className="w-full py-4 rounded-2xl font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all active:scale-[0.98] mt-4"
                >
                  Salvar Saldo
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Coop History Modal */}
      <AnimatePresence>
        {isCoopHistoryModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCoopHistoryModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl relative z-10 overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-xl font-bold text-slate-800">Prestações Anteriores</h3>
                <button onClick={() => setIsCoopHistoryModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>

              <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
                <div className="grid grid-cols-1 gap-4">
                  {(() => {
                    // Get all unique months from cooperative transactions
                    const coopMonths = Array.from(new Set(transactions
                      .filter(t => t.type === 'cooperative')
                      .map(t => t.referenceMonth || format(parseISO(t.date), 'yyyy-MM'))
                    )).sort((a, b) => (b as string).localeCompare(a as string));

                    if (coopMonths.length === 0) {
                      return <p className="text-center text-slate-400 py-8">Nenhuma prestação anterior encontrada.</p>;
                    }

                    return coopMonths.map(month => {
                      const monthTransactions = transactions.filter(t => 
                        t.type === 'cooperative' && 
                        (t.referenceMonth || format(parseISO(t.date), 'yyyy-MM')) === month
                      );
                      const entries = monthTransactions.filter(t => t.category === 'Entrada').reduce((acc, t) => acc + t.amount, 0);
                      const exits = monthTransactions.filter(t => t.category === 'Saída').reduce((acc, t) => acc + t.amount, 0);
                      
                      return (
                        <button 
                          key={month}
                          onClick={() => {
                            setCoopMonthFilter(month);
                            setIsCoopHistoryModalOpen(false);
                          }}
                          className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100 hover:border-indigo-200 hover:bg-indigo-50/30 transition-all text-left"
                        >
                          <div>
                            <p className="font-bold text-slate-800">{format(parseISO(`${month}-01`), 'MMMM yyyy', { locale: ptBR })}</p>
                            <p className="text-xs text-slate-400">{monthTransactions.length} movimentações</p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-bold text-emerald-600">+{formatCurrency(entries)}</p>
                            <p className="text-sm font-bold text-rose-600">-{formatCurrency(exits)}</p>
                          </div>
                        </button>
                      );
                    });
                  })()}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeModal}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white w-full max-w-md rounded-3xl shadow-2xl relative z-10 overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-xl font-bold text-slate-800 capitalize">
                  {editingId ? 'Editar' : 'Adicionar'} {modalType === 'earning' ? 'Ganho' : 
                            modalType === 'expense' ? 'Despesa' : 
                            modalType === 'loan' ? 'Empréstimo' : 
                            modalType === 'investment' ? 'Investimento' : 
                            modalType === 'cooperative' ? 'Cooperativa' : 'Movimentação Temporária'}
                </h3>
                <button onClick={closeModal} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>

              <form onSubmit={handleAddTransaction} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                {/* Data - First field for Earning */}
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-slate-600">Data</label>
                  <input 
                    type="date" 
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                  />
                </div>

                {/* Category - For Earning, Expense, Loan, Cooperative, Investment or Temp Movement */}
                {(modalType === 'earning' || modalType === 'expense' || modalType === 'loan' || modalType === 'cooperative' || modalType === 'investment' || modalType === 'temp_movement') && (
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <label className="text-sm font-semibold text-slate-600">
                        {modalType === 'loan' ? 'Tipo de Transação' : 
                         modalType === 'earning' ? 'Tipo de Ganho' : 
                         modalType === 'expense' ? 'Tipo de Despesa' : 
                         modalType === 'investment' ? 'Tipo de Operação' : 
                         modalType === 'temp_movement' ? 'Tipo de Movimentação' : 'Tipo de Movimentação'}
                      </label>
                      <select
                        required
                        value={category}
                        onChange={(e) => {
                          setCategory(e.target.value);
                          if (modalType === 'expense' && e.target.value !== 'Fixa') {
                            setSelectedDebtId(null);
                          }
                        }}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all bg-white"
                      >
                        <option value="" disabled>Selecione o tipo</option>
                        {modalType === 'earning' ? (
                          <>
                            <option value="Lotação">Lotação</option>
                            <option value="Cartões">Cartões</option>
                            <option value="Empréstimo">Empréstimo</option>
                            <option value="Rendimento">Rendimento</option>
                            <option value="Outros">Outros</option>
                          </>
                        ) : modalType === 'expense' ? (
                          <>
                            <option value="Gasolina">Gasolina</option>
                            <option value="Mercado">Mercado</option>
                            <option value="Fixa">Fixa</option>
                            <option value="Variável">Variável</option>
                            <option value="Comida">Comida</option>
                          </>
                        ) : modalType === 'loan' ? (
                          <>
                            <option value="Emprestado">Empréstimo</option>
                            <option value="Recebimento">Recebimento</option>
                            <option value="Recebimento de Juros">Recebimento de Juros (Apenas Juros)</option>
                          </>
                        ) : modalType === 'cooperative' ? (
                          <>
                            <option value="Entrada">Entrada</option>
                            <option value="Saída">Saída</option>
                          </>
                        ) : modalType === 'temp_movement' ? (
                          <>
                            <option value="Entrada Temporária">Entrada Temporária (+)</option>
                            <option value="Saída Temporária">Saída Temporária (-)</option>
                            <option value="Ajuste de Caixa">Ajuste de Caixa</option>
                          </>
                        ) : (
                          <>
                            <option value="Investimento">Investimento</option>
                            <option value="Resgate">Resgate</option>
                          </>
                        )}
                      </select>
                    </div>

                    {modalType === 'cooperative' && (
                      <div className="space-y-1">
                        <label className="text-sm font-semibold text-slate-600">Mês de Referência (Prestação)</label>
                        <input 
                          type="month" 
                          required
                          value={referenceMonth}
                          onChange={(e) => setReferenceMonth(e.target.value)}
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                        />
                        <p className="text-[10px] text-slate-400">Associe esta transação a uma prestação de contas específica.</p>
                      </div>
                    )}

                    {((modalType === 'temp_movement' || modalType === 'cooperative') && category === 'Ajuste de Caixa') && (
                      <div className="space-y-3 p-4 bg-purple-50/80 border border-purple-200 rounded-2xl">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-purple-900 uppercase tracking-wide flex items-center gap-1.5">
                            <Clock className="w-4 h-4 text-purple-600" />
                            Movimentações do Mês ({referenceMonth || format(parseISO(date), 'MM/yyyy')})
                          </span>
                          <span className="text-[10px] text-purple-700 bg-purple-100 px-2 py-0.5 rounded-full font-semibold">
                            Selecione para Ajustar
                          </span>
                        </div>

                        {/* List of temporary movements in the selected month */}
                        {(() => {
                          const targetMonth = referenceMonth || format(parseISO(date), 'yyyy-MM');
                          const monthTxList = transactions.filter(t => 
                            (t.type === 'temp_movement' || t.type === 'cooperative') &&
                            (t.referenceMonth || format(parseISO(t.date), 'yyyy-MM')) === targetMonth
                          );

                          if (monthTxList.length === 0) {
                            return (
                              <p className="text-xs text-purple-700/80 italic py-2 text-center bg-white/60 rounded-xl p-2">
                                Nenhuma movimentação temporária encontrada no mês de referência ({targetMonth}). Você pode informar o valor e descrição do ajuste livremente abaixo.
                              </p>
                            );
                          }

                          return (
                            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                              {monthTxList.map(tx => {
                                const isEntry = tx.category === 'Entrada Temporária' || tx.category === 'Entrada';
                                const isSelected = selectedTempTxId === tx.id;
                                
                                return (
                                  <div 
                                    key={tx.id}
                                    onClick={() => {
                                      setSelectedTempTxId(tx.id);
                                      const targetDirection = isEntry ? 'Saída' : 'Entrada';
                                      setAdjustmentDirection(targetDirection);
                                      setDescription(`Devolução ${targetDirection === 'Entrada' ? 'ao Caixa' : 'ao Dono'}: ${tx.description || (isEntry ? 'Entrada' : 'Saída')}`);
                                      setAmount(tx.amount.toString());
                                    }}
                                    className={cn(
                                      "p-3 rounded-xl border text-left cursor-pointer transition-all flex items-center justify-between gap-2",
                                      isSelected 
                                        ? "bg-purple-600 text-white border-purple-600 shadow-md scale-[0.99]" 
                                        : "bg-white hover:bg-purple-100/60 border-purple-100 text-slate-800"
                                    )}
                                  >
                                    <div className="space-y-0.5 min-w-0">
                                      <div className="flex items-center gap-2">
                                        <span className="font-bold text-xs truncate">
                                          {tx.description || (isEntry ? 'Entrada Temporária' : 'Saída Temporária')}
                                        </span>
                                        <span className={cn(
                                          "text-[9px] font-extrabold px-1.5 py-0.2 rounded-full uppercase",
                                          isSelected 
                                            ? "bg-purple-500 text-white" 
                                            : isEntry ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                                        )}>
                                          {isEntry ? 'Entrada (+)' : 'Saída (-)'}
                                        </span>
                                      </div>
                                      <p className={cn("text-[10px]", isSelected ? "text-purple-100" : "text-slate-400")}>
                                        {format(parseISO(tx.date), "dd/MM/yyyy")} • {isEntry ? 'Devolver ao dono (Saída)' : 'Devolver ao caixa (Entrada)'}
                                      </p>
                                    </div>

                                    <div className="text-right shrink-0">
                                      <span className={cn("font-black text-xs", isSelected ? "text-white" : isEntry ? "text-emerald-600" : "text-rose-600")}>
                                        {isEntry ? '+' : '-'} {formatCurrency(tx.amount)}
                                      </span>
                                      {tx.isReturned && (
                                        <p className={cn("text-[9px] font-bold", isSelected ? "text-purple-200" : "text-emerald-600")}>
                                          ✓ Devolvido
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          );
                        })()}

                        {/* Direction selector: Entrada (+) vs Saída (-) */}
                        <div className="pt-2 border-t border-purple-200/60 space-y-2">
                          <label className="text-xs font-bold text-slate-700 block">
                            Tipo de Devolução / Ajuste:
                          </label>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => setAdjustmentDirection('Entrada')}
                              className={cn(
                                "py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-all",
                                adjustmentDirection === 'Entrada'
                                  ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                                  : "bg-white text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                              )}
                            >
                              <TrendingUp className="w-3.5 h-3.5" />
                              Entrada (Devolvendo ao Caixa +)
                            </button>
                            <button
                              type="button"
                              onClick={() => setAdjustmentDirection('Saída')}
                              className={cn(
                                "py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-all",
                                adjustmentDirection === 'Saída'
                                  ? "bg-rose-600 text-white border-rose-600 shadow-sm"
                                  : "bg-white text-rose-700 border-rose-200 hover:bg-rose-50"
                              )}
                            >
                              <TrendingDown className="w-3.5 h-3.5" />
                              Saída (Devolvendo ao Dono -)
                            </button>
                          </div>
                        </div>

                        {/* Quick Amount Helper if selected */}
                        {selectedTempTxId && (() => {
                          const selTx = transactions.find(t => t.id === selectedTempTxId);
                          if (!selTx) return null;
                          return (
                            <div className="pt-1 flex items-center justify-between text-xs bg-white/90 p-2.5 rounded-xl border border-purple-100">
                              <span className="text-slate-600 font-medium">
                                Valor original: <strong>{formatCurrency(selTx.amount)}</strong>
                              </span>
                              <div className="flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setAmount((selTx.amount / 2).toString())}
                                  className="px-2 py-1 bg-purple-100 hover:bg-purple-200 text-purple-800 rounded-lg text-[10px] font-bold"
                                >
                                  Metade
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setAmount(selTx.amount.toString())}
                                  className="px-2 py-1 bg-purple-600 text-white hover:bg-purple-700 rounded-lg text-[10px] font-bold"
                                >
                                  Valor Total ({formatCurrency(selTx.amount)})
                                </button>
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    )}

                    {modalType === 'expense' && category === 'Fixa' && (
                      <div className="space-y-1">
                        <label className="text-sm font-semibold text-slate-600">Vincular Dívida / Fatura Pendente</label>
                        <select
                          value={selectedDebtId || ''}
                          onChange={(e) => {
                            const debtId = e.target.value;
                            setSelectedDebtId(debtId);
                            const debt = allDebts.find(d => d.id === debtId);
                            if (debt) {
                              setDescription(debt.description);
                              setAmount(debt.amount.toString());
                            }
                          }}
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all bg-white font-medium text-slate-800"
                        >
                          <option value="">Nenhuma dívida ou fatura selecionada</option>
                          {(() => {
                            const targetM = date ? format(parseISO(date), 'yyyy-MM') : format(new Date(), 'yyyy-MM');
                            const pendingDebts = allDebts.filter(d => !d.isPaid && d.month === targetM);
                            
                            return pendingDebts.map(d => (
                              <option key={d.id} value={d.id}>
                                {d.isCardInvoice ? `💳 ${d.description} (Fatura de Cartão)` : `📌 ${d.description}`} - {formatCurrency(d.amount)}
                              </option>
                            ));
                          })()}
                        </select>
                        <p className="text-[11px] text-slate-400 mt-1">
                          * Ao vincular, a dívida ou fatura do cartão será baixada e marcada como PAGA no mês selecionado.
                        </p>
                      </div>
                    )}

                    {modalType === 'investment' && category && (
                      <div className="space-y-1">
                        <label className="text-sm font-semibold text-slate-600">Ativo</label>
                        <select
                          required
                          value={subCategory}
                          onChange={(e) => setSubCategory(e.target.value)}
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all bg-white"
                        >
                          <option value="" disabled>Selecione o ativo</option>
                          <option value="CDB">CDB</option>
                          <option value="Capitalização">Capitalização</option>
                          <option value="Tesouro">Tesouro</option>
                          <option value="Caixinha">Caixinha</option>
                          <option value="Cartão">Cartão</option>
                          <option value="Outros">Outros</option>
                        </select>
                      </div>
                    )}
                  </div>
                )}

                {/* Person Name - Only for Loan or Earning:Empréstimo */}
                {(modalType === 'loan' || (modalType === 'earning' && category === 'Empréstimo')) && (
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-sm font-semibold text-slate-600">Nome da Pessoa</label>
                      <div className="relative">
                        <Users className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                        <input 
                          type="text" 
                          required
                          list="loan-people-options"
                          value={personName}
                          onChange={(e) => {
                            setPersonName(e.target.value);
                            if (!editingId) {
                              setSelectedLoanId('');
                              setManualInstallmentNumber('');
                              setIsMultiLoanMode(false);
                              setSelectedLoanIds([]);
                            }
                          }}
                          placeholder="Nome da pessoa"
                          className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                        />
                        <datalist id="loan-people-options">
                          {(modalType === 'loan' && category === 'Recebimento'
                            ? loanStats.people.filter(p => p.pending > 0.01)
                            : loanStats.people
                          ).map(p => (
                            <option key={p.name} value={p.name} />
                          ))}
                        </datalist>
                      </div>

                      {modalType === 'loan' && category === 'Recebimento' && !personName.trim() && loanStats.people.some(p => p.pending > 0.01) && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {loanStats.people
                            .filter(p => p.pending > 0.01)
                            .slice(0, 6)
                            .map(p => (
                              <button
                                key={p.name}
                                type="button"
                                onClick={() => {
                                  setPersonName(p.name);
                                  if (!editingId) {
                                    setSelectedLoanId('');
                                    setManualInstallmentNumber('');
                                    setIsMultiLoanMode(false);
                                    setSelectedLoanIds([]);
                                  }
                                }}
                                className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-[11px] font-bold transition-colors"
                              >
                                {p.name} ({formatCurrency(p.pending)})
                              </button>
                            ))}
                        </div>
                      )}
                    </div>

                    {/* Últimos empréstimos e indicação de parcela - Only for Loan (Recebimento) */}
                    {modalType === 'loan' && category === 'Recebimento' && personName.trim() && (
                      <div className="space-y-3 p-3.5 bg-amber-50/60 border border-amber-200/80 rounded-2xl">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-amber-900 uppercase tracking-wide flex items-center gap-1.5">
                            <HandCoins className="w-4 h-4 text-amber-600" />
                            Empréstimos de {personName.trim()}
                          </span>
                          {modalPersonLoans.length > 0 && (
                            <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                              {isMultiLoanMode ? 'Selecione vários para abater' : 'Escolha qual saldo abater'}
                            </span>
                          )}
                        </div>

                        {modalPersonLoans.length === 0 ? (
                          <p className="text-xs text-slate-500 italic">
                            Nenhum empréstimo em aberto encontrado para este nome.
                          </p>
                        ) : (
                          <>
                            {(() => {
                              const enteredVal = parseNum(amount, 0);
                              const activeSingle = modalPersonLoans.find(g => g.id === selectedLoanId) || modalPersonLoans[0];
                              const canUseMulti = modalPersonLoans.length > 1 && activeSingle && enteredVal > activeSingle.pending + 0.01;
                              if (!canUseMulti) return null;
                              return (
                                <div className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="text-[11px] font-bold text-indigo-900">
                                      Valor acima do saldo deste empréstimo ({formatCurrency(activeSingle.pending)})
                                    </p>
                                    <p className="text-[10px] text-indigo-700">
                                      {isMultiLoanMode
                                        ? 'Marque abaixo os empréstimos na ordem em que deseja abater.'
                                        : 'Libere a seleção múltipla para abater em mais de um empréstimo.'}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (!isMultiLoanMode) {
                                        setIsMultiLoanMode(true);
                                        setSelectedLoanIds(activeSingle ? [activeSingle.id] : []);
                                      } else {
                                        setIsMultiLoanMode(false);
                                        if (selectedLoanIds[0]) setSelectedLoanId(selectedLoanIds[0]);
                                        setSelectedLoanIds([]);
                                      }
                                    }}
                                    className={cn(
                                      "shrink-0 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors border",
                                      isMultiLoanMode
                                        ? "bg-indigo-600 text-white border-indigo-600"
                                        : "bg-white text-indigo-700 border-indigo-300 hover:bg-indigo-100"
                                    )}
                                  >
                                    {isMultiLoanMode ? 'Usar 1 só' : 'Selecionar vários'}
                                  </button>
                                </div>
                              );
                            })()}

                            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                              {modalPersonLoans.map((group) => {
                                if (!group.loan) return null;
                                const multiIndex = selectedLoanIds.indexOf(group.id);
                                const isSelected = isMultiLoanMode ? multiIndex !== -1 : selectedLoanId === group.id;
                                const allocInfo = isMultiLoanMode
                                  ? multiLoanAllocations.find(a => a.group.id === group.id)
                                  : undefined;
                                const sug = getLoanInstallmentSuggestion(group);
                                return (
                                  <button
                                    key={group.id}
                                    type="button"
                                    onClick={() => {
                                      if (isMultiLoanMode) {
                                        setSelectedLoanIds(prev =>
                                          prev.includes(group.id)
                                            ? prev.filter(id => id !== group.id)
                                            : [...prev, group.id]
                                        );
                                      } else {
                                        setSelectedLoanId(group.id);
                                        setManualInstallmentNumber(String(sug.suggestedNumber));
                                      }
                                    }}
                                    className={cn(
                                      "w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between gap-2",
                                      isSelected
                                        ? isMultiLoanMode
                                          ? "bg-white border-indigo-500 ring-2 ring-indigo-400/25 shadow-sm"
                                          : "bg-white border-amber-500 ring-2 ring-amber-400/30 shadow-sm"
                                        : group.isSettled
                                          ? "bg-white/60 border-slate-200/70 opacity-70 hover:opacity-100"
                                          : "bg-white/90 border-amber-200/70 hover:border-amber-400"
                                    )}
                                  >
                                    <div className="flex items-start gap-2.5 min-w-0">
                                      {isMultiLoanMode && (
                                        <span className={cn(
                                          "mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center text-[10px] font-black shrink-0",
                                          isSelected
                                            ? "bg-indigo-600 border-indigo-600 text-white"
                                            : "bg-white border-slate-300 text-slate-400"
                                        )}>
                                          {isSelected ? `${multiIndex + 1}º` : ''}
                                        </span>
                                      )}
                                      <div className="min-w-0">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                          <span className="font-bold text-slate-800 text-xs">
                                            {formatCurrency(group.loan.amount)}
                                          </span>
                                          <span className="text-[10px] text-slate-400">
                                            • {format(parseISO(group.loan.date), "dd/MM/yyyy")}
                                          </span>
                                          {group.isSettled ? (
                                            <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-600">
                                              Quitado
                                            </span>
                                          ) : (
                                            <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-100 text-amber-700">
                                              Em aberto
                                            </span>
                                          )}
                                        </div>
                                        <p className="text-[10px] text-slate-500 mt-0.5">
                                          Total: {formatCurrency(group.totalLent)} • Pago: {formatCurrency(group.totalPaid)}
                                          {group.installmentsCount > 0 && ` • ${sug.coveredNumbers.size}/${group.installmentsCount} parc.`}
                                        </p>
                                        {allocInfo && allocInfo.allocated > 0 && (
                                          <p className="text-[10px] font-bold text-indigo-700 mt-1">
                                            Abate {formatCurrency(allocInfo.allocated)} • {allocInfo.willSettle ? 'Quita este empréstimo' : `Restará ${formatCurrency(allocInfo.newPending)}`}
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                    <div className="text-right shrink-0">
                                      <p className={cn(
                                        "text-xs font-black",
                                        group.isSettled ? "text-emerald-600" : "text-rose-600"
                                      )}>
                                        {group.isSettled ? 'R$ 0,00' : `Falta ${formatCurrency(group.pending)}`}
                                      </p>
                                      {isSelected && !isMultiLoanMode && (
                                        <span className="text-[10px] font-bold text-amber-600">Selecionado ✓</span>
                                      )}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>

                            {isMultiLoanMode ? (() => {
                              const enteredVal = parseNum(amount, 0);
                              const totalSelectedPending = selectedLoanIds.reduce((sum, id) => {
                                const g = modalPersonLoans.find(item => item.id === id);
                                return sum + (g ? g.pending : 0);
                              }, 0);
                              const allOpenPending = modalPersonLoans.reduce((sum, g) => sum + g.pending, 0);
                              return (
                                <div className="pt-2 border-t border-amber-200/70 space-y-2">
                                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                    <span className="text-slate-600">
                                      Selecionados ({selectedLoanIds.length}): <strong className="text-slate-800">{formatCurrency(totalSelectedPending)}</strong>
                                    </span>
                                    <span className="text-indigo-700 font-bold">
                                      Recebimento: {formatCurrency(enteredVal)}
                                    </span>
                                  </div>
                                  {selectedLoanIds.length === 0 ? (
                                    <p className="text-[11px] font-bold text-rose-600">
                                      Selecione pelo menos 1 empréstimo acima para abater.
                                    </p>
                                  ) : enteredVal > totalSelectedPending + 0.01 && selectedLoanIds.length < modalPersonLoans.length ? (
                                    <p className="text-[11px] text-amber-800 font-medium">
                                      Faltam <strong>{formatCurrency(enteredVal - totalSelectedPending)}</strong> para cobrir o valor total — marque outro empréstimo acima (ou o excedente irá para o último selecionado).
                                    </p>
                                  ) : null}
                                  {allOpenPending > 0 && Math.abs(enteredVal - totalSelectedPending) > 0.01 && selectedLoanIds.length > 0 && (
                                    <div className="flex justify-end">
                                      <button
                                        type="button"
                                        onClick={() => setAmount(totalSelectedPending.toFixed(2))}
                                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] transition-colors"
                                      >
                                        Ajustar valor para {formatCurrency(totalSelectedPending)}
                                      </button>
                                    </div>
                                  )}
                                </div>
                              );
                            })() : (() => {
                              const activeGroup = modalPersonLoans.find(g => g.id === selectedLoanId) || modalPersonLoans[0];
                              if (!activeGroup) return null;
                              const sug = getLoanInstallmentSuggestion(activeGroup);
                              const maxOptions = activeGroup.installmentsCount > 0
                                ? Math.max(activeGroup.installmentsCount, parseInt(manualInstallmentNumber, 10) || 0)
                                : 0;

                              return (
                                <div className="pt-2 border-t border-amber-200/70 space-y-2">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <label className="text-xs font-bold text-slate-700">
                                      Número da Parcela
                                    </label>
                                    <button
                                      type="button"
                                      onClick={() => setManualInstallmentNumber(String(sug.suggestedNumber))}
                                      className="text-[10px] font-bold px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 transition-colors flex items-center gap-1"
                                      title="Usar parcela indicada pelo app"
                                    >
                                      <span>Indicação do app:</span>
                                      <strong>{sug.formatInstallmentLabel(sug.suggestedNumber)}</strong>
                                    </button>
                                  </div>

                                  {activeGroup.installmentsCount > 0 ? (
                                    <select
                                      value={manualInstallmentNumber || String(sug.suggestedNumber)}
                                      onChange={(e) => setManualInstallmentNumber(e.target.value)}
                                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500"
                                    >
                                      {Array.from({ length: maxOptions }, (_, idx) => {
                                        const num = idx + 1;
                                        const isPaid = sug.coveredNumbers.has(num);
                                        const isPartial = sug.partialNumbers.has(num) && !isPaid;
                                        const isSuggested = num === sug.suggestedNumber;
                                        const statusParts: string[] = [];
                                        if (isSuggested) statusParts.push('Indicação do app');
                                        if (isPaid) statusParts.push('Paga');
                                        else if (isPartial) statusParts.push('Parcial');
                                        return (
                                          <option key={num} value={String(num)}>
                                            {sug.formatInstallmentLabel(num)}
                                            {statusParts.length > 0 ? ` — ${statusParts.join(' • ')}` : ''}
                                          </option>
                                        );
                                      })}
                                    </select>
                                  ) : (
                                    <input
                                      type="number"
                                      min={1}
                                      inputMode="numeric"
                                      value={manualInstallmentNumber}
                                      onChange={(e) => setManualInstallmentNumber(e.target.value)}
                                      placeholder={`Sugerida: ${sug.suggestedNumber}`}
                                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500"
                                    />
                                  )}

                                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                    <span className="text-slate-600">
                                      {activeGroup.installmentsCount > 0
                                        ? sug.isPartialInProgress
                                          ? <>Restante da parcela: <strong>{formatCurrency(sug.suggestedAmount)}</strong></>
                                          : <>Valor da parcela: <strong>{formatCurrency(sug.installmentValue)}</strong></>
                                        : <>Saldo pendente: <strong>{formatCurrency(activeGroup.pending)}</strong></>}
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                      {activeGroup.installmentsCount > 0 && sug.suggestedAmount > 0 && (
                                        <button
                                          type="button"
                                          onClick={() => setAmount(sug.suggestedAmount.toFixed(2))}
                                          className="px-2 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-[10px] transition-colors"
                                        >
                                          Usar {formatCurrency(sug.suggestedAmount)}
                                        </button>
                                      )}
                                      {activeGroup.pending > 0.01 && Math.abs(activeGroup.pending - sug.suggestedAmount) > 0.01 && (
                                        <button
                                          type="button"
                                          onClick={() => setAmount(activeGroup.pending.toFixed(2))}
                                          className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] transition-colors"
                                        >
                                          Quitar ({formatCurrency(activeGroup.pending)})
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              );
                            })()}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Value */}
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-slate-600">
                    {modalType === 'loan' && category === 'Recebimento' ? 'Valor do Recebimento (R$)' : 
                     modalType === 'loan' && category === 'Recebimento de Juros' ? 'Valor do Juros Recebido (R$)' :
                     modalType === 'loan' ? 'Valor Emprestado (R$)' : 'Valor (R$)'}
                  </label>
                  <div className="relative">
                    <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                    <input 
                      type="text" 
                      inputMode="decimal"
                      required
                      value={formatCurrencyInput(amount)}
                      onChange={(e) => handleCurrencyInputChange(e, setAmount)}
                      placeholder="0,00"
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                    />
                  </div>
                  {modalType === 'loan' && category === 'Recebimento de Juros' && (
                    <p className="text-[10px] text-amber-600 font-bold mt-1">
                      * Este lançamento registra apenas o lucro do juros. O saldo devedor principal da pessoa não será reduzido.
                    </p>
                  )}
                  {modalType === 'loan' && category === 'Recebimento' && modalPersonLoans.length > 1 && !isMultiLoanMode && (() => {
                    const enteredVal = parseNum(amount, 0);
                    const activeSingle = modalPersonLoans.find(g => g.id === selectedLoanId) || modalPersonLoans[0];
                    if (!activeSingle || enteredVal <= activeSingle.pending + 0.01) return null;
                    return (
                      <div className="mt-1.5 flex items-center justify-between gap-2 p-2 rounded-xl bg-indigo-50 border border-indigo-200">
                        <span className="text-[11px] font-medium text-indigo-800">
                          Valor excede o empréstimo selecionado ({formatCurrency(activeSingle.pending)}).
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setIsMultiLoanMode(true);
                            setSelectedLoanIds([activeSingle.id]);
                          }}
                          className="shrink-0 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold transition-colors"
                        >
                          Abater em mais empréstimos
                        </button>
                      </div>
                    );
                  })()}
                </div>

                {/* Interest and Total - Only for Loan (Emprestado) */}
                {modalType === 'loan' && category === 'Emprestado' && (
                  <>
                    <div className="space-y-1">
                      <label className="text-sm font-semibold text-slate-600">Valor do Juros (R$)</label>
                      <div className="relative">
                        <TrendingUp className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                        <input 
                          type="text" 
                          inputMode="decimal"
                          required
                          value={formatCurrencyInput(interestAmount)}
                          onChange={(e) => handleCurrencyInputChange(e, setInterestAmount)}
                          placeholder="0,00"
                          className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-sm font-semibold text-slate-600">Valor Total a Receber (R$)</label>
                      <div className="relative">
                        <Wallet className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                        <input 
                          type="text" 
                          readOnly
                          value={formatCurrencyInput(totalToReceive)}
                          className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 outline-none cursor-not-allowed"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <input 
                        type="checkbox" 
                        id="isInstallment"
                        checked={isInstallment}
                        onChange={(e) => setIsInstallment(e.target.checked)}
                        className="w-5 h-5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <label htmlFor="isInstallment" className="text-sm font-bold text-slate-700 cursor-pointer">Vai ser parcelado?</label>
                    </div>

                    {isInstallment && (
                      <>
                        <div className="space-y-1">
                          <label className="text-sm font-semibold text-slate-600">Quantas parcelas?</label>
                          <input 
                            type="number" 
                            inputMode="numeric"
                            required
                            value={installmentsCount}
                            onChange={(e) => setInstallmentsCount(e.target.value)}
                            placeholder="Ex: 10"
                            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-sm font-semibold text-slate-600">Como numerar as parcelas?</label>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => setInstallmentMode('numbered')}
                              className={cn(
                                "py-3 rounded-xl border text-sm font-bold transition-all",
                                installmentMode === 'numbered'
                                  ? "bg-indigo-50 border-indigo-200 text-indigo-700"
                                  : "border-slate-200 text-slate-500"
                              )}
                            >
                              Parcela 1, 2, 3...
                            </button>
                            <button
                              type="button"
                              onClick={() => setInstallmentMode('monthly')}
                              className={cn(
                                "py-3 rounded-xl border text-sm font-bold transition-all",
                                installmentMode === 'monthly'
                                  ? "bg-indigo-50 border-indigo-200 text-indigo-700"
                                  : "border-slate-200 text-slate-500"
                              )}
                            >
                              Mensal fixo
                            </button>
                          </div>
                          <p className="text-xs text-slate-400">
                            {installmentMode === 'monthly'
                              ? 'As parcelas vão aparecer com o nome do mês (Janeiro, Fevereiro...) em vez de número.'
                              : 'As parcelas vão aparecer numeradas (Parcela 1, 2, 3...).'}
                          </p>
                        </div>
                      </>
                    )}

                    <div className="space-y-1">
                      <label className="text-sm font-semibold text-slate-600">Data de Vencimento</label>
                      <div className="relative">
                        <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                        <input 
                          type="date" 
                          required
                          value={dueDate}
                          onChange={(e) => setDueDate(e.target.value)}
                          className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                        />
                      </div>
                    </div>
                  </>
                )}

                {/* Description */}
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-slate-600">Descrição</label>
                  <input 
                    type="text" 
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={(modalType === 'earning' || modalType === 'expense' || modalType === 'loan' || modalType === 'cooperative' || modalType === 'investment') ? "Observação opcional" : "Aluguel, Mercado..."}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                  />
                </div>

                <button 
                  type="submit"
                  disabled={modalType === 'loan' && category === 'Recebimento' && isMultiLoanMode && selectedLoanIds.length === 0}
                  className={cn(
                    "w-full py-4 rounded-2xl font-bold text-white shadow-lg transition-all active:scale-[0.98] mt-4 disabled:opacity-50 disabled:cursor-not-allowed",
                    modalType === 'earning' ? "bg-emerald-500 hover:bg-emerald-600 shadow-emerald-200" :
                    modalType === 'expense' ? "bg-rose-500 hover:bg-rose-600 shadow-rose-200" :
                    modalType === 'loan' ? "bg-amber-500 hover:bg-amber-600 shadow-amber-200" :
                    "bg-indigo-500 hover:bg-indigo-600 shadow-indigo-200"
                  )}
                >
                  {editingId ? 'Salvar Alterações' : 'Confirmar'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Initial Balance Modal */}
      <AnimatePresence>
        {isInitialBalanceModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsInitialBalanceModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white w-full max-w-sm rounded-3xl shadow-2xl relative z-10 overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-xl font-bold text-slate-800">Ajustar Saldo Inicial</h3>
                <button onClick={() => setIsInitialBalanceModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <p className="text-sm text-slate-500">
                  Defina o saldo que você já possuía antes de começar a registrar as transações no sistema.
                </p>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-slate-600">Saldo Inicial (R$)</label>
                  <div className="relative">
                    <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                    <input 
                      type="text" 
                      inputMode="decimal"
                      value={formatCurrencyInput(initialBalance)}
                      onChange={(e) => handleCurrencyInputChange(e, setInitialBalance, true)}
                      placeholder="0,00"
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                      autoFocus
                    />
                  </div>
                </div>

                <button 
                  onClick={() => setIsInitialBalanceModalOpen(false)}
                  className="w-full py-4 rounded-2xl font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all active:scale-[0.98] mt-4"
                >
                  Salvar Saldo
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Initial Loan Balance Modal */}
      <AnimatePresence>
        {isInitialLoanBalanceModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsInitialLoanBalanceModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white w-full max-w-sm rounded-3xl shadow-2xl relative z-10 overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-xl font-bold text-slate-800">Pendências Anteriores</h3>
                <button onClick={() => setIsInitialLoanBalanceModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <p className="text-sm text-slate-500">
                  Defina o valor total de empréstimos que você já tinha "na rua" antes de começar a usar o sistema.
                </p>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-slate-600">Pendências Iniciais (R$)</label>
                  <div className="relative">
                    <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                    <input 
                      type="text" 
                      inputMode="decimal"
                      value={formatCurrencyInput(initialLoanBalance)}
                      onChange={(e) => handleCurrencyInputChange(e, setInitialLoanBalance, true)}
                      placeholder="0,00"
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                      autoFocus
                    />
                  </div>
                </div>

                <button 
                  onClick={() => setIsInitialLoanBalanceModalOpen(false)}
                  className="w-full py-4 rounded-2xl font-bold text-white bg-amber-500 hover:bg-amber-600 shadow-lg shadow-amber-200 transition-all active:scale-[0.98] mt-4"
                >
                  Salvar Pendências
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Debt Modal */}
      <AnimatePresence>
        {isDebtModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => { setIsDebtModalOpen(false); setEditingDebtId(null); }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white w-full max-w-md rounded-3xl shadow-2xl relative z-10 overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-xl font-bold text-slate-800">{editingDebtId ? 'Editar Dívida' : 'Adicionar Dívida'}</h3>
                <button onClick={() => { setIsDebtModalOpen(false); setEditingDebtId(null); }} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>

              <form onSubmit={handleAddDebt} className="p-6 space-y-4">
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-slate-600">Descrição</label>
                  <input 
                    type="text" 
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Ex: Aluguel, Internet..."
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-semibold text-slate-600">Valor (R$)</label>
                  <div className="relative">
                    <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                    <input 
                      type="text" 
                      inputMode="decimal"
                      required
                      value={formatCurrencyInput(amount)}
                      onChange={(e) => handleCurrencyInputChange(e, setAmount)}
                      placeholder="0,00"
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-semibold text-slate-600">Data de Vencimento</label>
                  <input 
                    type="date" 
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-semibold text-slate-600">Recorrência Mensal</label>
                    <span className="text-xs text-indigo-600 font-bold">
                      {parseInt(debtRecurrence) > 1 ? `${debtRecurrence} meses` : 'Mês único'}
                    </span>
                  </div>

                  <input 
                    type="number" 
                    inputMode="numeric"
                    min="1"
                    required
                    value={debtRecurrence}
                    onChange={(e) => setDebtRecurrence(e.target.value)}
                    placeholder="Ex: 5"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-semibold"
                  />

                  {/* Preset Buttons */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setDebtRecurrence('1')}
                      className={cn(
                        "py-2 px-3 text-xs font-bold rounded-xl border transition-all text-center",
                        debtRecurrence === '1' 
                          ? "bg-slate-800 border-slate-800 text-white shadow-sm" 
                          : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                      )}
                    >
                      Apenas 1 Mês
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const rem = getRemainingMonthsInYear(date);
                        setDebtRecurrence(rem.toString());
                      }}
                      className={cn(
                        "py-2 px-3 text-xs font-bold rounded-xl border transition-all flex items-center justify-center gap-1 text-center",
                        debtRecurrence === getRemainingMonthsInYear(date).toString() && parseInt(debtRecurrence) > 1
                          ? "bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-100" 
                          : "bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100"
                      )}
                    >
                      <Calendar className="w-3.5 h-3.5 shrink-0" />
                      <span>Até Dezembro ({getRemainingMonthsInYear(date)}x)</span>
                    </button>
                  </div>

                  <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                    {parseInt(debtRecurrence) > 1 
                      ? `* Lançamento mensal com o nome "${description || 'Internet'}" sem sufixo de parcelas (1/X) em todos os ${debtRecurrence} meses subsequentes.`
                      : '* Lançamento único para o mês da data selecionada.'}
                  </p>
                </div>

                <button 
                  type="submit"
                  className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold text-lg hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 mt-4"
                >
                  {editingDebtId ? 'Salvar Alterações' : 'Salvar Dívida'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Debt Modal */}
      {/* Backup and Restore Modal */}
      <AnimatePresence>
        {isBackupModalOpen && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-100 max-h-[90vh] flex flex-col"
            >
              {/* Modal Header */}
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-indigo-100 text-indigo-600 rounded-2xl">
                    <HardDrive className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-800">Backup e Restauração</h3>
                    <p className="text-xs text-slate-500">Salve ou transfira seus dados entre celular e PC</p>
                  </div>
                </div>
                <button 
                  onClick={() => {
                    setIsBackupModalOpen(false);
                    setPendingBackupData(null);
                    setBackupMessage(null);
                    setShowPasteArea(false);
                  }}
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-all"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Content */}
              <div className="p-6 overflow-y-auto space-y-6 flex-1">
                {backupMessage && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn(
                      "p-4 rounded-2xl text-xs font-medium flex items-start gap-3 border",
                      backupMessage.type === 'success' 
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200" 
                        : "bg-rose-50 text-rose-800 border-rose-200"
                    )}
                  >
                    {backupMessage.type === 'success' ? (
                      <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                    )}
                    <span className="flex-1 leading-relaxed">{backupMessage.text}</span>
                  </motion.div>
                )}

                {/* Section 1: Export / Download Backup */}
                <div className="bg-indigo-50/60 rounded-2xl p-5 border border-indigo-100/80 space-y-4">
                  <div className="flex items-center gap-2">
                    <Download className="w-5 h-5 text-indigo-600" />
                    <h4 className="font-bold text-slate-800 text-sm">1. Fazer Backup (Exportar Dados)</h4>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Gere um arquivo de segurança com todas as suas transações, dívidas e saldos. Baixe o arquivo para guardar no seu Celular ou PC.
                  </p>

                  <div className="grid grid-cols-2 gap-2 text-center py-2 bg-white/80 rounded-xl p-2 border border-indigo-100">
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase">Transações</p>
                      <p className="text-sm font-extrabold text-indigo-600">{transactions.length}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase">Dívidas</p>
                      <p className="text-sm font-extrabold text-indigo-600">{debts.length}</p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2 pt-1">
                    <button
                      onClick={handleExportBackup}
                      className="flex-1 py-3 px-4 bg-indigo-600 text-white rounded-xl font-bold text-xs hover:bg-indigo-700 transition-all shadow-md shadow-indigo-100 flex items-center justify-center gap-2"
                    >
                      <Download className="w-4 h-4" />
                      Baixar Arquivo (.json)
                    </button>
                    <button
                      onClick={handleCopyBackup}
                      className="py-3 px-4 bg-white text-indigo-700 border border-indigo-200 hover:bg-indigo-50 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2"
                    >
                      {isCopied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                      {isCopied ? 'Copiado!' : 'Copiar Dados'}
                    </button>
                  </div>
                </div>

                {/* Section 2: Import / Restore Backup */}
                <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200/80 space-y-4">
                  <div className="flex items-center gap-2">
                    <Upload className="w-5 h-5 text-emerald-600" />
                    <h4 className="font-bold text-slate-800 text-sm">2. Restaurar Backup (Importar Dados)</h4>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Carregue um arquivo de backup (.json) previamente baixado para restaurar ou transferir seus dados para este dispositivo.
                  </p>

                  {!pendingBackupData ? (
                    <div className="space-y-3">
                      <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-indigo-500 rounded-2xl p-5 cursor-pointer bg-white transition-all group">
                        <FolderUp className="w-8 h-8 text-slate-400 group-hover:text-indigo-600 transition-colors mb-2" />
                        <span className="text-xs font-bold text-slate-700 group-hover:text-indigo-600 transition-colors">
                          Clique para Selecionar o Arquivo (.json)
                        </span>
                        <span className="text-[10px] text-slate-400 mt-0.5">Funciona no Celular e no Computador</span>
                        <input
                          type="file"
                          accept=".json,application/json"
                          onChange={handleFileUpload}
                          className="hidden"
                        />
                      </label>

                      <div className="text-center pt-1">
                        <button
                          type="button"
                          onClick={() => setShowPasteArea(!showPasteArea)}
                          className="text-xs text-indigo-600 hover:underline font-semibold"
                        >
                          {showPasteArea ? 'Ocultar colar código' : 'Ou colar o código JSON do backup'}
                        </button>
                      </div>

                      {showPasteArea && (
                        <div className="space-y-2 pt-2">
                          <textarea
                            rows={4}
                            value={backupPastedText}
                            onChange={(e) => setBackupPastedText(e.target.value)}
                            placeholder="Cole aqui o conteúdo do arquivo de backup (JSON)..."
                            className="w-full p-3 text-xs font-mono rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none resize-none bg-white"
                          />
                          <button
                            type="button"
                            onClick={() => parseBackupText(backupPastedText)}
                            disabled={!backupPastedText.trim()}
                            className="w-full py-2.5 bg-slate-800 text-white rounded-xl text-xs font-bold hover:bg-slate-900 disabled:opacity-50 transition-all"
                          >
                            Analisar Código do Backup
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    /* Pending Backup Preview and Choice */
                    <div className="bg-emerald-50/80 border border-emerald-200 rounded-2xl p-4 space-y-4">
                      <div className="flex items-center gap-2">
                        <FileJson className="w-5 h-5 text-emerald-600" />
                        <div>
                          <h5 className="text-xs font-bold text-emerald-900">Backup Válido Encontrado!</h5>
                          {pendingBackupData.exportDate && (
                            <p className="text-[10px] text-emerald-700">
                              Gerado em: {format(parseISO(pendingBackupData.exportDate), "dd/MM/yyyy 'às' HH:mm")}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs bg-white/90 p-3 rounded-xl border border-emerald-100">
                        <div>
                          <span className="text-slate-400">Transações: </span>
                          <strong className="text-slate-800">{pendingBackupData.transactions.length}</strong>
                        </div>
                        <div>
                          <span className="text-slate-400">Dívidas: </span>
                          <strong className="text-slate-800">{pendingBackupData.debts.length}</strong>
                        </div>
                        <div>
                          <span className="text-slate-400">Saldo Inicial: </span>
                          <strong className="text-slate-800">R$ {pendingBackupData.initialBalance.toFixed(2)}</strong>
                        </div>
                        <div>
                          <span className="text-slate-400">Empréstimos: </span>
                          <strong className="text-slate-800">R$ {pendingBackupData.initialLoanBalance.toFixed(2)}</strong>
                        </div>
                      </div>

                      <div className="space-y-2 pt-1">
                        <button
                          onClick={() => applyRestore('replace')}
                          className="w-full py-3 bg-emerald-600 text-white rounded-xl font-bold text-xs hover:bg-emerald-700 transition-all shadow-md shadow-emerald-100 flex items-center justify-center gap-2"
                        >
                          <Check className="w-4 h-4" />
                          Restaurar e Substituir Dados Atuais
                        </button>
                        
                        <button
                          onClick={() => applyRestore('merge')}
                          className="w-full py-2.5 bg-white text-emerald-800 border border-emerald-300 hover:bg-emerald-50 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2"
                        >
                          <RefreshCw className="w-4 h-4" />
                          Mesclar com Dados Atuais (Adicionar novos)
                        </button>

                        <button
                          onClick={() => setPendingBackupData(null)}
                          className="w-full py-2 text-slate-500 hover:text-slate-700 text-xs font-semibold text-center block"
                        >
                          Cancelar e Escolher Outro Arquivo
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Card Modal */}
      <AnimatePresence>
        {isCardModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCardModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white w-full max-w-md rounded-3xl shadow-2xl relative z-10 overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-xl font-bold text-slate-800">
                  {editingCardId ? 'Editar Cartão' : 'Novo Cartão de Crédito'}
                </h3>
                <button onClick={() => setIsCardModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>

              <form onSubmit={handleSaveCard} className="p-6 space-y-4">
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-slate-600">Nome do Cartão / Banco</label>
                  <input
                    type="text"
                    required
                    value={cardName}
                    onChange={(e) => setCardName(e.target.value)}
                    placeholder="Ex: Nubank, Itaú, XP"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-semibold text-slate-600">Limite do Cartão (R$)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    required
                    value={formatCurrencyInput(cardLimit)}
                    onChange={(e) => handleCurrencyInputChange(e, setCardLimit)}
                    placeholder="0,00"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-sm font-semibold text-slate-600">Dia do Fechamento</label>
                    <input
                      type="number"
                      min="1"
                      max="31"
                      required
                      value={cardClosingDay}
                      onChange={(e) => setCardClosingDay(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                    />
                    <p className="text-[10px] text-slate-400">Dia do mês que a fatura fecha</p>
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-semibold text-slate-600">Dia do Vencimento</label>
                    <input
                      type="number"
                      min="1"
                      max="31"
                      required
                      value={cardDueDay}
                      onChange={(e) => setCardDueDay(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                    />
                    <p className="text-[10px] text-slate-400">Dia de vencimento da fatura</p>
                  </div>
                </div>

                {/* Calculation Logic Info */}
                <div className="p-3 bg-indigo-50/80 border border-indigo-100 rounded-xl text-xs text-indigo-900 leading-relaxed space-y-1">
                  <p className="font-bold text-indigo-800 flex items-center gap-1">
                    <Info className="w-3.5 h-3.5 text-indigo-600" /> Regra do Vencimento da Fatura:
                  </p>
                  <p className="text-[11px] text-indigo-950">
                    • Compras realizadas <strong>antes do dia {cardClosingDay || '25'}</strong> fecham no mês atual e vencem no dia <strong>{cardDueDay || '5'}</strong> do mês seguinte (ex: compra 12/Ago vence 05/Set).
                  </p>
                  <p className="text-[11px] text-indigo-950">
                    • Compras realizadas <strong>após o dia {cardClosingDay || '25'}</strong> vão para a fatura do ciclo seguinte (ex: compra 28/Ago vence 05/Out).
                  </p>
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-semibold text-slate-600">Últimos 4 Dígitos</label>
                  <input
                    type="text"
                    maxLength={4}
                    value={cardLastDigits}
                    onChange={(e) => setCardLastDigits(e.target.value.replace(/\D/g, ''))}
                    placeholder="Ex: 4321"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-semibold text-slate-600">Estilo do Cartão</label>
                  <div className="grid grid-cols-4 gap-2 pt-1">
                    {[
                      { name: 'Roxo', class: 'from-purple-600 to-indigo-700' },
                      { name: 'Laranja', class: 'from-orange-500 to-amber-600' },
                      { name: 'Azul', class: 'from-blue-600 to-cyan-700' },
                      { name: 'Escuro', class: 'from-slate-800 to-slate-950' },
                    ].map(theme => (
                      <button
                        type="button"
                        key={theme.name}
                        onClick={() => setCardColor(theme.class)}
                        className={cn(
                          "h-10 rounded-xl bg-gradient-to-br transition-all border-2",
                          theme.class,
                          cardColor === theme.class ? "border-indigo-600 scale-105 shadow-md" : "border-transparent"
                        )}
                      />
                    ))}
                  </div>
                </div>

                {editingCardId ? (
                  <div className="flex items-center gap-3 pt-3">
                    <button 
                      type="button"
                      onClick={() => handleDeleteCard(editingCardId)}
                      className="px-4 py-3.5 rounded-2xl font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 transition-all flex items-center justify-center gap-2"
                      title="Excluir este cartão"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Excluir</span>
                    </button>
                    <button 
                      type="submit"
                      className="flex-1 py-3.5 rounded-2xl font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all active:scale-[0.98]"
                    >
                      Atualizar Cartão
                    </button>
                  </div>
                ) : (
                  <button 
                    type="submit"
                    className="w-full py-4 rounded-2xl font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all active:scale-[0.98] mt-4"
                  >
                    Cadastrar Cartão
                  </button>
                )}
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Card Purchase Modal */}
      <AnimatePresence>
        {isCardPurchaseModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCardPurchaseModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white w-full max-w-md rounded-3xl shadow-2xl relative z-10 overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-xl font-bold text-slate-800">
                  {editingCardPurchaseId ? 'Editar Compra no Cartão' : 'Nova Compra no Cartão'}
                </h3>
                <button onClick={() => setIsCardPurchaseModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>

              <form onSubmit={handleSaveCardPurchase} className="p-6 space-y-4">
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-slate-600">Selecione o Cartão</label>
                  <select
                    value={selectedCardId || (creditCards[0]?.id || '')}
                    onChange={(e) => setSelectedCardId(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all bg-white font-semibold"
                  >
                    {creditCards.map(c => (
                      <option key={c.id} value={c.id}>{c.name} (•••• {c.lastDigits})</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-semibold text-slate-600">Descrição da Compra</label>
                  <input
                    type="text"
                    required
                    value={cardPurchaseDescription}
                    onChange={(e) => setCardPurchaseDescription(e.target.value)}
                    placeholder="Ex: Supermercado, Celular, Passagens"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-semibold text-slate-600">Valor Total da Compra (R$)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    required
                    value={formatCurrencyInput(cardPurchaseAmount)}
                    onChange={(e) => handleCurrencyInputChange(e, setCardPurchaseAmount)}
                    placeholder="0,00"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                  />
                </div>

                {/* Compra Recorrente / Assinatura Mensal */}
                <div className="p-4 bg-purple-50/70 rounded-2xl border border-purple-100 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <RefreshCw className="w-4 h-4 text-purple-600" />
                      <div>
                        <span className="text-sm font-bold text-slate-800 block">Cobrança Recorrente / Assinatura?</span>
                        <span className="text-[11px] text-slate-500 block">Netflix, Spotify, academia (cobradas todos os meses)</span>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer shrink-0">
                      <input 
                        type="checkbox" 
                        checked={isRecurringPurchase}
                        onChange={(e) => {
                          setIsRecurringPurchase(e.target.checked);
                          if (e.target.checked) setCardPurchaseInstallments('1');
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                    </label>
                  </div>
                  {isRecurringPurchase && (
                    <p className="text-[11px] text-purple-800 font-medium pt-1 border-t border-purple-100">
                      • Esta compra será cobrada mensalmente nas faturas futuras sem precisar lançar de novo todo mês.
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-sm font-semibold text-slate-600">Data da Compra</label>
                    <input
                      type="date"
                      required
                      value={cardPurchaseDate}
                      onChange={(e) => setCardPurchaseDate(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all text-sm"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-sm font-semibold text-slate-600">
                      {isRecurringPurchase ? 'Recorrência' : 'Número de Parcelas'}
                    </label>
                    {isRecurringPurchase ? (
                      <div className="px-4 py-3 rounded-xl border border-purple-200 bg-purple-50/50 text-purple-900 font-bold text-xs flex items-center justify-between h-[46px]">
                        <span>Mensal Fixo</span>
                        <RefreshCw className="w-3.5 h-3.5 text-purple-600" />
                      </div>
                    ) : (
                      <input
                        type="number"
                        min="1"
                        max="36"
                        required
                        value={cardPurchaseInstallments}
                        onChange={(e) => setCardPurchaseInstallments(e.target.value)}
                        placeholder="1"
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                      />
                    )}
                  </div>
                </div>

                {!isRecurringPurchase && cardPurchaseAmount && parseInt(cardPurchaseInstallments, 10) > 1 && (
                  <div className="p-3 bg-indigo-50 rounded-xl border border-indigo-100 text-xs text-indigo-800 flex justify-between font-bold">
                    <span>Valor por parcela ({cardPurchaseInstallments}x):</span>
                    <span>{formatCurrency(parseNum(cardPurchaseAmount, 0) / (parseInt(cardPurchaseInstallments, 10) || 1))}</span>
                  </div>
                )}

                {/* Compra de Terceiro */}
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-amber-600" />
                      <span className="text-sm font-bold text-slate-700">Compra de Terceiro?</span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={isThirdPartyPurchase}
                        onChange={(e) => setIsThirdPartyPurchase(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
                    </label>
                  </div>

                  {isThirdPartyPurchase && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="space-y-1.5 pt-1"
                    >
                      <label className="text-xs font-semibold text-slate-600">Nome da Pessoa / Terceiro</label>
                      <input
                        type="text"
                        required={isThirdPartyPurchase}
                        value={thirdPartyName}
                        onChange={(e) => setThirdPartyName(e.target.value)}
                        placeholder="Ex: João, Maria, Amigo"
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-amber-500 focus:border-transparent outline-none transition-all text-sm bg-white"
                      />
                      <p className="text-[11px] text-amber-700 font-medium">
                        * Esta compra será registrada no cartão, mas <strong>não será somada ao valor total da fatura</strong>.
                      </p>
                    </motion.div>
                  )}
                </div>

                {editingCardPurchaseId ? (
                  <div className="flex items-center gap-3 mt-4">
                    <button 
                      type="button"
                      onClick={() => handleDeleteCardPurchase(editingCardPurchaseId)}
                      className="px-4 py-3.5 rounded-2xl font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 transition-all flex items-center justify-center gap-2"
                      title="Excluir esta compra"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Excluir</span>
                    </button>
                    <button 
                      type="submit"
                      className="flex-1 py-3.5 rounded-2xl font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all active:scale-[0.98]"
                    >
                      Salvar Alterações
                    </button>
                  </div>
                ) : (
                  <button 
                    type="submit"
                    className="w-full py-4 rounded-2xl font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all active:scale-[0.98] mt-4"
                  >
                    Lançar Compra no Cartão
                  </button>
                )}
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Pay Invoice Modal */}
      <AnimatePresence>
        {isPayInvoiceModalOpen && payInvoiceCard && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsPayInvoiceModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white w-full max-w-md rounded-3xl shadow-2xl relative z-10 overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-purple-50 text-purple-600 rounded-2xl">
                    <CreditCardIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-800">Pagar Fatura do Cartão</h3>
                    <p className="text-xs text-slate-500">{payInvoiceCard.name} • {payInvoiceMonth}</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsPayInvoiceModalOpen(false)} 
                  className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                >
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>

              <form onSubmit={handleConfirmPayInvoice} className="p-6 space-y-4">
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Valor Total Fechado</span>
                  <span className="text-lg font-black text-slate-800">{formatCurrency(payInvoiceTotalAmount)}</span>
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-semibold text-slate-600">Valor a Pagar (R$)</label>
                  <div className="relative">
                    <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                    <input 
                      type="text" 
                      inputMode="decimal"
                      required
                      value={formatCurrencyInput(payInvoiceCustomAmount)}
                      onChange={(e) => handleCurrencyInputChange(e, setPayInvoiceCustomAmount)}
                      placeholder="0,00"
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none font-bold text-slate-800 text-lg transition-all"
                      autoFocus
                    />
                  </div>
                  <p className="text-[11px] text-slate-400">Você pode alterar o valor a ser pago (ex: pagamento parcial ou customizado).</p>
                </div>

                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100 text-xs text-emerald-800 flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Restituição de Limite</p>
                    <p className="text-[11px] text-emerald-700 mt-0.5 leading-relaxed">
                      Ao efetuar este pagamento de <strong>{formatCurrency(parseNum(payInvoiceCustomAmount, payInvoiceTotalAmount))}</strong>, o valor será devolvido automaticamente para o limite disponível do cartão <strong>{payInvoiceCard.name}</strong>. Ao quitar o total da fatura, o limite referente a compras de terceiros deste mês também é liberado por completo.
                    </p>
                  </div>
                </div>

                <button 
                  type="submit"
                  className="w-full py-4 rounded-2xl font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-lg shadow-emerald-200 transition-all active:scale-[0.98] mt-4 flex items-center justify-center gap-2 text-base font-bold"
                >
                  <CheckCircle className="w-5 h-5" />
                  <span>Confirmar Pagamento</span>
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Confirmation Modal */}
      <AnimatePresence>
        {confirmModalState?.isOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-100 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "p-3 rounded-2xl flex items-center justify-center",
                    confirmModalState.variant === 'danger' ? "bg-rose-100 text-rose-600" : "bg-indigo-100 text-indigo-600"
                  )}>
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-800">{confirmModalState.title}</h3>
                </div>
                <button
                  onClick={() => setConfirmModalState(null)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-slate-600 text-sm leading-relaxed font-medium">
                {confirmModalState.message}
              </p>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmModalState(null)}
                  className="px-4 py-2.5 rounded-xl font-bold text-slate-600 hover:bg-slate-100 text-sm transition-colors"
                >
                  {confirmModalState.cancelText || 'Cancelar'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    confirmModalState.onConfirm();
                  }}
                  className={cn(
                    "px-5 py-2.5 rounded-xl font-bold text-white text-sm transition-all shadow-md active:scale-95",
                    confirmModalState.variant === 'danger' 
                      ? "bg-rose-600 hover:bg-rose-700 shadow-rose-200" 
                      : "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200"
                  )}
                >
                  {confirmModalState.confirmText || 'Confirmar'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
    </ErrorBoundary>
  );
}
