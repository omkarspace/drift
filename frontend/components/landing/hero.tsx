"use client";

import { Button } from "@/components/ui/button";
import { ArrowRight, ChevronRight, Play, Terminal } from "lucide-react";
import { motion, useMotionValue, useTransform, useSpring } from "framer-motion";
import { useEffect, useState, useRef } from "react";

const words = ["Reflected.", "Monitored.", "Protected.", "Understood."];

function TypingText() {
  const [wordIndex, setWordIndex] = useState(0);
  const [text, setText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const currentWord = words[wordIndex];
    const timeout = setTimeout(() => {
      if (!isDeleting) {
        setText(currentWord.slice(0, text.length + 1));
        if (text.length === currentWord.length) {
          setTimeout(() => setIsDeleting(true), 2000);
        }
      } else {
        setText(currentWord.slice(0, text.length - 1));
        if (text.length === 0) {
          setIsDeleting(false);
          setWordIndex((prev) => (prev + 1) % words.length);
        }
      }
    }, isDeleting ? 50 : 100);

    return () => clearTimeout(timeout);
  }, [text, isDeleting, wordIndex]);

  return (
    <span className="gradient-text inline-block min-w-[180px] sm:min-w-[280px]">
      {text}
      <span className="animate-pulse text-indigo-400">|</span>
    </span>
  );
}

function FloatingParticle({ delay, x, y, size }: { delay: number; x: number; y: number; size: number }) {
  return (
    <motion.div
      className="absolute rounded-full"
      style={{
        left: `${x}%`,
        top: `${y}%`,
        width: size,
        height: size,
        background: `radial-gradient(circle, oklch(0.6 0.2 ${260 + Math.random() * 40}) 0%, transparent 70%)`,
      }}
      animate={{
        y: [0, -30, 0],
        opacity: [0.2, 0.6, 0.2],
        scale: [1, 1.2, 1],
      }}
      transition={{
        duration: 4 + Math.random() * 3,
        delay,
        repeat: Infinity,
        ease: "easeInOut",
      }}
    />
  );
}

const terminalLines = [
  { text: "pip install darpan-sdk", color: "text-emerald-400", prefix: "$ " },
  { text: "", color: "", prefix: "" },
  { text: "from darpan_sdk import DarpanClient", color: "text-violet-300", prefix: ">>> " },
  { text: "client = DarpanClient(api_key=\"dk_***\")", color: "text-violet-300", prefix: ">>> " },
  { text: "", color: "", prefix: "" },
  { text: "@client.monitor(\"iris-classifier\")", color: "text-amber-300", prefix: ">>> " },
  { text: "def predict(features):", color: "text-blue-300", prefix: "... " },
  { text: "    return model.predict(features)", color: "text-blue-300", prefix: "... " },
  { text: "", color: "", prefix: "" },
  { text: "✓ Monitoring active • 0 drift detected", color: "text-emerald-400", prefix: "" },
];

