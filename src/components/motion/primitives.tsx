"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  motion,
  useInView,
  useReducedMotion,
  type Variants,
} from "motion/react";
import { cn } from "@/lib/utils";

const OUT_QUART: [number, number, number, number] = [0.165, 0.84, 0.44, 1];
const DURATION = 1.0;

export const fadeUpVariant: Variants = {
  hidden: { opacity: 0, y: 100 },
  visible: (delay = 0.2) => ({
    opacity: 1,
    y: 0,
    transition: { duration: DURATION, ease: OUT_QUART, delay },
  }),
};

export const fadeLeftVariant: Variants = {
  hidden: { opacity: 0, x: -100 },
  visible: (delay = 0.2) => ({
    opacity: 1,
    x: 0,
    transition: { duration: DURATION, ease: OUT_QUART, delay },
  }),
};

export const fadeRightVariant: Variants = {
  hidden: { opacity: 0, x: 100 },
  visible: (delay = 0.2) => ({
    opacity: 1,
    x: 0,
    transition: { duration: DURATION, ease: OUT_QUART, delay },
  }),
};

export const growInVariant: Variants = {
  hidden: { opacity: 0, scale: 0 },
  visible: (delay = 0.2) => ({
    opacity: 1,
    scale: 1,
    transition: { duration: DURATION, ease: OUT_QUART, delay },
  }),
};

interface MotionRevealProps {
  children: React.ReactNode;
  variant?: "fadeUp" | "fadeLeft" | "fadeRight" | "growIn";
  delay?: number;
  className?: string;
}

export function MotionReveal({
  children,
  variant = "fadeUp",
  delay = 0.2,
  className,
}: MotionRevealProps) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  const variantsMap = {
    fadeUp: fadeUpVariant,
    fadeLeft: fadeLeftVariant,
    fadeRight: fadeRightVariant,
    growIn: growInVariant,
  };

  return (
    <motion.div
      variants={variantsMap[variant]}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0 }}
      custom={delay}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface AnimatedCounterProps {
  value: number;
  suffix?: string;
  decimals?: number;
}

export function AnimatedCounter({
  value,
  suffix = "",
  decimals = 0,
}: AnimatedCounterProps) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.2 });
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView || prefersReduced) return;

    const start = performance.now();
    const durationMs = 1000;
    let raf = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - t, 4);
      setDisplay(value * eased);
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, value, prefersReduced]);

  const currentVal = prefersReduced ? value : display;
  const formatted =
    decimals > 0
      ? currentVal.toFixed(decimals)
      : Math.round(currentVal).toLocaleString("en-BD");

  return (
    <span ref={ref}>
      {formatted}
      {suffix}
    </span>
  );
}

interface ImageRevealProps {
  children: React.ReactNode;
  className?: string;
}

export function ImageReveal({ children, className }: ImageRevealProps) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={cn("relative overflow-hidden", className)}>{children}</div>;
  }

  return (
    <div className={cn("relative overflow-hidden", className)}>
      <motion.div
        initial={{ scale: 1.18 }}
        whileInView={{ scale: 1 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 1.0, ease: [0.65, 0, 0.35, 1] }}
        className="h-full w-full"
      >
        {children}
      </motion.div>
      <motion.div
        aria-hidden="true"
        initial={{ scaleY: 1 }}
        whileInView={{ scaleY: 0 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 1.0, ease: [0.65, 0, 0.35, 1] }}
        style={{ originY: 0 }}
        className="pointer-events-none absolute inset-0 bg-primary-deep"
      />
    </div>
  );
}
