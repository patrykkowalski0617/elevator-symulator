import React, { useEffect, useRef, useState } from "react";
import { SKILL_WAIT_EVENT } from "../../game/uievents";
import { play } from "../../game/sound";
import { SP, FS } from "./theme";
import { forTouch, isTouch } from "../../screen";
import { CURIOSITIES } from "../../game/curiosities";
import { EGG_LAB_LABEL, EGG_ORDER, eggPossible } from "../../game/easteregg";
import { GameApiContext } from "../../context";
import { expressCarId, PRIORITY_CD_MS, Sim } from "../../simulation/engine";
import { FEE_WORD, feeOf, perDay, GameState, carsNeeded, nextText, priceOf, UPGRADES } from "../../game/game";
import { RunPlan, isOpen, isUnlocked } from "../../game/runplan";
import { CarChip, SendStatus, LabBox, Payroll, LabChips, LabStep, Locked, Row, Shop, ShopItem, Small, Title } from "./GameStyled";
import { Btn } from "../ui";
import { CoinIcon, LockIcon, SendIcon } from "./icons";
import { UpgradeIcon } from "./UpgradeIcon";
import { ShopPreview } from "./ShopPreview";
import { carLimit } from "./shared";
import { SEASONS, WEATHERS } from "../../game/weather";
import { setWeatherLab, useWeatherLab } from "../../game/weatherStore";
import { isGift } from "../../game/bedtime";
import { t, tn } from "../../i18n";

type Api = React.ContextType<typeof GameApiContext>;
export type ToastFn = (text: string, tone: string) => void;

/** the chips under the side panel: send a car, the express car */
// teach: the first run spells out how to send a car; later the chip just says it is ready (a click on it still explains)
export const Chips: React.FC<{ sim: Sim; phone: boolean; toast: ToastFn; teach: boolean }> = ({ sim, phone, toast, teach }) => {
    // asked for too early: the chip flashes for a moment
    const [flash, setFlash] = useState(false);
    const timer = useRef(0);
    useEffect(() => {
        const on = () => {
            play("deny"); // every time the send chip shakes red it says "no"
            setFlash(false);
            window.clearTimeout(timer.current);
            // one frame later, so that a second ask restarts the flash
            timer.current = window.setTimeout(() => {
                setFlash(true);
                timer.current = window.setTimeout(() => setFlash(false), 900);
            }, 30);
        };
        window.addEventListener(SKILL_WAIT_EVENT, on);
        return () => {
            window.removeEventListener(SKILL_WAIT_EVENT, on);
            window.clearTimeout(timer.current);
        };
    }, []);
    const charging = !sim.priority && sim.priorityCd > 0;
    if (phone) {
        // on a phone it is a slim gauge in the bar (no button: the car is sent by holding a floor)
        if (!sim.cars.length) {
            return null;
        }
        return (
            <SendStatus
                state={sim.priority ? "busy" : charging ? "charging" : "ready"}
                fill={sim.priority ? 1 : 1 - sim.priorityCd / PRIORITY_CD_MS}
                flash={flash}
                title={forTouch(t("Right-click a floor to send a car there as soon as possible"))}
            >
                {sim.priority || charging ? <LockIcon size={11} /> : <SendIcon size={11} />}
                <span>{sim.priority ? t("Car {0} coming", sim.priority.car + 1) : charging ? t("Send in {0} s", Math.ceil(sim.priorityCd / 1000)) : teach ? t(isTouch() ? "Hold a floor" : "Right-click") : t("Send ready")}</span>
            </SendStatus>
        );
    }
    return (
        <div>
            {sim.cars.length ? (
                <CarChip
                    holding={!!sim.priority}
                    charging={charging}
                    flash={flash}
                    fill={sim.priority ? 1 : 1 - sim.priorityCd / PRIORITY_CD_MS}
                    title={t("Right-click (on a phone: press and hold) a floor to send a car there as soon as possible")}
                    onClick={() =>
                        sim.priority || charging
                            ? window.dispatchEvent(new CustomEvent(SKILL_WAIT_EVENT))
                            : toast(forTouch(t("Right-click a floor to send a car there as soon as possible.")), "surge")
                    }
                >
                    <span>
                        {sim.priority || charging ? <LockIcon size={13} /> : <SendIcon size={13} />}
                        {sim.priority ? t("In use: car {0} on its way", sim.priority.car + 1) : charging ? t("Wait {0} s", Math.ceil(sim.priorityCd / 1000)) : !teach ? t("Send a car") : forTouch(t("Right-click a floor to send a car"))}
                    </span>
                </CarChip>
            ) : null}
            {expressCarId(sim) >= 0 ? (
                <CarChip
                    holding={false}
                    fill={0}
                    title={forTouch(t("Click the doors of the express car on a floor to switch that stop on or off. The bar over the doors is the demand there."))}
                    onClick={() => toast(forTouch(t("Click the doors of the express car on a floor to switch that stop on or off. The bar over them is how many people would ride it.")), "surge")}
                >
                    <span>
                        <b style={{ color: "#ff8a7a" }}>{t("Express")}</b> · {forTouch(t("click its doors"))}
                    </span>
                </CarChip>
            ) : null}
        </div>
    );
};

