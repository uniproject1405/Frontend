export default function RecoveryVisual() {
  return (
    <div className="auth-hero recovery-hero" aria-hidden="true">
      <svg className="recovery-art" viewBox="0 0 560 360" role="presentation" xmlns="http://www.w3.org/2000/svg">
        <circle className="recovery-ring" cx="280" cy="184" r="133" fill="none" stroke="#d5dfed" strokeWidth="1.5" />
        <ellipse cx="280" cy="184" rx="196" ry="112" fill="none" stroke="#e2e8f1" strokeWidth="1" strokeDasharray="3 7" transform="rotate(-10 280 184)" />

        <g className="recovery-float recovery-float--card">
          <g transform="rotate(-7 280 183)">
            <rect x="173" y="78" width="218" height="208" rx="18" fill="#0b1b3d" opacity=".08" />
            <rect x="168" y="70" width="218" height="208" rx="18" fill="#fff" stroke="#e5eaf1" strokeWidth="1.2" />
            <rect x="181" y="83" width="192" height="182" rx="12" fill="#0b1b3d" />
            <path d="M218 151 Q218 146 224 145 L328 145 Q334 145 334 151 L334 207 Q334 213 328 213 L224 213 Q218 213 218 207 Z" fill="#e8c99e" />
            <path d="M219 151 L276 184 Q281 187 286 184 L333 151" fill="none" stroke="#0b1b3d" strokeWidth="2.6" strokeLinejoin="round" />
            <path d="M219 209 L261 174 M333 209 L296 174" fill="none" stroke="#0b1b3d" strokeWidth="2.2" strokeLinecap="round" />
          </g>
        </g>

        <g className="recovery-float recovery-float--key">
          <g transform="rotate(7 430 116)">
            <rect x="398" y="83" width="62" height="62" rx="12" fill="#0b1b3d" opacity=".09" />
            <rect x="396" y="79" width="62" height="62" rx="12" fill="#fff" stroke="#e4e9f0" />
            <circle cx="422" cy="105" r="9" fill="none" stroke="#0b1b3d" strokeWidth="3.5" />
            <path d="M429 112 L444 127 M438 121 L434 125 M443 126 L439 130" fill="none" stroke="#0b1b3d" strokeWidth="3.5" strokeLinecap="round" />
          </g>
        </g>

        <g className="recovery-float recovery-float--check">
          <g transform="rotate(-8 137 258)">
            <rect x="107" y="228" width="60" height="60" rx="12" fill="#0b1b3d" opacity=".1" />
            <rect x="105" y="224" width="60" height="60" rx="12" fill="#fff" stroke="#e4e9f0" />
            <path d="M122 254 L134 265 L151 243" fill="none" stroke="#4d6d91" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </g>

        <g className="recovery-float recovery-float--lock">
          <g transform="rotate(-8 365 249)">
            <circle cx="365" cy="249" r="30" fill="#fff" stroke="#e5eaf1" strokeWidth="2" />
            <circle cx="365" cy="249" r="25" fill="#e8c99e" />
            <path d="M356 246 V240 A9 9 0 0 1 374 240 V246" fill="none" stroke="#0b1b3d" strokeWidth="3.5" strokeLinecap="round" />
            <rect x="353" y="244" width="24" height="20" rx="5" fill="#0b1b3d" />
            <circle cx="365" cy="253" r="2.5" fill="#fff" />
            <path d="M365 255 V259" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
          </g>
        </g>
      </svg>
      <span className="recovery-dot recovery-dot--sand" />
      <span className="recovery-dot recovery-dot--blue" />
    </div>
  );
}
