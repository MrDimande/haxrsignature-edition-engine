"use client";

import React from "react";

interface NatanielAtaliaAmbientProps {
  paused?: boolean;
}

const SILK_MOTES = [
  { left: "8%", top: "24%", size: 4, delay: "0s", duration: "13s", tone: "gold" },
  { left: "19%", top: "68%", size: 3, delay: "2.2s", duration: "16s", tone: "rose" },
  { left: "31%", top: "38%", size: 4, delay: "4.1s", duration: "14s", tone: "gold" },
  { left: "44%", top: "79%", size: 3, delay: "1.3s", duration: "15s", tone: "rose" },
  { left: "58%", top: "28%", size: 4, delay: "5.4s", duration: "17s", tone: "gold" },
  { left: "72%", top: "62%", size: 3, delay: "3.1s", duration: "14.5s", tone: "gold" },
  { left: "84%", top: "34%", size: 4, delay: "0.9s", duration: "16.5s", tone: "rose" },
  { left: "92%", top: "74%", size: 3, delay: "4.7s", duration: "13.5s", tone: "gold" },
] as const;

export function NatanielAtaliaAmbient({
  paused = false,
}: NatanielAtaliaAmbientProps) {
  return (
    <>
      {!paused && (
        <div
          className="na-ambient-motes pointer-events-none fixed inset-0 z-10 overflow-hidden"
          aria-hidden="true"
        >
          {SILK_MOTES.map((mote, index) => (
            <span
              key={index}
              className={`na-ambient-mote na-ambient-mote--${mote.tone}`}
              style={{
                left: mote.left,
                top: mote.top,
                width: `${mote.size}px`,
                height: `${mote.size}px`,
                animationDelay: mote.delay,
                animationDuration: mote.duration,
              }}
            />
          ))}
        </div>
      )}
      <div
        id="confettiContainer"
        className="confetti-container pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      />
      <div
        id="floatingHearts"
        className="floating-hearts-container pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      />
      <div
        id="sparkleContainer"
        className="sparkle-container pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      />
    </>
  );
}

export function triggerCelebrationConfetti() {
  if (typeof document === "undefined" || typeof window === "undefined") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    return;
  }

  const colors = [
    "#142C43",
    "#D5A3AE",
    "#B89B70",
    "#DCC6A1",
    "#E7BCC5",
    "#F7F2EA",
  ];
  const confettiCount = 36;

  for (let i = 0; i < confettiCount; i++) {
    setTimeout(() => {
      const confetti = document.createElement("div");
      confetti.style.cssText = `
        position: fixed;
        top: -12px;
        left: ${Math.random() * 100}%;
        width: ${Math.random() * 5 + 5}px;
        height: ${Math.random() * 5 + 5}px;
        background: ${colors[Math.floor(Math.random() * colors.length)]};
        border-radius: ${Math.random() > 0.5 ? "50%" : "2px"};
        pointer-events: none;
        z-index: 10000;
        animation: na_confettiFall ${Math.random() * 1.4 + 2.4}s linear forwards;
      `;
      document.body.appendChild(confetti);
      setTimeout(() => confetti.remove(), 3900);
    }, i * 28);
  }
}
