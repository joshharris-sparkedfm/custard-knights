> **Historical record.** Use the [current handoff](CONTINUE.md) for the latest verified build, setup, remaining work and playtest status. Dates, build links and work schedules below belong to this earlier review.

# Custard Knights | Windows private playtest

**Beta 83 · Embers · 18 December 2026 · Private playtest**

[Play on this PC](../build/Steam-chapel/extracted/Custard%20Knights-win32-x64/Custard%20Knights.exe) · [Windows ZIP](../build/Steam-chapel/Custard-Knights-0.3.0-beta.83-Windows.zip) · [One-minute film](../build/Steam-chapel/Embers-Tour.mp4) · [341 comparisons](../build/Steam-chapel/index.html) · [Offline review ZIP](../build/Steam-chapel/Custard-Knights-Review-83.zip)

Extract the game ZIP completely and run **Custard Knights.exe** from its folder. Keep the neighbouring files with it. The separate review ZIP opens with **index.html** in a browser. It contains the gallery, both films and the guides. Neither archive was published.

[Watch two defenders complete Oven Watch](../build/Steam-chapel/Two-Bakers.mp4) · [Verification summary](../build/Steam-chapel/checks.json)

This extra 36-second film is separate from the review ZIP. It follows a single automated two-seat run, from sharing wood to the supper after Motherclukka. The game clock and defence costs ran normally. Captures were recorded at fixed steps. The soundtrack is Run Little Chicken Run.

### First ten minutes

1. In **Quick Brawl**, change houses. Look for custard, rice with jam and pink Angel Delight on the three helmets. Try the same knight on foot and mounted. Check the sword tip as you turn, block and thrust.
2. Open **Play with Friends → Horde**. Press **F** and **J** on a shared keyboard to join. Choose **Quick Brawl → Horde** for a solo run with three bot allies. The [illustrated guide](../build/Steam-chapel/Oven-Watch.html) shows how to spend wood, pick recipes and recover the kitchen.
3. Swing at a build site between waves. Use Block and Swing at a defence during a wave to stoke it. Lure Sergeant Peck into a wall on wave 5. Break the coop on 10. Save a charge for Motherclukka and her hens on 15. Check that two people can read the same warning in a crowd.
4. Try **Faction Front**. Use the familiar movement, swing, guard and dash inputs, then check the objective and house progress on the war table. This local test does not require a public host.

### Story and art

Play as a Custard Knight. Help Pip at the pantry, decide what to do with the bun, then see who turns up for supper. Your brawl house is kept separately. The [ending film contains spoilers](../build/Steam-chapel/The-Seventh-Place.mp4).

The [gallery](../build/Steam-chapel/index.html) opens in the Great Hall. Drag the divider or select a version. The first 48 seconds of the [film](../build/Steam-chapel/Embers-Tour.mp4) compare Beta 65 with Embers, including the six arenas and Siege. The last 12 seconds show the three bosses. The captures use staged inputs and a fixed time step. Captures for later additions start at the earliest matching build listed on the button.

### What is verified

- [Game files](../build/Steam-chapel/manifest.json), [viewer files](../build/Steam-chapel/review-manifest.json) and [offline restart](../build/Steam-chapel/extracted-check.log). Extracted game files match the staged build byte for byte.
- [532 tests](../build/chapel/unit83d.log). Automated rounds completed 48 map and mode combinations on each graphics path, repeated with movement and attacks. Menu stress covered 288 returns. [Full film playback](../build/chapel/cinema83/journey.json) ran all 17 story sequences. [The two-seat script](../build/chapel/party83/party.json) cleared every wave on normal game timers.
- [Local timing](../build/Steam-highhall/trials/83/timing/report.json) used two clients on one machine and simulated jitter for 8, 40 and 100 actors. [Injected graphics loss](../build/chapel/stress83/series.json) recovered six times. [A forced renderer exit](../build/chapel/forced83d.log) restored the wave 6 kitchen after reopening.
- [Outfit checks](../build/chapel/uniform83.log) covered 120,637,440 combinations of rendered parts and 13,056 direct comparisons. The [wardrobe viewer](../build/Steam-chapel/Wardrobe.html) has 20,640 rendered samples of the matching Beta 82 rig. Visual review was selective.

The [16-minute Embers soak](../build/chapel/soak83/summary.md) completed 19 matches. [The latest 30 outfit sheets](../build/chapel/grid-check83.json) all passed the silhouette check. A faint line at the top of a few small samples needs review on another graphics device.

### What still needs people

Play on [two independent networks](RELAY-PLAYTEST.md) and try physical controllers. Disconnect a controller while a room is pending, then reclaim the seat and retry. Check whether the recovery card covers the connection message. In the pause menu Down can focus Quit. Press Left for Options. Report any accidental exits. Try the oven with a friend and see whether a fortified kitchen needs more pressure in the last five waves.

