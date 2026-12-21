"use client";

import { useRouter } from "next/navigation";
import { useState, type CSSProperties } from "react";
import type { SpinResult } from "@/lib/action-state";

const SPIN_MS = 6500;
const CELEBRATION_MS = 3000;
const SLICES = [
  { fill: "#b3243a", text: "#ffffff" },
  { fill: "#f3f6f1", text: "#17291f" },
  { fill: "#f0b93a", text: "#17291f" },
];
const CONFETTI = Array.from({ length: 36 }, (_, i) => ({
  "--angle": `${i * 137.5}deg`,
  "--distance": `${90 + ((i * 53) % 110)}px`,
  background: SLICES[i % SLICES.length].fill,
}));

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const point = (degrees: number) => {
  const radians = ((degrees - 90) * Math.PI) / 180;
  return `${(100 * Math.cos(radians)).toFixed(3)} ${(100 * Math.sin(radians)).toFixed(3)}`;
};

const sliceColor = (index: number, total: number) =>
  SLICES[index === total - 1 && index % SLICES.length === 0 ? 1 : index % SLICES.length];

type Props = { names: string[]; spin: () => Promise<SpinResult> };

export function Wheel({ names, spin }: Props) {
  const router = useRouter();
  const [phase, setPhase] = useState<"idle" | "spinning" | "done">("idle");
  const [rotation, setRotation] = useState(0);
  const [result, setResult] = useState<SpinResult>({});
  const slice = 360 / names.length;

  async function start() {
    setPhase("spinning");
    const outcome = await spin();
    setResult(outcome);
    if (!outcome.name) {
      setPhase("idle");
      return;
    }
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const offset = 0.5 + (Math.random() - 0.5) * 0.7;
      setRotation(360 * 8 - (names.indexOf(outcome.name) + offset) * slice);
      await wait(SPIN_MS + 300);
    }
    setPhase("done");
    await wait(CELEBRATION_MS);
    router.refresh();
  }

  return (
    <div className="flex w-full flex-col items-center gap-5">
      <div className="relative w-full max-w-80">
        <div className="absolute -top-2 left-1/2 z-10 h-7 w-6 -translate-x-1/2 bg-white [clip-path:polygon(0_0,100%_0,50%_100%)]" />
        <svg
          viewBox="-104 -104 208 208"
          role="img"
          aria-label={`Ruleta con ${names.join(", ")}`}
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: `transform ${SPIN_MS}ms cubic-bezier(0.12, 0.7, 0.08, 1)`,
          }}
        >
          <circle r="103" fill="#17291f" />
          {names.map((name, index) => {
            const color = sliceColor(index, names.length);
            const from = index * slice;
            return (
              <g key={name}>
                <path
                  d={`M0 0 L${point(from)} A100 100 0 ${slice > 180 ? 1 : 0} 1 ${point(from + slice)} Z`}
                  fill={color.fill}
                />
                <text
                  transform={`rotate(${from + slice / 2 - 90})`}
                  x="92"
                  textAnchor="end"
                  dominantBaseline="central"
                  fontSize={names.length > 14 ? 8 : 12}
                  fontWeight="600"
                  fill={color.text}
                >
                  {name.length > 11 ? `${name.slice(0, 10)}…` : name}
                </text>
              </g>
            );
          })}
          <circle r="13" fill="#17291f" />
        </svg>
        {phase === "done" && (
          <div aria-hidden className="pointer-events-none absolute inset-0 z-20">
            {CONFETTI.map((style, index) => (
              <span key={index} className="confetti" style={style as CSSProperties} />
            ))}
          </div>
        )}
      </div>

      <div aria-live="polite" className="flex min-h-20 flex-col items-center justify-center text-center">
        {phase === "done" ? (
          <>
            <p>Te tocó</p>
            <p className="pop font-display text-4xl break-words">{result.name}</p>
          </>
        ) : phase === "spinning" ? (
          <p className="text-lg">¿Quién será?</p>
        ) : (
          <button type="button" className="btn bg-white text-lg text-pine hover:text-white" onClick={start}>
            Girar la ruleta
          </button>
        )}
        {result.error && <p role="alert" className="mt-2 text-sm font-medium">{result.error}</p>}
      </div>
    </div>
  );
}
