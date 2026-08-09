'use client';

import { createContext, useContext, useState, ReactNode } from 'react';

// App Router layouts wrap pages via {children}, not props -- a page can't
// receive isDark directly from app/dashboard/layout.tsx the way the
// dashboard artifact passed it down as a prop. Context is the real-app
// equivalent. (For a version that survives a page refresh, swap the
// in-memory useState for next-themes or a cookie -- unlike artifacts, a
// real Next.js app can use localStorage freely, this just doesn't bother.)
interface ThemeContextValue {
  isDark: boolean;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({ isDark: true, toggleTheme: () => {} });

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [isDark, setIsDark] = useState(true);
  return (
    <ThemeContext.Provider value={{ isDark, toggleTheme: () => setIsDark((d) => !d) }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
