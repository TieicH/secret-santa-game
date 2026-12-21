import type { CSSProperties } from "react";

const BULBS = ["#b3243a", "#f0b93a", "#1d5a3f"];
const FLAKES = Array.from({ length: 18 }, (_, i) => ({
  "--drift": `${((i * 29) % 40) - 20}px`,
  left: `${(i * 61.8) % 100}%`,
  width: 3 + (i % 3) * 2,
  height: 3 + (i % 3) * 2,
  animationDuration: `${7 + ((i * 5) % 6)}s`,
  animationDelay: `${-((i * 17) % 13)}s`,
}));

export function Lights() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 flex justify-center overflow-hidden">
      {Array.from({ length: 33 }, (_, i) => (
        <svg key={i} viewBox="0 0 80 34" className="h-[34px] w-20 shrink-0">
          <path d="M0 2Q40 26 80 2" className="fill-none stroke-ink" strokeWidth="1.5" />
          {[14, 40, 66].map((x, bulb) => (
            <g key={x} transform={`translate(${x} ${bulb === 1 ? 14 : 9})`}>
              <rect x="-2.5" width="5" height="4" className="fill-ink" />
              <ellipse
                cy="10"
                rx="4.5"
                ry="6.5"
                fill={BULBS[bulb]}
                className="twinkle"
                style={{ animationDelay: `${-((i * 3 + bulb) % 4) * 0.6}s` }}
              />
            </g>
          ))}
        </svg>
      ))}
    </div>
  );
}

/** The parent must be `relative isolate`: the snow falls between its background and its content. */
export function Snow() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden [container-type:size]">
      {FLAKES.map((style, index) => (
        <span key={index} className="flake" style={style as CSSProperties} />
      ))}
    </div>
  );
}
