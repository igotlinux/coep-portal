"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { api } from "./api";
import { getToken, getStoredUser, saveSession, clearSession } from "./session";

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);

  const signOut = useCallback(() => {
    clearSession();
    setUser(null);
    setStudent(null);
  }, []);

  const loadStudent = useCallback(async () => {
    try {
      setStudent(await api("/student/me"));
    } catch (e) {
      setStudent(null);
      if (e.status === 401) {
        signOut();
      } else if (e.status === 403 && e.code !== "email_not_verified") {
        sessionStorage.setItem("authError", e.message);
        signOut();
      }
    }
  }, [signOut]);

  // Re-reads the identity from the server (verification and disabled state are server-side).
  const refresh = useCallback(async () => {
    if (!getToken()) {
      setUser(null);
      setStudent(null);
      return null;
    }
    try {
      const me = await api("/auth/me");
      setUser(me);
      saveSession(null, me);
      if (me.emailVerified) await loadStudent();
      else setStudent(null);
      return me;
    } catch (e) {
      if (e.status === 401) signOut();
      return null;
    }
  }, [loadStudent, signOut]);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!getToken()) {
        setLoading(false);
        return;
      }
      if (active) setUser(getStoredUser());
      await refresh();
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [refresh]);

  return (
    <Ctx.Provider value={{ user, student, setStudent, setUser, loading, refresh, signOut }}>
      {children}
    </Ctx.Provider>
  );
}

export function useGuard({ complete = true } = {}) {
  const { user, student, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace("/login");
    else if (!user.emailVerified) router.replace("/verify");
    else if (student && complete && !student.profileComplete) router.replace("/profile");
  }, [loading, user, student, complete, router]);

  return !loading && !!user && user.emailVerified && !!student && (!complete || student.profileComplete);
}
