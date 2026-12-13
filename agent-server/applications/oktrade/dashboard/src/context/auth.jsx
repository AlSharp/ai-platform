import { createContext, useContext, useEffect, useState, useMemo } from "react";
import axios from 'axios';
import { getHost } from "@/lib/utils";

const AuthContext = createContext();

const checkTokenValidity = (token) => {
  if (!token) return false;

  try {
    const payload = token.split('.')[1];

    const decodedToken = JSON.parse(
      atob(payload.replace(/-/g, '+').replace(/_/g, '/'))
    );

    return (
      decodedToken.type === 'access' &&
      Number.isFinite(decodedToken.exp) &&
      Date.now() < decodedToken.exp * 1000
    );
  } catch {
    return false;
  }
};

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(null);
  const [initializing, setInitializing] = useState(true);

  const initializeAuth = async () => {
    try {
      const token = localStorage.getItem('token');

      if (checkTokenValidity(token)) {
        setToken(token);
      } else {
        const response = await axios.post(`${getHost()}/api/refresh-token`, {
          withCredentials: true
        });
        console.log(response);

        if (response.data.success) {
          const accessToken = response.data.data.accessToken;

          localStorage.setItem('token', accessToken);
          setToken(accessToken);
        } else {
          localStorage.removeItem('token');
          setToken(null);
        }
      }
    } finally {
      setInitializing(false);
    }
  };

  useEffect(() => {
    initializeAuth();
  }, [])

  useEffect(() => {
    if (initializing) return;

    if (checkTokenValidity(token)) {
      localStorage.setItem('token', token);
    } else {
      localStorage.removeItem('token');
    }
  }, [token, initializing]);

  const contextValue = useMemo(
    () => ({
      token,
      setToken,
    }),
    [token]
  );

  if (initializing) return null;

  return (
    <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
  );
};

export const useAuth = () => {
  return useContext(AuthContext);
};