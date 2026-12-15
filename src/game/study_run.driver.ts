import { runSlice } from "./studyslice";
test("study", () => {
    runSlice("a", [0,1,2], ["easy", "normal", "hard"], Number(process.env.STUDY_SEEDS || 10));
}, 3000000);
