// ============================================================
// KNOWLEDGE BASE ENTRY
// ============================================================
export interface KnowledgeBaseEntry {
  id: string;
  label: string;
  url: string;
  addedAt: string;
  entryType: "url" | "file";
  size?: number;
  extractedText?: string; // ACTUAL text content — this is what makes KB useful
}

// ============================================================
// DATABASE CONFIG
// ============================================================
export interface DatabaseConfig {
  id: string;
  slug: string;
  name: string;
  nameTh: string;
  description: string;
  descriptionTh: string;
  icon: string;
  pageClass: string;
  accentColor: string;
  bgGradient: string;
  systemPrompt: string;
  exampleQuestions: string[];
  knowledgeBase?: KnowledgeBaseEntry[];
  isCustom?: boolean;
  createdAt?: string;
}

// ============================================================
// ADMIN OVERRIDE
// ============================================================
export interface AdminOverride {
  id: string;
  customSystemPrompt?: string;
  exampleQuestions?: string[];
  notes?: string;
  knowledgeBase?: KnowledgeBaseEntry[];
}

// ============================================================
// FIXED DATABASES — only "Your AI"
// ============================================================
export const FIXED_DATABASES: DatabaseConfig[] = [
  {
    id: "personal",
    slug: "personal",
    name: "Your AI",
    nameTh: "AI ของคุณ",
    description: "Customize Thoth for your own needs",
    descriptionTh: "ปรับแต่ง Thoth ตามความต้องการของคุณ",
    icon: "✨",
    pageClass: "page-personal",
    accentColor: "#8A5050",
    bgGradient: "linear-gradient(135deg, #A06060 0%, #784040 100%)",
    systemPrompt: `You are Thoth, a personal AI assistant by Integration Team.
You can:
- Answer questions accurately and concisely
- Analyze and summarize data
- Give advice and consultation on any topic
- Adapt your persona as needed
Answer in the language the user uses.`,
    exampleQuestions: [
      "Summarize this document for me",
      "Analyze this data",
      "Help me write a professional email",
      "Translate English to Thai",
    ],
  },
];

// ============================================================
// CUSTOM DATABASE THEMES — cycling palette
// ============================================================
export const CUSTOM_DB_THEMES = [
  { pageClass: "page-custom-1", accentColor: "#C46040", bgGradient: "linear-gradient(135deg, #C46040, #A05038)" },
  { pageClass: "page-custom-2", accentColor: "#C4963C", bgGradient: "linear-gradient(135deg, #C4963C, #A07820)" },
  { pageClass: "page-custom-3", accentColor: "#4A7840", bgGradient: "linear-gradient(135deg, #5A8450, #3A6030)" },
  { pageClass: "page-custom-4", accentColor: "#3A5C80", bgGradient: "linear-gradient(135deg, #4870A0, #2A4868)" },
  { pageClass: "page-custom-5", accentColor: "#8A5050", bgGradient: "linear-gradient(135deg, #A06060, #784040)" },
  { pageClass: "page-custom-6", accentColor: "#6C7038", bgGradient: "linear-gradient(135deg, #7C8048, #4C5020)" },
];

// ============================================================
// STORAGE KEYS
// ============================================================
const STORAGE_CUSTOM_DBS = "thoth-custom-databases";
const STORAGE_ADMIN_OVERRIDES = "thoth-admin-overrides";
const STORAGE_ADMIN_PASSWORD = "thoth-admin-password";
const STORAGE_USER_KB = "thoth-user-kb";
const DEFAULT_ADMIN_PASSWORD = "staff1234";

// ============================================================
// ID GENERATORS
// ============================================================
export function generateSlug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9\u0E00-\u0E7F]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || `db-${Date.now()}`;
}

export function generateKBId(): string {
  return "kb-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// ============================================================
// CUSTOM DATABASE HELPERS
// ============================================================
export function loadCustomDatabases(): DatabaseConfig[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_CUSTOM_DBS);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

export function saveCustomDatabases(dbs: DatabaseConfig[]): void {
  localStorage.setItem(STORAGE_CUSTOM_DBS, JSON.stringify(dbs));
}

// ============================================================
// COMBINED LOOKUP
// ============================================================
export function getAllDatabases(): DatabaseConfig[] {
  if (typeof window === "undefined") return FIXED_DATABASES;
  return [...FIXED_DATABASES, ...loadCustomDatabases()];
}

export function getDatabaseBySlug(slug: string): DatabaseConfig | undefined {
  return getAllDatabases().find((db) => db.slug === slug);
}

// ============================================================
// ADMIN OVERRIDES
// ============================================================
export function loadAdminOverrides(): AdminOverride[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_ADMIN_OVERRIDES);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

export function saveAdminOverrides(overrides: AdminOverride[]): void {
  localStorage.setItem(STORAGE_ADMIN_OVERRIDES, JSON.stringify(overrides));
}

// ============================================================
// ADMIN PASSWORD
// ============================================================
export function getAdminPassword(): string {
  if (typeof window === "undefined") return DEFAULT_ADMIN_PASSWORD;
  return localStorage.getItem(STORAGE_ADMIN_PASSWORD) || DEFAULT_ADMIN_PASSWORD;
}

export function setAdminPassword(pw: string): void {
  localStorage.setItem(STORAGE_ADMIN_PASSWORD, pw);
}

// ============================================================
// USER KNOWLEDGE BASE (for "Your AI" — user-facing)
// ============================================================
export function getUserKnowledgeBase(): KnowledgeBaseEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_USER_KB);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

export function saveUserKnowledgeBase(entries: KnowledgeBaseEntry[]): void {
  localStorage.setItem(STORAGE_USER_KB, JSON.stringify(entries));
}

// ============================================================
// EFFECTIVE SYSTEM PROMPT (checks admin overrides)
// ============================================================
export function getEffectiveSystemPrompt(db: DatabaseConfig): string {
  if (typeof window === "undefined") return db.systemPrompt;
  const overrides = loadAdminOverrides();
  const override = overrides.find((o) => o.id === db.id);
  return override?.customSystemPrompt?.trim() || db.systemPrompt;
}

// ============================================================
// EFFECTIVE KNOWLEDGE BASE — combines ALL KB text for a database
// This is what makes KB ACTUALLY WORK:
// - Admin overrides KB (for fixed DBs)
// - Custom DB's own KB entries
// - User KB (for "personal" DB only)
// Returns combined extracted text ready to inject into prompt
// ============================================================
export function getEffectiveKnowledgeBase(db: DatabaseConfig): string {
  if (typeof window === "undefined") return "";
  const parts: string[] = [];

  // 1. Admin overrides KB
  const overrides = loadAdminOverrides();
  const override = overrides.find((o) => o.id === db.id);
  if (override?.knowledgeBase) {
    for (const entry of override.knowledgeBase) {
      if (entry.extractedText) parts.push(`[${entry.label}]\n${entry.extractedText}`);
    }
  }

  // 2. Custom DB's own KB
  if (db.knowledgeBase) {
    for (const entry of db.knowledgeBase) {
      if (entry.extractedText) parts.push(`[${entry.label}]\n${entry.extractedText}`);
    }
  }

  // 3. User KB (only for "personal" DB)
  if (db.id === "personal") {
    const userKB = getUserKnowledgeBase();
    for (const entry of userKB) {
      if (entry.extractedText) parts.push(`[${entry.label}]\n${entry.extractedText}`);
    }
  }

  return parts.join("\n\n");
}
