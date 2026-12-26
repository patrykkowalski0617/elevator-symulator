import React from "react";

// small line icons, one family, drawn with the color of the text around them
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

type P = { size?: number; gap?: number };

/** the money mark: the same green dollar banknote as everywhere in the game (OpenMoji, see src/emoji.tsx) */
export const CoinMark: React.FC<P> = ({ size = 16 }) => <CoinIcon size={size} />;

// money is always the green dollar banknote emoji, in every place of the game (CoinMark is the same)
export const CoinIcon: React.FC<P> = ({ size = 16, gap = 0 }) => (
    <span aria-hidden="true" style={{ fontSize: size, lineHeight: 1, display: "inline-flex", alignItems: "center", flex: "none", marginRight: gap }}>
        💵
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
        <path d="M17.5 3.2l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z" fill="#f2f6ff" />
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

/** a golden moon with the z's of somebody asleep floating up from it (the Bedtime mode; the button moves the z's, see NightBtn) */
export const SnoozeIcon: React.FC<P> = ({ size = 44 }) => (
    <svg width={size} height={size} viewBox="2 0 40 38" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M27.5 30.6A13.2 13.2 0 1 1 15.8 11.4a10.6 10.6 0 0 0 11.7 19.2z" fill="currentColor" stroke="none" />
        <path className="z" d="M20.6 20h3.8l-3.8 4.6h3.8" strokeWidth="1.6" />
        <path className="z" d="M26.8 11.8h4.8l-4.8 5.6h4.8" strokeWidth="1.9" />
        <path className="z" d="M34 2.8h5.8L34 9.6h5.8" strokeWidth="2.2" />
    </svg>
);
