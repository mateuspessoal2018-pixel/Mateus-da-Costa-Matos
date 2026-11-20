// Camada de armazenamento local usando IndexedDB (via idb-keyval).
// Guarda todos os dados do app em UM único registro, em vez de várias
// chaves separadas no localStorage. Isso evita que uma parte dos dados
// fique desatualizada em relação a outra, e remove o limite de ~5MB
// do localStorage.
//
// Para usar: `npm install idb-keyval`

import { get, set } from 'idb-keyval';
import type { Transaction, Debt, CreditCard, CardPurchase, CardInvoicePayment } from './types';

const STORAGE_KEY = 'financas_state_v2';
const SCHEMA_VERSION = 3;

// Chaves antigas, usadas pela versão em localStorage.
// Mantidas aqui só para a migração; não devem receber novas gravações.
const LEGACY_KEYS = {
  transactions: 'app_transactions',
  debts: 'app_debts',
  initialBalance: 'app_initial_balance',
  initialLoanBalance: 'app_initial_loan_balance',
  coopInitialBalance: 'app_coop_initial_balance',
  creditCards: 'app_credit_cards',
  cardPurchases: 'app_card_purchases',
  cardInvoicePayments: 'app_card_invoice_payments',
} as const;

export interface FinancasState {
  schemaVersion: number;
  updatedAt: string;
  transactions: Transaction[];
  debts: Debt[];
  initialBalance: number;
  initialLoanBalance: number;
  coopInitialBalance: number;
  creditCards: CreditCard[];
  cardPurchases: CardPurchase[];
  cardInvoicePayments: CardInvoicePayment[];
}

const DEFAULT_CARDS: CreditCard[] = [
  { id: 'card-1', name: 'Nubank', limit: 4000, closingDay: 25, dueDay: 5, color: 'from-purple-600 to-indigo-700', lastDigits: '4321' },
  { id: 'card-2', name: 'Itaú', limit: 6000, closingDay: 15, dueDay: 25, color: 'from-orange-500 to-amber-600', lastDigits: '8890' },
];

// Saldo inicial na virada de 2025 para 2026:
// - Devedores listados somam R$ 15.806,00 (lançados em 31/12/2025)
// - Pendências empréstimo em 01/01/2026 = R$ 17.446,00 (15.806 + 1.640)
// - Dinheiro disponível em 01/01/2026 = R$ 3.418,18 (19.224,18 - 15.806)
export const INITIAL_2026_BALANCE = 19224.18;
export const INITIAL_2026_LOAN_BALANCE = 1640;

const INITIAL_DEBTORS_2025_2026: Array<{ id: string; personName: string; amount: number }> = [
  { id: 'init-2026-istaine', personName: 'Istaine', amount: 3250 },
  { id: 'init-2026-sebastiao', personName: 'Sebastiao', amount: 3036 },
  { id: 'init-2026-ariane', personName: 'Ariane', amount: 1800 },
  { id: 'init-2026-nazare', personName: 'Nazare', amount: 1500 },
  { id: 'init-2026-marcos', personName: 'Marcos', amount: 1200 },
  { id: 'init-2026-miqueias', personName: 'Miqueias', amount: 1000 },
  { id: 'init-2026-igila', personName: 'Igila', amount: 1000 },
  { id: 'init-2026-durval', personName: 'Durval', amount: 840 },
  { id: 'init-2026-catiane', personName: 'Catiane', amount: 800 },
  { id: 'init-2026-mambe', personName: 'Mambe', amount: 640 },
  { id: 'init-2026-romario', personName: 'Romario', amount: 380 },
  { id: 'init-2026-chiquim', personName: 'Chiquim', amount: 240 },
  { id: 'init-2026-lazaro', personName: 'Lazaro', amount: 120 },
];

export function createInitial2026Transactions(): Transaction[] {
  return INITIAL_DEBTORS_2025_2026.map((item) => ({
    id: item.id,
    type: 'loan',
    category: 'Emprestado',
    personName: item.personName,
    description: 'Saldo inicial (virada 2025/2026)',
    amount: item.amount,
    interestAmount: 0,
    totalToReceive: item.amount,
    date: '2025-12-31',
  }));
}

