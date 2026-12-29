import { Dict } from "../types";
import { ui } from "./ui";
import { game } from "./game";
import { catalog } from "./catalog";
import { demos } from "./demos";
import { jokes } from "./jokes";
import { speech } from "./speech";
import { quarrels } from "./quarrels";
import { world } from "./world";

/** one file for each part of the game; a text is translated in one of them only (i18n.test.ts) */
export const PL_PARTS: { [part: string]: Dict } = { ui, game, catalog, demos, jokes, quarrels, speech, world };
export const PL: Dict = Object.assign({}, ...Object.values(PL_PARTS));
