// src/context/AuthContext.js
// Provides login state to every component in the app

import React, { createContext, useState, useEffect, useContext } from 'react';
import { getMe } from '../utils/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);       // logged-in user object
  const [loading, setLoading] = useState(true); // true while checking token

  // On app load, check if we have a saved token
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      getMe()
        .then(data => {
          if (data.user_id) setUser(data);
          else localStorage.removeItem('token'); // expired token
        })
        .catch(() => localStorage.removeItem('token'))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  function login(token, userData) {
    localStorage.setItem('token', token);
    setUser(userData);
  }

  function logout() {
    localStorage.removeItem('token');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

// Custom hook for easy use: const { user } = useAuth();
export function useAuth() {
  return useContext(AuthContext);
}
