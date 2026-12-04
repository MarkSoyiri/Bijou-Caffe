import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

/**
 * Hand-built SVG food pieces used for the floating hero composition.
 * They are vector, lightweight and animate independently of the photography.
 */
export function CoffeeBean({ className = "", ...props }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" {...props}>
      <defs>
        <radialGradient id="bean-body" cx="34%" cy="26%" r="78%">
          <stop offset="0%" stopColor="#9A6844" />
          <stop offset="52%" stopColor="#5D3A24" />
          <stop offset="100%" stopColor="#2A180E" />
        </radialGradient>
        <linearGradient id="bean-sheen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.38" />
          <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g transform="rotate(-26 32 32)">
        <ellipse cx="32" cy="32" rx="18" ry="27" fill="url(#bean-body)" />
        <ellipse cx="26" cy="22" rx="7" ry="12" fill="url(#bean-sheen)" />
        <path d="M32 7c-7 12-7 38 0 50" fill="none" stroke="#211209" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M32 12c-3 8-3 32 0 40" fill="none" stroke="#B9865D" strokeWidth="1.2" opacity="0.55" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export function Croissant({ className = "", ...props }: IconProps) {
  return (
    <svg viewBox="0 0 140 104" className={className} aria-hidden="true" {...props}>
      <defs>
        <linearGradient id="croissant-body" x1="0" y1="0" x2="0.2" y2="1">
          <stop offset="0%" stopColor="#F8D79B" />
          <stop offset="38%" stopColor="#E9B463" />
          <stop offset="76%" stopColor="#C98333" />
          <stop offset="100%" stopColor="#A65D1E" />
        </linearGradient>
        <linearGradient id="croissant-gloss" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFF4D8" stopOpacity="0.8" />
          <stop offset="60%" stopColor="#FFF4D8" stopOpacity="0" />
        </linearGradient>
      </defs>
      <ellipse cx="70" cy="88" rx="42" ry="7" fill="#5A3516" opacity="0.18" />
      <path
        d="M12 61c7-27 31-46 58-44 26 2 48 21 56 44-14 15-34 23-57 23-23 0-43-8-57-23Z"
        fill="url(#croissant-body)"
      />
      <path
        d="M22 57c12-17 30-27 48-26 18 1 35 11 45 26"
        fill="none"
        stroke="#9E5B1D"
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.42"
      />
      <path d="M45 23c-4 11-3 22 3 32M70 18c-2 12-1 23 2 33M95 24c3 11 2 21-3 31" fill="none" stroke="#A65D1E" strokeWidth="2.4" strokeLinecap="round" opacity="0.5" />
      <path d="M30 37c16-10 39-13 58-7" fill="none" stroke="url(#croissant-gloss)" strokeWidth="6" strokeLinecap="round" opacity="0.7" />
      <path d="M18 63c14 9 34 13 52 13 18 0 38-4 52-13" fill="none" stroke="#8A4A15" strokeWidth="2" opacity="0.35" />
    </svg>
  );
}

export function Macaron({ className = "", ...props }: IconProps) {
  return (
    <svg viewBox="0 0 100 84" className={className} aria-hidden="true" {...props}>
      <defs>
        <linearGradient id="macaron-shell" x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0%" stopColor="#E7F5CB" />
          <stop offset="52%" stopColor="#C4E596" />
          <stop offset="100%" stopColor="#9BC968" />
        </linearGradient>
        <linearGradient id="macaron-filling" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFF6E4" />
          <stop offset="100%" stopColor="#E8D2AE" />
        </linearGradient>
      </defs>
      <ellipse cx="50" cy="72" rx="30" ry="6" fill="#4A382B" opacity="0.14" />
      <ellipse cx="50" cy="52" rx="31" ry="12" fill="url(#macaron-filling)" />
      <path d="M17 36c0-12 15-21 33-21s33 9 33 21c0 5-4 9-10 11-6 2-14 3-23 3s-17-1-23-3c-6-2-10-6-10-11Z" fill="url(#macaron-shell)" />
      <path d="M18 50c0 11 14 19 32 19s32-8 32-19c0-3-2-6-5-8-6 4-16 6-27 6s-21-2-27-6c-3 2-5 5-5 8Z" fill="url(#macaron-shell)" />
      <path d="M27 27c7-5 16-7 24-7" fill="none" stroke="#F4FBE7" strokeWidth="4" strokeLinecap="round" opacity="0.75" />
      <path d="M20 48c8 3 18 4 30 4s22-1 30-4" fill="none" stroke="#7FAF4E" strokeWidth="2" opacity="0.35" />
    </svg>
  );
}

