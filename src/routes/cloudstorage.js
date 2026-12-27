const Express = require("express");
const express = Express.Router();
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const functions = require("./../utils/functions");

express.use((req, res, next) => {
    // Get raw body in encoding latin1 for ClientSettings
    if (req.originalUrl.toLowerCase().startsWith("/fortnite/api/cloudstorage/user/") && req.method == "PUT") {
        req.rawBody = "";
        req.setEncoding("latin1");

        req.on("data", (chunk) => req.rawBody += chunk);
        req.on("end", () => next());
    }
    else return next();
})

// The contents of a CloudStorage file for this version of the game. The file list uses it too: its hash
// and length have to match what the game downloads
function ReadCloudFile(file, memory) {
    const name = path.basename(file);
    var ParsedFile = fs.readFileSync(file, "utf-8");

    if (name === "DefaultEngine.ini") {
        // Point XMPP at the port it really listens on (Config/config.ini [XMPP] port)
        if (functions.GetXmppPort() !== 80) {
            ParsedFile = ParsedFile.replace(/^([ \t]*ServerPort[ \t]*=[ \t]*)80(?=\r?$)/gm, `$1${functions.GetXmppPort()}`);
        }

        var ConsoleVariables = [];

        // Fixes kicks ingame on higher versions
        if (memory.season >= 23) ConsoleVariables.push("net.AllowEncryption=0");

        // The content beacon asks the game server for permission before joining. Our game server has none,
        // so the client cancels matchmaking with FailedToConnectToContentBeacon
        if (memory.season >= 22) {
            ConsoleVariables.push("FortMatchmakingV2.EnableContentBeacon=0");

            // The match opens it again on its own. Our game server takes that for a second login and kicks the first one ("Duplicate player")
            ConsoleVariables.push("Athena.EnableGameStateContentBeacon=0");
            ConsoleVariables.push("Athena.ConnectContentBeaconWhenDownloadedContentPresent=0");
        }

        if (ConsoleVariables.length > 0) ParsedFile = SetConsoleVariables(ParsedFile, ConsoleVariables);
    }

    // This hotfix on versions > 19.30 would cause player to be unable to go back to BR from STW
    if (name === "DefaultRuntimeOptions.ini" && 17.50 <= memory.build && memory.build <= 19.30) {
        ParsedFile += "\nbLoadDirectlyIntoLobby=false\n";
    }

    // Before travelling, seasons 22 and 23 ask the game server through a party beacon if it's ready. Ours has none,
    // so Play ended in a "Matchmaking error" (FailedToAcquireServerInitializationState)
    if (name === "DefaultRuntimeOptions.ini" && 22 <= memory.season && memory.season < 24) {
        ParsedFile += "\nbWaitForServerToBeInitializedBeforeTravelingFeatureEnabled=false\n";
    }

    return ParsedFile;
}

// Puts all [ConsoleVariables] in one section at the end. The launcher may have added a section of its own
function SetConsoleVariables(content, added) {
    var rest = [], variables = [], inside = false;

    content.split(/\r?\n/).forEach(line => {
        if (line.trim().startsWith("[")) inside = line.trim().toLowerCase() === "[consolevariables]";

        if (!inside) rest.push(line);
        else if (line.trim() && !line.trim().startsWith("[")) variables.push(line.trim());
    });

    const NameOf = (line) => line.split("=")[0].trim().toLowerCase();
    variables = variables.filter(line => !added.some(variable => NameOf(variable) === NameOf(line)));

    return `${rest.join("\n").trimEnd()}\n\n[ConsoleVariables]\n${variables.concat(added).join("\n")}\n`;
}

express.get("/fortnite/api/cloudstorage/system", async (req, res) => {
    const memory = functions.GetVersionInfo(req);

    if (memory.build >= 9.40 && memory.build <= 10.40) {
        return res.status(404).end();
    }

    const dir = path.join(__dirname, "..", "..", "CloudStorage")
    var CloudFiles = [];

    fs.readdirSync(dir).forEach(name => {
        if (name.toLowerCase().endsWith(".ini")) {
            const ParsedFile = ReadCloudFile(path.join(dir, name), memory);
            const ParsedStats = fs.statSync(path.join(dir, name));

            CloudFiles.push({
                "uniqueFilename": name,
                "filename": name,
                "hash": crypto.createHash('sha1').update(ParsedFile).digest('hex'),
                "hash256": crypto.createHash('sha256').update(ParsedFile).digest('hex'),
                "length": Buffer.byteLength(ParsedFile),
                "contentType": "application/octet-stream",
                "uploaded": ParsedStats.mtime,
                "storageType": "S3",
                "storageIds": {},
                "doNotCache": true
            })
        }
    });

    res.json(CloudFiles)
})

