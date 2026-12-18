// Entry point of the Windows lawinserver.exe (a Node.js single executable application).
// The server's files sit next to the executable, so load them from disk: they keep their
// real __dirname, and Config, CloudStorage and profiles stay editable.
const { createRequire } = require("node:module");
const path = require("node:path");

const root = path.dirname(process.execPath);
createRequire(path.join(root, "index.js"))("./index.js");
