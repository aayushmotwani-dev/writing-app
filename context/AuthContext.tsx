"use client";

import React, { createContext, useContext, useEffect, useState, useMemo, useCallback, useRef } from 'react';
import type { User, Session } from '@supabase/supabase-js';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { fetchUserBooks, saveBookToCloud } from '@/lib/supabase/syncService';
import { mergeBooks } from '@/lib/supabase/mergeBooks';
import { useAppStore, type Book } from '@/store/useAppStore';

export type SyncStatus = 'idle' | 'syncing' | 'saved' | 'error' | 'unconfigured';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isConfigured: boolean;
  syncStatus: SyncStatus;
  lastSyncedAt: Date | null;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  loading: true,
  isConfigured: false,
  syncStatus: 'unconfigured',
  lastSyncedAt: null,
  signOut: async () => {},
});

// Ids of books with changes that have not reached the cloud yet. Kept in localStorage so
// that closing the tab (or a phone closing it for you) never loses track of them.
const UNSYNCED_KEY = 'manuscripta-unsynced';

function readUnsynced(): Set<string> | null {
  try {
    const raw = localStorage.getItem(UNSYNCED_KEY);
    return raw ? new Set(JSON.parse(raw) as string[]) : null;
  } catch {
    return null;
  }
}

function writeUnsynced(ids: Set<string>) {
  try {
    localStorage.setItem(UNSYNCED_KEY, JSON.stringify([...ids]));
  } catch {
    // Storage is full or blocked. Syncing still works for this session.
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const isConfigured = useMemo(() => isSupabaseConfigured(), []);
  const supabase = useMemo(() => createClient(), []);

  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(isConfigured);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);

  const userId = user?.id ?? null;
  const unsyncedRef = useRef<Set<string> | null>(null);
  const applyingCloudRef = useRef(false);
  const readyUserRef = useRef<string | null>(null); // whose cloud books are loaded
  const loadingUserRef = useRef<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const uploadingRef = useRef(false);

  // Upload every book with unsaved changes
  const uploadUnsynced = useCallback(async (currentUserId: string) => {
    if (uploadingRef.current || readyUserRef.current !== currentUserId) return;
    uploadingRef.current = true;
    let anyError = false;
    const attempted = new Map<string, Book>();
    try {
      setSyncStatus('syncing');
      // Loop, because the author may keep typing while an upload is running
      while (readyUserRef.current === currentUserId) {
        const next = useAppStore.getState().books.find(
          (b) => unsyncedRef.current?.has(b.id) && attempted.get(b.id) !== b
        );
        if (!next) break;
        attempted.set(next.id, next);
        const { success, error } = await saveBookToCloud(supabase, next, currentUserId);
        if (success) {
          const latest = useAppStore.getState().books.find((b) => b.id === next.id);
          if (latest === next && unsyncedRef.current) {
            unsyncedRef.current.delete(next.id);
            writeUnsynced(unsyncedRef.current);
          }
        } else {
          console.error('Save to cloud failed:', error);
          anyError = true;
        }
      }
    } finally {
      uploadingRef.current = false;
    }
    if (readyUserRef.current !== currentUserId) return;
    setSyncStatus(anyError ? 'error' : 'saved');
    if (!anyError) setLastSyncedAt(new Date());
  }, [supabase]);

  // Load the cloud books once per login and merge them with the books on this device
  const loadCloudBooks = useCallback(async (currentUserId: string) => {
    if (readyUserRef.current === currentUserId || loadingUserRef.current === currentUserId) return;
    loadingUserRef.current = currentUserId;
    setSyncStatus('syncing');

    const { books: cloudBooks, error } = await fetchUserBooks(supabase, currentUserId);
    if (loadingUserRef.current !== currentUserId) return; // signed out in the meantime
    loadingUserRef.current = null;

    if (error) {
      console.error('Failed to load books from Supabase:', error);
      setSyncStatus('error');
      return;
    }

    const localBooks = useAppStore.getState().books;
    // An empty cloud means a new account, so back up everything on this device
    const { books, toUpload } = mergeBooks(
      localBooks,
      cloudBooks,
      cloudBooks.length === 0 ? null : unsyncedRef.current
    );

    applyingCloudRef.current = true;
    useAppStore.setState({ books });
    applyingCloudRef.current = false;

    unsyncedRef.current = toUpload;
    writeUnsynced(toUpload);
    readyUserRef.current = currentUserId;
    await uploadUnsynced(currentUserId);
  }, [supabase, uploadUnsynced]);

  // Listen for auth state changes
  useEffect(() => {
    if (!isConfigured) return;

    const applySession = (newSession: Session | null) => {
      const newUser = newSession?.user ?? null;
      setSession(newSession);
      // Keep the same object when only the token was refreshed
      setUser((prev) => (prev?.id === newUser?.id ? prev : newUser));
      setLoading(false);
      if (!newUser) {
        readyUserRef.current = null;
        loadingUserRef.current = null;
        setSyncStatus('idle');
      } else if (readyUserRef.current && readyUserRef.current !== newUser.id) {
        readyUserRef.current = null;
      }
    };

    supabase.auth.getSession().then(({ data }) => applySession(data.session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, newSession) => {
      applySession(newSession);
    });

    return () => subscription.unsubscribe();
  }, [isConfigured, supabase]);

  // Remember which books changed, and upload them two seconds after the last change
  useEffect(() => {
    if (!isConfigured) return;
    unsyncedRef.current ??= readUnsynced();

    const unsubscribe = useAppStore.subscribe((state, prev) => {
      if (state.books === prev.books || applyingCloudRef.current) return;

      const before = new Set(prev.books);
      const changed = state.books.filter((b) => !before.has(b));
      const remaining = new Set(state.books.map((b) => b.id));
      // First change on a device that never tracked this: assume nothing is uploaded yet
      const ids = unsyncedRef.current ?? new Set(prev.books.map((b) => b.id));
      changed.forEach((b) => ids.add(b.id));
      ids.forEach((id) => { if (!remaining.has(id)) ids.delete(id); });
      unsyncedRef.current = ids;
      writeUnsynced(ids);

      if (!userId || changed.length === 0) return;
      setSyncStatus('syncing');
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => uploadUnsynced(userId), 2000);
    });

    return () => {
      unsubscribe();
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [isConfigured, userId, uploadUnsynced]);

  // Load after login. Try again when the connection returns, and save right away when the
  // app goes to the background, because phones often close background tabs.
  useEffect(() => {
    if (!isConfigured || !userId) return;

    const syncNow = () => {
      if (readyUserRef.current !== userId) loadCloudBooks(userId);
      else if (unsyncedRef.current?.size) uploadUnsynced(userId);
    };
    const start = setTimeout(syncNow, 0);
    window.addEventListener('online', syncNow);
    document.addEventListener('visibilitychange', syncNow);
    return () => {
      clearTimeout(start);
      window.removeEventListener('online', syncNow);
      document.removeEventListener('visibilitychange', syncNow);
    };
  }, [isConfigured, userId, loadCloudBooks, uploadUnsynced]);

  const signOut = async () => {
    if (isConfigured) {
      if (userId && unsyncedRef.current?.size) await uploadUnsynced(userId);
      readyUserRef.current = null;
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
