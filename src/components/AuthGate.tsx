import React, { useState } from 'react';
import {
  Lock,
  Mail,
  Key,
  Database,
  ArrowRight,
  HardDrive,
  Dumbbell,
  AlertCircle,
  CheckCircle2,
  Moon,
  Sun
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { SupabaseConfigModal } from './SupabaseConfigModal';

export const AuthGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isConfigured, isOfflineDemo, setOfflineDemo, signIn, signUp, isLoading } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [tab, setTab] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfig, setShowConfig] = useState(false);

  // If user is authenticated or chose local offline demo mode, render the application!
  if (user || isOfflineDemo) {
    return <>{children}</>;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!isConfigured) {
      setShowConfig(true);
      return;
    }

    if (!email || !password) {
      setErrorMsg('Lütfen e-posta ve şifrenizi girin.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Şifre en az 6 karakter olmalıdır.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (tab === 'signin') {
        const { error } = await signIn(email, password);
        if (error) setErrorMsg(error);
      } else {
        const { error } = await signUp(email, password);
        if (error) {
          setErrorMsg(error);
        } else {
          setSuccessMsg('Kayıt oluşturuldu! Supabase ayarlarınıza göre e-postanızı onaylayabilir veya hemen giriş yapabilirsiniz.');
          setTab('signin');
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col justify-center items-center bg-[var(--bg-main)] text-[var(--text-main)] p-4 relative overflow-hidden transition-colors">
      {/* Background glow accents in Titanium orange */}
      <div className="absolute top-1/4 -left-20 w-96 h-96 bg-[var(--accent-primary)]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-[var(--accent-secondary)]/10 rounded-full blur-3xl pointer-events-none" />

      {/* Top action bar: theme toggle & config */}
      <div className="absolute top-4 right-4 flex items-center gap-2">
        <button
          onClick={toggleTheme}
          className="p-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-main)] transition-colors cursor-pointer"
          title="Tema Değiştir"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-[var(--accent-secondary)]" /> : <Moon className="w-4 h-4 text-[var(--text-main)]" />}
        </button>
        <button
          onClick={() => setShowConfig(true)}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-main)] transition-colors cursor-pointer"
        >
          <Database className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          <span>Supabase Ayarları</span>
        </button>
      </div>

      {/* Main Card */}
      <div className="w-full max-w-md titanium-card p-7 shadow-2xl relative z-10 space-y-6">
        {/* Brand Lockup */}
        <div className="text-center">
          <div className="inline-flex items-center justify-center mb-3">
            <img
              src="/assets/logo.png"
              alt="Iron Journal"
              className="w-14 h-14 rounded-2xl object-cover shadow-md border border-[var(--border-subtle)]"
            />
          </div>
          <h1 className="text-3xl font-display italic uppercase tracking-wider text-[var(--text-main)] flex items-center justify-center gap-2">
            IRON <span className="text-[var(--accent-primary)]">JOURNAL.</span>
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1 font-sans">
            Kişisel Antrenman, Set, RIR ve Performans Takip Sistemi
          </p>
        </div>

        {/* Supabase status warning if not configured */}
        {!isConfigured && (
          <div className="p-3.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--warning-color)]/30 text-xs space-y-1.5">
            <div className="flex items-center gap-2 font-semibold text-[var(--warning-color)]">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Supabase Bağlantısı Bekleniyor</span>
            </div>
            <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
              Uygulama bulut veritabanı olarak Supabase PostgreSQL ve Auth kullanır. İsteğe bağlı olarak yerel modda devam edebilirsiniz.
            </p>
            <button
              onClick={() => setShowConfig(true)}
              className="mt-1 w-full py-1.5 rounded-lg bg-[var(--warning-color)]/15 hover:bg-[var(--warning-color)]/25 text-[var(--warning-color)] font-medium text-xs transition-colors cursor-pointer"
            >
              Supabase Bilgilerini Gir / SQL Şeması
            </button>
          </div>
        )}

        {/* Tab switch */}
        <div className="grid grid-cols-2 p-1 bg-[var(--surface-elevated)] border border-[var(--border-subtle)] rounded-xl">
          <button
            type="button"
            onClick={() => {
              setTab('signin');
              setErrorMsg('');
              setSuccessMsg('');
            }}
            className={`py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              tab === 'signin'
                ? 'bg-[var(--accent-primary)] text-white shadow-xs font-bold'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-main)]'
            }`}
          >
            Giriş Yap
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('signup');
              setErrorMsg('');
              setSuccessMsg('');
            }}
            className={`py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              tab === 'signup'
                ? 'bg-[var(--accent-primary)] text-white shadow-xs font-bold'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-main)]'
            }`}
          >
            Kayıt Ol
          </button>
        </div>

        {/* Messages */}
        {errorMsg && (
          <div className="p-3 rounded-xl bg-[var(--error-color)]/10 border border-[var(--error-color)]/30 text-xs text-[var(--error-color)] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div className="p-3 rounded-xl bg-[var(--success-color)]/10 border border-[var(--success-color)]/30 text-xs text-[var(--success-color)] flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">E-posta Adresi</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-2.5" />
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="atlet@ironjournal.com"
                className="w-full pl-9 pr-3 py-2 bg-[var(--surface-elevated)] border border-[var(--border-subtle)] rounded-xl text-xs text-[var(--text-main)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Şifre</label>
            <div className="relative">
              <Key className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-2.5" />
              <input
                type="password"
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-9 pr-3 py-2 bg-[var(--surface-elevated)] border border-[var(--border-subtle)] rounded-xl text-xs text-[var(--text-main)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 mt-2 btn-titanium-primary font-display italic text-sm tracking-wide uppercase rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-md"
          >
            {isSubmitting ? (
              <span>İşleniyor...</span>
            ) : (
              <>
                <span>{tab === 'signin' ? 'Hesaba Giriş Yap' : 'Hesap Oluştur'}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Local Demo Bypass Button */}
        <div className="pt-4 border-t border-[var(--border-subtle)] text-center">
          <p className="text-[11px] text-[var(--text-muted)] mb-2.5">
            Supabase bağlamadan uygulamayı test etmek veya çevrimdışı kullanmak mı istiyorsunuz?
          </p>
          <button
            type="button"
            onClick={() => setOfflineDemo(true)}
            className="w-full py-2.5 rounded-xl btn-titanium-secondary text-xs font-medium flex items-center justify-center gap-2 cursor-pointer"
          >
            <HardDrive className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            <span>Yerel Depolama & Çevrimdışı Modda Başla</span>
          </button>
        </div>
      </div>

      {/* Supabase Config Modal */}
      <SupabaseConfigModal isOpen={showConfig} onClose={() => setShowConfig(false)} />
    </div>
  );
};
