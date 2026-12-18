import React from "react";
import { FaceCard, Faces, Small } from "./GameStyled";
import { SP } from "./theme";

// the words on the screen, explained: what each number means and where it comes from
const TERMS: { name: string; text: string }[] = [
    {
        name: "Coins and “+20/day”",
        text: "Your money. The small number next to it is how fast it changes right now, per day of the clock on the wall: the rent from happy tenants, minus the electricity of the cars (17 coins a day per car) and the salaries and subscriptions you pay. Deliveries come on top. Red and negative: you are losing money."
    },
    {
        name: "Day",
        text: "One round of the clock on the wall: 24 game hours. Every price and every fee in the game is told per day, never per minute."
    },
    {
        name: "Satisfaction",
        text: "How happy the tenants are, 0 to 100%. A quick ride warms them up, a long wait or somebody giving up and taking the stairs cools them down. It sets the rent: the happier they are, the more coins a day."
    },
    {
        name: "Rent",
        text: "What the tenants pay you, all the time, in proportion to their satisfaction. At 100% it is the most it can be, at 0% nothing."
    },
    {
        name: "Electricity",
        text: "What every car costs a day. It never takes more than most of the rent, so the balance cannot sink for good."
    },
    {
        name: "Salary and subscription",
        text: "What a hired helper or a service costs every day, for as long as you keep it (the engineer, the concierge, the dispatcher, the maintenance contract). The price in the shop is paid once, this is paid every day."
    },
    {
        name: "Delivered",
        text: "How many people you have taken to their floor. Each one pays a few coins; the faster, the more."
    },
    {
        name: "Score",
        text: "Points for every delivery: more for a short wait. A VIP taken quickly is worth a lot."
    },
    {
        name: "Stairs taken",
        text: "How many people lost patience and walked. Each one is a failure for you, and the tenants remember."
    },
    {
        name: "Average wait",
        text: "How many seconds a delivered person stood waiting for a car before getting in. The lower, the better."
    },
    {
        name: "Send a car",
        text: "Right-click (on a phone: press and hold) a floor and a car goes there as soon as possible. Then it needs a moment to charge before you can do it again."
    },
    {
        name: "Difficulty",
        text: "The thin strip on top (on a computer: the tag next to the level name) tells how hard this run is. Easy is for discovering, Hard is for surviving."
    }
];

export const GlossaryPanel: React.FC = () => (
    <>
        <Small style={{ marginTop: SP[2] }}>What the words and numbers on the screen mean.</Small>
        <Faces style={{ gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))" }}>
            {TERMS.map(t => (
                <FaceCard key={t.name} seen style={{ textAlign: "left" }}>
                    <b>{t.name}</b>
                    <div style={{ margin: `${SP[1]}px 0` }}>{t.text}</div>
                </FaceCard>
            ))}
        </Faces>
    </>
);
