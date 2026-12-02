import React, { useState } from 'react';
import {
  X,
  Database,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  ExternalLink,
  ShieldCheck,
  HardDrive
} from 'lucide-react';
import {
  getStoredSupabaseConfig,
  saveStoredSupabaseConfig,
  clearStoredSupabaseConfig,
  testSupabaseConnection,
  SUPABASE_SCHEMA_SQL
} from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const SupabaseConfigModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const { isConfigured, checkConnection } = useAuth();
  const stored = getStoredSupabaseConfig();
  const [url, setUrl] = useState(stored.url);
  const [anonKey, setAnonKey] = useState(stored.anonKey);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);

  if (!isOpen) return null;

  const handleTest = async () => {
    setIsTesting(true);
    setTestResult(null);
    const res = await testSupabaseConnection(url, anonKey);
    setTestResult(res);
    setIsTesting(false);
  };

  const handleSave = () => {
    saveStoredSupabaseConfig(url, anonKey);
    checkConnection();
    onClose();
  };

  const handleClear = () => {
    clearStoredSupabaseConfig();
    setUrl('');
    setAnonKey('');
    checkConnection();
  };

  const handleCopySql = () => {
    navigator.clipboard.writeText(SUPABASE_SCHEMA_SQL);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4 overflow-y-auto">
      <div className="w-full max-w-lg rounded-2xl titanium-card p-6 shadow-2xl text-[var(--text-main)] my-8 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] flex items-center justify-center border border-[var(--accent-primary)]/30">
              <Database className="w-4 h-4" />
            </div>
            <h2 className="font-display italic text-lg uppercase tracking-wide text-[var(--text-main)]">
              SUPABASE BULUT VERİTABANI.
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--surface-elevated)] transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Local-first banner */}
        <div className="p-3.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-xs flex items-center gap-2.5">
          <HardDrive className="w-4 h-4 shrink-0 text-[var(--accent-primary)]" />
          <span className="text-[var(--text-secondary)]">
            Uygulama yerel depolama (Local-First) ile eksiksiz çalışır. Bulut senkronizasyonu isteğe bağlıdır.
          </span>
        </div>

        {/* Form Inputs */}
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              Project URL
            </label>
            <input
              type="text"
              placeholder="https://xyzcompany.supabase.co"
              value={url}
              onChange={e => setUrl(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[var(--surface-elevated)] border border-[var(--border-subtle)] rounded-xl text-xs font-mono text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)] tabular-numbers"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              Anon Public API Key
            </label>
            <input
              type="password"
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
              value={anonKey}
              onChange={e => setAnonKey(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[var(--surface-elevated)] border border-[var(--border-subtle)] rounded-xl text-xs font-mono text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
            />
          </div>
        </div>

        {/* Test Result Message */}
        {testResult && (
          <div
            className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
              testResult.success
                ? 'bg-[var(--success-color)]/10 text-[var(--success-color)] border border-[var(--success-color)]/30'
                : 'bg-[var(--error-color)]/10 text-[var(--error-color)] border border-[var(--error-color)]/30'
            }`}
          >
            {testResult.success ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{testResult.message}</span>
          </div>
        )}

        {/* SQL Schema Copy Button */}
        <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between">
          <button
            onClick={handleCopySql}
            className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-main)] font-medium cursor-pointer"
          >
            {copiedSql ? (
              <>
                <Check className="w-3.5 h-3.5 text-[var(--success-color)]" />
                <span className="text-[var(--success-color)] font-semibold">SQL Şeması Kopyalandı</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>SQL Şemasını Kopyala</span>
              </>
            )}
          </button>

          <button
            onClick={handleClear}
            className="text-xs text-[var(--error-color)] hover:opacity-80 font-medium cursor-pointer"
          >
            Bağlantıyı Temizle
          </button>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            onClick={handleTest}
            disabled={isTesting || !url || !anonKey}
            className="btn-titanium-secondary px-4 py-2 rounded-xl text-xs font-semibold disabled:opacity-40 cursor-pointer"
          >
            {isTesting ? 'Test Ediliyor...' : 'Bağlantıyı Test Et'}
          </button>
          <button
            onClick={handleSave}
            className="btn-titanium-primary px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
          >
            Kaydet
          </button>
        </div>
      </div>
    </div>
  );
};
