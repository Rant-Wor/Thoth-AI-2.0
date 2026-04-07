'use client';

import { useState, useEffect } from 'react';
import {
  FIXED_DATABASES,
  DatabaseConfig,
  CUSTOM_DB_THEMES,
  KnowledgeBaseEntry,
  loadCustomDatabases,
  saveCustomDatabases,
  generateSlug,
  generateKBId,
  loadAdminOverrides,
  saveAdminOverrides,
  AdminOverride,
  getAdminPassword,
  setAdminPassword,
} from '@/lib/databases';
import {
  Lock,
  LogOut,
  Plus,
  Trash2,
  Save,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  FileText,
  Link as LinkIcon,
  Eye,
  EyeOff,
} from 'lucide-react';

// Utility function to format bytes
function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

export default function AdminPage() {
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeTab, setActiveTab] = useState<'manage' | 'add' | 'password'>('manage');
  const [adminOverrides, setAdminOverrides] = useState<AdminOverride[]>([]);
  const [customDatabases, setCustomDatabases] = useState<DatabaseConfig[]>([]);
  const [expandedDBs, setExpandedDBs] = useState<Set<string>>(new Set());
  const [unsavedChanges, setUnsavedChanges] = useState(false);
  const [unsavedCustomDBs, setUnsavedCustomDBs] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  // Add new database form state
  const [newDBForm, setNewDBForm] = useState({
    icon: '🤖',
    nameTh: '',
    nameEn: '',
    descriptionTh: '',
    descriptionEn: '',
    systemPrompt: '',
    exampleQuestions: [''],
    knowledgeBase: [] as KnowledgeBaseEntry[],
  });
  const [newDBError, setNewDBError] = useState('');
  const [newDBUploading, setNewDBUploading] = useState(false);

  // Change password form state
  const [passwordForm, setPasswordForm] = useState({
    current: '',
    new: '',
    confirm: '',
  });
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  // Initialize data
  useEffect(() => {
    setAdminOverrides(loadAdminOverrides());
    setCustomDatabases(loadCustomDatabases());
    setLoading(false);
  }, []);

  // Authentication handlers
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password === getAdminPassword()) {
      setAuthenticated(true);
    } else {
      setError('Invalid password');
    }
  };

  const handleLogout = () => {
    setAuthenticated(false);
    setPassword('');
  };

  // Toggle database expansion
  const toggleDBExpanded = (dbId: string) => {
    const newSet = new Set(expandedDBs);
    if (newSet.has(dbId)) {
      newSet.delete(dbId);
    } else {
      newSet.add(dbId);
    }
    setExpandedDBs(newSet);
  };

  // Save admin overrides (for fixed databases)
  const handleSaveYourAI = () => {
    saveAdminOverrides(adminOverrides);
    setUnsavedChanges(false);
    setSaveMessage('Your AI settings saved successfully');
    setTimeout(() => setSaveMessage(''), 3000);
  };

  // Save custom databases
  const handleSaveCustomDBs = () => {
    saveCustomDatabases(customDatabases);
    setUnsavedCustomDBs(false);
    setSaveMessage('Custom databases saved successfully');
    setTimeout(() => setSaveMessage(''), 3000);
  };

  // Handle KB file upload
  const handleKBFileUpload = async (
    file: File,
    dbId: string,
    isCustomDB: boolean,
    customDBIndex?: number
  ) => {
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/kb', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) throw new Error('Upload failed');
      const data = await response.json();

      const entry: KnowledgeBaseEntry = {
        id: generateKBId(),
        label: file.name,
        url: '',
        addedAt: new Date().toISOString(),
        entryType: 'file',
        size: file.size,
        extractedText: data.text,
      };

      if (isCustomDB && customDBIndex !== undefined) {
        const updated = [...customDatabases];
        if (!updated[customDBIndex].knowledgeBase) {
          updated[customDBIndex].knowledgeBase = [];
        }
        updated[customDBIndex].knowledgeBase!.push(entry);
        setCustomDatabases(updated);
        setUnsavedCustomDBs(true);
      } else {
        const updated = [...adminOverrides];
        let override = updated.find(o => o.id === dbId);
        if (!override) {
          override = { id: dbId, knowledgeBase: [] };
          updated.push(override);
        }
        if (!override.knowledgeBase) override.knowledgeBase = [];
        override.knowledgeBase.push(entry);
        setAdminOverrides(updated.map(o => o.id === dbId ? override! : o));
        setUnsavedChanges(true);
      }
    } catch (err) {
      console.error('File upload error:', err);
      setError('Failed to upload file');
    }
  };

  // Handle KB URL addition
  const handleKBURLAdd = async (
    url: string,
    dbId: string,
    isCustomDB: boolean,
    customDBIndex?: number
  ) => {
    try {
      setNewDBUploading(true);
      const response = await fetch('/api/kb', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });

      if (!response.ok) throw new Error('Failed to fetch URL');
      const data = await response.json();

      const entry: KnowledgeBaseEntry = {
        id: generateKBId(),
        label: new URL(url).hostname || url,
        url,
        addedAt: new Date().toISOString(),
        entryType: 'url',
        extractedText: data.text,
      };

      if (isCustomDB && customDBIndex !== undefined) {
        const updated = [...customDatabases];
        if (!updated[customDBIndex].knowledgeBase) {
          updated[customDBIndex].knowledgeBase = [];
        }
        updated[customDBIndex].knowledgeBase!.push(entry);
        setCustomDatabases(updated);
        setUnsavedCustomDBs(true);
      } else {
        const updated = [...adminOverrides];
        let override = updated.find(o => o.id === dbId);
        if (!override) {
          override = { id: dbId, knowledgeBase: [] };
          updated.push(override);
        }
        if (!override.knowledgeBase) override.knowledgeBase = [];
        override.knowledgeBase.push(entry);
        setAdminOverrides(updated.map(o => o.id === dbId ? override! : o));
        setUnsavedChanges(true);
      }
    } catch (err) {
      console.error('URL fetch error:', err);
      setError('Failed to fetch URL content');
    } finally {
      setNewDBUploading(false);
    }
  };

  // Helper: get override for a DB id
  const getOverride = (dbId: string): AdminOverride => {
    return adminOverrides.find(o => o.id === dbId) || { id: dbId };
  };

  // Helper: update override for a DB id
  const updateOverride = (dbId: string, changes: Partial<AdminOverride>) => {
    setAdminOverrides(prev => {
      const exists = prev.find(o => o.id === dbId);
      if (exists) {
        return prev.map(o => o.id === dbId ? { ...o, ...changes } : o);
      }
      return [...prev, { id: dbId, ...changes }];
    });
    setUnsavedChanges(true);
  };

  // Delete KB entry
  const handleDeleteKBEntry = (
    entryId: string,
    dbId: string,
    isCustomDB: boolean,
    customDBIndex?: number
  ) => {
    if (isCustomDB && customDBIndex !== undefined) {
      const updated = [...customDatabases];
      if (updated[customDBIndex].knowledgeBase) {
        updated[customDBIndex].knowledgeBase = updated[customDBIndex].knowledgeBase!.filter(
          (e) => e.id !== entryId
        );
      }
      setCustomDatabases(updated);
      setUnsavedCustomDBs(true);
    } else {
      const updated = adminOverrides.map(o => {
        if (o.id === dbId && o.knowledgeBase) {
          return { ...o, knowledgeBase: o.knowledgeBase.filter(e => e.id !== entryId) };
        }
        return o;
      });
      setAdminOverrides(updated);
      setUnsavedChanges(true);
    }
  };

  // KB section component (reusable)
  const KBSection = ({
    dbId,
    entries,
    isCustomDB,
    customDBIndex,
    onFileUpload,
    onURLAdd,
    onDeleteEntry,
  }: {
    dbId: string;
    entries: KnowledgeBaseEntry[];
    isCustomDB: boolean;
    customDBIndex?: number;
    onFileUpload: (file: File) => Promise<void>;
    onURLAdd: (url: string) => Promise<void>;
    onDeleteEntry: (entryId: string) => void;
  }) => {
    const [urlInput, setUrlInput] = useState('');

    return (
      <div className="mt-4 space-y-3 border-t pt-4">
        <h4 className="font-semibold text-sm">Knowledge Base</h4>

        {/* Existing entries */}
        {entries.length > 0 && (
          <div className="space-y-2 bg-gray-50 p-3 rounded">
            {entries.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between bg-white p-2 rounded border border-gray-200"
              >
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  {entry.entryType === 'file' ? (
                    <>
                      <FileText size={16} className="text-blue-600 flex-shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate">
                          {entry.label}
                        </p>
                        <p className="text-xs text-gray-500">
                          {entry.size && formatBytes(entry.size)}
                        </p>
                      </div>
                    </>
                  ) : (
                    <>
                      <LinkIcon size={16} className="text-green-600 flex-shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate">
                          {entry.label}
                        </p>
                        <p className="text-xs text-gray-500 truncate">
                          {entry.url}
                        </p>
                      </div>
                    </>
                  )}
                </div>
                <button
                  onClick={() => onDeleteEntry(entry.id)}
                  className="ml-2 p-1 text-red-600 hover:bg-red-50 rounded flex-shrink-0"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Upload file */}
        <div>
          <label className="text-sm font-medium block mb-1">Upload File</label>
          <input
            type="file"
            onChange={(e) => {
              if (e.target.files?.[0]) {
                onFileUpload(e.target.files[0]);
                e.target.value = '';
              }
            }}
            className="block w-full text-sm border border-gray-300 rounded px-3 py-2 cursor-pointer"
          />
        </div>

        {/* Add URL */}
        <div>
          <label className="text-sm font-medium block mb-1">Add URL</label>
          <div className="flex gap-2">
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://example.com"
              className="flex-1 text-sm border border-gray-300 rounded px-3 py-2"
            />
            <button
              onClick={() => {
                if (urlInput) {
                  onURLAdd(urlInput);
                  setUrlInput('');
                }
              }}
              disabled={!urlInput || newDBUploading}
              className="px-3 py-2 bg-blue-600 text-white rounded text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              {newDBUploading ? 'Loading...' : 'Add'}
            </button>
          </div>
        </div>
      </div>
    );
  };

  // Password change handler
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (passwordForm.new !== passwordForm.confirm) {
      setPasswordError('New passwords do not match');
      return;
    }

    if (passwordForm.new.length < 6) {
      setPasswordError('New password must be at least 6 characters');
      return;
    }

    try {
      const currentPassword = await getAdminPassword();
      if (passwordForm.current !== currentPassword) {
        setPasswordError('Current password is incorrect');
        return;
      }

      await setAdminPassword(passwordForm.new);
      setPasswordSuccess('Password changed successfully');
      setPasswordForm({ current: '', new: '', confirm: '' });
      setTimeout(() => setPasswordSuccess(''), 3000);
    } catch (err) {
      setPasswordError('Failed to change password');
    }
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">Loading...</p>
      </div>
    );
  }

  // Not authenticated
  if (!authenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md w-full">
          <div className="flex items-center justify-center mb-6">
            <Lock className="w-8 h-8 text-amber-700 mr-3" />
            <h1 className="text-2xl font-bold text-amber-900">Admin Panel</h1>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Admin Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 font-medium"
            >
              Login
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Authenticated admin panel
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">Thoth Admin Panel</h1>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Save message */}
        {saveMessage && (
          <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
            {saveMessage}
          </div>
        )}

        {/* Error message */}
        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-4 mb-6 border-b border-gray-200">
          <button
            onClick={() => setActiveTab('manage')}
            className={`px-4 py-3 font-medium border-b-2 transition-colors ${
              activeTab === 'manage'
                ? 'border-amber-600 text-amber-600'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            Manage Databases
          </button>
          <button
            onClick={() => setActiveTab('add')}
            className={`px-4 py-3 font-medium border-b-2 transition-colors ${
              activeTab === 'add'
                ? 'border-amber-600 text-amber-600'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            Add Database
          </button>
          <button
            onClick={() => setActiveTab('password')}
            className={`px-4 py-3 font-medium border-b-2 transition-colors ${
              activeTab === 'password'
                ? 'border-amber-600 text-amber-600'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            Change Password
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'manage' && (
          <div className="space-y-8">
            {/* Fixed Databases Section */}
            <section>
              <h2 className="text-xl font-bold text-gray-900 mb-4">Fixed Databases</h2>
              <div className="space-y-4">
                {FIXED_DATABASES.map((db) => (
                  <div key={db.id} className="bg-white rounded-lg border border-gray-200 p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <span className="text-3xl">{db.icon}</span>
                        <div>
                          <h3 className="text-lg font-bold text-gray-900">
                            {db.name}
                          </h3>
                          {db.nameTh && (
                            <p className="text-sm text-gray-600">{db.nameTh}</p>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => toggleDBExpanded(db.id)}
                        className="text-gray-600 hover:text-gray-900"
                      >
                        {expandedDBs.has(db.id) ? (
                          <ChevronUp className="w-5 h-5" />
                        ) : (
                          <ChevronDown className="w-5 h-5" />
                        )}
                      </button>
                    </div>

                    {expandedDBs.has(db.id) && (
                      <div className="mt-6 space-y-4 border-t pt-4">
                        {/* System Prompt */}
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            System Prompt Override
                          </label>
                          <textarea
                            value={getOverride(db.id).customSystemPrompt || ''}
                            onChange={(e) => updateOverride(db.id, { customSystemPrompt: e.target.value })}
                            placeholder="Leave empty to use default"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono"
                            rows={4}
                          />
                        </div>

                        {/* Example Questions */}
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Example Questions
                          </label>
                          <div className="space-y-2">
                            {(getOverride(db.id).exampleQuestions || []).map((q, i) => (
                              <div key={i} className="flex gap-2">
                                <input
                                  type="text"
                                  value={q}
                                  onChange={(e) => {
                                    const qs = [...(getOverride(db.id).exampleQuestions || [])];
                                    qs[i] = e.target.value;
                                    updateOverride(db.id, { exampleQuestions: qs });
                                  }}
                                  className="flex-1 px-3 py-2 border border-gray-300 rounded text-sm"
                                />
                                <button
                                  onClick={() => {
                                    const qs = (getOverride(db.id).exampleQuestions || []).filter((_, idx) => idx !== i);
                                    updateOverride(db.id, { exampleQuestions: qs });
                                  }}
                                  className="text-red-600 hover:text-red-700"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            ))}
                            <button
                              onClick={() => {
                                const qs = [...(getOverride(db.id).exampleQuestions || []), ''];
                                updateOverride(db.id, { exampleQuestions: qs });
                              }}
                              className="px-3 py-2 border border-gray-300 rounded text-sm hover:bg-gray-50"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Knowledge Base */}
                        <KBSection
                          dbId={db.id}
                          entries={getOverride(db.id).knowledgeBase || []}
                          isCustomDB={false}
                          onFileUpload={(file) =>
                            handleKBFileUpload(file, db.id, false)
                          }
                          onURLAdd={(url) =>
                            handleKBURLAdd(url, db.id, false)
                          }
                          onDeleteEntry={(id) =>
                            handleDeleteKBEntry(id, db.id, false)
                          }
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {unsavedChanges && (
                <button
                  onClick={handleSaveYourAI}
                  className="mt-6 flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium"
                >
                  <Save className="w-4 h-4" />
                  Save Fixed Databases
                </button>
              )}
            </section>

            {/* Custom Databases Section */}
            <section>
              <h2 className="text-xl font-bold text-gray-900 mb-4">Custom Databases</h2>
              <div className="space-y-4">
                {customDatabases.length === 0 ? (
                  <p className="text-gray-600">No custom databases created yet.</p>
                ) : (
                  customDatabases.map((db, idx) => (
                    <div key={db.id} className="bg-white rounded-lg border border-gray-200 p-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <span className="text-3xl">{db.icon}</span>
                          <div>
                            <h3 className="text-lg font-bold text-gray-900">
                              {db.name}
                            </h3>
                            {db.nameTh && (
                              <p className="text-sm text-gray-600">{db.nameTh}</p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => toggleDBExpanded(db.id)}
                            className="text-gray-600 hover:text-gray-900"
                          >
                            {expandedDBs.has(db.id) ? (
                              <ChevronUp className="w-5 h-5" />
                            ) : (
                              <ChevronDown className="w-5 h-5" />
                            )}
                          </button>
                          <button
                            onClick={() => {
                              const updated = customDatabases.filter((_, i) => i !== idx);
                              setCustomDatabases(updated);
                              setUnsavedCustomDBs(true);
                            }}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                      </div>

                      {expandedDBs.has(db.id) && (
                        <div className="mt-6 space-y-4 border-t pt-4">
                          {/* Icon */}
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Icon
                            </label>
                            <input
                              type="text"
                              value={db.icon}
                              onChange={(e) => {
                                const updated = [...customDatabases];
                                updated[idx].icon = e.target.value;
                                setCustomDatabases(updated);
                                setUnsavedCustomDBs(true);
                              }}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-center text-2xl"
                            />
                          </div>

                          {/* Name (EN) */}
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Name (English)
                            </label>
                            <input
                              type="text"
                              value={db.name}
                              onChange={(e) => {
                                const updated = [...customDatabases];
                                updated[idx].name = e.target.value;
                                updated[idx].slug = generateSlug(e.target.value);
                                setCustomDatabases(updated);
                                setUnsavedCustomDBs(true);
                              }}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                            />
                          </div>

                          {/* Name (TH) */}
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Name (Thai)
                            </label>
                            <input
                              type="text"
                              value={db.nameTh}
                              onChange={(e) => {
                                const updated = [...customDatabases];
                                updated[idx].nameTh = e.target.value;
                                setCustomDatabases(updated);
                                setUnsavedCustomDBs(true);
                              }}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                            />
                          </div>

                          {/* Description (EN) */}
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Description (English)
                            </label>
                            <textarea
                              value={db.description}
                              onChange={(e) => {
                                const updated = [...customDatabases];
                                updated[idx].description = e.target.value;
                                setCustomDatabases(updated);
                                setUnsavedCustomDBs(true);
                              }}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                              rows={2}
                            />
                          </div>

                          {/* Description (TH) */}
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Description (Thai)
                            </label>
                            <textarea
                              value={db.descriptionTh}
                              onChange={(e) => {
                                const updated = [...customDatabases];
                                updated[idx].descriptionTh = e.target.value;
                                setCustomDatabases(updated);
                                setUnsavedCustomDBs(true);
                              }}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                              rows={2}
                            />
                          </div>

                          {/* System Prompt */}
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              System Prompt
                            </label>
                            <textarea
                              value={db.systemPrompt}
                              onChange={(e) => {
                                const updated = [...customDatabases];
                                updated[idx].systemPrompt = e.target.value;
                                setCustomDatabases(updated);
                                setUnsavedCustomDBs(true);
                              }}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono"
                              rows={4}
                            />
                          </div>

                          {/* Example Questions */}
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Example Questions
                            </label>
                            <div className="space-y-2">
                              {db.exampleQuestions.map((q, i) => (
                                <div key={i} className="flex gap-2">
                                  <input
                                    type="text"
                                    value={q}
                                    onChange={(e) => {
                                      const updated = [...customDatabases];
                                      updated[idx].exampleQuestions[i] = e.target.value;
                                      setCustomDatabases(updated);
                                      setUnsavedCustomDBs(true);
                                    }}
                                    className="flex-1 px-3 py-2 border border-gray-300 rounded text-sm"
                                  />
                                  <button
                                    onClick={() => {
                                      const updated = [...customDatabases];
                                      updated[idx].exampleQuestions = updated[
                                        idx
                                      ].exampleQuestions.filter((_, idx2) => idx2 !== i);
                                      setCustomDatabases(updated);
                                      setUnsavedCustomDBs(true);
                                    }}
                                    className="text-red-600 hover:text-red-700"
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                </div>
                              ))}
                              <button
                                onClick={() => {
                                  const updated = [...customDatabases];
                                  updated[idx].exampleQuestions.push('');
                                  setCustomDatabases(updated);
                                  setUnsavedCustomDBs(true);
                                }}
                                className="px-3 py-2 border border-gray-300 rounded text-sm hover:bg-gray-50"
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          {/* Knowledge Base */}
                          <KBSection
                            dbId={db.id}
                            entries={db.knowledgeBase || []}
                            isCustomDB={true}
                            customDBIndex={idx}
                            onFileUpload={(file) =>
                              handleKBFileUpload(file, db.id, true, idx)
                            }
                            onURLAdd={(url) =>
                              handleKBURLAdd(url, db.id, true, idx)
                            }
                            onDeleteEntry={(id) =>
                              handleDeleteKBEntry(id, db.id, true, idx)
                            }
                          />
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              {unsavedCustomDBs && (
                <button
                  onClick={handleSaveCustomDBs}
                  className="mt-6 flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium"
                >
                  <Save className="w-4 h-4" />
                  Save Custom Databases
                </button>
              )}
            </section>
          </div>
        )}

        {activeTab === 'add' && (
          <div className="bg-white rounded-lg border border-gray-200 p-6 max-w-2xl">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Add New Database</h2>

            <form className="space-y-4">
              {/* Icon */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Icon
                </label>
                <input
                  type="text"
                  value={newDBForm.icon}
                  onChange={(e) =>
                    setNewDBForm({ ...newDBForm, icon: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-center text-2xl"
                />
              </div>

              {/* Name (EN) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Name (English)
                </label>
                <input
                  type="text"
                  value={newDBForm.nameEn}
                  onChange={(e) =>
                    setNewDBForm({ ...newDBForm, nameEn: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>

              {/* Name (TH) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Name (Thai)
                </label>
                <input
                  type="text"
                  value={newDBForm.nameTh}
                  onChange={(e) =>
                    setNewDBForm({ ...newDBForm, nameTh: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>

              {/* Description (EN) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description (English)
                </label>
                <textarea
                  value={newDBForm.descriptionEn}
                  onChange={(e) =>
                    setNewDBForm({ ...newDBForm, descriptionEn: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  rows={2}
                />
              </div>

              {/* Description (TH) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description (Thai)
                </label>
                <textarea
                  value={newDBForm.descriptionTh}
                  onChange={(e) =>
                    setNewDBForm({ ...newDBForm, descriptionTh: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  rows={2}
                />
              </div>

              {/* System Prompt */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  System Prompt
                </label>
                <textarea
                  value={newDBForm.systemPrompt}
                  onChange={(e) =>
                    setNewDBForm({ ...newDBForm, systemPrompt: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono"
                  rows={4}
                />
              </div>

              {/* Example Questions */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Example Questions
                </label>
                <div className="space-y-2">
                  {newDBForm.exampleQuestions.map((q, i) => (
                    <div key={i} className="flex gap-2">
                      <input
                        type="text"
                        value={q}
                        onChange={(e) => {
                          const updated = [...newDBForm.exampleQuestions];
                          updated[i] = e.target.value;
                          setNewDBForm({
                            ...newDBForm,
                            exampleQuestions: updated,
                          });
                        }}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const updated = newDBForm.exampleQuestions.filter(
                            (_, idx) => idx !== i
                          );
                          setNewDBForm({
                            ...newDBForm,
                            exampleQuestions: updated,
                          });
                        }}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setNewDBForm({
                        ...newDBForm,
                        exampleQuestions: [...newDBForm.exampleQuestions, ''],
                      });
                    }}
                    className="px-3 py-2 border border-gray-300 rounded text-sm hover:bg-gray-50"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Error message */}
              {newDBError && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded text-sm">
                  {newDBError}
                </div>
              )}

              {/* Submit button */}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    if (!newDBForm.nameEn) {
                      setNewDBError('Name (English) is required');
                      return;
                    }

                    const theme =
                      CUSTOM_DB_THEMES[
                        customDatabases.length % CUSTOM_DB_THEMES.length
                      ];

                    const newDB: DatabaseConfig = {
                      id: generateSlug(newDBForm.nameEn),
                      slug: generateSlug(newDBForm.nameEn),
                      name: newDBForm.nameEn,
                      nameTh: newDBForm.nameTh,
                      description: newDBForm.descriptionEn,
                      descriptionTh: newDBForm.descriptionTh,
                      icon: newDBForm.icon,
                      pageClass: theme.pageClass,
                      accentColor: theme.accentColor,
                      bgGradient: theme.bgGradient,
                      systemPrompt: newDBForm.systemPrompt,
                      exampleQuestions: newDBForm.exampleQuestions.filter(
                        (q) => q.trim()
                      ),
                      knowledgeBase: newDBForm.knowledgeBase,
                      isCustom: true,
                      createdAt: new Date().toISOString(),
                    };

                    const updated = [...customDatabases, newDB];
                    setCustomDatabases(updated);
                    setUnsavedCustomDBs(true);

                    setNewDBForm({
                      icon: '🤖',
                      nameTh: '',
                      nameEn: '',
                      descriptionTh: '',
                      descriptionEn: '',
                      systemPrompt: '',
                      exampleQuestions: [''],
                      knowledgeBase: [],
                    });

                    setNewDBError('');
                    setActiveTab('manage');
                  }}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium"
                >
                  <Plus className="w-4 h-4" />
                  Add Database
                </button>
              </div>
            </form>
          </div>
        )}

        {activeTab === 'password' && (
          <div className="bg-white rounded-lg border border-gray-200 p-6 max-w-md">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Change Admin Password</h2>

            <form onSubmit={handleChangePassword} className="space-y-4">
              {/* Current Password */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Current Password
                </label>
                <div className="relative">
                  <input
                    type={showPasswords.current ? 'text' : 'password'}
                    value={passwordForm.current}
                    onChange={(e) =>
                      setPasswordForm({
                        ...passwordForm,
                        current: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setShowPasswords({
                        ...showPasswords,
                        current: !showPasswords.current,
                      })
                    }
                    className="absolute right-3 top-2.5 text-gray-600 hover:text-gray-900"
                  >
                    {showPasswords.current ? (
                      <EyeOff size={16} />
                    ) : (
                      <Eye size={16} />
                    )}
                  </button>
                </div>
              </div>

              {/* New Password */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showPasswords.new ? 'text' : 'password'}
                    value={passwordForm.new}
                    onChange={(e) =>
                      setPasswordForm({
                        ...passwordForm,
                        new: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setShowPasswords({
                        ...showPasswords,
                        new: !showPasswords.new,
                      })
                    }
                    className="absolute right-3 top-2.5 text-gray-600 hover:text-gray-900"
                  >
                    {showPasswords.new ? (
                      <EyeOff size={16} />
                    ) : (
                      <Eye size={16} />
                    )}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Confirm Password
                </label>
                <div className="relative">
                  <input
                    type={showPasswords.confirm ? 'text' : 'password'}
                    value={passwordForm.confirm}
                    onChange={(e) =>
                      setPasswordForm({
                        ...passwordForm,
                        confirm: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setShowPasswords({
                        ...showPasswords,
                        confirm: !showPasswords.confirm,
                      })
                    }
                    className="absolute right-3 top-2.5 text-gray-600 hover:text-gray-900"
                  >
                    {showPasswords.confirm ? (
                      <EyeOff size={16} />
                    ) : (
                      <Eye size={16} />
                    )}
                  </button>
                </div>
              </div>

              {/* Error message */}
              {passwordError && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded text-sm">
                  {passwordError}
                </div>
              )}

              {/* Success message */}
              {passwordSuccess && (
                <div className="bg-green-50 border border-green-200 text-green-700 px-3 py-2 rounded text-sm">
                  {passwordSuccess}
                </div>
              )}

              {/* Submit button */}
              <button
                type="submit"
                className="w-full px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 font-medium"
              >
                Change Password
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
