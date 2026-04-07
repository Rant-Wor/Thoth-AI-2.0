export interface Message {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: Date;
}

export interface Chat {
  id: string;
  title: string;
  messages: Message[];
  createdAt: Date;
}

export interface UploadedFile {
  name: string;
  size: number;
}

export interface AppSettings {
  openaiKey: string;
  model: string;
  systemPrompt: string;
  userName: string;
  darkMode: boolean;
  uploadedFiles: UploadedFile[];
}

export const DEFAULT_SETTINGS: AppSettings = {
  openaiKey: "",
  model: "gpt-4.1-mini",
  systemPrompt: "You are Thoth, an AI assistant by Integration Team. You are helpful, knowledgeable, and provide accurate responses.",
  userName: "",
  darkMode: false,
  uploadedFiles: [],
};

const STORAGE_KEY = "thoth-settings";

export function generateId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function formatTime(date: Date): string {
  return date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
}

export function loadSettings(): AppSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
  } catch { return DEFAULT_SETTINGS; }
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}
