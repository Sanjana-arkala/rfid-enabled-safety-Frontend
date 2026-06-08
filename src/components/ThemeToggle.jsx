import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

function applyTheme(nextTheme) {
  document.body.classList.remove("dark-theme", "light-theme");
  document.body.classList.add(
    nextTheme === "dark" ? "dark-theme" : "light-theme"
  );
  localStorage.setItem("theme", nextTheme);
}

function ThemeToggle() {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("theme") || "dark";
  });

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((current) => (current === "dark" ? "light" : "dark"));
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="theme-toggle"
      title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
      aria-label="Toggle theme"
    >
      {theme === "dark" ? <Sun size={24} /> : <Moon size={24} />}
    </button>
  );
}

export default ThemeToggle;