// Development only: a tiny local endpoint that stores play logs in ./playlogs
// (see src/game/telemetry.ts). Nothing leaves this machine.
const fs = require("fs");
const path = require("path");

module.exports = function(app) {
    const dir = path.join(__dirname, "..", "playlogs");
    app.post("/__playlog", (req, res) => {
        let size = 0;
        const chunks = [];
        req.on("data", c => {
            size += c.length;
            if (size > 8 * 1024 * 1024) {
                req.destroy();
                return;
            }
            chunks.push(c);
        });
        req.on("end", () => {
            try {
                const data = JSON.parse(Buffer.concat(chunks).toString("utf8"));
                const id = String(data.id || "").replace(/[^0-9]/g, "") || String(Date.now());
                fs.mkdirSync(dir, { recursive: true });
                fs.writeFileSync(path.join(dir, id + ".json"), JSON.stringify(data));
                res.statusCode = 204;
            } catch (e) {
                res.statusCode = 400;
            }
            res.end();
        });
    });
};
