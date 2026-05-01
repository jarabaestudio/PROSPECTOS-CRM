import React, { createContext, useContext, useEffect, useState } from 'react';

export interface User {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signInAsGuest: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check local storage for session
    const storedUser = localStorage.getItem('crm_user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  const signInWithGoogle = async () => {
    const mockUser: User = {
      uid: 'google-user-123',
      email: 'admin@rector.com',
      displayName: 'Admin Rector',
      photoURL: null
    };
    setUser(mockUser);
    localStorage.setItem('crm_user', JSON.stringify(mockUser));
  };

  const signInAsGuest = async () => {
    const mockUser: User = {
      uid: 'guest-123',
      email: 'guest@rector.com',
      displayName: 'Invitado',
      photoURL: null
    };
    setUser(mockUser);
    localStorage.setItem('crm_user', JSON.stringify(mockUser));
  }

  const logout = async () => {
    setUser(null);
    localStorage.removeItem('crm_user');
  };

  return (
    <AuthContext.Provider value={{ user, loading, signInWithGoogle, signInAsGuest, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
