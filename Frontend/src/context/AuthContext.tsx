import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import * as authApi from '../api/auth';
import { isAbortError, tokenStorage } from '../api/client';
import type { LoginInput, RegisterInput, User } from '../types';

type AuthStatus = 'loading' | 'authenticated' | 'guest';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  status: AuthStatus;
  login: (input: LoginInput) => Promise<User>;
  register: (input: RegisterInput) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() => tokenStorage.get());
  const [status, setStatus] = useState<AuthStatus>('loading');

  const clearSession = useCallback(() => {
    tokenStorage.clear();
    setToken(null);
    setUser(null);
    setStatus('guest');
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => clearSession();

    window.addEventListener('kantin:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('kantin:unauthorized', handleUnauthorized);
  }, [clearSession]);

  useEffect(() => {
    const controller = new AbortController();
    const storedToken = tokenStorage.get();

    if (!storedToken) {
      setToken(null);
      setUser(null);
      setStatus('guest');
      return () => controller.abort();
    }

    setToken(storedToken);

    authApi
      .getMe(controller.signal)
      .then((activeUser) => {
        setUser(activeUser);
        setStatus('authenticated');
      })
      .catch((error: unknown) => {
        if (isAbortError(error)) return;
        clearSession();
      });

    return () => controller.abort();
  }, [clearSession]);

  const login = useCallback(async (input: LoginInput): Promise<User> => {
    const session = await authApi.login(input);

    tokenStorage.set(session.token);
    setToken(session.token);
    setUser(session.user);
    setStatus('authenticated');

    return session.user;
  }, []);

  const register = useCallback(async (input: RegisterInput): Promise<User> => {
    return authApi.register(input);
  }, []);

  const logout = useCallback(async () => {
    try {
      if (tokenStorage.get()) {
        await authApi.logout();
      }
    } catch {
      // Best-effort: kegagalan request logout tidak menghalangi penghapusan sesi lokal.
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const refreshUser = useCallback(async () => {
    const activeUser = await authApi.getMe();

    setUser(activeUser);
    setStatus('authenticated');
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, token, status, login, register, logout, refreshUser }),
    [user, token, status, login, register, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth harus dipakai di dalam AuthProvider.');
  }

  return context;
}
