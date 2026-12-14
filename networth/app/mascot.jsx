"use client";
import { useMemo } from "react";

export function Mascot({ mood = "happy", className = "w-24" }) {
  const happy = mood === "happy";
  return (
    <div className={`float ${className}`} aria-hidden="true">
      <svg viewBox="0 0 100 100" className="w-full h-auto overflow-visible">
        <path d="M22 34 L18 8 L42 24 Z" fill="#FFB3CF" stroke="#3B2A4A" strokeWidth="3" strokeLinejoin="round" />
        <path d="M78 34 L82 8 L58 24 Z" fill="#FFB3CF" stroke="#3B2A4A" strokeWidth="3" strokeLinejoin="round" />
        <ellipse cx="50" cy="60" rx="40" ry="34" fill="#FFB3CF" stroke="#3B2A4A" strokeWidth="3" />
        <ellipse cx="36" cy="56" rx="4.5" ry="6" fill="#3B2A4A" className="blink" />
        <ellipse cx="64" cy="56" rx="4.5" ry="6" fill="#3B2A4A" className="blink" />
        <circle cx="26" cy="68" r="6" fill="#FF7BAC" opacity=".7" />
        <circle cx="74" cy="68" r="6" fill="#FF7BAC" opacity=".7" />
        {happy
          ? <path d="M41 68 Q50 80 59 68 Z" fill="#fff" stroke="#3B2A4A" strokeWidth="3" strokeLinejoin="round" />
          : <path d="M43 72 Q50 76 57 72" fill="none" stroke="#3B2A4A" strokeWidth="3" strokeLinecap="round" />}
        {happy && <text x="86" y="22" fontSize="16">✨</text>}
      </svg>
    </div>
  );
}

export function Confetti() {
  const bits = useMemo(() => Array.from({ length: 18 }, (_, i) => ({
    e: ["🎉", "⭐", "💖", "✨", "🌸"][i % 5], left: Math.round(Math.random() * 95), delay: (Math.random() * 1.2).toFixed(2),
  })), []);
  return bits.map((b, i) => <span key={i} className="fall text-2xl" style={{ left: `${b.left}%`, animationDelay: `${b.delay}s` }} aria-hidden>{b.e}</span>);
}
