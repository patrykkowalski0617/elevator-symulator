import React from "react";

// small line icons, one family, drawn with the colour of the text around them
const Svg: React.FC<{ size?: number; fill?: boolean; children: React.ReactNode }> = ({ size = 16, fill, children }) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill={fill ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        style={{ flex: "none", display: "inline-block", verticalAlign: "-0.18em" }}
    >
        {children}
    </svg>
);

type P = { size?: number };

/** a green banknote, standing upright (it takes little width): for the gold shop button, where the yellow money bag would vanish */
export const CoinMark: React.FC<P> = ({ size = 16 }) => (
    <svg width={size * 0.7} height={size} viewBox="0 0 16 23" aria-hidden="true" style={{ flex: "none", display: "inline-block" }}>
        <rect x="1" y="1" width="14" height="21" rx="2.2" fill="#2e8b57" stroke="#14532d" strokeWidth="1.4" />
        <rect x="3.2" y="3.4" width="9.6" height="16.2" rx="1.4" fill="none" stroke="#a8e6bf" strokeWidth="0.9" opacity="0.7" />
        <circle cx="8" cy="11.5" r="3.4" fill="#a8e6bf" stroke="#14532d" strokeWidth="0.9" />
        <circle cx="8" cy="5.6" r="0.9" fill="#a8e6bf" />
        <circle cx="8" cy="17.4" r="0.9" fill="#a8e6bf" />
    </svg>
);

// the money bag stays an emoji: the players liked it
export const CoinIcon: React.FC<P> = ({ size = 16 }) => (
    <span aria-hidden="true" style={{ fontSize: size, lineHeight: 1, display: "inline-block", flex: "none" }}>
        💰
    </span>
);
export const PauseIcon: React.FC<P> = ({ size }) => (
    <Svg size={size} fill>
        <rect x="6" y="5" width="4" height="14" rx="1" />
        <rect x="14" y="5" width="4" height="14" rx="1" />
    </Svg>
);
export const PlayIcon: React.FC<P> = ({ size }) => (
    <Svg size={size} fill>
        <path d="M8 5.5v13l11-6.5z" />
    </Svg>
);
export const BookIcon: React.FC<P> = ({ size }) => (
    <Svg size={size}>
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z" />
        <path d="M4 5.5v16M9 8h7" />
    </Svg>
);
export const CartIcon: React.FC<P> = ({ size }) => (
    <Svg size={size}>
        <path d="M3 4h2.5l2 11h10.5l2-8H7" />
        <circle cx="9" cy="19.5" r="1.3" />
        <circle cx="17" cy="19.5" r="1.3" />
    </Svg>
);
export const LockIcon: React.FC<P> = ({ size }) => (
    <Svg size={size}>
        <rect x="5" y="11" width="14" height="9" rx="2" />
        <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </Svg>
);
export const CloseIcon: React.FC<P> = ({ size }) => (
    <Svg size={size}>
        <path d="M6 6l12 12M18 6L6 18" />
    </Svg>
);
export const SendIcon: React.FC<P> = ({ size }) => (
    <Svg size={size}>
        <path d="M12 20V5M6 11l6-6 6 6" />
    </Svg>
);
export const BoltIcon: React.FC<P> = ({ size }) => (
    <Svg size={size} fill>
        <path d="M13 2L4 14h6l-1 8 9-12h-6z" />
    </Svg>
);
export const StarIcon: React.FC<P> = ({ size }) => (
    <Svg size={size} fill>
        <path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8 6.6 19.7l1.1-6.1L3.2 9.4l6.1-.8z" />
    </Svg>
);

// the time of day: a sun with rays, a pale moon with a star (drawn, the moon emoji looks like a banana on some systems)
export const SunIcon: React.FC<P> = ({ size = 16 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none", display: "inline-block", verticalAlign: "-0.2em" }}>
        <circle cx="12" cy="12" r="4.6" fill="#ffc94d" stroke="#ff9d2e" strokeWidth="1.4" />
        <g stroke="#ffb02e" strokeWidth="2" strokeLinecap="round">
            <path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" />
        </g>
    </svg>
);
export const MoonIcon: React.FC<P> = ({ size = 16 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none", display: "inline-block", verticalAlign: "-0.2em" }}>
        <path d="M20.2 14.6A8.6 8.6 0 0 1 9.4 3.8a8.6 8.6 0 1 0 10.8 10.8z" fill="#dfe6ff" stroke="#9fb0ee" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M17.5 3.2l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z" fill="#fff3b0" />
    </svg>
);

// a laboratory flask
export const FlaskIcon: React.FC<P> = ({ size }) => (
    <Svg size={size}>
        <path d="M9 3h6M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2.2h12.4a1.5 1.5 0 0 0 1.3-2.2L14 9V3" />
        <path d="M7.5 15h9" />
    </Svg>
);

// a loudspeaker, with waves (sound on) or a slash (muted)
export const SpeakerIcon: React.FC<P & { off?: boolean }> = ({ size, off }) => (
    <Svg size={size}>
        <path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" />
        {off ? <path d="M16 9.5l5 5M21 9.5l-5 5" /> : <path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" />}
    </Svg>
);
