import { useCallback, useEffect, useMemo, useState } from "react";

import { fetchMe, loginUser, registerUser } from "../api";
import { AuthContext } from "./authStore";

const KEY = "wayhire-auth-v1";

function loadToken() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(loadToken);
  const [user, setUser] = useState(null);
  // "checking" only while a saved token is being verified on page load.
  const [checking, setChecking] = useState(() => Boolean(loadToken()));

  const persist = useCallback((nextToken) => {
    setToken(nextToken);
    try {
      if (nextToken) localStorage.setItem(KEY, nextToken);
      else localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (!token) return undefined;
    let cancelled = false;
    fetchMe(token)
      .then((data) => !cancelled && setUser(data.user))
      .catch((error) => {
        // Expired / invalid token: sign out quietly. A network error keeps the token.
        if (!cancelled && /expired|sign in/i.test(error.message)) {
          persist(null);
          setUser(null);
        }
      })
      .finally(() => !cancelled && setChecking(false));
    return () => {
      cancelled = true;
    };
  }, [token, persist]);

  const signIn = useCallback(
    async (email, password) => {
      const data = await loginUser(email, password);
      setUser(data.user);
      persist(data.token);
      return data.user;
    },
    [persist]
  );

  const signUp = useCallback(
    async (name, email, password) => {
      const data = await registerUser(name, email, password);
      setUser(data.user);
      persist(data.token);
      return data.user;
    },
    [persist]
  );

  const signOut = useCallback(() => {
    persist(null);
    setUser(null);
  }, [persist]);

  const value = useMemo(
    () => ({ user, token, checking, signIn, signUp, signOut }),
    [user, token, checking, signIn, signUp, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
