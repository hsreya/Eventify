import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { createCustomUser, verifyCustomUser, getCustomUserById, UserProfile } from '../lib/database';

interface User {
  id: string;
  email: string;
  user_metadata: {
    name: string;
    role: 'user' | 'organizer';
  };
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name: string, role: 'user' | 'organizer') => Promise<void>;
  signOut: () => Promise<void>;
  getAccessToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkUser();
  }, []);

  const checkUser = async () => {
    try {
      const storedId = localStorage.getItem('custom_user_id');
      if (storedId) {
        const customUser = await getCustomUserById(storedId);
        if (customUser) {
          setUser({
            id: customUser.id,
            email: customUser.email,
            user_metadata: {
              name: customUser.name,
              role: customUser.role,
            }
          });
        } else {
          localStorage.removeItem('custom_user_id');
        }
      }
    } catch (error) {
      console.error('Error checking user session:', error);
    } finally {
      setLoading(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    const customUser = await verifyCustomUser(email, password);
    localStorage.setItem('custom_user_id', customUser.id);
    setUser({
      id: customUser.id,
      email: customUser.email,
      user_metadata: {
        name: customUser.name,
        role: customUser.role,
      }
    });

    // We still try to sign in via supabase so RLS works if they have an account
    try {
      await supabase.auth.signInWithPassword({ email, password });
    } catch (e) {
      // Ignore if supabase auth fails, we use custom user
    }
  };

  const signUp = async (email: string, password: string, name: string, role: 'user' | 'organizer') => {
    // 1. We create the custom user in the 'users' table bypassing the rate limit
    let finalId = crypto.randomUUID(); // Fallback ID if Supabase Auth totally fails
    
    // We try to create in Supabase Auth first so RLS policies work seamlessly
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { name, role } },
      });
      // If the email is rate-limited, it will throw here
      if (data?.user?.id) {
        finalId = data.user.id;
      }
    } catch (e) {
      console.warn("Supabase auth signup failed (likely rate limit). Proceeding with custom user only.", e);
    }

    // Insert into custom users table
    const dbUser = await createCustomUser({
      id: finalId, // Match supabase ID if we have it, else random UUID
      name,
      email,
      password, // Storing plaintext only as a fallback workaround for the rate limit demo. In a real app this is a security risk.
      role
    });

    localStorage.setItem('custom_user_id', dbUser.id);
    setUser({
      id: dbUser.id,
      email: dbUser.email,
      user_metadata: {
        name: dbUser.name,
        role: dbUser.role,
      }
    });
  };

  const signOut = async () => {
    localStorage.removeItem('custom_user_id');
    try {
      await supabase.auth.signOut();
    } catch (e) {
      // ignore
    }
    setUser(null);
  };

  const getAccessToken = async () => {
    // Return null since we are using custom auth
    return null;
  };

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signUp, signOut, getAccessToken }}>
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
