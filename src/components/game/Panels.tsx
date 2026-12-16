import React from "react";
import { GameApiContext } from "../../context";
import { expressCarId, PRIORITY_CD_MS, Sim } from "../../simulation/engine";
import { GameState, nextText, priceOf, UPGRADES } from "../../game/game";
import { RunPlan, isUnlocked } from "../../game/runplan";
import { Btn, CarChip, Row, Shop, ShopItem, Small, Title } from "./GameStyled";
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
                        ★ {sim.priority ? `car ${sim.priority.car + 1} on its way` : sim.priorityCd > 0 ? "wait…" : (phone ? "send: hold a floor" : "send: right-click a floor")}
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
                        <b style={{ color: "#ff6a5f" }}>EXPRESS</b>: click its doors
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
                return (
                    <ShopItem
                        key={up.id}
                        affordable={price !== null && g.coins >= price}
                        onClick={() => onBuy(up.id)}
                    >
                        <Row style={{ margin: 0 }}>
                            <b>{up.name}</b>
                            <span>
                                {have ? <em style={{ opacity: 0.7, fontStyle: "normal", marginRight: 8 }}>Lv {have}</em> : null}
                                {price === null ? (have >= up.prices.length ? "MAX" : up.id === "express2" ? "express Lv 2 + 3 cars" : "needs 2 cars") : `💰 ${price}`}
                            </span>
                        </Row>
                        <Small>
                            {nextText(up, have)}
                        </Small>
                    </ShopItem>
                );
            })}
            {UPGRADES.some(up => !isUnlocked(plan, up.id, t)) ? (
                <Small style={{ opacity: 0.7 }}>🔒 More arrives in the shop as the day goes on.</Small>
            ) : null}
        </Shop>
);

/** development only: any guest, event and upgrade on demand */
export const TestLab: React.FC<{
    api: Api;
    toast: ToastFn;
    bought: { [id: string]: number };
    onLevel: (id: string, delta: number) => void;
}> = ({ api, toast, bought, onLevel }) => (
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
                    ["wheelchair", "♿ Wheelchair"],
                    ["stroller", "👶 Pram"],
                    ["cart", "📦 Trolley"],
                    ["kid", "😜 Kid"],
                    ["overload", "5️⃣ Overload"],
                    ["rush", "👥 Crowd"],
                    ["breakdown", "🔧 Breakdown"],
                    ["alarm", "🔥 Alarm"],
                    ["elder", "👴 Elder"],
                    ["tour", "🧳 Tour group"],
                    ["moving", "📦 Moving day"],
                    ["party", "🎉 Party"],
                    ["delegation", "🎩 Delegation"],
                    ["heat", "🥵 Heat wave"],
                    ["power", "⚡ Power cut"]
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
