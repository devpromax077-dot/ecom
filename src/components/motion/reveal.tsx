"use client";

import { useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type RevealProps = {
  children: ReactNode;
  className?: string;
  /** Animate these descendants one after another instead of the wrapper itself. */
  selector?: string;
  delay?: number;
};

/**
 * Reveals its content once, as it scrolls into view. Content is visible without JavaScript: the
 * starting state is only applied here, and users who prefer reduced motion get no movement.
 */
export function Reveal({ children, className, selector, delay = 0 }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const root = ref.current;
      if (!root) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const targets = selector ? root.querySelectorAll<HTMLElement>(selector) : root;
        gsap.from(targets, {
          y: 24,
          opacity: 0,
          duration: 0.9,
          ease: "expo.out",
          delay,
          stagger: selector ? 0.08 : 0,
          scrollTrigger: { trigger: root, start: "top 85%", once: true },
        });
      });
    },
    { scope: ref },
  );

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
