"use client";
import { useEffect, useState } from "react";

export function ThemeToggle() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  useEffect(() => {
    const saved = localStorage.getItem("vistra-theme");
    if (saved === "light" || saved === "dark") {
      setTheme(saved);
      document.documentElement.dataset.theme = saved;
    }
  }, []);
  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    localStorage.setItem("vistra-theme", next);
  }
  return (
    <button onClick={toggle} className="btn-ghost" aria-label="Alternar tema claro e escuro">
      {theme === "dark" ? "Tema claro" : "Tema escuro"}
    </button>
  );
}