The original intermittent crash still needs reproduction on the affected system. Record the last inputs, timing, display mode, number of players, map and wave. Check the [release plan](ART-TO-STEAM.md) before considering Steam distribution. No depot or upload files were prepared.

## Beta 65 • Reference build

[Play the extracted Windows game](../build/Steam-canter/extracted/Custard%20Knights-win32-x64/Custard%20Knights.exe) • [Private Windows ZIP](../build/Steam-canter/Custard-Knights-0.3.0-beta.65-Windows.zip) • [Watch the sword comparison](../build/Steam-canter/Mounted-Combat.mp4) • [Compare the HUD](../build/Steam-canter/index.html) • [Verification](../build/Steam-canter/checks.json) • [Two-PC guide](RELAY-PLAYTEST.md)

The film uses both versions of the rider rig in a staged slow-motion close-up with the same timing, camera and kit. The gallery has a draggable comparison of the knockout HUD in all three Faction Front modes. Keep the extracted folder intact. The earlier Beta 64 package and its evidence are preserved separately.

In Beta 65 the nine previously faint mounted poses clear the visibility threshold. [Contact and rider checks](../build/canter/capacity/contact.json) covered parties up to 128 actors. The [shared knockout display](../build/canter/returns/down-siege-1280.png) replaces the repeated countdown. [Six graphics resets](../build/canter/series/series.json) recovered without allocating another WebGL context. The original intermittent crash is still unconfirmed.

All 490 tests passed. Automated play completed both routes through homecoming, all 48 map and mode pairings on each renderer, 288 returns to the hall, and local two-client matches at 8, 40 and 100 actors. Both outfit sweeps passed. Hold for independent networks, physical pads, lower-spec hardware, further crash investigation and release clearance. The detailed evidence below belongs to the previous package.

## Beta 64 • 17 December 2026 • Prior build

[Watch the 41-second tour](../build/Steam-highhall/Across-the-Kingdom.mp4) · [Explore 87 views](../build/Steam-highhall/index.html) · [Download the Windows game](../build/Steam-highhall/Custard-Knights-0.3.0-beta.64-Windows.zip) · [Take the gallery and four films offline](../build/Steam-highhall/Custard-Knights-Review-64.zip)

## Where to start

On this PC the [verified extracted game](../build/Steam-highhall/extracted/Custard%20Knights-win32-x64/Custard%20Knights.exe) is ready. On another PC extract the full Windows ZIP. Open **Custard Knights.exe** inside the extracted folder. Keep the files together. The gallery ZIP is separate and opens with **index.html** after extraction. Both are private.

* **Story** follows a Custard Knight. Six guests, seven places and a missing spoon lead from the banquet to a bakery short of flour. Watch what happens to the bread on the crossing. Pip and Alf remember different things at the last table. **Films** lets you revisit scenes without erasing your campaign.
* **Quick Brawl** lets you fight for Custard Knights, Rice Pudding or Angel Delight. Switch sides, then go back to the hall. Your knight takes the middle and the other houses move to the wings. **Play with Friends** uses the same company.
* **Wardrobe** holds a new selection facing you, turns to show a cape and demonstrates a blade. The chicken appears when you select its skin. Pick armour to see your knight again.
* **Faction Front** uses the familiar swing, held swing, block and dash. Try a landing thrust, shield bash and the mount controls. The objective and battlefield change between Brawl, Capture the Flag and Siege.

## What changed in the five-hour pass

| Area | Result | Evidence |
| --- | --- | --- |
| Character rendering | Shared live 3D cast, CPU rendering when WebGL drops out, distinct faction armour, new hand and saddle work, aligned blades, drawn bows and arrows. | [Rendering comparisons](../build/lantern/cast-compare.json) · [Nine hard-to-read strikes](../build/lantern/bladeClose64/faint.png) |
| Art and menus | Blender-built landscapes, arena props, chapter sets and a gilded hall plinth. The hall now waits for a complete frame before replacing the previous view. | [Hall before and after](../build/Steam-highhall/index.html) · [Wardrobe](../build/lantern/trio/wardrobe-helm.png) |
| Campaign | A rescue after the first win, the missing sacks, Bran’s bread, the mill and a return to the seventh place. Earlier story and combat edits show the sequence. | [Prologue](../build/Steam-tide/The-Seventh-Place.mp4) · [The Last Oven](../build/Steam-tally/The-Last-Oven.mp4) · [Rind in combat](../build/Steam-rally/The-Marshals-Spoon.mp4) |
| Fighting | Read a guard’s blade and Rind’s actual spoon during wind-up. The ground signals the damaging blast. Common input prompts and a brass score strip carry through to Faction Front. | [Combat frames](../build/lantern/cues) · [Battlefields](../build/Steam-highhall/front-views.jpg) |
| Multiplayer | Short taps survive between ticks, stale inputs expire, kits and mounts replicate, and clients can recover after losing a state update. | [Paired runs](../build/Steam-highhall/trials/summary.json) · [Two-PC instructions](RELAY-PLAYTEST.md) |
| Stability | Renderer context, scene and actor diagnostics plus a recovery route to the menu. A forced crash reopened in a new process with the isolated save intact. | [Recovery result](../build/lantern/recovery.log) · [Restart from extracted ZIP](../build/Steam-highhall/extracted-check.log) |