export function CinnamonStick({ className = "", ...props }: IconProps) {
  return (
    <svg viewBox="0 0 80 130" className={className} aria-hidden="true" {...props}>
      <defs>
        <linearGradient id="cinnamon-body" x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0%" stopColor="#5B2E13" />
          <stop offset="42%" stopColor="#A45C2B" />
          <stop offset="72%" stopColor="#C9854D" />
          <stop offset="100%" stopColor="#6E3617" />
        </linearGradient>
      </defs>
      <g transform="rotate(18 40 65)">
        <rect x="20" y="14" width="40" height="100" rx="19" fill="url(#cinnamon-body)" />
        <path d="M22 34c12 5 24 5 36 0M22 54c12 5 24 5 36 0M22 74c12 5 24 5 36 0M22 94c12 5 24 5 36 0" fill="none" stroke="#3E1B0A" strokeWidth="2.4" opacity="0.42" />
        <ellipse cx="40" cy="16" rx="19" ry="6" fill="#D79A64" />
        <ellipse cx="40" cy="16" rx="10" ry="3.2" fill="#7A3F1D" opacity="0.7" />
      </g>
    </svg>
  );
}

export function MintLeaf({ className = "", ...props }: IconProps) {
  return (
    <svg viewBox="0 0 80 100" className={className} aria-hidden="true" {...props}>
      <defs>
        <linearGradient id="leaf-body" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#A9DB7D" />
          <stop offset="55%" stopColor="#6FAE4B" />
          <stop offset="100%" stopColor="#3E7430" />
        </linearGradient>
      </defs>
      <path d="M40 96C18 74 12 48 24 26 30 15 41 6 56 4c4 18 3 36-5 50-8 14-19 24-29 30 9-13 16-26 18-40" fill="url(#leaf-body)" />
      <path d="M40 92C28 70 26 44 38 22M38 62c8-6 15-14 19-24M34 48c-7-4-13-10-16-17" fill="none" stroke="#DDF3C4" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
    </svg>
  );
}

export function Steam({ className = "", ...props }: IconProps) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true" {...props}>
      <g fill="none" stroke="currentColor" strokeLinecap="round">
        <path d="M38 96c-12-14 8-20-2-34-8-11 6-18 2-28" strokeWidth="3" className="animate-steam" style={{ animationDelay: "0s" }} />
        <path d="M62 100c-10-13 8-19-1-32-7-10 5-17 2-27" strokeWidth="3.4" className="animate-steam" style={{ animationDelay: "1.1s" }} />
        <path d="M86 94c-11-13 7-19-2-31-7-10 5-16 1-25" strokeWidth="2.6" className="animate-steam" style={{ animationDelay: "2.1s" }} />
      </g>
    </svg>
  );
}

export function TextRing({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <defs>
        <path id="bijou-ring-path" d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0" />
      </defs>
      <text fill="currentColor" fontSize="8.6" letterSpacing="3.2" fontFamily="var(--font-body), sans-serif" fontWeight="600">
        <textPath href="#bijou-ring-path">FRESHLY BREWED · MADE WITH CARE · BIJOU CAFFÈ · </textPath>
      </text>
    </svg>
  );
}
