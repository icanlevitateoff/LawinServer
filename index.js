const Express = require("express");
const express = Express();
const fs = require("fs");
const path = require("path");

express.use(Express.json({ limit: "5mb" }));
express.use(Express.urlencoded({ limit: "5mb", extended: true }));
express.use(Express.static(path.join(__dirname, "public")));

// One line per request, for the launcher's logs
if (process.env.LAWIN_REQUEST_LOG !== "0") {
    express.use((req, res, next) => {
        // The game server reports its state every few seconds
        if (req.path.startsWith("/fishmp/")) return next();
        res.on("finish", () => console.log(`[HTTP] ${req.method} ${req.originalUrl} -> ${res.statusCode}`));
        next();
    });
}

require("./src/utils/renamelocker")();

fs.readdirSync(path.join(__dirname, "src", "routes")).forEach((fileName) => {
    if (fileName.endsWith(".js")) {
        express.use(require(`./src/routes/${fileName}`));
    }
});

const port = process.env.PORT || 3551;
express.listen(port, () => {
    console.log("LawinServer started listening on port", port);

    require("./src/xmpp/xmpp");
}).on("error", (err) => {
    if (err.code == "EADDRINUSE") console.log(`\x1b[31mERROR\x1b[0m: Port ${port} is already in use!`);
    else throw err;

    process.exit(0);
});

try {
    if (!fs.existsSync(path.join(process.env.LOCALAPPDATA, "LawinServer"))) fs.mkdirSync(path.join(process.env.LOCALAPPDATA, "LawinServer"));
} catch (err) {
    // fallback
    if (!fs.existsSync(path.join(__dirname, "ClientSettings"))) fs.mkdirSync(path.join(__dirname, "ClientSettings"));
}

// if endpoint not found, return this error
express.use((req, res, next) => {
    var XEpicErrorName = "errors.com.lawinserver.common.not_found";
    var XEpicErrorCode = 1004;

    res.set({
        'X-Epic-Error-Name': XEpicErrorName,
        'X-Epic-Error-Code': XEpicErrorCode
    });

    res.status(404);
    res.json({
        "errorCode": XEpicErrorName,
        "errorMessage": "Sorry the resource you were trying to find could not be found",
        "numericErrorCode": XEpicErrorCode,
        "originatingService": "any",
        "intent": "prod"
    });
});
