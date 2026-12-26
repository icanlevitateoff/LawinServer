// Whether players can join the game server right now, so that nobody is sent to one that's still loading or
// in the middle of a match.

const dgram = require("dgram");
const fs = require("fs");
const path = require("path");
const iniparser = require("ini");

const Loopback = ["127.0.0.1", "localhost", "::1"];
// The game server reports every 3 seconds. Without a report for this long, it's gone
const ReportLifetime = 12000;

let report = null;

// Read again every time, because the launcher changes it when it starts another server
function GetGameServer() {
    const config = iniparser.parse(fs.readFileSync(path.join(__dirname, "..", "..", "Config", "config.ini")).toString());
    return { ip: config.GameServer.ip, port: Number(config.GameServer.port) };
}

// state: "loading", "open" (players can join) or "closed" (the match has started or is over)
function SetReport(state, port) {
    if (!["loading", "open", "closed"].includes(state) || !Number.isInteger(port)) return false;

    if (!report || report.state != state) console.log(`The game server on port ${port} is ${state}`);
    report = { state, port, time: Date.now() };
    return true;
}

// Whether a program on this computer has the UDP port open
function IsListening(port) {
    return new Promise((resolve) => {
        const socket = dgram.createSocket("udp4");
        socket.once("error", (err) => {
            socket.close();
            resolve(err.code == "EADDRINUSE" || err.code == "EACCES");
        });
        socket.bind({ port, address: "0.0.0.0", exclusive: true }, () => socket.close(() => resolve(false)));
    });
}

async function IsJoinable() {
    const server = GetGameServer();

    // Nobody tells us about a server on another computer
    if (!Loopback.includes(server.ip)) return true;

    if (report && report.port == server.port && Date.now() - report.time < ReportLifetime && report.state != "open") return false;

    // One that doesn't report is joinable once it listens. One that did can be gone since, when the launcher restarts it
    return IsListening(server.port);
}

module.exports = {
    Loopback,
    GetGameServer,
    SetReport,
    IsJoinable
}
