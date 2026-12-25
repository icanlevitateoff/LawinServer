const fs = require("fs");
const path = require("path");

// The FishMP launcher turns the player's own songs into stations here: stations.json is a list of
// { id, title }, and every station has a folder called like its id with its stream.
const folder = path.join(__dirname, "..", "..", "radio");
const languages = ["ar", "de", "en", "es", "es-419", "fr", "it", "ja", "ko", "pl", "pt-BR", "ru", "tr", "zh-CN", "zh-Hant"];

// Someone else's music isn't ours to hand out, so only the computer it's on gets it
function isLocal(req) {
    return ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress);
}

function getStations(req) {
    if (!isLocal(req)) return [];
    try {
        const stations = JSON.parse(fs.readFileSync(path.join(folder, "stations.json"), "utf8"));
        return stations.filter(station => /^[A-Za-z]+$/.test(station.id) && typeof station.title == "string");
    } catch (err) {
        return [];
    }
}

// What the game's list of stations gets instead of ours, or null if the player has none
function getStationItems(req) {
    const stations = getStations(req);
    if (stations.length == 0) return null;

    return stations.map(station => ({
        "resourceID": station.id,
        "stationImage": "https://fortnite-public-service-prod11.ol.epicgames.com/images/lawinpfp.png",
        "_type": "RadioStationItem",
        "title": Object.fromEntries(languages.map(language => [language, station.title]))
    }));
}

module.exports = { folder, getStations, getStationItems };
