import React, { useContext } from "react";
import { BuildingContext, CarCountContext } from "../../context";
import FloorsStack from "../floors_stack/FloorsStack";
import { BuildingStyled } from "./BuildingStyled";
import Shaft from "../shaft/Shaft";
import { carW } from "../../layout";
import BuildingSky from "./BuildingSky";
import Roof from "../roof/Roof";
import { FloorStyled, FloorBackdrop, FlatTint, EdgeShade } from "../floor/FloorStyled";
import { floorColor } from "../../style_mixin";

/**
 * TO DO
 * @Sizes to be removed and used from BuildingContext
 */
/** the building itself; the catalog shows small copies of it (demo = pixel height) */
export const BuildingView: React.FC<{ demo?: number }> = ({ demo }) => {
    const { numberOfFloors } = useContext(BuildingContext);
    // cars that are being taken out of service still stand in their shaft
    const numberOfCars = useContext(CarCountContext);

    // Sizes
    const carWidth: string = `${carW()}px`;
    const floorWidth: string = ` calc((100% - ${carWidth} * ${numberOfCars}) / 2)`;

    // the catalog's small buildings get the light of their own hour too (windows and hall lamps need it)
    const Sky = BuildingSky;
    return (
        <BuildingStyled numberOfFloors={numberOfFloors} demo={demo}>
            {demo ? null : <Roof />}
            <Sky>
                <FloorBackdrop>
                    {Array.from({ length: numberOfFloors }, (_, i) => {
                        const floorNumber = numberOfFloors - i - 1;
                        return (
                            <FloorStyled key={i} numberOfFloors={numberOfFloors} floorColor={floorColor({ numberOfFloors, floorNumber })}>
                                <EdgeShade
                                    style={{
                                        background: (edge => `linear-gradient(0deg, rgba(0, 0, 0, 0.32), transparent min(14%, 9px)), linear-gradient(90deg, ${edge} 0, transparent min(16%, 100px), transparent max(84%, calc(100% - 100px)), ${edge} 100%)`)(
                                            floorColor({ numberOfFloors, floorNumber }).replace("30%, 30%, 0.7", "60%, 14%, 0.85")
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
                <Shaft
                    numberOfCars={numberOfCars}
                    carWidth={carWidth}
                    numberOfFloors={numberOfFloors}
                ></Shaft>
                <FloorsStack
                    side="right"
                    floorWidth={floorWidth}
                ></FloorsStack>
            </Sky>
        </BuildingStyled>
    );
};

const Building: React.FC = () => (
    <>
        <BuildingView />
    </>
);

export default Building;
