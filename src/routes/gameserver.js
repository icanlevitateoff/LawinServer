const Express = require("express");
const express = Express.Router();
const gameserver = require("./../matchmaker/gameserver");

// The game server on this computer says whether players can join it. Only this computer may
express.post("/fishmp/api/gameserver/state", (req, res) => {
    const address = (req.socket.remoteAddress || "").replace(/^::ffff:/, "");
    if (!gameserver.Loopback.includes(address)) return res.status(403).end();

    const body = req.body || {};
    res.status(gameserver.SetReport(body.state, body.port) ? 204 : 400).end();
})

module.exports = express;
