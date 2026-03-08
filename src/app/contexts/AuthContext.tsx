import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase, API_URL } from '../lib/supabase';
import { publicAnonKey } from '../../../utils/supabase/info';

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
    // Check for existing session
    checkUser();
  }, []);

  const checkUser = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setUser(session.user as User);
      }
    } catch (error) {
      console.error('Error checking user session:', error);
    } finally {
      setLoading(false);
    }
  };

  
  // const signIn = async (email: string, password: string) => {
  //   // 1. Authenticate with Supabase Auth (Checks email/password)
  //   const { data, error: authError } = await supabase.auth.signInWithPassword({
  //     email,
  //     password,
  //   });

  //   if (authError) throw authError;

  //   // 2. Fetch the "Role" and "Name" from your custom 'profiles' table
  //   if (data.user) {
  //     const { data: profile, error: profileError } = await supabase
  //       .from('profiles')
  //       .select('role, full_name')
  //       .eq('id', data.user.id)
  //       .single(); // .single() ensures we get one object, not an array

  //     if (profileError) {
  //       console.error("Profile not found:", profileError.message);
  //     }

  //     // 3. Update the Global User State
  //     // We combine the Auth data with the Profile data
  //     setUser({
  //       ...data.user,
  //       role: profile?.role || 'user',      // Defaults to 'user' if not found
  //       full_name: profile?.full_name || '' 
  //     } as any);
  //   }
  // };

  
  // const signUp = async (email: string, password: string, name: string, role: 'user' | 'organizer') => {
  //   // 1. Create the user in Supabase Auth
  //   // We use the 'options' object to store the name and role in metadata as a backup
  //   const { data, error: authError } = await supabase.auth.signUp({
  //     email,
  //     password,
  //     options: {
  //       data: {
  //         full_name: name,
  //         role: role,
  //       },
  //     },
  //   });

  //   if (authError) throw authError;

  //   // 2. Insert the user's role and name into your custom 'profiles' table
  //   // This is what allows your app to distinguish between an Organizer and a User
  //   if (data.user) {
  //     const { error: profileError } = await supabase
  //       .from('profiles')
  //       .insert([
  //         { 
  //           id: data.user.id, 
  //           full_name: name, 
  //           role: role 
  //         }
  //       ]);

  //     if (profileError) {
  //       console.error("Error creating profile record:", profileError.message);
  //       throw profileError;
  //     }
  //   }

  //   // 3. Sign in after successful signup
  //   // Note: Depending on your Supabase settings, signUp might auto-login the user.
  //   // We call signIn here to ensure the session is updated in your App state.
  //   await signIn(email, password);
  // };
  const signIn = async (email: string, password: string) => {
    // 1. Authenticate with Supabase Auth
    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) throw authError;

    if (data.user) {
      // 2. Fetch profile - using our admin-enabled 'supabase' client 
      // which bypasses RLS issues
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role, full_name')
        .eq('id', data.user.id)
        .single();

      if (profileError) {
        console.error("Profile fetch error:", profileError.message);
      }

      // 3. Set user state with role
      setUser({
        ...data.user,
        user_metadata: {
          name: profile?.full_name || '',
          role: profile?.role || 'user'
        }
      } as any);
    }
  };

  const signUp = async (email: string, password: string, name: string, role: 'user' | 'organizer') => {
    // 1. Create user using ADMIN API to bypass email confirmation and rate limits
    // Note: .admin.createUser does NOT log the user in automatically
    const { data, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // AUTO-CONFIRMS the email
      user_metadata: { full_name: name, role: role }
    });

    if (authError) throw authError;

    if (data.user) {
      // 2. Insert into profiles table
      const { error: profileError } = await supabase
        .from('profiles')
        .insert([
          { 
            id: data.user.id, 
            full_name: name, 
            role: role 
          }
        ]);

      if (profileError) throw profileError;
      
      // 3. Now manually sign them in so the app logs them in
      await signIn(email, password);
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  const getAccessToken = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token || null;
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
