import React, { useContext, useEffect, useState } from "react";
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
import { FloorDrop } from "./FloorDrop";
import styled from "styled-components";

// what stays whole while the place of a new floor is empty (BuildingStyled: data-room): it is not a box of its own, only a mark
const Keep = styled.div.attrs({ "data-keep": "" })`
    display: contents;
`;

/**
 * TO DO
 * @Sizes to be removed and used from BuildingContext
 */
/** the building itself; the catalog shows small copies of it (demo = pixel height) */
export const BuildingView: React.FC<{ demo?: number; bare?: boolean; wx?: Resolved }> = ({ demo, bare, wx }) => {
    const real = useContext(BuildingContext);
    // a new floor of the game: the building takes its new size at once, with the place of the new floor empty, and then the floor comes down
    // from the sky into it (FloorDrop). `shown` is the number of floors that are really there (the new one only once it has landed)
    const [shown, setShown] = useState(real.numberOfFloors);
    const dropping = !demo && real.numberOfFloors === shown + 1 && shown > 0;
    useEffect(() => {
        if (demo || (real.numberOfFloors !== shown && real.numberOfFloors !== shown + 1)) {
            setShown(real.numberOfFloors); // the catalog, a restart, a stage played again: at once
        }
    }, [demo, real.numberOfFloors, shown]);
    const numberOfFloors = real.numberOfFloors;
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
        <BuildingStyled data-building="1" data-demo={demo ? "1" : undefined} data-room={dropping ? "" : undefined} numberOfFloors={numberOfFloors} demo={demo}>
            {demo && !bare ? null : (
                <Keep>
                    <Roof wx={wx} compact={!!bare} />
                </Keep>
            )}
            <Sky>
                {/* the new floor comes down inside the sky: its windows show the same sky as the windows of the floors */}
                {dropping ? (
                    <Keep>
                        <FloorDrop key={real.numberOfFloors} floors={real.numberOfFloors} shaftsW={`calc(${carWidth} * ${numberOfCars})`} onLanded={() => setShown(real.numberOfFloors)} />
                    </Keep>
                ) : null}
                {xmas ? <XmasWalls numberOfFloors={numberOfFloors} /> : null}
                {xmas && !demo ? (
                    <Keep>
                        <XmasRoof />
                    </Keep>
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
            {demo ? null : (
                <Keep>
                    <BuildingWeather />
                </Keep>
            )}
        </BuildingStyled>
    );
};

const Building: React.FC = () => (
    <>
        <BuildingView />
    </>
);

export default Building;
