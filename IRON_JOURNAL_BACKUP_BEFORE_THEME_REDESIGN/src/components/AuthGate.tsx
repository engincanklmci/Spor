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
    <div className="min-h-screen w-full flex flex-col justify-center items-center bg-slate-950 text-slate-100 p-4 relative overflow-hidden">
      {/* Background glow accents */}
      <div className="absolute top-1/4 -left-20 w-96 h-96 bg-emerald-900/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-orange-900/20 rounded-full blur-3xl pointer-events-none" />

      {/* Top action bar: theme toggle & config */}
      <div className="absolute top-4 right-4 flex items-center gap-2">
        <button
          onClick={toggleTheme}
          className="p-2 rounded-xl bg-slate-900/80 border border-slate-800 text-slate-400 hover:text-white transition-colors"
          title="Tema Değiştir"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-200" />}
        </button>
        <button
          onClick={() => setShowConfig(true)}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900/80 border border-slate-800 text-xs font-medium text-slate-300 hover:text-white transition-colors"
        >
          <Database className="w-3.5 h-3.5 text-emerald-400" />
          <span>Supabase Ayarları</span>
        </button>
      </div>

      {/* Main Card */}
      <div className="w-full max-w-md bg-slate-900/90 border border-slate-800/80 rounded-3xl p-7 shadow-2xl backdrop-blur-xl relative z-10">
        {/* Brand Lockup */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-slate-800 to-slate-900 border border-slate-700/60 shadow-lg shadow-black/40 mb-3 text-orange-500">
            <Dumbbell className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white flex items-center justify-center gap-2">
            IRON <span className="text-orange-500 font-extrabold">JOURNAL</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Kişisel Antrenman, Set, RIR ve Performans Takip Sistemi
          </p>
        </div>

        {/* Supabase status warning if not configured */}
        {!isConfigured && (
          <div className="mb-5 p-3 rounded-2xl bg-amber-950/30 border border-amber-500/30 text-amber-200 text-xs space-y-1.5">
            <div className="flex items-center gap-2 font-semibold text-amber-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Supabase Bağlantısı Bekleniyor</span>
            </div>
            <p className="text-[11px] leading-relaxed text-amber-200/80">
              Uygulama bulut veritabanı olarak Supabase PostgreSQL ve Auth kullanır. Çevre değişkenleri veya aşağıdaki butondan URL ve Anon Key tanımlayabilirsiniz.
            </p>
            <button
              onClick={() => setShowConfig(true)}
              className="mt-1 w-full py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-medium text-xs transition-colors"
            >
              Supabase Bilgilerini Gir / SQL Şeması
            </button>
          </div>
        )}

        {/* Tab switch */}
        <div className="grid grid-cols-2 p-1 bg-slate-950/70 border border-slate-800/60 rounded-xl mb-5">
          <button
            type="button"
            onClick={() => {
              setTab('signin');
              setErrorMsg('');
              setSuccessMsg('');
            }}
            className={`py-2 text-xs font-semibold rounded-lg transition-all ${
              tab === 'signin'
                ? 'bg-slate-800 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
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
            className={`py-2 text-xs font-semibold rounded-lg transition-all ${
              tab === 'signup'
                ? 'bg-slate-800 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Kayıt Ol
          </button>
        </div>

        {/* Messages */}
        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-red-950/40 border border-red-500/40 text-xs text-red-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-xs text-emerald-200 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">E-posta Adresi</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="atlet@ironjournal.com"
                className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Şifre</label>
            <div className="relative">
              <Key className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="password"
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 mt-2 bg-gradient-to-r from-orange-600 to-orange-500 hover:from-orange-500 hover:to-orange-400 text-white font-semibold text-xs rounded-xl shadow-lg shadow-orange-900/30 flex items-center justify-center gap-1.5 transition-all active:scale-[0.98]"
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
        <div className="mt-6 pt-5 border-t border-slate-800/80 text-center">
          <p className="text-[11px] text-slate-400 mb-2.5">
            Supabase bağlamadan uygulamayı test etmek veya çevrimdışı kullanmak mı istiyorsunuz?
          </p>
          <button
            type="button"
            onClick={() => setOfflineDemo(true)}
            className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center justify-center gap-2 border border-slate-700 transition-colors"
          >
            <HardDrive className="w-3.5 h-3.5 text-emerald-400" />
            <span>Yerel Depolama & Çevrimdışı Modda Başla</span>
          </button>
        </div>
      </div>

      {/* Supabase Config Modal */}
      <SupabaseConfigModal isOpen={showConfig} onClose={() => setShowConfig(false)} />
    </div>
  );
};
