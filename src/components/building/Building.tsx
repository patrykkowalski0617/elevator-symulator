import React, { useContext } from "react";
import { BuildingContext, ShaftContext } from "../../context";
import FloorsStack from "../floors_stack/FloorsStack";
import { BuildingStyled } from "./BuildingStyled";
import Shaft from "../shaft/Shaft";
import StickManForm from "../form_stickman/FormStickMan";
import Automation from "../automation/Automation";

/**
 * TO DO
 * @Sizes to be removed and used from BuildingContext
 */
const Building: React.FC = () => {
    const { numberOfFloors, creatingStickMan } = useContext(BuildingContext);
    // cars that are being taken out of service still stand in their shaft
    const numberOfCars = useContext(ShaftContext).sim.cars.length;

    // Sizes
    const carWidth: string = "64px";
    const floorWidth: string = ` calc((100% - ${carWidth} * ${numberOfCars}) / 2)`;

    return (
        <>
            {typeof creatingStickMan === "number" ? (
                <StickManForm floorNumber={creatingStickMan} />
            ) : null}
            <BuildingStyled>
                <Automation />
                <FloorsStack
                    role={"enter-floor"}
                    floorWidth={floorWidth}
                ></FloorsStack>
                <Shaft
                    numberOfCars={numberOfCars}
                    carWidth={carWidth}
                    numberOfFloors={numberOfFloors}
                ></Shaft>
                <FloorsStack
                    role={"exit-floor"}
                    floorWidth={floorWidth}
                ></FloorsStack>
            </BuildingStyled>
        </>
    );
};

export default Building;
