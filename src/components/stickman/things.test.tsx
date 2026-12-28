import React from "react";
import ReactDOM from "react-dom";
import { act } from "react-dom/test-utils";
import StickMan from "./StickMan";
import { BuildingContext } from "../../context";

// what somebody carries does not vanish when he puts on headphones, sneezes, quarrels or jumps

const drawing = (data: any): number => {
    const host = document.body.appendChild(document.createElement("div"));
    act(
        () =>
            void ReactDOM.render(
                <BuildingContext.Provider value={{ numberOfFloors: 5, carWidth: 40 } as any}>
                    <StickMan data={{ lifeState: "wait-for-car", destination: 3, carId: null, placeInCar: null, floor: 0, side: "left", mood: "calm", ...data }} index={0} />
                </BuildingContext.Provider>,
                host
            )
    );
    const things = host.querySelectorAll("i[data-d], svg[data-d], svg[width='8'][height='9'], svg[viewBox='0 0 14 12']").length;
    ReactDOM.unmountComponentAtNode(host);
    host.remove();
    return things;
};

it("keeps his things through every behaviour", () => {
    let carriers = 0;
    for (let id = 1; id <= 60; id++) {
        const own = drawing({ id });
        carriers += own ? 1 : 0;
        ["music", "sniffle", "gas", "hop", "quarrel0", "quarrel1"].forEach(look => expect([id, look, drawing({ id, look })]).toEqual([id, look, own]));
    }
    expect(carriers).toBeGreaterThan(10);
});
