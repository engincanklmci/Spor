import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { getSupabaseClient, getStoredSupabaseConfig, reinitializeSupabase } from '../lib/supabase';
import { pullCloudDataToLocal, processCloudSyncQueue } from '../lib/storage';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  isConfigured: boolean;
  isOfflineDemo: boolean;
  setOfflineDemo: (val: boolean) => void;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (email: string, password: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  checkConnection: () => void;
  showConfigModal: boolean;
  setShowConfigModal: (val: boolean) => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  isLoading: true,
  isConfigured: false,
  isOfflineDemo: false,
  setOfflineDemo: () => {},
  signIn: async () => ({}),
  signUp: async () => ({}),
  signOut: async () => {},
  checkConnection: () => {},
  showConfigModal: false,
  setShowConfigModal: () => {}
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isConfigured, setIsConfigured] = useState(false);
  const [isOfflineDemo, setIsOfflineDemo] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('iron_journal_offline_demo') === 'true';
    }
    return false;
  });
  const [showConfigModal, setShowConfigModal] = useState(false);

  const checkConnection = () => {
    const { url, anonKey } = getStoredSupabaseConfig();
    const configured = Boolean(url && anonKey && url.startsWith('http'));
    setIsConfigured(configured);

    const client = getSupabaseClient();
    if (client && configured) {
      client.auth.getSession().then(({ data: { session: currentSession } }) => {
        setSession(currentSession);
        setUser(currentSession?.user || null);
        setIsLoading(false);
        if (currentSession?.user) {
          pullCloudDataToLocal();
          processCloudSyncQueue();
        }
      }).catch(() => {
        setIsLoading(false);
      });

      const { data: { subscription } } = client.auth.onAuthStateChange((_event, newSession) => {
        setSession(newSession);
        setUser(newSession?.user || null);
        if (newSession?.user) {
          pullCloudDataToLocal();
          processCloudSyncQueue();
        }
      });

      return () => {
        subscription.unsubscribe();
      };
    } else {
      setSession(null);
      setUser(null);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const unsub = checkConnection();
    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, []);

  const handleSetOfflineDemo = (val: boolean) => {
    setIsOfflineDemo(val);
    if (typeof window !== 'undefined') {
      localStorage.setItem('iron_journal_offline_demo', String(val));
    }
  };

  const signIn = async (email: string, password: string): Promise<{ error?: string }> => {
    const client = getSupabaseClient();
    if (!client) {
      return { error: 'Supabase yapılandırılmamış. Lütfen önce URL ve Anon Key girin.' };
    }
    const { error } = await client.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };
    handleSetOfflineDemo(false);
    return {};
  };

  const signUp = async (email: string, password: string): Promise<{ error?: string }> => {
    const client = getSupabaseClient();
    if (!client) {
      return { error: 'Supabase yapılandırılmamış. Lütfen önce URL ve Anon Key girin.' };
    }
    const { error } = await client.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: email.split('@')[0] }
      }
    });
    if (error) return { error: error.message };
    return {};
  };

  const signOut = async () => {
    const client = getSupabaseClient();
    if (client) {
      await client.auth.signOut();
    }
    setUser(null);
    setSession(null);
    handleSetOfflineDemo(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        isLoading,
        isConfigured,
        isOfflineDemo,
        setOfflineDemo: handleSetOfflineDemo,
        signIn,
        signUp,
        signOut,
        checkConnection,
        showConfigModal,
        setShowConfigModal
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
