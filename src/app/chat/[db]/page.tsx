'use client';

import {
  useState,
  useEffect,
  useCallback,
  useRef,
} from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Settings,
  HelpCircle,
  Plus,
  MessageSquare,
  Archive,
  FileText,
  Edit3,
  Send,
  Paperclip,
  RefreshCw,
  ChevronRight,
  Shield,
  BookOpen,
  Link,
  X,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  getDatabaseBySlug,
  getEffectiveSystemPrompt,
  getEffectiveKnowledgeBase,
  KnowledgeBaseEntry,
  generateKBId,
  saveUserKnowledgeBase,
  getUserKnowledgeBase,
} from '@/lib/databases';
import {
  Chat,
  Message,
  AppSettings,
  DEFAULT_SETTINGS,
  generateId,
  formatTime,
  loadSettings,
  saveSettings,
} from '@/lib/store';
import SettingsModal from '@/components/SettingsModal';
import type { DatabaseConfig } from '@/lib/databases';


export default function ChatPage() {
  const params = useParams();
  const router = useRouter();
  const dbSlug = params.db as string;

  // Page State
  const [mounted, setMounted] = useState(false);
  const [db, setDb] = useState<DatabaseConfig | null>(null);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [showSettings, setShowSettings] = useState(false);
  const [currentChat, setCurrentChat] = useState<Chat | null>(null);
  const [chats, setChats] = useState<Chat[]>([]);
  const [userKB, setUserKB] = useState<KnowledgeBaseEntry[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedNav, setExpandedNav] = useState<string | null>(null);
  const [kbExpanded, setKbExpanded] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const urlInputRef = useRef<HTMLInputElement>(null);

  // Load database and chats on mount
  useEffect(() => {
    const loadDb = getDatabaseBySlug(dbSlug) || null;
    setDb(loadDb);

    const savedSettings = loadSettings();
    setSettings(savedSettings);

    if (loadDb) {
      const chatsKey = `czs-ai-chats-${loadDb.id}`;
      const savedChats: Chat[] = [];
      try {
        const chatsData = localStorage.getItem(chatsKey);
        if (chatsData) {
          const parsed = JSON.parse(chatsData) as Chat[];
          savedChats.push(...parsed.slice(-10)); // Last 10 chats
        }
      } catch (err) {
        console.error('Failed to load chats:', err);
      }
      setChats(savedChats);

      // Load user KB if personal database
      if (loadDb.id === 'personal') {
        const userKBEntries = getUserKnowledgeBase();
        setUserKB(userKBEntries);
      }
    }

    setMounted(true);
  }, [dbSlug]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = Math.min(
        textareaRef.current.scrollHeight,
        150
      ) + 'px';
    }
  }, [inputValue]);

  // Format file size
  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  };

  // Handle KB URL addition
  const handleAddKBUrl = useCallback(async (url: string) => {
    if (!url.trim()) return;

    try {
      const response = await fetch('/api/kb', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch URL');
      }

      const data = await response.json();
      const newEntry: KnowledgeBaseEntry = {
        id: generateKBId(),
        label: new URL(url).hostname,
        url,
        addedAt: new Date().toISOString(),
        entryType: 'url',
        extractedText: data.text,
      };

      const updated = [...userKB, newEntry];
      setUserKB(updated);
      saveUserKnowledgeBase(updated);

      if (urlInputRef.current) {
        urlInputRef.current.value = '';
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to add URL'
      );
    }
  }, [userKB]);

  // Handle KB file selection
  const handleAddKBFile = useCallback(async (file: File) => {
    if (!file) return;

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/kb', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to process file');
      }

      const data = await response.json();
      const newEntry: KnowledgeBaseEntry = {
        id: generateKBId(),
        label: file.name,
        url: '',
        addedAt: new Date().toISOString(),
        entryType: 'file',
        size: file.size,
        extractedText: data.text,
      };

      const updated = [...userKB, newEntry];
      setUserKB(updated);
      saveUserKnowledgeBase(updated);

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to add file'
      );
    }
  }, [userKB]);

  // Remove KB entry
  const handleRemoveKBEntry = useCallback((id: string) => {
    const updated = userKB.filter((entry) => entry.id !== id);
    setUserKB(updated);
    saveUserKnowledgeBase(updated);
  }, [userKB]);

  // Start new chat
  const handleNewChat = useCallback(() => {
    const newChat: Chat = {
      id: generateId(),
      title: 'New Chat',
      messages: [],
      createdAt: new Date(),
    };
    setCurrentChat(newChat);
    setMessages([]);
    setInputValue('');
    setError(null);
  }, []);

  // Load chat
  const handleLoadChat = useCallback((chat: Chat) => {
    setCurrentChat(chat);
    setMessages(chat.messages);
    setInputValue('');
    setError(null);
  }, []);

  // Save current chat to localStorage
  const saveChat = useCallback(
    (chat: Chat, messagesToSave: Message[]) => {
      if (!db) return;

      const updatedChat = { ...chat, messages: messagesToSave };
      const chatsKey = `czs-ai-chats-${db.id}`;

      try {
        const existing: Chat[] = [];
        const stored = localStorage.getItem(chatsKey);
        if (stored) {
          existing.push(...JSON.parse(stored));
        }

        const idx = existing.findIndex((c) => c.id === chat.id);
        if (idx >= 0) {
          existing[idx] = updatedChat;
        } else {
          existing.push(updatedChat);
        }

        localStorage.setItem(chatsKey, JSON.stringify(existing.slice(-50)));
        setChats(existing.slice(-10));
      } catch (err) {
        console.error('Failed to save chat:', err);
      }
    },
    [db]
  );

  // Send message
  const handleSendMessage = useCallback(async () => {
    if (!inputValue.trim() || !db || !settings.openaiKey) {
      if (!settings.openaiKey) {
        setError('Please set your OpenAI API key in settings');
      }
      return;
    }

    const userMessage: Message = {
      id: generateId(),
      role: 'user',
      content: inputValue,
      timestamp: new Date(),
    };

    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInputValue('');
    setIsLoading(true);
    setError(null);

    try {
      // Get effective system prompt and KB
      const systemPrompt = getEffectiveSystemPrompt(db);
      const adminKB = getEffectiveKnowledgeBase(db);

      // Combine KB sources
      let fullKB = adminKB;
      if (db.id === 'personal' && userKB.length > 0) {
        const userKBText = userKB
          .filter((e) => e.extractedText)
          .map((e) => `[${e.label}]\n${e.extractedText}`)
          .join('\n\n');
        fullKB = fullKB ? `${fullKB}\n\n${userKBText}` : userKBText;
      }

      // Build final system prompt
      let finalSystemPrompt = systemPrompt;
      if (fullKB) {
        finalSystemPrompt = `${systemPrompt}\n\nKnowledge Base:\n${fullKB}`;
      }

      // Prepare chat messages (last 20 for context)
      const chatMessages = updatedMessages.slice(-20).map((msg) => ({
        role: msg.role as 'user' | 'assistant' | 'system',
        content: msg.content,
      }));

      // Call chat API with streaming
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: chatMessages,
          systemPrompt: finalSystemPrompt,
          model: settings.model,
          apiKey: settings.openaiKey,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.error || `API error: ${response.status}`
        );
      }

      // Stream response
      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No response stream');
      }

      let assistantContent = '';
      const assistantMessage: Message = {
        id: generateId(),
        role: 'assistant',
        content: '',
        timestamp: new Date(),
      };
      let messagesWithAssistant = [...updatedMessages, assistantMessage];

      const decoder = new TextDecoder();
      let isProcessing = true;

      while (isProcessing) {
        const { done, value } = await reader.read();

        if (done) {
          isProcessing = false;
          break;
        }

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data:')) {
            const data = line.slice(5).trim();

            if (data === '[DONE]') {
              isProcessing = false;
              break;
            }

            if (data) {
              try {
                const parsed = JSON.parse(data);
                const delta = parsed.choices?.[0]?.delta?.content;

                if (delta) {
                  assistantContent += delta;
                  assistantMessage.content = assistantContent;
                  messagesWithAssistant = [
                    ...updatedMessages,
                    assistantMessage,
                  ];
                  setMessages(messagesWithAssistant);
                }
              } catch (e) {
                // Ignore JSON parse errors
              }
            }
          }
        }
      }

      // Save chat
      let chat = currentChat;
      if (!chat) {
        chat = {
          id: generateId(),
          title:
            inputValue.slice(0, 50) +
            (inputValue.length > 50 ? '...' : ''),
          messages: [],
          createdAt: new Date(),
        };
        setCurrentChat(chat);
      }

      saveChat(chat, messagesWithAssistant);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send message');
      setMessages(updatedMessages); // Keep user message even on error
    } finally {
      setIsLoading(false);
    }
  }, [
    inputValue,
    db,
    dbSlug,
    settings.openaiKey,
    settings.model,
    messages,
    currentChat,
    userKB,
    saveChat,
  ]);

  // Handle settings save
  const handleSaveSettings = useCallback((newSettings: AppSettings) => {
    setSettings(newSettings);
    saveSettings(newSettings);
    setShowSettings(false);
  }, []);

  // Loading state
  if (!mounted || !db) {
    return (
      <div className="h-screen flex items-center justify-center bg-gradient-to-br from-amber-50 via-orange-50 to-rose-50">
        <div className="flex flex-col items-center gap-4">
          <RefreshCw className="w-8 h-8 animate-spin text-amber-700" />
          <p className="text-amber-700 font-medium">Loading Thoth...</p>
        </div>
      </div>
    );
  }

  const apiKeyStatus =
    settings.openaiKey && settings.openaiKey.length > 0
      ? 'Set'
      : 'Not Set';

  return (
    <div className="h-screen flex bg-white text-gray-900">
      {/* Sidebar */}
      <div className="w-64 border-r border-gray-200 flex flex-col bg-gray-50 overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-gray-200">
          <button
            onClick={() => router.push('/')}
            className="flex items-center gap-2 text-amber-700 hover:text-amber-900 mb-4 font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center text-sm font-bold text-amber-700">
              {db.name.charAt(0)}
            </div>
            <div>
              <p className="font-semibold text-sm text-gray-900">
                {db.name}
              </p>
              {db.description && (
                <p className="text-xs text-gray-500 truncate">
                  {db.description}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* New Chat Button */}
        <button
          onClick={handleNewChat}
          className="m-4 flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-amber-100 text-amber-700 hover:bg-amber-200 font-medium text-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Chat
        </button>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto px-2 space-y-1">
          {/* Recent Chats */}
          <div>
            <button
              onClick={() =>
                setExpandedNav(
                  expandedNav === 'recent' ? null : 'recent'
                )
              }
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-gray-200 text-gray-700 text-sm font-medium transition-colors"
            >
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4" />
                Recent Chats
              </div>
              {expandedNav === 'recent' ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
            {expandedNav === 'recent' && (
              <div className="ml-2 space-y-1">
                {chats.length === 0 ? (
                  <p className="px-3 py-2 text-xs text-gray-500">
                    No chats yet
                  </p>
                ) : (
                  chats.map((chat) => (
                    <button
                      key={chat.id}
                      onClick={() => handleLoadChat(chat)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm truncate transition-colors ${
                        currentChat?.id === chat.id
                          ? 'bg-amber-100 text-amber-900'
                          : 'hover:bg-gray-200 text-gray-700'
                      }`}
                      title={chat.title}
                    >
                      {chat.title}
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Archived */}
          <button
            onClick={() =>
              setExpandedNav(expandedNav === 'archived' ? null : 'archived')
            }
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-gray-200 text-gray-700 text-sm font-medium transition-colors"
          >
            <div className="flex items-center gap-2">
              <Archive className="w-4 h-4" />
              Archived
            </div>
            {expandedNav === 'archived' ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>

          {/* Templates */}
          <button
            onClick={() =>
              setExpandedNav(
                expandedNav === 'templates' ? null : 'templates'
              )
            }
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-gray-200 text-gray-700 text-sm font-medium transition-colors"
          >
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4" />
              Templates
            </div>
            {expandedNav === 'templates' ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>

          {/* Drafts */}
          <button
            onClick={() =>
              setExpandedNav(expandedNav === 'drafts' ? null : 'drafts')
            }
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-gray-200 text-gray-700 text-sm font-medium transition-colors"
          >
            <div className="flex items-center gap-2">
              <Edit3 className="w-4 h-4" />
              Drafts
            </div>
            {expandedNav === 'drafts' ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>

          {/* Knowledge Base (Personal DB only) */}
          {db.id === 'personal' && (
            <div>
              <button
                onClick={() => setKbExpanded(!kbExpanded)}
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-gray-200 text-gray-700 text-sm font-medium transition-colors"
              >
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4" />
                  Knowledge Base
                </div>
                {kbExpanded ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>

              {kbExpanded && (
                <div className="ml-2 space-y-2 py-2">
                  {/* File Upload */}
                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.docx,.txt,.md,.csv"
                      onChange={(e) => {
                        if (e.target.files?.[0]) {
                          handleAddKBFile(e.target.files[0]);
                        }
                      }}
                      className="hidden"
                    />
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-200 text-gray-700 hover:bg-gray-300 text-xs font-medium transition-colors"
                    >
                      <Paperclip className="w-3 h-3" />
                      Upload File
                    </button>
                  </div>

                  {/* URL Input */}
                  <div>
                    <input
                      ref={urlInputRef}
                      type="url"
                      placeholder="Paste URL..."
                      onKeyDown={(e) => {
                        if (
                          e.key === 'Enter' &&
                          urlInputRef.current?.value
                        ) {
                          handleAddKBUrl(urlInputRef.current.value);
                        }
                      }}
                      className="w-full px-2 py-1 rounded-md border border-gray-300 text-xs placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>

                  {/* KB Entries */}
                  {userKB.length === 0 ? (
                    <p className="px-3 py-2 text-xs text-gray-500">
                      No knowledge base entries
                    </p>
                  ) : (
                    <div className="space-y-1">
                      {userKB.map((entry) => (
                        <div
                          key={entry.id}
                          className="flex items-center justify-between px-3 py-2 rounded-lg bg-gray-100 text-xs group"
                        >
                          <div className="flex-1 min-w-0">
                            <p className="text-gray-700 truncate font-medium">
                              {entry.label || (entry.entryType === 'url' ? entry.url : 'File')}
                            </p>
                            {entry.size && (
                              <p className="text-gray-500 text-xs">
                                {formatBytes(entry.size)}
                              </p>
                            )}
                          </div>
                          <button
                            onClick={() => handleRemoveKBEntry(entry.id)}
                            className="ml-2 text-gray-500 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 p-4 space-y-2">
          <button
            onClick={() => setShowSettings(true)}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-200 text-gray-700 text-sm font-medium transition-colors"
          >
            <Settings className="w-4 h-4" />
            Settings
          </button>
          {settings.userName && (
            <div className="text-xs text-gray-600 px-3">
              <p className="font-medium">User: {settings.userName}</p>
            </div>
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="border-b border-gray-200 bg-white px-8 py-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">☾✧</span>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Thoth</h1>
              <p className="text-sm text-gray-600">{db.nameTh}</p>
            </div>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-2 text-gray-600">
              <Shield className="w-4 h-4" />
              Encrypted Workspace
            </div>
            <div className={`flex items-center gap-2 ${
              settings.openaiKey ? 'text-green-600' : 'text-orange-600'
            }`}>
              <div className={`w-2 h-2 rounded-full ${
                settings.openaiKey ? 'bg-green-600' : 'bg-orange-600'
              }`}></div>
              {settings.openaiKey ? 'Thoth Active' : 'Set API Key'}
            </div>
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-8 space-y-6 bg-gradient-to-b from-white to-gray-50">
          {messages.length === 0 ? (
            /* Welcome Screen */
            <div className="flex flex-col items-center justify-center h-full text-center">
              <div className="text-5xl mb-4">☾✧</div>
              <h2 className="text-3xl font-bold text-gray-900 mb-2">
                {db.name}
              </h2>
              {db.description && (
                <p className="text-lg text-gray-600 mb-8 max-w-2xl">
                  {db.description}
                </p>
              )}

              {/* Example Questions */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-2xl">
                {[
                  'Tell me more about this',
                  'Give me an example',
                  'Summarize this',
                  'Explain this differently',
                ].map((question, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      setInputValue(question);
                      if (textareaRef.current) {
                        textareaRef.current.focus();
                      }
                    }}
                    className="p-4 rounded-lg border border-gray-200 text-gray-700 hover:bg-amber-50 hover:border-amber-300 transition-colors text-left"
                  >
                    <p className="font-medium">{question}</p>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* Messages */
            <>
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${
                    msg.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-2xl rounded-lg px-6 py-4 ${
                      msg.role === 'user'
                        ? 'bg-amber-100 text-gray-900'
                        : 'bg-gray-100 text-gray-900'
                    }`}
                  >
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">
                      {msg.content}
                    </p>
                    <p className="text-xs text-gray-600 mt-2 opacity-70">
                      {formatTime(new Date(msg.timestamp))}
                    </p>
                  </div>
                </div>
              ))}

              {/* Typing Indicator */}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-gray-100 rounded-lg px-6 py-4">
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-100"></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-200"></div>
                    </div>
                  </div>
                </div>
              )}

              {/* Error Message */}
              {error && (
                <div className="flex justify-center">
                  <div className="bg-red-50 border border-red-200 rounded-lg px-6 py-4 text-red-700 text-sm max-w-2xl">
                    {error}
                  </div>
                </div>
              )}

              {/* Suggestion Chips */}
              {!isLoading && messages.length > 0 && messages[messages.length - 1]?.role === 'assistant' && (
                <div className="flex justify-center gap-3 pt-4">
                  {['Explain more', 'Give examples', 'Summarize'].map(
                    (suggestion) => (
                      <button
                        key={suggestion}
                        onClick={() => {
                          setInputValue(suggestion);
                          if (textareaRef.current) {
                            textareaRef.current.focus();
                          }
                        }}
                        className="px-4 py-2 rounded-full border border-gray-300 text-gray-700 hover:bg-amber-50 hover:border-amber-300 text-sm transition-colors"
                      >
                        {suggestion}
                      </button>
                    )
                  )}
                </div>
              )}

              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Input Area */}
        <div className="border-t border-gray-200 bg-white p-6">
          {/* Status Bar */}
          <div className="flex items-center justify-between text-xs text-gray-600 mb-4">
            <div className="flex items-center gap-2">
              <Shield className="w-3 h-3" />
              Encrypted Workspace
            </div>
            <div className={`flex items-center gap-2 ${
              settings.openaiKey ? 'text-green-600' : 'text-orange-600'
            }`}>
              <div className={`w-2 h-2 rounded-full ${
                settings.openaiKey ? 'bg-green-600' : 'bg-orange-600'
              }`}></div>
              {apiKeyStatus}
            </div>
          </div>

          {/* Input Controls */}
          <div className="flex gap-4">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="p-3 rounded-lg hover:bg-gray-100 text-gray-600 hover:text-gray-900 transition-colors"
              title="Attach file"
            >
              <Paperclip className="w-5 h-5" />
            </button>

            <textarea
              ref={textareaRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && e.ctrlKey) {
                  handleSendMessage();
                }
              }}
              placeholder="Ask Thoth anything... (Ctrl+Enter to send)"
              className="flex-1 px-4 py-3 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-amber-500 resize-none text-sm"
              style={{ maxHeight: '150px' }}
            />

            <button
              onClick={handleSendMessage}
              disabled={isLoading || !inputValue.trim() || !settings.openaiKey}
              className="px-6 py-3 rounded-lg bg-amber-100 text-amber-700 hover:bg-amber-200 disabled:bg-gray-100 disabled:text-gray-400 transition-colors font-medium"
              title="Send message (Ctrl+Enter)"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Hidden file input for attachments */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={(e) => {
          if (e.target.files?.[0]) {
            // In a real implementation, this would attach the file to the message
            console.log('File selected:', e.target.files[0]);
          }
        }}
        className="hidden"
        accept=".pdf,.docx,.txt,.md,.csv,.jpg,.png,.gif"
      />

      {/* Settings Modal */}
      {showSettings && (
        <SettingsModal
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}
