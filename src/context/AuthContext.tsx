import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { AuthError, Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  recovery: boolean;
  setRecovery: (val: boolean) => void;
  refreshProfile: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<{ error: AuthError | null }>;
  signUp: (
    name: string,
    email: string,
    password: string,
  ) => Promise<{ data: { session: Session | null; user: User | null }; error: AuthError | null }>;
  signOut: () => Promise<void>;
  sendReset: (email: string) => Promise<{ error: AuthError | null }>;
  updatePassword: (password: string) => Promise<{ error: AuthError | null }>;
}

const AuthCtx = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error("useAuth deve ser usado dentro de AuthProvider");
  return ctx;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [recovery, setRecovery] = useState(false);
  const user = session?.user ?? null;
  const userId = user?.id ?? null;
  // The session object is replaced on every token refresh; keep the latest user at hand
  // without making the profile reload each time.
  const userRef = useRef(user);
  userRef.current = user;

  useEffect(() => {
    let alive = true;
    if (typeof window !== "undefined" && window.location.hash.includes("type=recovery")) {
      setRecovery(true);
    }
    void supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      setSession(data.session);
      setLoading(false);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!alive) return;
      setSession(nextSession);
      setLoading(false);
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
      if (event === "SIGNED_OUT") {
        setProfile(null);
        setRecovery(false);
      }
    });
    return () => {
      alive = false;
      subscription.unsubscribe();
    };
  }, []);

  const loadProfile = useCallback(async (u: User) => {
    const { data: existing } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", u.id)
      .maybeSingle();
    if (existing) {
      setProfile(existing);
      return;
    }
    const metaName = typeof u.user_metadata?.["name"] === "string" ? u.user_metadata["name"] : null;
    const fallbackName = metaName || (u.email ? u.email.split("@")[0] : "Visitante") || "Visitante";
    const { data: created } = await supabase
      .from("profiles")
      .insert({ user_id: u.id, name: fallbackName, plan: "gratuito" })
      .select()
      .single();
    if (created) setProfile(created);
  }, []);

  useEffect(() => {
    const current = userRef.current;
    if (userId && current) {
      void loadProfile(current);
    } else {
      setProfile(null);
    }
  }, [userId, loadProfile]);

  const signOut = useCallback(async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
  }, [queryClient]);

  const value: AuthContextValue = {
    session,
    user,
    profile,
    loading,
    recovery,
    setRecovery,
    refreshProfile: async () => {
      if (user) await loadProfile(user);
    },
    signIn: (email, password) => supabase.auth.signInWithPassword({ email, password }),
    signUp: (name, email, password) =>
      supabase.auth.signUp({
        email,
        password,
        options: {
          data: { name },
          emailRedirectTo: typeof window !== "undefined" ? window.location.origin : "",
        },
      }),
    signOut,
    sendReset: (email) =>
      supabase.auth.resetPasswordForEmail(email, {
        redirectTo: typeof window !== "undefined" ? `${window.location.origin}/redefinir` : "",
      }),
    updatePassword: (password) => supabase.auth.updateUser({ password }),
  };

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}