function AnimatedTerminal() {
  const [visibleLines, setVisibleLines] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setVisibleLines((prev) => {
        if (prev >= terminalLines.length) {
          // Reset after showing all
          setTimeout(() => setVisibleLines(0), 3000);
          return prev;
        }
        return prev + 1;
      });
    }, 400);
    return () => clearInterval(interval);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 30, rotateX: 8 }}
      animate={{ opacity: 1, y: 0, rotateX: 0 }}
      transition={{ duration: 1, delay: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="relative mx-auto mt-12 w-full max-w-2xl px-4 sm:mt-16 sm:px-0"
      style={{ perspective: 1200 }}
    >
      <div className="relative overflow-hidden rounded-2xl border border-border/40 bg-[oklch(0.06_0.01_280)] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.5)]">
        {/* Gradient top line */}
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo-500/60 to-transparent" />
        
        {/* Terminal bar */}
        <div className="flex items-center gap-2 border-b border-white/5 px-4 py-2.5">
          <div className="flex gap-1.5">
            <div className="h-2.5 w-2.5 rounded-full bg-red-500/70 hover:bg-red-500 transition-colors cursor-pointer" />
            <div className="h-2.5 w-2.5 rounded-full bg-amber-500/70 hover:bg-amber-500 transition-colors cursor-pointer" />
            <div className="h-2.5 w-2.5 rounded-full bg-emerald-500/70 hover:bg-emerald-500 transition-colors cursor-pointer" />
          </div>
          <div className="flex-1 flex items-center justify-center gap-1.5">
            <Terminal className="h-3 w-3 text-muted-foreground/40" />
            <span className="text-[10px] text-muted-foreground/40 font-mono">darpan — python3</span>
          </div>
          <div className="w-12" />
        </div>

        {/* Terminal content */}
        <div className="p-4 font-mono text-xs sm:text-sm leading-relaxed min-h-[220px] sm:min-h-[260px]">
          {terminalLines.slice(0, visibleLines).map((line, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -5 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.2 }}
              className="flex"
            >
              <span className="text-muted-foreground/50 select-none">{line.prefix}</span>
              <span className={line.color}>{line.text}</span>
            </motion.div>
          ))}
          {visibleLines < terminalLines.length && (
            <span className="inline-block w-2 h-4 bg-emerald-400/80 animate-pulse" />
          )}
        </div>

        {/* Reflection glow effect at bottom */}
        <div className="absolute bottom-0 inset-x-0 h-32 bg-gradient-to-t from-indigo-500/5 to-transparent pointer-events-none" />
      </div>

      {/* Floating glow behind terminal */}
      <div className="absolute -inset-4 -z-10 rounded-3xl bg-gradient-to-br from-indigo-500/10 via-violet-500/5 to-emerald-500/10 blur-2xl" />
    </motion.div>
  );
}

