// The graph's legend is a resistor (design v3 §5.10): its five bands are the five levels, black 0 to yellow 4+, with
// the digits printed under them. The SVG is decorative (aria-hidden); the hidden sentence states the code once, and every
// cell's label, the tooltip and the list view carry the number itself. The graph island outlines the band that matches
// the day under the pointer or focus (.on). Fills go through `style`, never a fill="var()" attribute; path numbers are
// comma-separated, because the guard reads long runs of spaced digits as phone numbers.
const BANDS = [
  { x: 26, y: 1.5, h: 15, digit: "0", at: 29.5 },
  { x: 44, y: 3, h: 12, digit: "1", at: 47.5 },
  { x: 60, y: 3, h: 12, digit: "2", at: 63.5 },
  { x: 76, y: 3, h: 12, digit: "3", at: 79.5 },
  { x: 99, y: 1.5, h: 15, digit: "4+", at: 102.5 },
];

export function ResistorLegend() {
  return (
    <span className="cg-scale">
      <svg
        className="resistor"
        viewBox="0 0 132 34"
        width="132"
        height="34"
        aria-hidden="true"
        focusable="false"
      >
        <path
          d="M0,9H14M118,9H132"
          style={{ stroke: "var(--color-steel)" }}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M14,9c0,-6,4,-8,9,-8h7c3,0,4,2,8,2h44c4,0,5,-2,8,-2h7c5,0,9,2,9,8s-4,8,-9,8h-7c-3,0,-4,-2,-8,-2H38c-4,0,-5,2,-8,2h-7c-5,0,-9,-2,-9,-8Z"
          fill="#D9C4A0"
        />
        <g stroke="#141416" strokeOpacity=".45" strokeWidth=".75">
          {BANDS.map((b, n) => (
            <rect
              key={b.digit}
              className="band"
              data-js-band={n}
              x={b.x}
              y={b.y}
              width="7"
              height={b.h}
              style={{ fill: `var(--color-r${n})` }}
            />
          ))}
        </g>
        <g className="digits" textAnchor="middle">
          {BANDS.map((b) => (
            <text key={b.digit} x={b.at} y="31">
              {b.digit}
            </text>
          ))}
        </g>
      </svg>
      <span>things running at once</span>
      <span className="vh">
        Colours follow the resistor colour code: black 0, brown 1, red 2, orange 3, yellow 4 or more.
      </span>
    </span>
  );
}
