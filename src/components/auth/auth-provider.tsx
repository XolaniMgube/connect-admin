"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { clearCachedContent } from "@/lib/repositories";
import { supabase, supabaseConfigError } from "@/lib/supabase/client";
import { OFFLINE_MESSAGE, signInMessage } from "@/lib/supabase/errors";

export interface AdminUser {
  id: string;
  email: string;
  name: string;
}

export type AuthState =
  | { status: "loading" }
  | { status: "signed-out"; notice?: string }
  | { status: "signed-in"; user: AdminUser }
  | { status: "error"; message: string };

interface AuthContextValue {
  state: AuthState;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  retry: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const NO_ACCESS =
  "This account doesn’t have access to Connect Admin. Ask an administrator to give you access.";
const NOT_SET_UP =
  "Connect Admin’s database setup hasn’t been applied yet. Run the migration in supabase/migrations.";

class AccessError extends Error {}

/** Confirms the user may manage content (RLS function) and reads their name. */
async function resolveAdmin(user: User): Promise<AdminUser> {
  let access, employee;
  try {
    [access, employee] = await Promise.all([
      supabase().rpc("can_manage_content"),
      supabase().from("employees").select("full_name").eq("user_id", user.id).maybeSingle(),
    ]);
  } catch {
    throw new Error(OFFLINE_MESSAGE);
  }
  if (access.error) {
    if (access.error.code === "PGRST202") throw new Error(NOT_SET_UP);
    throw new Error(access.error.message || OFFLINE_MESSAGE);
  }
  if (access.data !== true) throw new AccessError(NO_ACCESS);

  const metadata = user.user_metadata as { full_name?: string } | undefined;
  const fullName = (employee.data as { full_name?: string } | null)?.full_name;
  return {
    id: user.id,
    email: user.email ?? "",
    name: fullName || metadata?.full_name || user.email || "Admin",
  };
}

/** Ends this browser's session only; other devices stay signed in. */
async function signOutHere(): Promise<void> {
  await supabase()
    .auth.signOut({ scope: "local" })
    .catch(() => undefined);
  clearCachedContent();
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>(
    supabaseConfigError ? { status: "error", message: supabaseConfigError } : { status: "loading" },
  );

  // Signed-in user id, read by the auth listener without re-subscribing.
  const userIdRef = useRef<string | null>(null);
  // True while signIn() runs here, so the listener doesn't check twice.
  const signingInRef = useRef(false);
  useEffect(() => {
    userIdRef.current = state.status === "signed-in" ? state.user.id : null;
  }, [state]);

  const check = useCallback(async () => {
    const {
      data: { session },
    } = await supabase().auth.getSession();
    if (!session) {
      setState({ status: "signed-out" });
      return;
    }
    try {
      setState({ status: "signed-in", user: await resolveAdmin(session.user) });
    } catch (error) {
      if (error instanceof AccessError) {
        await signOutHere();
        setState({ status: "signed-out", notice: error.message });
      } else {
        setState({ status: "error", message: (error as Error).message });
      }
    }
  }, []);

  useEffect(() => {
    if (supabaseConfigError) return;
    // Resolve the stored session once, then follow sign-in/out from any tab.
    // Supabase must not be called inside the callback itself, hence setTimeout.
    let active = true;
    const timer = setTimeout(() => void check(), 0);
    const {
      data: { subscription },
    } = supabase().auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "SIGNED_OUT") {
        clearCachedContent();
        setState((current) => (current.status === "signed-out" ? current : { status: "signed-out" }));
      } else if (event === "SIGNED_IN" && session && session.user.id !== userIdRef.current && !signingInRef.current) {
        // Signed in from another tab.
        setTimeout(() => void check(), 0);
      }
    });
    return () => {
      active = false;
      clearTimeout(timer);
      subscription.unsubscribe();
    };
  }, [check]);

  const signIn = useCallback(async (email: string, password: string) => {
    signingInRef.current = true;
    try {
      let response;
      try {
        response = await supabase().auth.signInWithPassword({ email: email.trim(), password });
      } catch (error) {
        throw new Error(signInMessage(error as Error));
      }
      if (response.error) throw new Error(signInMessage(response.error));
      try {
        const user = await resolveAdmin(response.data.user);
        setState({ status: "signed-in", user });
      } catch (error) {
        await signOutHere();
        setState({ status: "signed-out" });
        throw error;
      }
    } finally {
      signingInRef.current = false;
    }
  }, []);

  const signOut = useCallback(async () => {
    await signOutHere();
    setState({ status: "signed-out" });
  }, []);

  const retry = useCallback(() => {
    if (supabaseConfigError) return;
    setState({ status: "loading" });
    void check();
  }, [check]);

  const value = useMemo(() => ({ state, signIn, signOut, retry }), [state, signIn, signOut, retry]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}

/** The signed-in admin. Only use below `AuthGate`. */
export function useAdminUser(): AdminUser {
  const { state } = useAuth();
  if (state.status !== "signed-in") throw new Error("useAdminUser must be used below AuthGate");
  return state.user;
}
