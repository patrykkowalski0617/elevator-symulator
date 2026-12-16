import React from "react";
import { CURIOSITIES } from "../../game/curiosities";
import { GameApiContext } from "../../context";
import { expressCarId, PRIORITY_CD_MS, Sim } from "../../simulation/engine";
import { GameState, nextText, priceOf, UPGRADES } from "../../game/game";
import { RunPlan, isUnlocked } from "../../game/runplan";
import { Btn, CarChip, Locked, Row, Shop, ShopItem, Small, Title } from "./GameStyled";
import { CoinIcon, LockIcon, SendIcon } from "./icons";
import { carLimit } from "./shared";

type Api = React.ContextType<typeof GameApiContext>;
export type ToastFn = (text: string, tone: string) => void;

/** the chips under the side panel: send a car, the express car */
export const Chips: React.FC<{ sim: Sim; phone: boolean; toast: ToastFn }> = ({ sim, phone, toast }) => (
        <div>
            {sim.cars.length ? (
                <CarChip
                    holding={!!sim.priority}
                    fill={sim.priority ? 1 : 1 - sim.priorityCd / PRIORITY_CD_MS}
                    title="Right-click (on a phone: press and hold) a floor to send a car there as soon as possible"
                    onClick={() => toast(phone ? "Press and hold a floor to send a car there as soon as possible." : "Right-click a floor to send a car there as soon as possible.", "surge")}
                >
                    <span>
                        <SendIcon size={13} />
                        {sim.priority ? `Car ${sim.priority.car + 1} is on its way` : sim.priorityCd > 0 ? "Wait…" : phone ? "Hold a floor to send" : "Right-click a floor to send a car"}
                    </span>
                </CarChip>
            ) : null}
            {expressCarId(sim) >= 0 ? (
                <CarChip
                    holding={false}
                    fill={0}
                    title="Click the doors of the express car on a floor to switch that stop on or off. The bar over the doors is the demand there."
                    onClick={() => toast("Click the doors of the express car on a floor to switch that stop on or off. The bar over them is how many people would ride it.", "surge")}
                >
                    <span>
                        <b style={{ color: "#ff8a7a" }}>Express</b> · click its doors
                    </span>
                </CarChip>
            ) : null}
        </div>
);

/** the shop: everything that can be bought, with its price */
export const ShopPanel: React.FC<{ g: GameState; cars: number; plan: RunPlan; t: number; onBuy: (id: string) => void }> = ({ g, cars, plan, t, onBuy }) => (
        <Shop>
            <Title>Shop</Title>
            {UPGRADES.filter(up => isUnlocked(plan, up.id, t)).map(up => {
                const price = priceOf(g, up, cars, carLimit());
                const have = g.bought[up.id] || 0;
                const levels = up.prices.length;
                return (
                    <ShopItem
                        key={up.id}
                        affordable={price !== null && g.coins >= price}
                        onClick={() => onBuy(up.id)}
                    >
                        <div className="name">
                            <span>{up.name}</span>
                            {price === null ? (
                                <span className="price plain">
                                    {have >= levels ? "Complete" : up.id === "express2" ? "Needs express 2 and 3 cars" : "Needs 2 cars"}
                                </span>
                            ) : (
                                <span className="price">
                                    <CoinIcon size={13} />
                                    {price}
                                </span>
                            )}
                        </div>
                        <div className="text">{nextText(up, have)}</div>
                        {levels > 1 ? (
                            <div className="pips" title={`Level ${have} of ${levels}`}>
                                {Array.from({ length: levels }, (_, i) => (
                                    <span key={i} className={i < have ? "pip on" : "pip"} />
                                ))}
                            </div>
                        ) : null}
                    </ShopItem>
                );
            })}
            {UPGRADES.some(up => !isUnlocked(plan, up.id, t)) ? (
                <Locked>
                    <LockIcon size={13} />
                    More arrives in the shop as the run goes on.
                </Locked>
            ) : null}
        </Shop>
);

export const TestLab: React.FC<{
    api: Api;
    toast: ToastFn;
    bought: { [id: string]: number };
    onLevel: (id: string, delta: number) => void;
    floors: number;
    onFloors: (n: number) => void;
    onSurprise: (id: string) => void;
}> = ({ api, toast, bought, onLevel, floors, onFloors, onSurprise }) => (
        <div
            style={{
                marginTop: 8,
                paddingTop: 6,
                borderTop: "1px solid #444",
                fontSize: 12
            }}
        >
            <b>🧪 Test lab</b> (everything appears now, in the lobby)
            <div style={{ display: "flex", flexWrap: "wrap", gap: 4, margin: "6px 0" }}>
                {[
                    ["guest", "🧍 Guest"],
                    ["vip", "👑 VIP"],
                    ["late", "💨 Latecomer"],
                    ["overload", "5️⃣ Overload"],
                    ["rush", "👥 Crowd"],
                    ["breakdown", "🔧 Breakdown"],
                    ["tour", "🧳 Tour group"],
                    ["delegation", "🎩 Delegation"],
                    ["heat", "🥵 Heat wave"]
                ].map(([id, label]) => (
                    <Btn
                        key={id}
                        small
                        onClick={() => {
                            const msg = api.lab(id);
                            if (msg) {
                                toast(msg, "surge");
                            }
                        }}
                    >
                        {label}
                    </Btn>
                ))}
            </div>
            <b>🧪 Floors</b> (as many as the real game has: 5 to 13)
            <div style={{ display: "flex", flexWrap: "wrap", gap: 4, margin: "6px 0" }}>
                {[5, 7, 9, 11, 13].map(n => (
                    <Btn key={n} small primary={floors === n} onClick={() => onFloors(n)}>
                        {n}
                    </Btn>
                ))}
            </div>
            <b>🧪 Little surprises</b> (the whole catalog: {CURIOSITIES.length})
            <div style={{ display: "flex", flexWrap: "wrap", gap: 4, margin: "6px 0" }}>
                {CURIOSITIES.map(c => (
                    <Btn key={c.id} small title={c.kind + (c.when === "any" ? "" : ", " + c.when) + (c.rarity === "veryrare" ? ", very rare" : c.rarity === "rare" ? ", rare" : "")} onClick={() => {
                            if (c.manual) {
                                // the rare guests and events of the game itself: the same buttons as always
                                const msg = api.lab(c.id);
                                if (msg) {
                                    toast(msg, "surge");
                                }
                            } else {
                                onSurprise(c.id);
                            }
                        }}>
                        {c.name}{c.rarity === "veryrare" ? " ★★" : c.rarity === "rare" ? " ★" : ""}
                    </Btn>
                ))}
            </div>
            <b>🧪 Upgrades</b> (free, any level)
            <div style={{ margin: "6px 0" }}>
                {UPGRADES.map(up => (
                    <div key={up.id} style={{ display: "flex", alignItems: "center", gap: 4, marginBottom: 3 }}>
                        <span style={{ flex: 1 }}>{up.name}</span>
                        <Btn small onClick={() => onLevel(up.id, -1)}>
                            -
                        </Btn>
                        <span style={{ width: 34, textAlign: "center" }}>
                            {bought[up.id] || 0}/{up.prices.length}
                        </span>
                        <Btn small onClick={() => onLevel(up.id, 1)}>
                            +
                        </Btn>
                    </div>
                ))}
            </div>
            <Small>Lab guests count in the score. Close with the Lab button.</Small>
        </div>

);
