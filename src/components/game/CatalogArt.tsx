import React from "react";
import styled from "styled-components";
import {
    StickManStyled,
    StickManHead,
    Gear,
    Hat,
    Cup,
    Crown,
    MoodBubble,
    Say,
    Above
} from "../stickman/StickManStyled";
import {
    HallDisplay,
    HoldSign,
    Decor,
    Speaker,
    AlarmLamp,
    AlarmGlow,
    Utility
} from "../floor/FloorStyled";
import { OutOfService, Buzzer, ButtonPanel, Express } from "../car/CarStyled";

// A small picture for every catalog entry, drawn with the very same pieces
// the building is made of, so what you see here is what you will see there.

const Scene = styled.div<{ bg?: string }>`
    position: relative;
    height: 66px;
    border-radius: 6px;
    overflow: hidden;
    background: ${props => props.bg || "#5a5a44"};
    border: 1px solid #222;
    border-bottom-width: 3px;
    margin-bottom: 6px;
`;

const Cab = styled.div`
    position: absolute;
    bottom: 0;
    width: 26px;
    height: 50px;
    background: #6c6c74;
    border: 2px solid #222;
`;

const Door = styled.div<{ trim?: string }>`
    position: absolute;
    bottom: 0;
    width: 15px;
    height: 46px;
    background: #7b7b84;
    border: 1px solid rgba(0, 0, 0, 0.5);
    ${props => (props.trim ? `border-top: 3px solid ${props.trim};` : "")}
`;

const Big = styled.div`
    position: absolute;
    left: 0;
    right: 0;
    top: 10px;
    text-align: center;
    font-size: 26px;
`;

const Person = ({
    x,
    face = "🙂",
    color = "#5a7bd8",
    kind,
    crown,
    cup,
    bubble,
    say,
    flip
}: {
    x: number;
    face?: string;
    color?: string;
    kind?: string;
    crown?: boolean;
    cup?: boolean;
    bubble?: string;
    say?: string;
    flip?: boolean;
}) => (
    <div
        style={{
            position: "absolute",
            left: x,
            bottom: 3,
            width: 10,
            height: 35,
            transform: flip ? "scaleX(-1)" : undefined
        }}
    >
        {kind ? <Gear kind={kind} /> : null}
        {cup ? (
            <Cup>
                <i />
                <i />
                <i />
            </Cup>
        ) : null}
        <Above>
            {bubble ? <MoodBubble>{bubble}</MoodBubble> : null}
            {crown ? <Crown>👑</Crown> : null}
            {say ? <Say>{say}</Say> : null}
        </Above>
        <StickManStyled color={color}>
            <StickManHead>
                {kind === "tech" ? <Hat /> : null}
                {face}
            </StickManHead>
        </StickManStyled>
    </div>
);

const Bar = ({ x, v, children }: { x: number; v: number; children?: React.ReactNode }) => (
    <div style={{ position: "absolute", left: x - 4, bottom: 44, width: 18 }}>
        <div
            style={{
                height: 4,
                borderRadius: 2,
                width: `${v * 100}%`,
                background: v > 0.5 ? "#5cc47a" : v > 0.25 ? "#e6b035" : "#e5533d",
                boxShadow: "0 0 0 1px rgba(0,0,0,0.55)"
            }}
        />
        {children}
    </div>
);

