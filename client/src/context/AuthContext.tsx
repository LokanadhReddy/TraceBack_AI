import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
  updateProfile,
} from 'firebase/auth';
import { getFirebaseClientAuth, isFirebaseConfigured } from '../lib/firebase';
import { apiRequest, getStoredDemoUserId, setStoredDemoUserId } from '../lib/api';
import type { UserProfile } from '../../../shared/types';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  demoMode: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  register: (params: {
    fullName: string;
    email: string;
    password: string;
    phoneNumber?: string;
  }) => Promise<void>;
  signInDemo: (uid: string) => Promise<void>;
  signOut: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const demoMode = !isFirebaseConfigured || import.meta.env.VITE_DEMO_MODE === 'true';

  const refreshProfile = async () => {
    try {
      const res = await apiRequest<{ profile: UserProfile }>('/auth/profile');
      setUser(res.profile);
    } catch {
      setUser(null);
    }
  };

  useEffect(() => {
    const fbAuth = getFirebaseClientAuth();
    if (fbAuth) {
      const unsub = onAuthStateChanged(fbAuth, async (fbUser) => {
        if (fbUser) {
          await refreshProfile();
        } else {
          const demoId = getStoredDemoUserId();
          if (demoId && demoMode) await refreshProfile();
          else setUser(null);
        }
        setLoading(false);
      });
      return unsub;
    } else {
      const demoId = getStoredDemoUserId();
      if (demoId) {
        refreshProfile().finally(() => setLoading(false));
      } else {
        setLoading(false);
      }
    }
  }, [demoMode]);

  const signIn = async (email: string, password: string) => {
    const fbAuth = getFirebaseClientAuth();
    if (!fbAuth) {
      throw new Error('Firebase Auth is not configured. Use Demo Mode accounts below to sign in.');
    }
    await signInWithEmailAndPassword(fbAuth, email, password);
    await refreshProfile();
  };

  const register = async (params: {
    fullName: string;
    email: string;
    password: string;
    phoneNumber?: string;
  }) => {
    const fbAuth = getFirebaseClientAuth();
    if (!fbAuth) {
      throw new Error('Firebase Auth is not configured. Use Demo Mode accounts below to explore.');
    }
    const cred = await createUserWithEmailAndPassword(fbAuth, params.email, params.password);
    await updateProfile(cred.user, { displayName: params.fullName });
    const res = await apiRequest<{ profile: UserProfile }>('/auth/profile', {
      method: 'POST',
      body: JSON.stringify({
        fullName: params.fullName,
        email: params.email,
        phoneNumber: params.phoneNumber || '',
      }),
    });
    setUser(res.profile);
  };

  const signInDemo = async (uid: string) => {
    setStoredDemoUserId(uid);
    await refreshProfile();
  };

  const signOut = async () => {
    setStoredDemoUserId(null);
    const fbAuth = getFirebaseClientAuth();
    if (fbAuth?.currentUser) {
      await fbSignOut(fbAuth);
    }
    setUser(null);
  };

  const sendPasswordReset = async (email: string) => {
    const fbAuth = getFirebaseClientAuth();
    if (!fbAuth) {
      throw new Error('Password reset requires Firebase Authentication configuration.');
    }
    await sendPasswordResetEmail(fbAuth, email);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        demoMode,
        signIn,
        register,
        signInDemo,
        signOut,
        sendPasswordReset,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
