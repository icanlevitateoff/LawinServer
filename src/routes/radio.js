const Express = require("express");
const express = Express.Router();
const path = require("path");
const radio = require("./../utils/radio");

express.get("/:station/:file", (req, res, next) => {
    const { station, file } = req.params;
    if (!/^[A-Za-z0-9_]+\.(blurl|mpd|mp4|m4s)$/.test(file) || !radio.getStations(req).some(other => other.id == station)) return next();

    res.sendFile(path.join(radio.folder, station, file), (err) => {
        if (err && !res.headersSent) next();
    });
})

module.exports = express;
