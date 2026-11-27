import { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import { fetchCurrentUser, loginUser, registerUser, logoutUser } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore session on mount via GET /api/auth/me.php
  useEffect(() => {
    let isCancelled = false;

    async function checkAuth() {
      try {
        const currentUser = await fetchCurrentUser();
        if (!isCancelled) {
          setUser(currentUser);
        }
      } catch (err) {
        if (!isCancelled) {
          console.error("Failed to verify authentication session:", err);
          setUser(null);
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    checkAuth();

    return () => {
      isCancelled = true;
    };
  }, []);

  // Login handler
  const login = useCallback(async (credentials) => {
    const loggedInUser = await loginUser(credentials);
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  // Register handler
  const register = useCallback(async (userData) => {
    const registeredUser = await registerUser(userData);
    setUser(registeredUser);
    return registeredUser;
  }, []);

  // Logout handler
  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } catch (err) {
      console.warn("Logout request returned error:", err);
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isFarmer: user?.role === "farmer",
      isBuyer: user?.role === "buyer",
      isAdmin: user?.role === "admin",
      loading,
      login,
      register,
      logout,
    }),
    [user, loading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
