import React from "react";
import StickMan from "../stickman/StickMan";

type StickManSetProps = {
    data: {
        id?: number;
        mood?: string;
        side?: string;
        frac?: number;
        floor?: number;
        vip?: boolean;
        kind?: string;
        patience?: number;
        cheers?: number;
        cheerReady?: boolean;
        bags?: boolean;
        paint?: boolean;
        parcel?: boolean;
        look?: string;
        lifeState: string;
        destination: number;
        carId: number | null;
        placeInCar: number | null;
    }[];
};

const StickManSet = ({ data }: StickManSetProps) => {
    // single stickman states: wait-for-car / get-into //// in-car-0 / get-off //// wait-for-dead

    return (
        <>
            {data.map((item, index) => (
                <StickMan key={item.id !== undefined ? item.id : index} data={item} index={index} />
            ))}
        </>
    );
};

export default StickManSet;