/** the shop: everything that can be bought, with its price */
export const ShopPanel: React.FC<{ g: GameState; cars: number; floors: number; plan: RunPlan; t: number; onBuy: (id: string) => void }> = ({ g, cars, floors, plan, t: time, onBuy }) => (
        <Shop>
            <Title className="shop-title">{t("Shop")}</Title>
            {feeOf(g.bought, floors) > 0 ? (
                <Payroll title={t("Salaries and subscriptions are paid every day of the clock on the wall, out of the rent, and they grow with the tower (18% for every floor above floor 4). The number next to your coins already has them taken off.")}>
                    <span>{t("Salaries and subscriptions")}</span>
                    <b>−{perDay(feeOf(g.bought, floors))} {t("/ day")}</b>
                </Payroll>
            ) : null}
            {UPGRADES.filter(up => (g.bought[up.id] || 0) > 0 || isOpen(plan, up, 0, time)).map(up => {
                // a thing that has been on the shelf never leaves it: when its next level is not in the shop yet (or cars are missing), the shelf says so
                const have = g.bought[up.id] || 0;
                const later = have < up.prices.length && !isOpen(plan, up, have, time);
                const price = later || isGift(up.id) ? null : priceOf(g, up, cars, carLimit(), floors);
                const levels = up.prices.length;
                return (
                    <ShopItem
                        key={up.id}
                        affordable={price !== null && g.coins >= price}
                        $complete={have >= levels}
                        onClick={() => onBuy(up.id)}
                    >
                        <div className="name">
                            <span className="title">
                                <UpgradeIcon id={up.id} />
                                {t(up.name)}
                            </span>
                            {price === null ? (
                                <span className="price plain">
                                    {have >= levels ? t("Complete") : isGift(up.id) ? t("Free") : later ? t("With next floor") : up.id === "express" || up.id === "service" ? t("Needs {0} cars", carsNeeded(g.bought, up.id)) : t("Needs 2 cars")}
                                </span>
                            ) : (
                                <span className="price">
                                    <CoinIcon size={13} />
                                    {price}
                                </span>
                            )}
                        </div>
                        {/* the first words say what the text is about: what is still to be bought, or what you already have */}
                        <div className="text">
                            <b>{have >= levels ? t("Current level:") : levels > 1 ? t("Next level:") : t("Upgrade:")}</b> {t(nextText(up, have))}
                            {isGift(up.id) && have < levels ? " " + t("It plays already, and later tonight it slows down by itself.") : ""}
                        </div>
                        {up.fee && (price !== null || have > 0 || have < levels) ? (
                            <div className={"fee " + up.feeKind}>
                                <b>{t(FEE_WORD[up.feeKind || "subscription"])}</b>
                                <span>
                                    {have >= levels
                                        ? tn(perDay(up.fee[levels - 1]), "{0} coin a day (all levels bought), paid out of the rent", "{0} coins a day (all levels bought), paid out of the rent", perDay(up.fee[levels - 1]))
                                        : have > 0 ? tn(perDay(up.fee[have]), "rises from {0} to {1} coin a day, paid out of the rent", "rises from {0} to {1} coins a day, paid out of the rent", perDay(up.fee[have - 1]), perDay(up.fee[have])) : tn(perDay(up.fee[0]), "{0} coin a day, paid out of the rent", "{0} coins a day, paid out of the rent", perDay(up.fee[0]))}
                                </span>
                            </div>
                        ) : null}
                        {levels > 1 ? (
                            <div className="pips" title={t("Level {0} of {1}", have, levels)}>
                                {Array.from({ length: levels }, (_, i) => (
                                    <span key={i} className={i < have ? "pip on" : "pip"} />
                                ))}
                            </div>
                        ) : null}
                    </ShopItem>
                );
            })}
            {UPGRADES.some(up => !isUnlocked(plan, up.id, time)) ? (
                <Locked>
                    <LockIcon size={13} />
                    {t("More arrives in the shop as the run goes on.")}
                </Locked>
            ) : null}
        </Shop>
);

