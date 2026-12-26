# FishMP changes

This fork tracks [Lawin0129/LawinServer](https://github.com/Lawin0129/LawinServer) and is the
backend the FISH launcher embeds. Changes on top of upstream:

- Matchmaking sends its states without artificial delays (from Project Reboot's copy).
- The XMPP and matchmaker port comes from `Config/config.ini` (`[XMPP] port`, 80 by default);
  the matchmaker's `serviceUrl` and the `ServerPort` served in `DefaultEngine.ini` follow it.
  Ports below 1024 need root on most Linux systems.
- Season 26 and later get `FortMatchmakingV2.EnableContentBeacon=0`, so Play doesn't wait for a content
  beacon, which our game server doesn't have.
- All `[ConsoleVariables]` go to season 23 and later in one section, since 26.30 only applied the last one, and
  the CloudStorage file list gives the hash and size of what is really sent.
- One log line per request (`[HTTP] METHOD url -> status`); `LAWIN_REQUEST_LOG=0` turns it off.
- `public/` is served relative to the server, not the working directory.
- Car radio: the launcher puts the player's own songs in `radio/` as stations (`src/utils/radio.js`). They replace the
  Party Royale station, which has no stream, and only go to the computer the server runs on.
- `scripts/build-windows.sh` builds `dist/lawinserver-windows-x64.zip`: `lawinserver.exe` is
  Node.js with a tiny single-executable entry (`scripts/sea-main.js`) that runs `index.js` from
  the folder it sits in, so the files stay editable. CI builds it on every push and publishes it
  to the `rolling` release from `main`:
  https://github.com/icanlevitateoff/LawinServer/releases/latest/download/lawinserver-windows-x64.zip
