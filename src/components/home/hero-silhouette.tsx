import { cn } from "@/lib/utils";

/**
 * Split bio / digital human silhouette used as the hero centerpiece.
 * Left half: warm coral anatomy with ribcage scan.
 * Right half: icy-blue holographic diagnostics.
 */
export function HeroSilhouette({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 420 560"
      className={cn(
        "h-auto w-[92%] max-h-[600px] drop-shadow-[0_24px_38px_rgba(15,23,42,0.18)] sm:w-[95%]",
        className
      )}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient
          id="vmCoralBody"
          x1="110"
          y1="40"
          x2="210"
          y2="520"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#ff6b57" />
          <stop offset="45%" stopColor="#e53935" />
          <stop offset="100%" stopColor="#991b1b" />
        </linearGradient>
        <linearGradient
          id="vmCoralHighlight"
          x1="130"
          y1="80"
          x2="205"
          y2="300"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#ffd5cc" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#ff5e4d" stopOpacity="0.1" />
        </linearGradient>
        <linearGradient
          id="vmHoloBody"
          x1="210"
          y1="30"
          x2="330"
          y2="520"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#93c5fd" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.55" />
        </linearGradient>
        <linearGradient
          id="vmHoloGlow"
          x1="210"
          y1="0"
          x2="310"
          y2="300"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#60a5fa" stopOpacity="0.1" />
        </linearGradient>
        <pattern id="vmScanLines" width="8" height="8" patternUnits="userSpaceOnUse">
          <line
            x1="0"
            y1="0"
            x2="8"
            y2="0"
            stroke="rgba(255,255,255,0.28)"
            strokeWidth="1.2"
          />
        </pattern>
        <clipPath id="vmLeftHalf">
          <rect x="0" y="0" width="210" height="560" />
        </clipPath>
        <clipPath id="vmRightHalf">
          <rect x="210" y="0" width="210" height="560" />
        </clipPath>
      </defs>

      {/* Left half: coral anatomy + ribcage scan */}
      <g clipPath="url(#vmLeftHalf)">
        <path
          d="M210 26 C172 26 150 56 150 96 C150 120 156 138 164 150 C168 158 168 172 152 184 C122 200 76 218 62 252 C44 294 34 368 28 450 L108 458 C114 398 118 340 124 318 L124 530 L210 530 Z"
          fill="url(#vmCoralBody)"
        />
        <path
          d="M210 38 C178 38 160 64 162 98 C164 126 180 144 210 148 Z"
          fill="url(#vmCoralHighlight)"
          opacity="0.45"
        />
        <path
          d="M150 186 C118 208 92 238 80 282"
          stroke="#ffc4bc"
          strokeWidth="3.5"
          strokeLinecap="round"
          opacity="0.65"
        />
        <path
          d="M158 196 C128 224 106 258 92 310"
          stroke="#ffb3a7"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.55"
        />
        <path
          d="M104 226 C78 268 62 328 54 410"
          stroke="#ffd8d2"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.45"
        />
        <g
          stroke="#ffe4e0"
          strokeWidth="5.5"
          strokeLinecap="round"
          opacity="0.88"
        >
          <path d="M206 226 C180 226 154 236 142 252" />
          <path d="M206 250 C176 250 146 262 134 282" />
          <path d="M206 276 C174 276 144 288 134 310" />
          <path d="M206 302 C176 302 150 314 140 334" />
          <path d="M206 328 C180 328 158 338 148 356" />
          <path d="M206 354 C186 354 168 362 160 376" />
        </g>
        <circle cx="192" cy="288" r="14" fill="#ffedd5" opacity="0.35" />
        <circle cx="192" cy="288" r="6" fill="#ffffff" opacity="0.9" />
        <path
          d="M206 196 C176 196 148 202 128 214"
          stroke="#ffe4e0"
          strokeWidth="6"
          strokeLinecap="round"
          opacity="0.92"
        />
      </g>

      {/* Right half: translucent icy-blue hologram */}
      <g clipPath="url(#vmRightHalf)">
        <path
          d="M210 26 C248 26 270 56 270 96 C270 120 264 138 256 150 C252 158 252 172 268 184 C298 200 344 218 358 252 C376 294 386 368 392 450 L312 458 C306 398 302 340 296 318 L296 530 L210 530 Z"
          fill="url(#vmHoloBody)"
        />
        <path
          d="M210 26 C248 26 270 56 270 96 C270 120 264 138 256 150 C252 158 252 172 268 184 C298 200 344 218 358 252 C376 294 386 368 392 450 L312 458 C306 398 302 340 296 318 L296 530 L210 530 Z"
          fill="url(#vmScanLines)"
          opacity="0.55"
        />
        <path
          d="M210 38 C242 38 260 64 258 98 C256 126 240 144 210 148 Z"
          fill="url(#vmHoloGlow)"
          opacity="0.6"
        />
        <path
          d="M214 210 C256 210 288 226 310 250"
          stroke="#ffffff"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.55"
        />
        <path
          d="M214 270 C264 270 302 288 320 318"
          stroke="#dbeafe"
          strokeWidth="1.5"
          strokeDasharray="5 5"
          opacity="0.7"
        />
        <path
          d="M214 334 C258 334 288 348 302 374"
          stroke="#ffffff"
          strokeWidth="1.5"
          opacity="0.45"
        />
        <circle cx="248" cy="216" r="4" fill="#ffffff" opacity="0.9" />
        <circle cx="272" cy="296" r="5" fill="#e0f2fe" opacity="0.9" />
        <circle cx="242" cy="96" r="3.5" fill="#ffffff" opacity="0.85" />
        <path
          d="M210 26 C248 26 270 56 270 96 C270 120 264 138 256 150 C252 158 252 172 268 184 C298 200 344 218 358 252"
          stroke="rgba(255,255,255,0.75)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </g>

      {/* Bio / digital split line */}
      <line
        x1="210"
        y1="24"
        x2="210"
        y2="515"
        stroke="rgba(255,255,255,0.9)"
        strokeWidth="2"
      />
    </svg>
  );
}
