"use client";
import { useEffect, useState } from "react";

const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz#%&@$*<>/\\=+0123456789";

/** Reveals text left-to-right out of scrambling "ciphertext" — the app's signature motion. */
export function DecryptText({ text, className, duration = 1300 }: { text: string; className?: string; duration?: number }) {
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplay(text);
      return;
    }
    const steps = Math.max(1, Math.ceil(duration / 40));
    let frame = 0;
    const id = setInterval(() => {
      frame++;
      const revealed = Math.floor((frame / steps) * text.length);
      setDisplay(
        text
          .split("")
          .map((ch, i) => (ch === " " ? " " : i < revealed ? ch : CHARS[Math.floor(Math.random() * CHARS.length)]))
          .join(""),
      );
      if (frame >= steps) {
        setDisplay(text);
        clearInterval(id);
      }
    }, 40);
    return () => clearInterval(id);
  }, [text, duration]);

  return <span className={className}>{display}</span>;
}
