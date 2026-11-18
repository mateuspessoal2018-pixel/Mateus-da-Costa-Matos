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
const SCHEMA_VERSION = 2;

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

function emptyState(): FinancasState {
  return {
    schemaVersion: SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    transactions: [],
    debts: [],
    initialBalance: 0,
    initialLoanBalance: 0,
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
  if (fromIndexedDb) return fromIndexedDb;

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
