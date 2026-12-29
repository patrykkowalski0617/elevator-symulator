import React, { useEffect } from "react";
import ReactDOM from "react-dom";
import styled from "styled-components";
import { FEE_WORD, perDay, Upgrade, UPGRADES } from "../../game/game";
import { PICKS } from "../../game/runplan";
import { t, tn } from "../../i18n";
import { IconBtn } from "../ui";
import { Card, Small } from "./GameStyled";
import { Popup } from "./Popup";
import { DoorIcon } from "./DoorIcon";
import { UpgradeIcon } from "./UpgradeIcon";
import { CloseIcon, CoinIcon } from "./icons";
import { SP, FS, R, T } from "./theme";

// EVERY TEXT OF THE SHOP AND OF THE CHOICE BEFORE A NEW FLOOR, ON ONE PAGE (development only, opened from the test lab): to read and
// correct them without playing through the game. The words are the player's (in the chosen language), the headings are not translated.

const Head = styled.div`
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: ${SP[3]}px;
`;

const Grid = styled.div`
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    align-items: start;
    gap: ${SP[2]}px;
    margin: ${SP[2]}px 0 ${SP[5]}px;
`;

const Item = styled.section`
    display: flex;
    flex-direction: column;
    gap: ${SP[2]}px;
    padding: ${SP[3]}px;
    border: 1px solid ${T.line};
    border-radius: ${R.md}px;
    background: ${T.plate};
    font-size: ${FS.base}px;
    line-height: 1.45;
    header {
        display: flex;
        align-items: center;
        gap: ${SP[2]}px;
        font-weight: 600;
    }
`;

const Level: React.FC<{ up: Upgrade; i: number }> = ({ up, i }) => (
    <div>
        <Small style={{ display: "flex", alignItems: "center", gap: SP[2] }}>
            {t("Level {0} of {1}", i + 1, up.prices.length)}
            <CoinIcon size={13} />
            {up.prices[i]}
        </Small>
        <div>
            <b>{up.prices.length > 1 ? t("Next level:") : t("Upgrade:")}</b> {t(up.levels[i])}
        </div>
        {up.fee ? (
            <Small>
                {t(FEE_WORD[up.feeKind || "subscription"])}: {tn(perDay(up.fee[i]), "{0} coin a day, paid out of the rent", "{0} coins a day, paid out of the rent", perDay(up.fee[i]))}
            </Small>
        ) : null}
    </div>
);

export const ShopPreview: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    useEffect(() => {
        const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", key);
        return () => window.removeEventListener("keydown", key);
    }, [onClose]);
    // drawn over the whole page, not inside the lab's column; its taps must not reach the sheet of the shop under it
    const stop = (e: React.SyntheticEvent) => e.stopPropagation();
    return ReactDOM.createPortal(
        <Popup full openedBy="player" onPointerDown={stop} onTouchStart={stop} onTouchMove={stop} onClick={stop}>
            <Card style={{ maxWidth: 1200 }}>
                <Head>
                    <h2>Shop: every description</h2>
                    <IconBtn aria-label="Close" onClick={onClose}>
                        <CloseIcon />
                    </IconBtn>
                </Head>
                <Small>The base price of each level; the fee of a day at the starting height of the tower.</Small>
                <Grid>
                    {UPGRADES.map(up => (
                        <Item key={up.id}>
                            <header>
                                <UpgradeIcon id={up.id} />
                                {t(up.name)}
                            </header>
                            {up.levels.map((_, i) => (
                                <Level key={i} up={up} i={i} />
                            ))}
                            <div>
                                <b>{t("Current level:")}</b> {t(up.levels[up.levels.length - 1])}
                                <Small>{t("Complete")}</Small>
                            </div>
                            {up.id === "music" ? <Small>Bedtime mode: {t("It plays already, and later tonight it slows down by itself.")}</Small> : null}
                        </Item>
                    ))}
                </Grid>
                <h2>Before a new floor: every choice</h2>
                <Grid>
                    {PICKS.map(p => (
                        <Item key={p.id}>
                            <header>
                                <span aria-hidden style={{ width: 40, display: "inline-flex", justifyContent: "center", fontSize: FS.h2 }}>
                                    {p.id === "doors" ? <DoorIcon size={22} trim={1} /> : p.icon}
                                </span>
                                {t(p.name)}
                            </header>
                            <div>{t(p.desc)}</div>
                        </Item>
                    ))}
                </Grid>
            </Card>
        </Popup>,
        document.body
    );
};