function emptyState(): FinancasState {
  return {
    schemaVersion: SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    transactions: createInitial2026Transactions(),
    debts: [],
    initialBalance: INITIAL_2026_BALANCE,
    initialLoanBalance: INITIAL_2026_LOAN_BALANCE,
    coopInitialBalance: 0,
    creditCards: DEFAULT_CARDS,
    cardPurchases: [],
    cardInvoicePayments: [],
  };
}

function safeParseArray<T>(raw: string | null): T[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function safeParseNumber(raw: string | null): number {
  if (!raw) return 0;
  const n = Number(raw);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Lê os dados antigos do localStorage (se existirem) e monta um
 * FinancasState equivalente. Não apaga nada do localStorage — quem
 * chama decide quando apagar, depois de confirmar que a gravação no
 * IndexedDB deu certo.
 */
function readLegacyLocalStorage(): FinancasState | null {
  const hasAnyLegacyData = Object.values(LEGACY_KEYS).some(
    (key) => localStorage.getItem(key) !== null
  );
  if (!hasAnyLegacyData) return null;

  const savedCards = localStorage.getItem(LEGACY_KEYS.creditCards);

  return {
    schemaVersion: SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    transactions: safeParseArray<Transaction>(localStorage.getItem(LEGACY_KEYS.transactions)),
    debts: safeParseArray<Debt>(localStorage.getItem(LEGACY_KEYS.debts)),
    initialBalance: safeParseNumber(localStorage.getItem(LEGACY_KEYS.initialBalance)),
    initialLoanBalance: safeParseNumber(localStorage.getItem(LEGACY_KEYS.initialLoanBalance)),
    coopInitialBalance: safeParseNumber(localStorage.getItem(LEGACY_KEYS.coopInitialBalance)),
    creditCards: savedCards ? safeParseArray<CreditCard>(savedCards) : DEFAULT_CARDS,
    cardPurchases: safeParseArray<CardPurchase>(localStorage.getItem(LEGACY_KEYS.cardPurchases)),
    cardInvoicePayments: safeParseArray<CardInvoicePayment>(localStorage.getItem(LEGACY_KEYS.cardInvoicePayments)),
  };
}

/** Remove as chaves antigas do localStorage. Só chamar depois de confirmar a migração. */
function clearLegacyLocalStorage() {
  Object.values(LEGACY_KEYS).forEach((key) => localStorage.removeItem(key));
}

/**
 * Carrega o estado do app. Ordem de prioridade:
 * 1. IndexedDB (dado já migrado ou já na versão nova)
 * 2. localStorage antigo (migra automaticamente e grava no IndexedDB)
 * 3. Estado vazio (primeira vez usando o app)
 */
export async function loadState(): Promise<FinancasState> {
  const fromIndexedDb = await get<FinancasState>(STORAGE_KEY);
  if (fromIndexedDb) {
    if ((!fromIndexedDb.schemaVersion || fromIndexedDb.schemaVersion < SCHEMA_VERSION) && fromIndexedDb.transactions.length === 0) {
      const initialized: FinancasState = {
        ...fromIndexedDb,
        schemaVersion: SCHEMA_VERSION,
        updatedAt: new Date().toISOString(),
        transactions: createInitial2026Transactions(),
        initialBalance: INITIAL_2026_BALANCE,
        initialLoanBalance: INITIAL_2026_LOAN_BALANCE,
      };
      await set(STORAGE_KEY, initialized);
      return initialized;
    }
    return fromIndexedDb;
  }

  const migrated = readLegacyLocalStorage();
  if (migrated) {
    await set(STORAGE_KEY, migrated);
    clearLegacyLocalStorage();
    return migrated;
  }

  return emptyState();
}

/** Salva o estado completo no IndexedDB. */
export async function saveState(state: Omit<FinancasState, 'schemaVersion' | 'updatedAt'>): Promise<void> {
  const toSave: FinancasState = {
    ...state,
    schemaVersion: SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
  };
  await set(STORAGE_KEY, toSave);
}

/** Pede ao navegador para não apagar os dados do site automaticamente por falta de espaço. */
export async function requestPersistentStorage(): Promise<boolean> {
  if (navigator.storage?.persist) {
    return navigator.storage.persist();
  }
  return false;
}
