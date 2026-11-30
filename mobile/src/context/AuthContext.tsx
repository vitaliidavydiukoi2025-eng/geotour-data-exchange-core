import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AuthUser,
  DeleteResultResponse,
  deleteAllUserData,
  deleteUserAccount,
  fetchCurrentUser,
  loginUser,
  registerUser,
  updateUserConsent,
  updateUserProfile,
} from '../services/api';

const TOKEN_STORAGE_KEY = 'geotour_auth_token';

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isInitializing: boolean;
  register: (params: {
    email: string;
    password: string;
    fullName?: string;
    privacyPolicyAccepted: boolean;
  }) => Promise<AuthUser>;
  login: (params: {
    email: string;
    password: string;
    privacyPolicyAccepted: boolean;
  }) => Promise<AuthUser>;
  updateProfile: (params: {
    full_name?: string;
    nickname?: string;
    role?: 'tourist' | 'guide';
  }) => Promise<AuthUser>;
  setGeoConsent: (isGranted: boolean) => Promise<AuthUser>;
  deleteAllData: () => Promise<DeleteResultResponse>;
  deleteAccount: () => Promise<DeleteResultResponse>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const savedToken = await AsyncStorage.getItem(TOKEN_STORAGE_KEY);
        if (savedToken) {
          const me = await fetchCurrentUser(savedToken);
          if (active) {
            setToken(savedToken);
            setUser(me);
          }
        }
      } catch {
        await AsyncStorage.removeItem(TOKEN_STORAGE_KEY);
      } finally {
        if (active) {
          setIsInitializing(false);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const persistSession = async (nextToken: string, nextUser: AuthUser) => {
    await AsyncStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    setToken(nextToken);
    setUser(nextUser);
  };

  const register: AuthContextValue['register'] = async ({
    email,
    password,
    fullName,
    privacyPolicyAccepted,
  }) => {
    const res = await registerUser({
      email,
      password,
      full_name: fullName,
      privacy_policy_accepted: privacyPolicyAccepted,
    });
    await persistSession(res.access_token, res.user);
    return res.user;
  };

  const login: AuthContextValue['login'] = async ({
    email,
    password,
    privacyPolicyAccepted,
  }) => {
    const res = await loginUser({
      email,
      password,
      privacy_policy_accepted: privacyPolicyAccepted,
    });
    await persistSession(res.access_token, res.user);
    return res.user;
  };

  const updateProfile: AuthContextValue['updateProfile'] = async (params) => {
    if (!token) {
      throw new Error('Потрібна авторизація');
    }
    const updated = await updateUserProfile(token, params);
    setUser(updated);
    return updated;
  };

  const setGeoConsent: AuthContextValue['setGeoConsent'] = async (isGranted) => {
    if (!token) {
      throw new Error('Потрібна авторизація');
    }
    const updated = await updateUserConsent(token, 'GEOLOCATION', isGranted);
    setUser(updated);
    return updated;
  };

  const deleteAllData: AuthContextValue['deleteAllData'] = async () => {
    if (!token) {
      throw new Error('Потрібна авторизація');
    }
    const res = await deleteAllUserData(token);
    const refreshed = await fetchCurrentUser(token);
    setUser(refreshed);
    return res;
  };

  const deleteAccount: AuthContextValue['deleteAccount'] = async () => {
    if (!token) {
      throw new Error('Потрібна авторизація');
    }
    const res = await deleteUserAccount(token);
    await AsyncStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
    return res;
  };

  const logout = async () => {
    await AsyncStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isInitializing,
        register,
        login,
        updateProfile,
        setGeoConsent,
        deleteAllData,
        deleteAccount,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
