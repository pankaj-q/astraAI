import { useEffect, useState } from "react";

const STORAGE_KEY = "astra:theme";

export function useTheme() {
  const [theme, setTheme] = useState(() => {
    if (typeof localStorage === "undefined") return "dark";
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return stored;
    return "dark";
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
      root.setAttribute("data-theme", "dark");
    } else {
      root.classList.remove("dark");
      root.setAttribute("data-theme", "light");
    }
    localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  // Initialize on mount
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
      root.setAttribute("data-theme", "dark");
    } else {
      root.classList.remove("dark");
      root.setAttribute("data-theme", "light");
    }
  }, []);

  const toggle = () => setTheme((t) => (t === "dark" ? "light" : "dark"));
  return { theme, toggle, setTheme };
}
