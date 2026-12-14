import React from "react";
import { RoofWrap, RoofShape, Eave } from "./RoofStyled";

/** just a roof: wider than the building, with an overhanging eave */
const Roof: React.FC = () => (
    <RoofWrap>
        <RoofShape />
        <Eave />
    </RoofWrap>
);

export default Roof;
