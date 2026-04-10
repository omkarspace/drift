"use client";

import { useEffect, useState, useCallback } from "react";
import confetti from "canvas-confetti";

const KONAMI_CODE = [
  "ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown",
  "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight",
  "b", "a",
];

export function KonamiEasterEgg() {
  const [sequence, setSequence] = useState<string[]>([]);
  const [activated, setActivated] = useState(false);
  const [showBadge, setShowBadge] = useState(false);

  const triggerEasterEgg = useCallback(() => {
    if (activated) return;
    setActivated(true);
    setShowBadge(true);

    // Stage 1: Confetti explosion
    const duration = 3000;
    const end = Date.now() + duration;
    const colors = ["#818cf8", "#34d399", "#a78bfa", "#6ee7b7", "#c084fc"];

    const frame = () => {
      confetti({
        particleCount: 4,
        angle: 60,
        spread: 55,
        origin: { x: 0, y: 0.7 },
        colors,
      });
      confetti({
        particleCount: 4,
        angle: 120,
        spread: 55,
        origin: { x: 1, y: 0.7 },
        colors,
      });
      if (Date.now() < end) requestAnimationFrame(frame);
    };
    frame();

    // Stage 2: Mirror flip effect
    const root = document.documentElement;
    root.style.transition = "transform 0.6s cubic-bezier(0.68, -0.55, 0.265, 1.55)";
    root.style.transform = "scaleX(-1)";
    setTimeout(() => {
      root.style.transform = "scaleX(1)";
      setTimeout(() => {
        root.style.transition = "";
        root.style.transform = "";
      }, 600);
    }, 800);

    // Stage 3: Burst confetti from center
    setTimeout(() => {
      confetti({
        particleCount: 150,
        spread: 180,
        origin: { x: 0.5, y: 0.4 },
        colors,
        startVelocity: 45,
        gravity: 0.8,
        ticks: 100,
      });
    }, 1400);

    // Hide badge after some time
    setTimeout(() => setShowBadge(false), 8000);
  }, [activated]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      setSequence((prev) => {
        const next = [...prev, e.key].slice(-KONAMI_CODE.length);
        if (next.length === KONAMI_CODE.length && next.every((k, i) => k === KONAMI_CODE[i])) {
          setTimeout(triggerEasterEgg, 0);
          return [];
        }
        return next;
      });
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [triggerEasterEgg]);

  if (!showBadge) return null;

  return (
    <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[9999] animate-fade-in-up">
      <div className="glass-strong rounded-full px-6 py-3 flex items-center gap-3 shadow-2xl border border-indigo-500/30">
        <span className="text-2xl animate-bounce">🪞</span>
        <div>
          <p className="text-sm font-bold bg-gradient-to-r from-indigo-400 to-emerald-400 bg-clip-text text-transparent">
            Mirror Mode Activated!
          </p>
          <p className="text-[10px] text-muted-foreground">
            You found the Konami code secret • दर्पण
          </p>
        </div>
        <span className="text-2xl animate-bounce" style={{ animationDelay: "0.1s" }}>✨</span>
      </div>
    </div>
  );
}
