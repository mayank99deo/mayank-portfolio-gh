// The ink wobble (design v3 mock, #ink): a small displacement that makes line art look hand-inked. Used by the badge
// stickers and the reel doodles, never on anything over 128 px. Rendered once per page, outside the sidebar's "More
// about me" fold: a filter defined inside a closed <details> may not resolve, and on phones the fold starts closed
// while the reel doodles are on screen.
export function InkFilter() {
  return (
    <svg
      width="0"
      height="0"
      className="defs"
      aria-hidden="true"
      focusable="false"
    >
      <filter id="ink" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence
          type="fractalNoise"
          baseFrequency=".045"
          numOctaves="2"
          seed="11"
          result="n"
        />
        <feDisplacementMap
          in="SourceGraphic"
          in2="n"
          scale="1.8"
          xChannelSelector="R"
          yChannelSelector="G"
        />
      </filter>
    </svg>
  );
}
