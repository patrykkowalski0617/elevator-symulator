import React from "react";
import styled from "styled-components";
import { LANGS, LANGUAGES, setLang, useLang } from "../../i18n";
import { FS, H, R as RAD, SP, T } from "../game/theme";
import { focusRing, uiFont } from "./base";

// The choice of the language: one quiet button with a globe and the code of the OTHER language (a press switches to it). It is set once in a long while,
// so it stays in the background. With a third language a press goes round them; by then a Select is the better control.
const Switch = styled.button`
    ${uiFont}
    ${focusRing}
    position: relative;
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    gap: ${SP[1]}px;
    height: ${H.control}px;
    padding: 0 ${SP[2]}px;
    /* the label, not the invisible box, keeps the right edge of the card */
    margin-right: -${SP[2]}px;
    cursor: pointer;
    color: ${T.muted};
    background: none;
    border: 1px solid transparent;
    border-radius: ${RAD.md}px;
    font-size: ${FS.sm}px;
    font-weight: 600;
    /* a finger needs more than the eye does */
    &::before {
        content: "";
        position: absolute;
        inset: -4px;
    }
    @media (hover: hover) {
        &:hover {
            color: ${T.text};
            background: ${T.plate};
            border-color: ${T.line};
        }
    }
    &:active {
        transform: translateY(1px);
    }
`;

export const LanguageSwitch: React.FC = () => {
    const lang = useLang();
    const next = LANGS[(LANGS.indexOf(lang) + 1) % LANGS.length];
    const code = next.toUpperCase();
    const name = LANGUAGES[next].name;
    return (
        <Switch type="button" lang={next} aria-label={`${code} – ${name}`} title={name} onClick={() => setLang(next)}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
                <circle cx="8" cy="8" r="6.5" />
                <ellipse cx="8" cy="8" rx="3" ry="6.5" />
                <path d="M1.5 8h13" />
            </svg>
            {code}
        </Switch>
    );
};
