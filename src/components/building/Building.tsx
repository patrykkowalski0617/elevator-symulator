import React, { useContext } from "react";
import { BuildingContext, CarCountContext } from "../../context";
import FloorsStack from "../floors_stack/FloorsStack";
import { BuildingStyled } from "./BuildingStyled";
import Shaft from "../shaft/Shaft";
import Automation from "../automation/Automation";
import { CAR_W } from "../../layout";
import BuildingSky from "./BuildingSky";
import Roof from "../roof/Roof";
import ModeSwitch from "../roof/ModeSwitch";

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
    const carWidth: string = `${CAR_W}px`;
    const floorWidth: string = ` calc((100% - ${carWidth} * ${numberOfCars}) / 2)`;

    // the catalog's small buildings stay in daylight
    const Sky = demo ? React.Fragment : BuildingSky;
    return (
        <BuildingStyled numberOfFloors={numberOfFloors} demo={demo}>
            {demo ? null : <Roof />}
            <Sky>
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
        <ModeSwitch />
        <BuildingView />
        <Automation />
    </>
);

export default Building;
