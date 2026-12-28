import fs from "fs";
import path from "path";

// The photographs of the easter egg must be inside the bundle (the build inlines only images under 10000 bytes). A bigger one is a file of its own,
// fetched when the man is first drawn: he walks in without a head until it arrives.
test.each(["adas-face.png", "sasiad-face.png", "sasiad2-face.png"])("%s is small enough to be inlined", file => {
    expect(fs.statSync(path.join(__dirname, "../../assets/easteregg", file)).size).toBeLessThan(10000);
});