const LAB_DONE_KEY = "lift-lab-done";

/** the lab chips for the guests and the events that are not in the list of surprises (every other person of the catalog is in CURIOSITIES) */
export const LAB_GUEST_CHIPS: string[][] = [
    ["guest", "Guest"],
    ["vip", "VIP"],
    ["late", "Latecomer"],
    ["tech", "Engineer"],
    ["overload", "Overload"],
    ["rush", "Rush hour"],
    ["breakdown", "Breakdown"],
    ["tour", "The real estate agent"],
    ["santa", "Santa Claus"],
    ["delegation", "Delegation"],
    ["heat", "Heat wave"]
];

/** the name without its article, for the alphabetical order of the lab ("The gardener" under G) */
const plainName = (n: string): string => n.replace(/^(the|a|an)\s+/i, "");

export const TestLab: React.FC<{
    api: Api;
    toast: ToastFn;
    bought: { [id: string]: number };
    onLevel: (id: string, delta: number) => void;
    floors: number;
    onFloors: (n: number) => void;
    onSurprise: (id: string) => void;
    onItems: () => void; // opens the list of all items (ItemsOverlay.tsx)
}> = ({ api, toast, bought, onLevel, floors, onFloors, onSurprise, onItems }) => {
    // what has been looked at in the lab: ticked by hand, kept in the browser
    const [done, setDone] = useState<{ [id: string]: boolean }>(() => {
        try {
            return JSON.parse(window.localStorage.getItem(LAB_DONE_KEY) || "{}");
        } catch (e) {
            return {};
        }
    });
    const tick = (id: string) => {
        const next = { ...done, [id]: !done[id] };
        if (!next[id]) {
            delete next[id];
        }
        setDone(next);
        window.localStorage.setItem(LAB_DONE_KEY, JSON.stringify(next));
    };
    const wxLab = useWeatherLab();
    const [preview, setPreview] = useState(false);
    const chipIds = [...LAB_GUEST_CHIPS.map(c => c[0]), ...CURIOSITIES.map(c => c.id), ...WEATHERS.map(w => "wx-" + w.id)];
    const chip = (id: string, label: React.ReactNode, onClick: () => void, title?: string) => (
        <span key={id} data-done={done[id] ? "1" : undefined}>
            <Btn small title={done[id] ? "Checked: click to untick" : "Tick when you have looked at it"} aria-label={"Tick " + id} onClick={() => tick(id)}>
                {done[id] ? "☑" : "☐"}
            </Btn>
            <Btn small title={title} onClick={onClick}>
                {label}
            </Btn>
        </span>
    );
    const launch = (id: string) => {
        const msg = api.lab(id);
        if (msg) {
            toast(msg, "surge");
        }
    };
    return (
        <LabBox>
            <Btn small primary style={{ width: "100%", marginBottom: SP[3] }} onClick={onItems}>
                All items, numbered
            </Btn>
            <Btn small style={{ width: "100%", marginBottom: SP[3] }} onClick={() => setPreview(true)}>
                Shop: every description
            </Btn>
            {preview ? <ShopPreview onClose={() => setPreview(false)} /> : null}
            <h3>Test lab</h3>
            <Small style={{ marginBottom: SP[2] }}>Everything appears at once, in the lobby. Lab guests count in the score.</Small>
            <LabChips>
                {LAB_GUEST_CHIPS.map(([id, label]) => chip(id, label, () => launch(id)))}
            </LabChips>
            {eggPossible() ? <LabChips>{EGG_ORDER.map(id => chip("easteregg-" + id, EGG_LAB_LABEL[id], () => onSurprise("easteregg-" + id)))}</LabChips> : null}
            <h3>Weather</h3>
            <Small style={{ marginBottom: SP[2] }}>
                Any weather in any season, at once (the plan of the run is off while one is picked). ☐ ticks what you have looked at.
            </Small>
            <LabChips>
                <Btn small primary={!wxLab.season} onClick={() => setWeatherLab({ season: null })}>
                    Season: by plan
                </Btn>
                {SEASONS.map(s => (
                    <Btn key={s.id} small primary={wxLab.season === s.id} onClick={() => setWeatherLab({ season: s.id })}>
                        {s.icon} {s.name}
                    </Btn>
                ))}
            </LabChips>
            <LabChips>
                <Btn small primary={!wxLab.weather} onClick={() => setWeatherLab({ weather: null })}>
                    Weather: by plan
                </Btn>
                {WEATHERS.map(w => chip("wx-" + w.id, (wxLab.weather === w.id ? "● " : "") + w.icon + " " + w.name, () => setWeatherLab({ weather: w.id })))}
            </LabChips>
            <LabChips>
                <Btn small primary={!wxLab.windDir} onClick={() => setWeatherLab({ windDir: null })}>
                    Wind: by plan
                </Btn>
                <Btn small primary={wxLab.windDir === -1} onClick={() => setWeatherLab({ windDir: -1 })}>
                    ← to the left
                </Btn>
                <Btn small primary={wxLab.windDir === 1} onClick={() => setWeatherLab({ windDir: 1 })}>
                    to the right →
                </Btn>
            </LabChips>
            <h3>Floors</h3>
            <LabChips>
                {[5, 7, 9, 11, 13].map(n => (
                    <Btn key={n} small primary={floors === n} onClick={() => onFloors(n)}>
                        {n}
                    </Btn>
                ))}
                {/* one floor more, the way the game adds it: it comes down from the sky (FloorDrop) */}
                <Btn small onClick={() => onFloors(floors + 1)}>
                    +1 from the sky
                </Btn>
            </LabChips>
            <h3>Surprises</h3>
            <Small style={{ marginBottom: SP[2] }}>
                {CURIOSITIES.length} in the catalog. ★ rare, ★★ very rare. ☐ ticks what you have looked at ({chipIds.filter(id => done[id]).length}/{chipIds.length} so far).{" "}
                <Btn
                    small
                    onClick={() => {
                        if (window.confirm("Clear ALL the ticks? This cannot be undone.")) {
                            setDone({});
                            window.localStorage.removeItem(LAB_DONE_KEY);
                        }
                    }}
                >
                    Clear all ticks
                </Btn>
            </Small>
            <LabChips style={{ flexDirection: "column", flexWrap: "nowrap", gap: 2 }}>
                {[...CURIOSITIES].sort((a, b) => plainName(a.name).localeCompare(plainName(b.name))).map(c =>
                    chip(
                        c.id,
                        <>
                            {c.name}
                            {c.rarity === "veryrare" ? " ★★" : c.rarity === "rare" ? " ★" : ""}
                        </>,
                        () => (c.manual && c.kind !== "filler" ? launch(c.id) : onSurprise(c.id)),
                        c.kind + (c.when === "any" ? "" : ", " + c.when) + (c.rarity === "veryrare" ? ", very rare" : c.rarity === "rare" ? ", rare" : "")
                    )
                )}
            </LabChips>
            <h3>Upgrades</h3>
            <Small style={{ marginBottom: SP[2] }}>Free, any level.</Small>
            {UPGRADES.map(up => (
                <LabStep key={up.id}>
                    <span className="name">{up.name}</span>
                    <Btn small aria-label={"Less " + up.name} onClick={() => onLevel(up.id, -1)}>
                        -
                    </Btn>
                    <span className="level">
                        {bought[up.id] || 0}/{up.prices.length}
                    </span>
                    <Btn small aria-label={"More " + up.name} onClick={() => onLevel(up.id, 1)}>
                        +
                    </Btn>
                </LabStep>
            ))}
        </LabBox>
    );
};
