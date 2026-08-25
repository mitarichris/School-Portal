import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';

interface ThemeContextType {
  bwMode: boolean;
  toggleBwMode: () => void;
}

const ThemeContext = createContext<ThemeContextType>({ bwMode: false, toggleBwMode: () => {} });

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [bwMode, setBwMode] = useState(() => localStorage.getItem('bwMode') === 'true');

  useEffect(() => {
    localStorage.setItem('bwMode', String(bwMode));
    if (bwMode) {
      document.documentElement.classList.add('bw-mode');
    } else {
      document.documentElement.classList.remove('bw-mode');
    }
  }, [bwMode]);

  const toggleBwMode = useCallback(() => setBwMode((p) => !p), []);

  return (
    <ThemeContext.Provider value={{ bwMode, toggleBwMode }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