## What passed on the packaged game

* [Five real-time runs](../build/Steam-highhall/endurance.json) covered 287 minutes, 358 completed matches and 516,589 frames across Betas 37, 43, 49, 56 and 64. The [final build](../build/lantern/endurance/soak-status.json) accounted for 19 minutes, 24 matches and 34,196 frames. No captured script errors, loss of rendering context or spontaneous crashes appeared in that run. The [Windows query](../build/Steam-highhall/faults.json) returned no matching fault.
* 489 automated tests passed. The package check matched 177 staged files. All [23 different music files](../build/Steam-highhall/soundtrack-check.json) decoded from the extracted build, totalling 66 minutes 13 seconds. The tour uses **Banners of Buttergold** over fixed-step footage. The earlier story excerpts are silent. These edits do not measure real-time performance.
* A keyboard pilot completed the campaign through homecoming as Custard Knights on [Pip’s path](../build/lantern/direct/journey.json) and [Alf’s path](../build/lantern/softplay/journey.json). On returning to Brawl, Angel Delight and Rice Pudding respectively were still selected. A further two runs checked [Bran](../build/lantern/pip64/journey.json) and [Stirling](../build/lantern/stirling64/journey.json). All four won eight encounters. [See the first rescue](../build/Steam-highhall/pip-rescue.jpg).
* All 48 standard mode and map pairings finished on [WebGL](../build/lantern/rounds/rounds.json) and [software rendering](../build/lantern/softfields/rounds.json). All 48 also received a thumbnail review. The opening hall, Quick Brawl and Friends passed at seven sizes per renderer. Across [two minutes on each renderer](../build/Steam-highhall/hall-watch.jpg), all three helmet samples remained visible for 7,240 frames after loading. This does not cover every device or the first paint.
* The [wardrobe](../build/lantern/cloth/matrix.json) and [faction](../build/lantern/gear/matrix.json) sweeps checked 120,637,440 automated samples against 13,056 direct comparisons. Human visual review covered selected cases. Nine of 6,048 weapon poses gave a very small visible blade on horseback. No weapon disappeared entirely in the pixel check.
* All [36 numbered two-client trials](../build/Steam-highhall/trials/summary.json) passed at 8, 40 and 100 actors. Three of the initial 16 logged a GPU warning after the final battle passed. None of the 20 traced shutdowns reproduced it. The 95th percentile from release to first sampled server heavy attack was 125 ms with fixed delay and 178 ms with variable delay. The server sampler observed 102 of 108 releases. Client checks confirmed all 108. These are local measurements.
* 432 menu-to-match transitions included 72 entries into 100-actor practice. Every sampled transition returned to the hall. [Normal](../build/lantern/jump64/transitions.json) · [WebGL retained memory](../build/lantern/retained64/transitions.json) · [Software retained memory](../build/lantern/retainedSoft64/transitions.json).
* The Windows ZIP is 874,758,121 bytes. All 73 files matched the [manifest](../build/Steam-highhall/manifest.json) before and after extraction. SHA-256 `613609cd1c383a365962dff801e49a37a70e44134ade9283bbfca6f2b61e9208`.

## Steam release gates

1. **Crash investigation.** The reported spontaneous crash is unresolved. Retain the renderer report, build, time and last action if it returns. Separate injected recovery tests from unexpected failures. Check the GPU warning from the paired test during shutdown on ordinary Windows hardware.
2. **Real internet play.** Run [the two-PC test](RELAY-PLAYTEST.md) on independent connections. Compare winners after rematches, reverse the host and exercise disconnects. Verify Faction Front separately against a matching authorised WebSocket service. Local delay tests cannot establish WAN reliability.
3. **Hardware and art.** Check physical controllers, slower integrated graphics, compact screens in a crowded siege and those nine mounted poses in motion. Compare the final runtime view to the films. Keep the current version private until these checks are complete.
4. **Release administration.** Verify distribution rights and soundtrack credits, final store assets, app and depot identifiers and Steam launch checks. Steam upload files remain deferred. Nothing was published.

[Full work log and release plan](ART-TO-STEAM.md) · [Build verification results](../build/Steam-highhall/checks.json)
