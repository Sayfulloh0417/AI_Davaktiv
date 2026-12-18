// Robot yordamchi: eski FaceGuard panelidagi qo'l silkitadigan robot (sof SVG + CSS).
// O'ng pastki burchakda turadi, bosilsa AI yordamchi oynasi ochiladi.
import React from 'react';

const T = {
  light: '#46b4f5',
  mid: '#1f8ee0',
  dark: '#0e5fa6',
  eye: '#5ce1ff',
};

export function Robot({ thinking = false }: { thinking?: boolean }) {
  const edge = "#b3c2cc";
  return (
    <svg
      className={"da-robot" + (thinking ? " da-thinking" : "")}
      viewBox="0 0 160 252"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="daW" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#dbe5ea" />
        </linearGradient>
        <radialGradient id="daH" cx=".4" cy=".3" r=".8">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".55" stopColor="#f0f5f7" />
          <stop offset="1" stopColor="#d3dee4" />
        </radialGradient>
        <linearGradient id="daG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={T.light} />
          <stop offset="1" stopColor={T.mid} />
        </linearGradient>
        <linearGradient id="daV" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#141c20" />
          <stop offset="1" stopColor="#040607" />
        </linearGradient>
        <filter id="daGlow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
        <clipPath id="daHeadClip">
          <ellipse cx="80" cy="52" rx="49" ry="46" />
        </clipPath>
      </defs>

      <ellipse cx="80" cy="245" rx="36" ry="4" fill="rgba(0,0,0,.28)" />

      <g className="da-bob">
        <g fill="url(#daG)">
          <rect x="53" y="162" width="14" height="26" rx="6" />
          <rect x="93" y="162" width="14" height="26" rx="6" />
        </g>
        <g fill="#5b6764">
          <rect x="51" y="183" width="18" height="11" rx="5" />
          <rect x="91" y="183" width="18" height="11" rx="5" />
        </g>
        <g fill="url(#daW)" stroke={edge} strokeWidth=".9">
          <rect x="46" y="191" width="28" height="36" rx="13" />
          <rect x="86" y="191" width="28" height="36" rx="13" />
          <rect x="43" y="221" width="34" height="19" rx="9.5" />
          <rect x="83" y="221" width="34" height="19" rx="9.5" />
        </g>
        <rect x="46" y="236" width="28" height="3.6" rx="1.8" fill="url(#daG)" />
        <rect x="86" y="236" width="28" height="3.6" rx="1.8" fill="url(#daG)" />

        <path
          d="M52 98 Q80 94 108 98 Q114 100 113 108 L107 150 Q105 168 88 169 H72 Q55 168 53 150 L47 108 Q46 100 52 98Z"
          fill="url(#daW)"
          stroke={edge}
          strokeWidth=".9"
        />
        <path d="M54 147 Q80 161 106 147 Q106 165 88 169 H72 Q54 165 54 147Z" fill="url(#daG)" />
        <path
          d="M59 98 H101 Q103 98 103 101 L101 122 Q98 138 80 143 Q62 138 59 122 L57 101 Q57 98 59 98Z"
          fill="url(#daG)"
        />
        <circle cx="80" cy="108" r="2.4" fill="#fff" />
        <path
          d="M74 114 L80 121 L86 114"
          fill="none"
          stroke="#fff"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <g transform="rotate(2 118 136)">
          <rect x="108" y="112" width="21" height="48" rx="4" fill={T.mid} />
          <rect x="108" y="112" width="4.5" height="48" rx="2" fill={T.dark} />
          <rect x="125.5" y="116" width="1.6" height="40" rx=".8" fill="#fff" opacity=".55" />
        </g>
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M112 108 L146 132 L131 158" stroke={edge} strokeWidth="13.4" />
          <path d="M112 108 L146 132 L131 158" stroke="#fff" strokeWidth="12" />
        </g>
        <path d="M140.8 141.1 L137 147.6" fill="none" stroke={T.mid} strokeWidth="12.6" />
        <ellipse cx="130" cy="161" rx="6.5" ry="6" fill="url(#daW)" stroke={edge} strokeWidth=".9" />
        <path
          d="M125.5 158 L133 162 M126 162 L132.5 165.5"
          fill="none"
          stroke={edge}
          strokeWidth=".8"
          strokeLinecap="round"
        />

        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M48 108 L20 128" stroke={edge} strokeWidth="13.4" />
          <path d="M48 108 L20 128" stroke="#fff" strokeWidth="12" />
        </g>
        <g className="da-wave">
          <g fill="none" strokeLinecap="round">
            <path d="M20 128 L23 106" stroke={edge} strokeWidth="12.4" />
            <path d="M20 128 L23 106" stroke="#fff" strokeWidth="11" />
          </g>
          <path d="M21.4 118.1 L22.1 112.6" fill="none" stroke={T.mid} strokeWidth="11.8" />
          <circle cx="20" cy="128" r="3.6" fill="#5b6764" />
          <g fill="none" strokeLinecap="round">
            <path d="M19 94 L17 86 M24 92 L24 83 M29 94 L31 87" stroke={edge} strokeWidth="5.4" />
            <path d="M19 94 L17 86 M24 92 L24 83 M29 94 L31 87" stroke="#fff" strokeWidth="3.8" />
          </g>
          <ellipse cx="24" cy="99" rx="6.5" ry="7.5" fill="url(#daW)" stroke={edge} strokeWidth=".9" />
        </g>

        <circle cx="47" cy="107" r="7" fill="#5b6764" />
        <circle cx="47" cy="107" r="3.4" fill="#aab6b2" />
        <circle cx="113" cy="107" r="7" fill="#5b6764" />
        <circle cx="113" cy="107" r="3.4" fill="#aab6b2" />

        <g className="da-head">
          <ellipse cx="80" cy="52" rx="49" ry="46" fill="url(#daH)" stroke={edge} strokeWidth=".9" />
          <g clipPath="url(#daHeadClip)">
            <path d="M56 0 H104 V22 Q80 36 56 22 Z" fill="url(#daG)" />
          </g>
          <rect x="26" y="39" width="9" height="28" rx="4.5" fill="url(#daG)" />
          <rect x="125" y="39" width="9" height="28" rx="4.5" fill="url(#daG)" />
          <rect x="43" y="41" width="74" height="47" rx="22" fill="url(#daV)" stroke={T.dark} strokeWidth="1.6" />
          <path d="M52 52 Q57 46 68 45" fill="none" stroke="#fff" strokeOpacity=".16" strokeWidth="2.4" strokeLinecap="round" />
          <g className="da-face">
            <g className="da-eyes">
              <g filter="url(#daGlow)" opacity=".85">
                <ellipse cx="63" cy="65" rx="7.8" ry="11" fill={T.eye} />
                <ellipse cx="97" cy="65" rx="7.8" ry="11" fill={T.eye} />
              </g>
              <ellipse cx="63" cy="65" rx="6.2" ry="9" fill={T.eye} />
              <ellipse cx="97" cy="65" rx="6.2" ry="9" fill={T.eye} />
            </g>
            <path d="M57 52 Q62 48 68 51 M92 51 Q98 48 103 52" fill="none" stroke={T.eye} strokeWidth="1.6" strokeLinecap="round" />
            <path d="M74 79 Q80 84 86 79" fill="none" stroke={T.eye} strokeWidth="2" strokeLinecap="round" />
          </g>
        </g>
      </g>
    </svg>
  );
}

export const RobotLauncher: React.FC<{ onOpen: () => void; hidden?: boolean }> = ({ onOpen, hidden }) => {
  if (hidden) return null;
  return (
    <button type="button" className="da-fab" onClick={onOpen} aria-label="AI yordamchini ochish" title="AI yordamchi">
      <Robot />
    </button>
  );
};
