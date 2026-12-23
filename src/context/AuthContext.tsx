// filepath: src/context/AuthContext.tsx
import { createContext, useContext, useEffect, useMemo, useState, ReactNode } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { UserProfile, UserRole } from '../lib/types';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  role: UserRole | null;
  loading: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<UserRole>;
  signup: (email: string, password: string) => Promise<UserRole>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function logAuthDebug(message: string, data?: unknown) {
  console.log(`[Auth Debug] ${message}`, data ?? '');
}

function normalizeRole(value: unknown): UserRole {
  return value === 'admin' ? 'admin' : 'user';
}

async function readUserProfile(firebaseUser: User): Promise<UserProfile | null> {
  const profileRef = doc(db, 'users', firebaseUser.uid);
  const profileSnapshot = await getDoc(profileRef);

  if (!profileSnapshot.exists()) {
    logAuthDebug('No Firestore profile found for signed-in user', {
      uid: firebaseUser.uid,
      email: firebaseUser.email,
    });
    return null;
  }

  const data = profileSnapshot.data();
  const profile = {
    uid: firebaseUser.uid,
    email: firebaseUser.email ?? data.email ?? '',
    role: normalizeRole(data.role),
    createdAt: data.createdAt?.toDate?.(),
    updatedAt: data.updatedAt?.toDate?.(),
  } satisfies UserProfile;

  logAuthDebug('Existing user profile found', {
    uid: firebaseUser.uid,
    email: firebaseUser.email,
    role: profile.role,
    rawProfile: data,
  });

  return profile;
}

async function ensureStandardUserProfile(firebaseUser: User): Promise<UserProfile> {
  const existingProfile = await readUserProfile(firebaseUser);

  if (existingProfile) {
    return existingProfile;
  }

  const profileRef = doc(db, 'users', firebaseUser.uid);

  await setDoc(
    profileRef,
    {
      uid: firebaseUser.uid,
      email: firebaseUser.email ?? '',
      role: 'user',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  const createdProfile = {
    uid: firebaseUser.uid,
    email: firebaseUser.email ?? '',
    role: 'user' as const,
  };

  logAuthDebug('Created new standard user profile', createdProfile);

  return createdProfile;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!isMounted) {
        return;
      }

      logAuthDebug('Auth state changed', {
        uid: firebaseUser?.uid ?? null,
        email: firebaseUser?.email ?? null,
      });

      if (firebaseUser) {
        setUser(firebaseUser);

        try {
          const nextProfile = await readUserProfile(firebaseUser);

          if (isMounted) {
            setProfile(nextProfile);
            logAuthDebug('Resolved profile after auth state change', nextProfile);
          }
        } catch (error) {
          console.error('[Auth Debug] Failed to resolve user profile after auth state change', error);
          if (isMounted) {
            setProfile(null);
          }
        }
      } else {
        setUser(null);
        setProfile(null);
      }

      if (isMounted) {
        setLoading(false);
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  const login = async (email: string, password: string) => {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const nextProfile = await readUserProfile(userCredential.user);
    const resolvedRole = nextProfile?.role ?? 'user';

    setUser(userCredential.user);
    setProfile(nextProfile);
    logAuthDebug('Resolved profile after login', nextProfile);

    return resolvedRole;
  };

  const signup = async (email: string, password: string) => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const nextProfile = await ensureStandardUserProfile(userCredential.user);

    setUser(userCredential.user);
    setProfile(nextProfile);

    return nextProfile.role;
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const logout = async () => {
    await signOut(auth);
    setProfile(null);
  };

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      profile,
      role: profile?.role ?? null,
      loading,
      isAdmin: profile?.role === 'admin',
      login,
      signup,
      resetPassword,
      logout,
    }),
    [loading, profile, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
}
