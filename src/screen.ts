// The building is as wide as the screen allows, and every car takes 64 px:
// on a phone fewer cars fit next to the lobbies.
export const isPhone = () => window.innerWidth <= 820;

export const maxCarsForScreen = () => {
    const w = window.innerWidth;
    return w < 480 ? 2 : w <= 820 ? 4 : 6;
};
