"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { MotionConfig } from "framer-motion";
import { Toaster } from "sonner";
import Lenis from "lenis";

type Theme = "dark" | "light";

const ThemeContext = createContext<{
  theme: Theme;
  toggleTheme: () => void;
}>({
  theme: "dark",
  toggleTheme: () => {},
});

export function useTheme() {
  return useContext(ThemeContext);
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>("dark");

  useEffect(() => {
    const saved = window.localStorage.getItem("vibeevents-theme") as Theme | null;
    if (saved === "light" || saved === "dark") {
      setTheme(saved);
      document.documentElement.classList.toggle("light", saved === "light");
    }
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next: Theme = prev === "dark" ? "light" : "dark";
      window.localStorage.setItem("vibeevents-theme", next);
      document.documentElement.classList.toggle("light", next === "light");
      return next;
    });
  };

  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const lenis = new Lenis({
      duration: 0.9,
      easing: (t) => 1 - Math.pow(1 - t, 4),
      smoothWheel: true,
      touchMultiplier: 1.4,
    });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      <MotionConfig reducedMotion="user">
        {children}
        <Toaster
          theme={theme}
          position="bottom-right"
          toastOptions={{
            style: {
              borderRadius: "2px",
              background: theme === "dark" ? "#141414" : "#ECEAE4",
              color: theme === "dark" ? "#F5F4F0" : "#0B0B0B",
              border:
                theme === "dark"
                  ? "1px solid rgba(245,244,240,0.18)"
                  : "1px solid rgba(11,11,11,0.18)",
              boxShadow: "none",
              fontFamily: "var(--font-inter-tight)",
              fontSize: "13px",
            },
          }}
        />
      </MotionConfig>
    </ThemeContext.Provider>
  );
}
