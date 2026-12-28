import React from "react";
import { FaceCard, Faces, Small } from "./GameStyled";
import { SP } from "./theme";
import { forTouch } from "../../screen";
import { t } from "../../i18n";

// the words on the screen, explained: what each number means and where it comes from
export const TERMS: { name: string; text: string }[] = [
    {
        name: "Coins and “+20/day”",
        text: "Your piggy bank, and how fast it fills up each day: rent minus electricity, salaries and subscriptions. Rides pay extra. Red: you are losing money."
    },
    {
        name: "Day",
        text: "One trip of the clock around 24 hours: about four minutes."
    },
    {
        name: "Satisfaction",
        text: "How happy the tenants are. Quick rides raise it, long waits and the stairs lower it. At zero they all move out!"
    },
    {
        name: "Rent",
        text: "What the tenants pay you all the time. The happier, the more."
    },
    {
        name: "Electricity",
        text: "Each car eats 17 coins a day, more in a taller tower. Never more than 70% of the rent."
    },
    {
        name: "Salary and subscription",
        text: "Helpers and services are paid every day, on top of the price in the shop."
    },
    {
        name: "Delivered",
        text: "People you have taken where they wanted to go. Each one pays, and a short wait pays more."
    },
    {
        name: "Score",
        text: "Points for every ride. A short wait or a quick VIP brings more, the stairs take some away."
    },
    {
        name: "Stairs taken",
        text: "People who got tired of waiting and walked. Good for their legs, bad for you."
    },
    {
        name: "Average wait",
        text: "Seconds spent waiting for a car. Small is beautiful."
    },
    {
        name: "Send a car",
        text: "Your superpower! Right-click a floor and the quickest car rushes there. Then it needs 12 seconds of rest."
    },
    {
        name: "Difficulty",
        text: "Easy is for explorers, Normal is the real thing, Hard is for heroes. It is shown at the very top."
    }
];

export const GlossaryPanel: React.FC = () => (
    <>
        <Small style={{ marginTop: SP[2] }}>{t("The words on the screen, explained.")}</Small>
        <Faces style={{ gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))" }}>
            {TERMS.map(term => (
                <FaceCard key={term.name} seen style={{ textAlign: "left" }}>
                    <b>{t(term.name)}</b>
                    <div style={{ margin: `${SP[1]}px 0` }}>{forTouch(t(term.text))}</div>
                </FaceCard>
            ))}
        </Faces>
    </>
);
