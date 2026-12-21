# Play with a second PC • Beta 83

[Matching Windows game](../build/Steam-chapel/Custard-Knights-0.3.0-beta.83-Windows.zip) • [Build checksums](../build/Steam-chapel/manifest.json). Keep the game folder intact after extraction. The ordinary room test needs no dedicated Faction Front host. A working room does not verify the separate Faction Front server.

[Trial 83](../build/Steam-highhall/trials/83/timing/report.json) used two clients on one PC with artificial jitter. The three matches resynchronised. A remote test is still open. Check both testers have the same archive. Its SHA-256 starts with `42e2a9f90b8273b2`.

## A ten-minute test for two people

1. Put the same private Windows ZIP on two PCs. Extract it on both PCs before launching Custard Knights.exe. Use home broadband on one PC and a phone hotspot with mobile data on the other. A friend in another household can use their normal connection.
2. Choose **Play with Friends → Online room** on both computers. On the first PC select **Host a room**. Share the five-character code privately. On the second PC enter the code and select **Join**.
3. Wait until the names appear. Beside the other player's name, **Direct** means the two devices found a path to each other. **Relay** means traffic travels through a TURN service. The number in ms is the network round trip. It can take a few seconds to appear.
4. Select **Start the brawl**. Try a normal swing, a held swing, a dash into a thrust and blocking. Finish the round. Check the winner and score on both PCs. Rematch twice and reverse who hosts a new room.
5. In a separate test match, have the host leave. Check the guest can retry without receiving an incorrect win. If the room fails to open, try changing the host. Some network pairs need a configured relay. Keep the firewall enabled.
6. Record the build, time with time zone, host and guest network types, Direct or Relay, approximate ms, mode, arena, last action and both outcomes. For a crash include the recovery message and whether the save loaded after restart. Leave out names, room codes, addresses and credentials.

## Operator notes

Ordinary rooms use public signalling and direct connectivity by default. For a managed relay, supply short-lived CK_TURN_URL, CK_TURN_USER and CK_TURN_CREDENTIAL environment variables at process launch on both PCs. The URL accepts comma-separated turn or turns URIs with optional UDP or TCP transport. Close any earlier instance first. Keep credentials out of the repository and the archive. CK_RELAY_ONLY=1 disallows direct fallback. Remove these variables from the test session when done.

Run `node qa/turn-test.cjs --packaged --remote` with those environment variables for an operator-provided relay and two profiles on this PC. For the local fixture, first run `npm install --prefix build/ember/turnlab --ignore-scripts --no-audit --no-fund node-turn@0.0.6` and then `node qa/turn-test.cjs --packaged`. Neither of these runs substitutes for two independent networks.

Faction Front uses a separate WebSocket service. See [private server setup](../deploy/README.md). Use a matching revision on an authorised server with a secure WebSocket endpoint. Test 8, 40 and 100 seats, record input timing and reconnect, and check both clients finish with the same score. A room code only exercises ordinary online play.