express.get("/fortnite/api/cloudstorage/system/:file", async (req, res) => {
    const memory = functions.GetVersionInfo(req);
    const file = path.join(__dirname, "..", "..", "CloudStorage", req.params.file);

    if (fs.existsSync(file)) {
        return res.status(200).send(ReadCloudFile(file, memory)).end();
    } else {
        res.status(200);
        res.end();
    }
})

express.get("/fortnite/api/cloudstorage/user/*/:file", async (req, res) => {
    try {
        if (!fs.existsSync(path.join(process.env.LOCALAPPDATA, "LawinServer", "ClientSettings"))) {
            fs.mkdirSync(path.join(process.env.LOCALAPPDATA, "LawinServer", "ClientSettings"));
        }
    } catch (err) {}

    res.set("Content-Type", "application/octet-stream")

    if (req.params.file.toLowerCase() != "clientsettings.sav") {
        return res.status(404).json({
            "error": "file not found"
        });
    }

    const memory = functions.GetVersionInfo(req);

    var currentBuildID = memory.CL;

    let file;
    if (process.env.LOCALAPPDATA) file = path.join(process.env.LOCALAPPDATA, "LawinServer", "ClientSettings", `ClientSettings-${currentBuildID}.Sav`);
    else file = path.join(__dirname, "..", "..", "ClientSettings", `ClientSettings-${currentBuildID}.Sav`);

    if (fs.existsSync(file)) {
        const ParsedFile = fs.readFileSync(file);

        return res.status(200).send(ParsedFile).end();
    } else {
        res.status(200);
        res.end();
    }
})

express.get("/fortnite/api/cloudstorage/user/:accountId", async (req, res) => {
    try {
        if (!fs.existsSync(path.join(process.env.LOCALAPPDATA, "LawinServer", "ClientSettings"))) {
            fs.mkdirSync(path.join(process.env.LOCALAPPDATA, "LawinServer", "ClientSettings"));
        }
    } catch (err) {}

    res.set("Content-Type", "application/json")

    const memory = functions.GetVersionInfo(req);

    var currentBuildID = memory.CL;
    
    let file;
    if (process.env.LOCALAPPDATA) file = path.join(process.env.LOCALAPPDATA, "LawinServer", "ClientSettings", `ClientSettings-${currentBuildID}.Sav`);
    else file = path.join(__dirname, "..", "..", "ClientSettings", `ClientSettings-${currentBuildID}.Sav`);

    if (fs.existsSync(file)) {
        const ParsedFile = fs.readFileSync(file, 'latin1');
        const ParsedStats = fs.statSync(file);

        return res.json([{
            "uniqueFilename": "ClientSettings.Sav",
            "filename": "ClientSettings.Sav",
            "hash": crypto.createHash('sha1').update(ParsedFile).digest('hex'),
            "hash256": crypto.createHash('sha256').update(ParsedFile).digest('hex'),
            "length": Buffer.byteLength(ParsedFile),
            "contentType": "application/octet-stream",
            "uploaded": ParsedStats.mtime,
            "storageType": "S3",
            "storageIds": {},
            "accountId": req.params.accountId,
            "doNotCache": true
        }]);
    } else {
        return res.json([]);
    }
})

express.put("/fortnite/api/cloudstorage/user/*/:file", async (req, res) => {
    try {
        if (!fs.existsSync(path.join(process.env.LOCALAPPDATA, "LawinServer", "ClientSettings"))) {
            fs.mkdirSync(path.join(process.env.LOCALAPPDATA, "LawinServer", "ClientSettings"));
        }
    } catch (err) {}

    if (req.params.file.toLowerCase() != "clientsettings.sav") {
        return res.status(404).json({
            "error": "file not found"
        });
    }

    const memory = functions.GetVersionInfo(req);

    var currentBuildID = memory.CL;

    let file;
    if (process.env.LOCALAPPDATA) file = path.join(process.env.LOCALAPPDATA, "LawinServer", "ClientSettings", `ClientSettings-${currentBuildID}.Sav`);
    else file = path.join(__dirname, "..", "..", "ClientSettings", `ClientSettings-${currentBuildID}.Sav`);

    fs.writeFileSync(file, req.rawBody, 'latin1');
    res.status(204).end();
})

module.exports = express;
