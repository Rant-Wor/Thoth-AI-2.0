'use client';

import { useState } from 'react';
import { AppSettings } from '@/lib/store';
import { X, Key, Monitor, Moon, Sun, User } from 'lucide-react';

interface SettingsModalProps {
  onClose: () => void;
}

export default function SettingsModal({
  onClose,
}: SettingsModalProps) {
  const [localSettings, setLocalSettings] = useState<AppSettings>({
    openaiKey: '',
    model: 'gpt-4.1-mini',
    systemPrompt: 'You are Thoth, an AI assistant by Integration Team. You are helpful, knowledgeable, and provide accurate responses.',
    userName: '',
    darkMode: false,
    uploadedFiles: [],
  });
  const [showApiKey, setShowApiKey] = useState(false);

  const handleApiKeyChange = (value: string) => {
    setLocalSettings({
      ...localSettings,
      openaiKey: value,
    });
  };

  const handleModelChange = (value: string) => {
    setLocalSettings({
      ...localSettings,
      model: value,
    });
  };

  const handlePromptChange = (value: string) => {
    setLocalSettings({
      ...localSettings,
      systemPrompt: value,
    });
  };

  const handleDarkModeChange = (darkMode: boolean) => {
    setLocalSettings({
      ...localSettings,
      darkMode,
    });
  };

  const handleUsernameChange = (value: string) => {
    setLocalSettings({
      ...localSettings,
      userName: value,
    });
  };

  const handleSave = () => {
    // Save settings in a real app - for now just close
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.15)',
          maxWidth: '500px',
          maxHeight: '90vh',
          overflow: 'auto',
          position: 'relative',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '24px',
            borderBottom: '1px solid #e5e7eb',
          }}
        >
          <h2
            style={{
              margin: 0,
              fontSize: '20px',
              fontWeight: '600',
              color: '#1f2937',
            }}
          >
            Settings
          </h2>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '4px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#6b7280',
              transition: 'color 0.2s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = '#1f2937';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = '#6b7280';
            }}
          >
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: '24px' }}>
          {/* Section 1: AI Settings */}
          <div style={{ marginBottom: '32px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '16px',
              }}
            >
              <Key size={20} style={{ color: '#6366f1' }} />
              <h3
                style={{
                  margin: 0,
                  fontSize: '16px',
                  fontWeight: '600',
                  color: '#1f2937',
                }}
              >
                AI Settings
              </h3>
            </div>

            {/* OpenAI API Key */}
            <div style={{ marginBottom: '16px' }}>
              <label
                style={{
                  display: 'block',
                  fontSize: '14px',
                  fontWeight: '500',
                  color: '#374151',
                  marginBottom: '8px',
                }}
              >
                OpenAI API Key
              </label>
              <div style={{ position: 'relative', display: 'flex' }}>
                <input
                  type={showApiKey ? 'text' : 'password'}
                  value={localSettings.openaiKey}
                  onChange={(e) => handleApiKeyChange(e.target.value)}
                  className="text-input"
                  style={{
                    flex: 1,
                    padding: '10px 12px',
                    borderRadius: '6px',
                    border: '1px solid #d1d5db',
                    fontSize: '14px',
                    fontFamily: 'monospace',
                  }}
                  placeholder="sk-..."
                />
                <button
                  onClick={() => setShowApiKey(!showApiKey)}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: '#6b7280',
                    padding: '4px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {showApiKey ? '●' : '○'}
                </button>
              </div>
            </div>

            {/* Model Selector */}
            <div style={{ marginBottom: '16px' }}>
              <label
                style={{
                  display: 'block',
                  fontSize: '14px',
                  fontWeight: '500',
                  color: '#374151',
                  marginBottom: '8px',
                }}
              >
                Model
              </label>
              <select
                value={localSettings.model}
                onChange={(e) => handleModelChange(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '6px',
                  border: '1px solid #d1d5db',
                  fontSize: '14px',
                  backgroundColor: '#ffffff',
                  cursor: 'pointer',
                  color: '#1f2937',
                }}
              >
                <option value="gpt-4.1-mini">GPT-4.1 Mini</option>
                <option value="gpt-4.1">GPT-4.1</option>
                <option value="gpt-4o">GPT-4o</option>
                <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
              </select>
            </div>

            {/* Custom System Prompt */}
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '14px',
                  fontWeight: '500',
                  color: '#374151',
                  marginBottom: '8px',
                }}
              >
                Custom System Prompt (Optional)
              </label>
              <textarea
                value={localSettings.systemPrompt}
                onChange={(e) => handlePromptChange(e.target.value)}
                className="text-input"
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '6px',
                  border: '1px solid #d1d5db',
                  fontSize: '14px',
                  minHeight: '100px',
                  fontFamily: 'inherit',
                  resize: 'vertical',
                }}
                placeholder="Enter your custom system prompt..."
              />
            </div>
          </div>

          {/* Section 2: Appearance */}
          <div style={{ marginBottom: '32px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '16px',
              }}
            >
              <Monitor size={20} style={{ color: '#6366f1' }} />
              <h3
                style={{
                  margin: 0,
                  fontSize: '16px',
                  fontWeight: '600',
                  color: '#1f2937',
                }}
              >
                Appearance
              </h3>
            </div>

            {/* Light/Dark Mode Toggle */}
            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={() => handleDarkModeChange(false)}
                className={!localSettings.darkMode ? 'btn-save' : 'btn-secondary'}
                style={{
                  flex: 1,
                  padding: '10px 16px',
                  borderRadius: '6px',
                  border: '1px solid #d1d5db',
                  fontSize: '14px',
                  fontWeight: '500',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  transition: 'all 0.2s',
                  backgroundColor:
                    !localSettings.darkMode ? '#6366f1' : '#ffffff',
                  color: !localSettings.darkMode ? '#ffffff' : '#1f2937',
                  borderColor: !localSettings.darkMode ? '#6366f1' : '#d1d5db',
                }}
              >
                <Sun size={16} />
                Light
              </button>
              <button
                onClick={() => handleDarkModeChange(true)}
                className={localSettings.darkMode ? 'btn-save' : 'btn-secondary'}
                style={{
                  flex: 1,
                  padding: '10px 16px',
                  borderRadius: '6px',
                  border: '1px solid #d1d5db',
                  fontSize: '14px',
                  fontWeight: '500',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  transition: 'all 0.2s',
                  backgroundColor:
                    localSettings.darkMode ? '#6366f1' : '#ffffff',
                  color: localSettings.darkMode ? '#ffffff' : '#1f2937',
                  borderColor: localSettings.darkMode ? '#6366f1' : '#d1d5db',
                }}
              >
                <Moon size={16} />
                Dark
              </button>
            </div>
          </div>

          {/* Section 3: Profile */}
          <div style={{ marginBottom: '32px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '16px',
              }}
            >
              <User size={20} style={{ color: '#6366f1' }} />
              <h3
                style={{
                  margin: 0,
                  fontSize: '16px',
                  fontWeight: '600',
                  color: '#1f2937',
                }}
              >
                Profile
              </h3>
            </div>

            {/* Username Input */}
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '14px',
                  fontWeight: '500',
                  color: '#374151',
                  marginBottom: '8px',
                }}
              >
                Username
              </label>
              <input
                type="text"
                value={localSettings.userName}
                onChange={(e) => handleUsernameChange(e.target.value)}
                className="text-input"
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '6px',
                  border: '1px solid #d1d5db',
                  fontSize: '14px',
                }}
                placeholder="Enter your username..."
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '12px',
            padding: '24px',
            borderTop: '1px solid #e5e7eb',
          }}
        >
          <button
            onClick={onClose}
            className="btn-secondary"
            style={{
              padding: '10px 24px',
              borderRadius: '6px',
              border: '1px solid #d1d5db',
              fontSize: '14px',
              fontWeight: '500',
              cursor: 'pointer',
              backgroundColor: '#ffffff',
              color: '#1f2937',
              transition: 'all 0.2s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#f3f4f6';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#ffffff';
            }}
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="btn-save"
            style={{
              padding: '10px 24px',
              borderRadius: '6px',
              border: '1px solid #6366f1',
              fontSize: '14px',
              fontWeight: '500',
              cursor: 'pointer',
              backgroundColor: '#6366f1',
              color: '#ffffff',
              transition: 'all 0.2s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#4f46e5';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#6366f1';
            }}
          >
            Save
          </button>
        </div>
      </div>

      <style jsx>{`
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          backgroundColor: rgba(0, 0, 0, 0.5);
          display: flex;
          alignItems: center;
          justifyContent: center;
          zIndex: 1000;
        }

        .modal-content {
          animation: slideIn 0.3s ease-out;
        }

        @keyframes slideIn {
          from {
            opacity: 0;
            transform: scale(0.95);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        .text-input {
          boxSizing: border-box;
        }

        .text-input:focus {
          outline: none;
          borderColor: #6366f1;
          boxShadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
        }

        .btn-save {
          transition: all 0.2s;
        }

        .btn-save:active {
          transform: scale(0.98);
        }

        .btn-secondary {
          transition: all 0.2s;
        }

        .btn-secondary:active {
          transform: scale(0.98);
        }
      `}</style>
    </div>
  );
}
