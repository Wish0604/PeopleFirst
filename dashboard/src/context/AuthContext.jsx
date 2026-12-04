import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';

import { AUTHORITY_ROLES } from '../constants/authorityRoles';
import { auth } from '../firebase';
import {
  loadAuthorityProfile,
  requestPasswordReset,
  signInAuthority,
  signInTempAuth,
  signOutAuthority,
} from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = sessionStorage.getItem('temp_auth_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const [profile, setProfile] = useState(() => {
    try {
      const stored = sessionStorage.getItem('temp_auth_profile');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setError('');

      if (!firebaseUser) {
        // If no Firebase user, check if we have an active temp session in sessionStorage
        try {
          const storedUser = sessionStorage.getItem('temp_auth_user');
          const storedProfile = sessionStorage.getItem('temp_auth_profile');
          if (storedUser && storedProfile) {
            setUser(JSON.parse(storedUser));
            setProfile(JSON.parse(storedProfile));
            setLoading(false);
            return;
          }
        } catch (e) {
          // ignore parsing errors
        }

        setUser(null);
        setProfile(null);
        setLoading(false);
        return;
      }

      setUser(firebaseUser);

      try {
        const authorityProfile = await loadAuthorityProfile(firebaseUser.uid);
        if (authorityProfile) {
          setProfile(authorityProfile);
        } else {
          // Default profile if Firestore profile doc doesn't exist yet
          const tempProfile = {
            id: firebaseUser.uid,
            email: firebaseUser.email || 'authority@peoplefirst.gov',
            role: 'ADMIN',
          };
          setProfile(tempProfile);
        }
      } catch (profileError) {
        // Fallback default profile if Firestore fetch fails
        setProfile({
          id: firebaseUser.uid,
          email: firebaseUser.email || 'authority@peoplefirst.gov',
          role: 'ADMIN',
        });
      } finally {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  const handleSignInTempAuth = async (role = 'ADMIN', email) => {
    setLoading(true);
    setError('');
    try {
      const res = await signInTempAuth(role, email);
      if (res) {
        setUser(res.user);
        setProfile(res.profile);
      }
      return res;
    } catch (err) {
      setError(err.message || 'Temp auth failed');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    setUser(null);
    setProfile(null);
    await signOutAuthority();
  };

  const value = useMemo(() => ({
    user,
    profile,
    role: profile?.role ?? null,
    loading,
    error,
    isAuthority: profile ? AUTHORITY_ROLES.includes(profile.role) : false,
    signIn: signInAuthority,
    signInTemp: handleSignInTempAuth,
    signOut: handleSignOut,
    resetPassword: requestPasswordReset,
  }), [user, profile, loading, error]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }

  return context;
}