export function Hero() {
  const containerRef = useRef<HTMLDivElement>(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springX = useSpring(mouseX, { stiffness: 50, damping: 20 });
  const springY = useSpring(mouseY, { stiffness: 50, damping: 20 });
  const rotateX = useTransform(springY, [-0.5, 0.5], [2, -2]);
  const rotateY = useTransform(springX, [-0.5, 0.5], [-2, 2]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
      mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [mouseX, mouseY]);

  const particles = Array.from({ length: 20 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: 3 + Math.random() * 6,
    delay: Math.random() * 3,
  }));

  return (
    <section ref={containerRef} className="noise-texture relative min-h-[100dvh] overflow-hidden pt-16 sm:pt-20">
      {/* Animated gradient mesh background */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        {/* Main gradient orbs */}
        <motion.div 
          className="absolute -top-40 -right-40 h-[500px] w-[500px] rounded-full opacity-25 blur-[120px] sm:h-[700px] sm:w-[700px] sm:blur-[160px] dark:opacity-35"
          style={{ background: 'oklch(0.5 0.25 270)' }}
          animate={{ scale: [1, 1.2, 1], rotate: [0, 60, 0] }}
          transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div 
          className="absolute top-1/3 -left-40 h-[400px] w-[400px] rounded-full opacity-20 blur-[100px] sm:h-[600px] sm:w-[600px] sm:blur-[140px] dark:opacity-30"
          style={{ background: 'oklch(0.55 0.2 200)' }}
          animate={{ scale: [1, 1.15, 1], x: [0, 30, 0] }}
          transition={{ duration: 15, repeat: Infinity, ease: "easeInOut", delay: 2 }}
        />
        <motion.div 
          className="absolute -bottom-40 right-1/4 h-[350px] w-[350px] rounded-full opacity-15 blur-[100px] sm:h-[500px] sm:w-[500px] sm:blur-[130px] dark:opacity-25"
          style={{ background: 'oklch(0.65 0.18 160)' }}
          animate={{ scale: [1, 1.3, 1], y: [0, -40, 0] }}
          transition={{ duration: 18, repeat: Infinity, ease: "easeInOut", delay: 4 }}
        />
        
        {/* Centre glow */}
        <div 
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[300px] w-[500px] rounded-full opacity-10 blur-[120px] dark:opacity-20"
          style={{ background: 'oklch(0.6 0.22 280)' }}
        />

        {/* Floating particles */}
        {particles.map((p) => (
          <FloatingParticle key={p.id} {...p} />
        ))}

        {/* Grid texture overlay */}
        <div className="grid-texture absolute inset-0" />
      </div>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex min-h-[calc(100dvh-4rem)] flex-col items-center justify-center py-12 sm:min-h-[calc(100vh-5rem)] sm:py-16">
          {/* Version badge */}
          <motion.div
            initial={{ opacity: 0, y: 20, filter: "blur(10px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="mb-8 sm:mb-10"
          >
            <div className="group relative inline-flex cursor-default items-center gap-2.5 overflow-hidden rounded-full border border-border/50 bg-card/30 px-4 py-2 text-xs backdrop-blur-sm sm:text-sm">
              <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/10 via-violet-500/10 to-emerald-500/10 opacity-0 group-hover:opacity-100 transition-opacity" />
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              <span className="text-muted-foreground font-semibold relative">
                Darpan v3.0 — The Reflexive Observer
              </span>
              <ChevronRight className="h-3 w-3 text-muted-foreground/50" />
            </div>
          </motion.div>

          {/* Main heading */}
          <motion.h1
            initial={{ opacity: 0, y: 30, filter: "blur(10px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.8, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="text-balance text-center text-[2.5rem] font-extrabold tracking-tight leading-[1.1] sm:text-6xl md:text-7xl lg:text-8xl"
          >
            Your Models,
            <br />
            <TypingText />
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="mt-6 max-w-xl px-4 text-pretty text-center text-base text-muted-foreground sm:mt-8 sm:max-w-2xl sm:px-0 sm:text-lg md:text-xl"
          >
            The <span className="text-foreground font-medium">crystal-clear mirror</span> for production ML. 
            Uncover data drift, LLM quality shifts, and infrastructure health 
            before your users notice.
          </motion.p>

          {/* Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="mt-8 flex w-full flex-col items-center gap-3 px-4 sm:mt-10 sm:w-auto sm:flex-row sm:px-0"
          >
            <Button 
              size="lg" 
              asChild
              className="group relative h-12 w-full overflow-hidden rounded-full px-7 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition-all hover:shadow-xl hover:shadow-indigo-500/30 sm:h-13 sm:w-auto sm:px-8"
            >
              <a href="/dashboard">
                <div className="absolute inset-0 bg-gradient-to-r from-indigo-500 via-violet-500 to-emerald-500 animate-gradient" />
                <span className="relative flex items-center gap-2">
                  <Play className="h-4 w-4 fill-current" />
                  Deploy Your Mirror
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </a>
            </Button>
            <Button
              size="lg"
              variant="outline"
              asChild
              className="group h-12 w-full rounded-full border-border/50 px-7 text-sm font-medium backdrop-blur-sm sm:h-13 sm:w-auto hover:bg-white/5"
            >
              <a href="#sdk">
                <Terminal className="mr-2 h-4 w-4 opacity-60" />
                View SDK
                <ChevronRight className="ml-1 h-4 w-4 opacity-40 transition-transform group-hover:translate-x-0.5" />
              </a>
            </Button>
          </motion.div>

          {/* Stats pills */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="mt-10 flex flex-wrap items-center justify-center gap-3 sm:mt-14 sm:gap-4"
          >
            {[
              { label: "Data Drift Detection", color: "from-indigo-500 to-violet-500" },
              { label: "LLM Quality Guard", color: "from-violet-500 to-purple-500" },
              { label: "Active Guardrails", color: "from-emerald-500 to-teal-500" },
            ].map((item) => (
              <div
                key={item.label}
                className="group flex items-center gap-2 rounded-full border border-border/30 bg-card/20 px-3 py-1.5 text-xs text-muted-foreground backdrop-blur-sm transition-all hover:border-border/50 hover:bg-card/40 sm:px-4 sm:py-2 sm:text-sm"
              >
                <div className={`h-1.5 w-1.5 rounded-full bg-gradient-to-r ${item.color} sm:h-2 sm:w-2`} />
                {item.label}
              </div>
            ))}
          </motion.div>

          {/* Animated Terminal */}
          <AnimatedTerminal />
        </div>
      </div>

      {/* Scroll indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
      >
        <span className="text-[10px] uppercase tracking-widest text-muted-foreground/40">Scroll</span>
        <motion.div
          animate={{ y: [0, 6, 0] }}
          transition={{ duration: 1.5, repeat: Infinity }}
          className="h-6 w-3.5 rounded-full border border-muted-foreground/20 flex items-start justify-center pt-1"
        >
          <div className="h-1.5 w-1 rounded-full bg-muted-foreground/40" />
        </motion.div>
      </motion.div>
    </section>
  );
}
