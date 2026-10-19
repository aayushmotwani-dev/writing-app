"use client";

import React, { createContext, useContext, useEffect, useState, useMemo, useCallback } from 'react';
import type { User, Session } from '@supabase/supabase-js';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { fetchUserBooks, saveBookToCloud } from '@/lib/supabase/syncService';
import { useAppStore } from '@/store/useAppStore';

export type SyncStatus = 'idle' | 'syncing' | 'saved' | 'error' | 'unconfigured';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isConfigured: boolean;
  syncStatus: SyncStatus;
  lastSyncedAt: Date | null;
  signOut: () => Promise<void>;
  syncCurrentBook: () => Promise<void>;
  syncAllBooks: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  loading: true,
  isConfigured: false,
  syncStatus: 'unconfigured',
  lastSyncedAt: null,
  signOut: async () => {},
  syncCurrentBook: async () => {},
  syncAllBooks: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);

  const isConfigured = useMemo(() => isSupabaseConfigured(), []);
  const supabase = useMemo(() => createClient(), []);

  // Zustand hooks
  const books = useAppStore((s) => s.books);
  const activeBookId = useAppStore((s) => s.activeBookId);

  // Sync books from cloud on login
  const loadCloudBooks = useCallback(async (currentUserId: string) => {
    if (!isConfigured) return;
    setSyncStatus('syncing');
    try {
      const { books: cloudBooks, error } = await fetchUserBooks(supabase, currentUserId);
      if (error) {
        console.error('Failed to load books from Supabase:', error);
        setSyncStatus('error');
        return;
      }

      if (cloudBooks && cloudBooks.length > 0) {
        // Merge or replace local books with cloud books
        useAppStore.setState({ books: cloudBooks });
        setSyncStatus('saved');
        setLastSyncedAt(new Date());
      } else {
        // If user has zero cloud books, backup existing local books to Supabase!
        const localBooks = useAppStore.getState().books;
        if (localBooks.length > 0) {
          for (const book of localBooks) {
            await saveBookToCloud(supabase, book, currentUserId);
          }
        }
        setSyncStatus('saved');
        setLastSyncedAt(new Date());
      }
    } catch (err) {
      console.error('Cloud sync error:', err);
      setSyncStatus('error');
    }
  }, [isConfigured, supabase]);

  // Sync current active book to cloud
  const syncCurrentBook = useCallback(async () => {
    if (!isConfigured || !user) return;
    const currentBook = useAppStore.getState().getActiveBook();
    if (!currentBook) return;

    setSyncStatus('syncing');
    const { success, error } = await saveBookToCloud(supabase, currentBook, user.id);
    if (success) {
      setSyncStatus('saved');
      setLastSyncedAt(new Date());
    } else {
      console.error('Save to cloud failed:', error);
      setSyncStatus('error');
    }
  }, [isConfigured, user, supabase]);

  // Sync all local books to cloud
  const syncAllBooks = useCallback(async () => {
    if (!isConfigured || !user) return;
    setSyncStatus('syncing');
    const allBooks = useAppStore.getState().books;
    let anyError = false;

    for (const b of allBooks) {
      const { success } = await saveBookToCloud(supabase, b, user.id);
      if (!success) anyError = true;
    }

    if (anyError) {
      setSyncStatus('error');
    } else {
      setSyncStatus('saved');
      setLastSyncedAt(new Date());
    }
  }, [isConfigured, user, supabase]);

  // Listen for auth state changes
  useEffect(() => {
    if (!isConfigured) {
      setLoading(false);
      setSyncStatus('unconfigured');
      return;
    }

    // Initial session check
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
      if (session?.user) {
        loadCloudBooks(session.user.id);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      setSession(newSession);
      const newUser = newSession?.user ?? null;
      setUser(newUser);
      setLoading(false);

      if (newUser) {
        await loadCloudBooks(newUser.id);
      } else {
        setSyncStatus('idle');
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [isConfigured, supabase, loadCloudBooks]);

  // Debounced auto-sync when active book changes (e.g. typing or moving nodes)
  useEffect(() => {
    if (!isConfigured || !user || !activeBookId) return;

    const currentBook = books.find((b) => b.id === activeBookId);
    if (!currentBook) return;

    setSyncStatus('syncing');
    const timeout = setTimeout(async () => {
      const { success } = await saveBookToCloud(supabase, currentBook, user.id);
      if (success) {
        setSyncStatus('saved');
        setLastSyncedAt(new Date());
      } else {
        setSyncStatus('error');
      }
    }, 2000); // 2 second debounce

    return () => clearTimeout(timeout);
  }, [books, activeBookId, isConfigured, user, supabase]);

  const signOut = async () => {
    if (isConfigured) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setSession(null);
    setSyncStatus('idle');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        isConfigured,
        syncStatus: isConfigured ? syncStatus : 'unconfigured',
        lastSyncedAt,
        signOut,
        syncCurrentBook,
        syncAllBooks,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
