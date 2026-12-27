# FishMP changes

This fork tracks [Lawin0129/LawinServer](https://github.com/Lawin0129/LawinServer) and is the
backend the FISH launcher embeds. Changes on top of upstream:

- Matchmaking has no artificial delays, but keeps players queued until the game server on this computer takes them
  (`src/matchmaker/gameserver.js`). The server posts `{"state": "loading" | "open" | "closed", "port": 7777}` to
  `/fishmp/api/gameserver/state` every 3 seconds. One that doesn't is joinable once its port is open, and one on
  another computer always is. `[GameServer]` is read again for every match.
- The XMPP and matchmaker port comes from `Config/config.ini` (`[XMPP] port`, 80 by default);
  the matchmaker's `serviceUrl` and the `ServerPort` served in `DefaultEngine.ini` follow it.
  Ports below 1024 need root on most Linux systems.
- Season 21 and later get the content beacon switched off, for Play and in the match, since our game server
  doesn't have one. Seasons 21 to 23 also don't ask a party beacon if the server is ready.
- All `[ConsoleVariables]` go to season 21 and later in one section, and the
  CloudStorage file list gives the hash and size of what is really sent.
- One log line per request (`[HTTP] METHOD url -> status`); `LAWIN_REQUEST_LOG=0` turns it off.
- `public/` is served relative to the server, not the working directory.
- Car radio: the launcher puts the player's own songs in `radio/` as stations (`src/utils/radio.js`). They replace the
  Party Royale station, which has no stream, and only go to the computer the server runs on.
- `scripts/build-windows.sh` builds `dist/lawinserver-windows-x64.zip`: `lawinserver.exe` is
  Node.js 26 LTS (supported until April 2029) with a tiny single-executable entry (`scripts/sea-main.js`) that runs `index.js` from
  the folder it sits in, so the files stay editable. CI builds it on every push and publishes it
  to the `rolling` release from `main`:
  https://github.com/icanlevitateoff/LawinServer/releases/latest/download/lawinserver-windows-x64.zip
- The texts and pictures players see say Project FISH (login message, news, shop, tournament, quest pages), in the same
  languages as before.
