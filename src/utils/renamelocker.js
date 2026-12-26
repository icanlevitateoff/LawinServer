const fs = require("fs");
const path = require("path");

// The locker presets that come with a new profile used to be called LawinServer. Updates keep the player's saved
// profiles, so rename them there too. Names that players chose themselves stay.
module.exports = () => {
    for (const name of ["athena.json", "campaign.json"]) {
        const file = path.join(__dirname, "..", "..", "profiles", name);

        try {
            const profile = require(file);
            let changed = 0;

            for (const item of Object.values(profile.items || {})) {
                for (const key of ["locker_name", "display_name"]) {
                    if (item.attributes && item.attributes[key] === "LawinServer") {
                        item.attributes[key] = "Project FISH";
                        changed++;
                    }
                }
            }

            if (changed > 0) {
                fs.writeFileSync(file, JSON.stringify(profile, null, 2));
                console.log(`Renamed ${changed} locker presets in ${name}`);
            }
        } catch (err) {
            console.log(`Could not rename the locker presets in ${name}: ${err.message}`);
        }
    }
}