const Art: React.FC<{ id: string }> = ({ id }) => {
    switch (id) {
        // ---- people ----
        case "guest":
            return (
                <Scene>
                    <Person x={40} face="😐" />
                    <Bar x={40} v={0.7} />
                    <Person x={62} face="🙂" color="#d8885a" />
                </Scene>
            );
        case "vip":
            return (
                <Scene>
                    <Person x={50} face="😃" crown color="#9a5ad8" />
                </Scene>
            );
        case "late":
            return (
                <Scene>
                    <Cab style={{ right: 10 }} />
                    <Door style={{ right: 10 }} />
                    <Person x={22} face="😅" bubble="💨" say="Wait!" />
                </Scene>
            );
        case "wheelchair":
            return (
                <Scene>
                    <Person x={46} kind="wheelchair" face="🙂" color="#5ad8a8" />
                </Scene>
            );
        case "stroller":
            return (
                <Scene>
                    <Person x={30} face="😒" color="#d85a5a" bubble="😒" />
                    <Person x={58} kind="stroller" face="😇" color="#d85aa8" say="Coming through!" />
                </Scene>
            );
        case "cart":
            return (
                <Scene>
                    <Person x={44} kind="cart" face="🙂" color="#d8c05a" />
                </Scene>
            );
        case "kid":
            return (
                <Scene>
                    <Cab style={{ left: 18 }}>
                        <ButtonPanel prank>
                            {["on", "", "on kid", "", "on kid", "on kid", "", "on", ""].map((c, n) => (
                                <i key={n} className={c} />
                            ))}
                        </ButtonPanel>
                    </Cab>
                    <Person x={60} kind="kid" face="😜" bubble="🔘" color="#5ab4d8" />
                </Scene>
            );
        case "tech":
            return (
                <Scene>
                    <Person x={46} kind="tech" face="🙂" color="#e8791c" bubble="🔧" />
                </Scene>
            );

        // ---- actions ----
        case "hold":
            return (
                <Scene>
                    <Door style={{ left: 22 }} />
                    <Door style={{ left: 60, width: 5 }} />
                    <div
                        style={{
                            position: "absolute",
                            left: 12,
                            top: 6,
                            width: 66,
                            height: 54,
                            borderRadius: 3,
                            boxShadow: "0 0 0 2px #ffb347, 0 0 14px 2px rgba(255,179,71,0.7)"
                        }}
                    />
                    <Big style={{ left: 88, textAlign: "left", fontSize: 14 }}>click</Big>
                </Scene>
            );
        case "priority":
            return (
                <Scene bg="#3a3a40">
                    <Cab style={{ left: 30 }} />
                    <Big style={{ left: 70, textAlign: "left", fontSize: 20, color: "#ffd27a" }}>★</Big>
                    <Big style={{ left: 92, textAlign: "left", fontSize: 11, top: 24 }}>right-click</Big>
                </Scene>
            );
        case "cheer":
            return (
                <Scene>
                    <Person x={44} face="🥰" bubble="💕" />
                    <Bar x={44} v={0.8}>
                        <span
                            style={{
                                position: "absolute",
                                left: "100%",
                                top: -3,
                                marginLeft: 2,
                                fontSize: 9,
                                fontWeight: 800,
                                color: "#ff6fa5"
                            }}
                        >
                            2
                        </span>
                    </Bar>
                </Scene>
            );
        case "lift":
            return (
                <Scene>
                    <div style={{ position: "absolute", left: 44, top: 6 }}>
                        <Person x={0} face="😵" bubble="💫" />
                    </div>
                </Scene>
            );
        case "panel":
            return (
                <Scene bg="#3a3a40">
                    <Cab style={{ left: 40 }}>
                        <ButtonPanel>
                            {[0, 1, 0, 0, 0, 1, 1, 0, 0].map((on, n) => (
                                <i key={n} className={on ? "on" : ""} />
                            ))}
                        </ButtonPanel>
                    </Cab>
                    <Big style={{ left: 80, textAlign: "left", fontSize: 12 }}>⬆ top = high floors</Big>
                </Scene>
            );
        case "shop":
            return (
                <Scene bg="#2a2a31">
                    <Big>💰</Big>
                </Scene>
            );

        // ---- upgrades ----
        case "car":
            return (
                <Scene bg="#3a3a40">
                    <Cab style={{ left: 22 }} />
                    <Cab style={{ left: 58 }} />
                    <Big style={{ left: 88, textAlign: "left", fontSize: 18 }}>+1</Big>
                </Scene>
            );
        case "doors":
            return (
                <Scene bg="#3a3a40">
                    <Door style={{ left: 20 }} trim="#aab4be" />
                    <Door style={{ left: 36 }} trim="#aab4be" />
                    <Door style={{ left: 62 }} trim="#ffd27a" />
                    <Door style={{ left: 78 }} trim="#ffd27a" />
                </Scene>
            );
        case "coffee":
            return (
                <Scene>
                    <Decor>
                        <b />
                        <i />
                    </Decor>
                    <Person x={40} face="😌" cup />
                </Scene>
            );
        case "music":
            return (
                <Scene>
                    <Speaker>
                        <span>♪</span>
                        <span>♫</span>
                    </Speaker>
                    <Person x={60} face="🙂" />
                </Scene>
            );
        case "sensor":
            return (
                <Scene>
                    <HoldSign>✋</HoldSign>
                    <Cab style={{ right: 10 }} />
                    <Door style={{ right: 10, width: 5 }} />
                    <Person x={30} face="😃" />
                </Scene>
            );
        case "indicator":
            return (
                <Scene>
                    <HallDisplay>
                        <b>▲5</b>
                        <u>
                            <s className="on" />
                            <s className="dn" />
                        </u>
                        <b>7s</b>
                    </HallDisplay>
                </Scene>
            );
        case "maintenance":
            return (
                <Scene>
                    <Utility>
                        <b className="gold">
                            <u />
                        </b>
                    </Utility>
                    <Person x={60} kind="tech" face="🙂" color="#e8791c" />
                </Scene>
            );
        case "parking":
            return (
                <Scene>
                    <Utility>
                        <s>
                            <span />
                            <span className="p" />
                            <span className="x" />
                        </s>
                    </Utility>
                </Scene>
            );
        case "vipkey":
            return (
                <Scene>
                    <Utility>
                        <i />
                    </Utility>
                    <Cab style={{ right: 12 }}>
                        <Express>VIP EXPRESS</Express>
                    </Cab>
                </Scene>
            );

        // ---- events ----
        case "surge":
            return (
                <Scene>
                    {[16, 30, 44, 58, 72, 86].map((x, n) => (
                        <Person key={x} x={x} face={n % 2 ? "😐" : "🙂"} color={n % 2 ? "#d8885a" : "#5a7bd8"} />
                    ))}
                </Scene>
            );
        case "flow":
            return (
                <Scene bg="#3d3a4a">
                    <Big style={{ fontSize: 15, left: 10, textAlign: "left" }}>🌅 ⬆</Big>
                    <Big style={{ fontSize: 15, top: 34, left: 10, textAlign: "left" }}>🌇 ⬇</Big>
                </Scene>
            );
        case "overload":
            return (
                <Scene>
                    <Cab style={{ left: 26 }}>
                        <Buzzer />
                    </Cab>
                    <Person x={30} face="😬" />
                    <Person x={38} face="😬" color="#d8885a" />
                    <Person x={70} face="😏" bubble="❗" say="Just one more!" />
                </Scene>
            );
        case "breakdown":
            return (
                <Scene bg="#3a3a40">
                    <Cab style={{ left: 30 }}>
                        <OutOfService>
                            <span>OUT OF SERVICE</span>
                        </OutOfService>
                    </Cab>
                    <Person x={76} kind="tech" face="🙂" color="#e8791c" />
                </Scene>
            );
        case "alarm":
            return (
                <Scene bg="#5a4a44">
                    <AlarmGlow />
                    <AlarmLamp side="left" />
                    <Person x={30} face="😨" />
                    <Person x={50} face="😨" color="#d8885a" />
                </Scene>
            );
        case "gaveup":
            return (
                <Scene>
                    <Person x={26} face="🤬" bubble="💨" say="Stairs, then." />
                    <svg
                        style={{ position: "absolute", right: 6, bottom: 0 }}
                        width="50"
                        height="56"
                        viewBox="0 0 50 56"
                    >
                        <path
                            d="M0 56 L10 56 L10 44 L20 44 L20 32 L30 32 L30 20 L40 20 L40 8 L50 8"
                            fill="none"
                            stroke="rgba(0,0,0,0.35)"
                            strokeWidth="3"
                        />
                    </svg>
                </Scene>
            );
        case "complaint":
            return (
                <Scene>
                    <Person x={44} kind="wheelchair" face="😡" bubble="💢" />
                </Scene>
            );
        default:
            return <Scene />;
    }
};

export default Art;
