const functions = require("../utils/functions");
const gameserver = require("./gameserver");

module.exports = async (ws) => {
  // create hashes
  const ticketId = functions.MakeID().replace(/-/gi, "");
  const matchId = functions.MakeID().replace(/-/gi, "");
  const sessionId = functions.MakeID().replace(/-/gi, "");

  Connecting();
  Waiting();
  Queued();

  // Players stay queued until the game server takes them. Cancelling closes the connection
  let lastUpdate = Date.now();
  while (!(await CanJoin())) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    if (ws.readyState !== ws.OPEN) return;

    if (Date.now() - lastUpdate >= 10000) {
      lastUpdate = Date.now();
      Queued();
    }
  }
  if (ws.readyState !== ws.OPEN) return;

  SessionAssignment();
  Join();

  async function CanJoin() {
    try {
      return await gameserver.IsJoinable();
    } catch (err) {
      console.log(`Could not check the game server: ${err.message}`);
      return true;
    }
  }

  function Connecting() {
    ws.send(
      JSON.stringify({
        payload: {
          state: "Connecting",
        },
        name: "StatusUpdate",
      })
    );
  }

  function Waiting() {
    ws.send(
      JSON.stringify({
        payload: {
          totalPlayers: 1,
          connectedPlayers: 1,
          state: "Waiting",
        },
        name: "StatusUpdate",
      })
    );
  }

  function Queued() {
    ws.send(
      JSON.stringify({
        payload: {
          ticketId: ticketId,
          queuedPlayers: 0,
          estimatedWaitSec: 0,
          status: {},
          state: "Queued",
        },
        name: "StatusUpdate",
      })
    );
  }

  function SessionAssignment() {
    ws.send(
      JSON.stringify({
        payload: {
          matchId: matchId,
          state: "SessionAssignment",
        },
        name: "StatusUpdate",
      })
    );
  }

  function Join() {
    ws.send(
      JSON.stringify({
        payload: {
          matchId: matchId,
          sessionId: sessionId,
          joinDelaySec: 1,
        },
        name: "Play",
      })
    );
  }
};
