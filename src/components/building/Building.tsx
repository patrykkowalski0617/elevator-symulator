import React, { useContext } from "react";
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

/**
 * TO DO
 * @Sizes to be removed and used from BuildingContext
 */
/** the building itself; the catalog shows small copies of it (demo = pixel height) */
export const BuildingView: React.FC<{ demo?: number; bare?: boolean; wx?: Resolved }> = ({ demo, bare, wx }) => {
    const { numberOfFloors } = useContext(BuildingContext);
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
        <BuildingStyled data-building="1" data-demo={demo ? "1" : undefined} numberOfFloors={numberOfFloors} demo={demo}>
            {demo && !bare ? null : <Roof wx={wx} compact={!!bare} />}
            <Sky>
                {xmas ? <XmasWalls numberOfFloors={numberOfFloors} /> : null}
                {xmas && !demo ? <XmasRoof /> : null}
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
    );
};

const Building: React.FC = () => (
    <>
        <BuildingView />
    </>
);

export default Building;
