// Hue runs from red (ground floor) to violet (top floor) and stops there,
// so the top floor never looks like the ground floor again.
const MAX_HUE = 270;

const hueOf = (numberOfFloors: number, floorNumber: number) =>
    numberOfFloors > 1 ? (MAX_HUE / (numberOfFloors - 1)) * floorNumber : 0;

const floorColor = ({
    numberOfFloors,
    floorNumber
}: {
    numberOfFloors: number;
    floorNumber: number;
    s?: number | undefined;
    l?: number | undefined;
}) => `hsla(${hueOf(numberOfFloors, floorNumber)}, 30%, 30%, 0.7)`;

// the same hue, a little lighter: for the big number on the wall
export const floorNumberColor = ({
    numberOfFloors,
    floorNumber
}: {
    numberOfFloors: number;
    floorNumber: number;
}) => `hsla(${hueOf(numberOfFloors, floorNumber)}, 34%, 46%, 0.42)`;

export default floorColor;
