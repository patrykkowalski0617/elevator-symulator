import React, { useContext, useEffect, useMemo, useState } from "react";
import { BuildingContext, CarCountContext } from "../../context";
import FloorsStack from "../floors_stack/FloorsStack";
import { BuildingStyled } from "./BuildingStyled";
import Shaft from "../shaft/Shaft";
import { carW } from "../../layout";
import BuildingSky from "./BuildingSky";
import { Resolved } from "../../game/weather";
import Roof from "../roof/Roof";
import BuildingWeather from "./BuildingWeather";
import { Gardener } from "../floor/Gardener";
import { Cleaner } from "../floor/Cleaner";
import { useXmas, XmasRoof, XmasWalls } from "../xmas/Xmas";
import { FloorStyled, FloorBackdrop, FlatTint, EdgeShade } from "../floor/FloorStyled";
import { floorColor, floorEdgeColor } from "../../style_mixin";
import { FloorDrop, liftRoof } from "./FloorDrop";
import styled from "styled-components";

// the roof is lifted out of the way of a new floor that comes down (FloorDrop): a box of the size of the building that only moves it up
const RoofLift = styled.div<{ $lifting: boolean }>`
    position: absolute;
    inset: 0;
    pointer-events: none;
    animation: ${p => (p.$lifting ? liftRoof : "none")} 1900ms ease-in-out forwards;
`;

/**
 * TO DO
 * @Sizes to be removed and used from BuildingContext
 */
/** the building itself; the catalog shows small copies of it (demo = pixel height) */
export const BuildingView: React.FC<{ demo?: number; bare?: boolean; wx?: Resolved }> = ({ demo, bare, wx }) => {
    const real = useContext(BuildingContext);
    // a new floor of the game comes down from the sky first (FloorDrop): until it has landed, the building is drawn with the floors it had
    const [shown, setShown] = useState(real.numberOfFloors);
    const dropping = !demo && real.numberOfFloors === shown + 1 && shown > 0;
    useEffect(() => {
        if (demo || (real.numberOfFloors !== shown && real.numberOfFloors !== shown + 1)) {
            setShown(real.numberOfFloors); // the catalog, a restart, a stage played again: at once
        }
    }, [demo, real.numberOfFloors, shown]);
    const numberOfFloors = demo ? real.numberOfFloors : shown;
    const ctx = useMemo(() => ({ ...real, numberOfFloors }), [real, numberOfFloors]);
    const xmas = useXmas();
    // cars that are being taken out of service still stand in their shaft
    // bare (the weather preview): a plain facade, no cars and no shaft
    const carCount = useContext(CarCountContext);
    const numberOfCars = bare ? 0 : carCount;

    // Sizes
    const carWidth: string = `${carW()}px`;
    const floorWidth: string = ` calc((100% - ${carWidth} * ${numberOfCars}) / 2)`;

    // the catalog's small buildings get the light of their own hour too (windows and hall lamps need it)
    const Sky = BuildingSky;
    return (
        <BuildingContext.Provider value={ctx}>
        <BuildingStyled data-building="1" data-demo={demo ? "1" : undefined} numberOfFloors={numberOfFloors} demo={demo}>
            {demo && !bare ? null : (
                <RoofLift $lifting={dropping} style={{ ["--drop-h" as string]: `calc(100% / ${numberOfFloors} + 6px)` }}>
                    <Roof wx={wx} compact={!!bare} />
                </RoofLift>
            )}
            <Sky>
                {/* the new floor comes down inside the sky: its windows show the same sky as the windows of the floors */}
                {dropping ? <FloorDrop key={real.numberOfFloors} floors={real.numberOfFloors} shaftsW={`calc(${carWidth} * ${numberOfCars})`} onLanded={() => setShown(real.numberOfFloors)} /> : null}
                {xmas ? <XmasWalls numberOfFloors={numberOfFloors} /> : null}
                {xmas && !demo ? (
                    // the lights of the roof go up with the roof (RoofLift above)
                    <RoofLift $lifting={dropping} style={{ ["--drop-h" as string]: `calc(100% / ${numberOfFloors} + 6px)` }}>
                        <XmasRoof />
                    </RoofLift>
                ) : null}
                <FloorBackdrop>
                    {Array.from({ length: numberOfFloors }, (_, i) => {
                        const floorNumber = numberOfFloors - i - 1;
                        return (
                            <FloorStyled key={i} numberOfFloors={numberOfFloors} floorColor={floorColor({ numberOfFloors, floorNumber })}>
                                <EdgeShade
                                    style={{
                                        background: (edge => `linear-gradient(0deg, rgba(0, 0, 0, 0.16), transparent min(14%, 9px)), radial-gradient(ellipse 75% 120% at 50% 50%, transparent 45%, ${edge} 100%)`)(
                                            floorEdgeColor({ numberOfFloors, floorNumber })
                                        )
                                    }}
                                />
                                <FlatTint />
                            </FloorStyled>
                        );
                    })}
                </FloorBackdrop>
                <FloorsStack
                    side="left"
                    floorWidth={floorWidth}
                ></FloorsStack>
                {bare ? null : (
                    <Shaft
                        numberOfCars={numberOfCars}
                        carWidth={carWidth}
                        numberOfFloors={numberOfFloors}
                    ></Shaft>
                )}
                <FloorsStack
                    side="right"
                    floorWidth={floorWidth}
                ></FloorsStack>
                {bare ? null : <Gardener demo={!!demo} />}
                {bare ? null : <Cleaner demo={!!demo} />}
            </Sky>
            {demo ? null : <BuildingWeather />}
        </BuildingStyled>
        </BuildingContext.Provider>
    );
};

const Building: React.FC = () => (
    <>
        <BuildingView />
    </>
);

export default Building;
