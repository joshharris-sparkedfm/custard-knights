# Custard Knights · 21 to 22 December 2026

Target 08:00 UK on Tuesday 22 December. The aim is a tested Windows candidate and a clear account of outstanding Steam requirements. [Current handoff](CONTINUE.md) · [Evidence and decisions](ART-TO-STEAM.md) · [Playtest tour](PLAYTEST.md)

## Pass order

Take the highest-value unfinished item. Each pass should leave a playable build. Record results and the next step at the end of the Steam plan. Advance the version for packaged gameplay changes. Prefer evidence from play over a count of features.

1. **Shield and co-op combat.** Beta 112 adds timed returns, ranged shield bashes, late reload taps, more reliable guest guard input, simultaneous co-op strikes and targeted boss warnings. [Compare the same bolt](../docs/timed-return.webp).
2. **Weapon feedback and practice.** Look at the existing ranged practice flow and the held equipment on the actual armour rig. Make the new return learnable through a voluntary encounter. Improve any weak projectile art, draw and reload poses at game scale. Test ordinary guards, a miss, a return at another opponent, rear shots, held fire, assisted input, fallback graphics and a remote view in a local pair. Keep player silhouettes clear and the arena free of aim circles.
3. **Oven Watch.** Review the early waves, recipe choices and breaks with one and two local seats. Good bots can still finish with an untouched oven. Compare unattended, unprepared and well-defended teams over the same seeds before tuning. Try an optional interception before each fifth-wave boss. A marked runner could deliver one wood early, deducted once from the standard payment. Preserve the reward if ignored. Verify the save boundary, wood cap and defeat paths. No extra mandatory buttons.
4. **Faction Front.** Compare all roles with Quick Brawl using the same input sequence. Check guard, dash, charges and mounted turns in the 100-slot case. Make objective contributions clear at match end. Check bot paths, defender advantage and recovery after a missed controller poll. Recheck charge and projectile timing on a delayed local pair.
5. **Stability, continuity and presentation.** Vary controller availability, window focus, restarts, returning from results, graphics loss and transitions between Siege, Oven Watch, story and wardrobe. Reproduce and isolate faults before changing behaviour. Review the campaign in order and compare current environments, animation and sound against the hooded scenes. Use original assets and the existing Blender sources. Preserve the choices at the bakery and return to the correct brawl house.

## Through Beta 145

The shield lesson, crossbow, Oven Watch breach response and wood runner have packaged checks in [loops 347–350](ART-TO-STEAM.md). [Loops 351–353](ART-TO-STEAM.md) cover Faction Front charge and guard parity, protecting teammates and match contributions. Loop 354 fixes an unwanted rematch and a repeated controller input on leaving Siege. The original crash remains open. Loop 355 brought the promised cook back into the fight and tested both story paths. Loop 356 fixed the third cut across sword modes. [See the launch and the measured difference](../docs/third-cut.webp). Loop 357 tested a moving chase and fixed dropped taps, clicks and unwanted heavy releases. [See the results](../docs/tempo.webp). Loop 358 added a user choice after a sustained desktop hang. A real Windows relaunch with a simulated stall and synthetic choices reopened the saved hall. Loop 359 added [teammate parries](../docs/cover.webp) and separated crowded health bars. Loop 360 keeps the [actual posed armour visible](../docs/scrum.webp) through larger opponents in Quick Brawl, Story and Oven Watch. Faction Front already draws your knight last.

Loop 361 separates [crowded seat markers, health, lives and ammo](../docs/plates.webp). The previous Windows build had overlapping markers or health bars in 100 of 280 staged positions. Beta 127 passed all 280 on both renderers.

Loop 362 added [the landing thrust](../docs/landing.webp) with a ranged weapon. A tap commits one blade strike. Holding fire from before the dash resumes shooting. Both renderers passed 35 arena cases and two 100-slot Siege rehearsals. [Guerrilla on connecting ranged and close combat](https://blog.playstation.com/2021/12/06/horizon-forbidden-west-outsmart-your-enemies/) informed this direction.

Loop 363 improves [armour in live fights](../docs/armour-detail.webp). Each local player gets a larger cell when space allows. All 100 WebGL slots still fit. The software renderer keeps the thin cape and sword surfaces, softens the silhouette and restores house colours. The four-seat software timing probe took longer.

Loop 364 brought the median for four moving local knights plus four bots from 14.8 to 11.3 ms in an isolated software drawing test. The 48 local poses and army image matched exactly. The 100 active software case still needs work.

Loop 365 made [Steve’s ride](../docs/biscuit-run.webp) a chance to chain dashes through the bells. Winning the optional Biscuit Test changes the film dialogue and earns one return at the most recent gate per attempt. The main route remains playable without training. [Rebel Wolves on consequences across quests](https://blog.playstation.com/2026/04/28/choices-and-consequences-in-the-blood-of-dawnwalker-out-september-3/) offers a useful design reference.

Loop 366 gives [shield contacts](../docs/shield-response.webp) distinct sound, motion and direction. Both software and WebGL passed the contact checks. The delayed Brawl pair replayed a shield bash with the correct lock and no extra spark or sound.

Loop 367 gives a [clean melee answer](../docs/riposte.webp) a shared 1.5-second window. The first strike against a parried hen now works immediately. A delayed guest no longer recovers a broken shield twice as fast as the host.

Loop 368 protects the [Oven Watch checkpoint](../docs/keep-watch.webp) against two simultaneous Confirm presses and keeps Choose another battle in Siege setup. The crew can see an affordable defence, a gate to cover or a boss tactic before resuming. Both save and menu tests use synthetic pads. The Beta 134 scripted keyboard route completed all eight encounters and played through 18 scenes including homecoming. It restored Angel Delight for Brawl with no runtime errors. See build/night/film134/journey.json on the review PC. The 16-minute Beta 133 tour also passed.

Loop 369 lets two or three local defenders [set the formation](../docs/gate-guard.webp) by taking posts before each wave. See build/night/formation134/series.json and build/chapel/formation135/series.json on the review PC for 24 runs per version. Prepared pairs did well. Check the higher death count in the no-building challenge with human players.

Loop 370 gives all shields a [one-time bomb return](../docs/bomb-return.webp) using Block + Swing. The old deadline, damage and blast size remain. Check build/chapel/bat136 and batcpu136 against build/night/base136. Rehearse with `node qa/venue-review.cjs build/bomb-check --packaged --bomb-return`. [Blizzard’s deflection description](https://overwatch.blizzard.com/en-us/heroes/genji/) is a reference for choosing the direction of a returned projectile. Do not copy character art, names or moves.

Loop 371 brings [Bomb volley](../docs/volley-school.webp) to How to play. Practice a safe return first, then turn left to hit Rose. [Santa Monica Studio’s encounter design](https://blog.playstation.com/2019/02/01/how-god-of-war-created-its-greatest-challenge/) informed the increasing difficulty. Repeat with `node qa/venue-review.cjs build/volley --packaged --bomb-school --small --software`. Brawl and Siege share the wick and natural ember treatment.

Loop 372 reproduced and fixed [accidental unpause and quit](../docs/controller-pause.webp). Recheck with `node qa/venue-review.cjs build/pause-test --packaged --pause-wake` and the separate `--faction-recovery` run. [The Gamepad specification](https://www.w3.org/TR/gamepad/#dom-gamepad-index) describes index reuse. A same-model swap with no gap or event may be indistinguishable. The original crash is still open.

Loop 373 gives the Bomb Bag and Returning Croissant [distinct releases](../docs/throw-release.webp). The fitted prop disappears on the fire tick. Travelling shots start at the glove and the arm continues through the throw. Both local peer suites passed.

Loop 374 adds [catch and dash](../docs/catch.webp). Follow the crumbs, face the pastry and tap Block on the return. A clean catch restores a spent dash once. Reflection transfers the catch to the defender. [Counterplay Games’ discussion of shield timing](https://blog.playstation.com/?p=341389) informed the timing review. Repeat the courtyard tests with `node qa/venue-review.cjs build/catch --packaged --catch-study`.

Loop 375 reproduced [a freeze in Story and Films](../docs/scene-rescue.webp). Recover the picture independently from captions and controls. Repeat with `node qa/venue-review.cjs build/cutscene --packaged --story-fault` and again with `--software`. Test a graphics reset separately with `--packaged --context-loss --restore-stage`. [Canvas reset](https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/reset) clears nested drawing state after an interrupted paint. The original Windows crash remains unconfirmed.

A separate hour of real-time bot play started at 00:44 UK on preserved Beta 141. Check `build/night/tour141/tour.json` after 01:44 or on a failure. Record the final result in the Steam plan. This cycles through the menu, Oven Watch, Brawl and 100-slot Faction Front. It does not require the current dist directory.

Loop 376 gives both side gates [advance notice of boss calls](../docs/boss-calls.webp) and lets someone near the boss delay a single call with a bash. Repeat with `node qa/venue-review.cjs build/side-gates --packaged --side-gates` on each renderer. [Subset Games on visible threats](https://subsetgames.com/itb.html) informed the decision to show conditional flocks before players spend wood.

Loop 377 reproduced [an unwanted heavy after a bash](../docs/bash-hold.webp). Recheck with `node qa/venue-review.cjs build/bash --packaged --guard-hold` and repeat with `--software`. Across 132 trials, 94 failed on Beta 142. Both renderers passed all 132 on Beta 143. A fresh tap still attacks.

Loop 378 reproduced [a missing checkpoint and unsaved coins](../docs/watch-retry.webp) on the last wave. Verify the fix with `node qa/venue-review.cjs build/reward --packaged --watch-reward` and repeat with `--software`. The test rejects individual storage operations in an isolated profile and checks the receipts again after reload. [The HTML standard](https://html.spec.whatwg.org/multipage/webstorage.html#dom-storage-setitem-dev) covers a refused write.

Loop 379 gave the Custard Cannon [one bank off masonry](../docs/bank-shot.webp). [The angle of impact](https://worldoftanks.eu/en/content/guide/newcomers-guide/how_to_survive/) informed the distinction between a skip and a splat. Custard skips at 45 degrees to the wall or shallower, including a keyboard diagonal. Use `node qa/venue-review.cjs build/bank --packaged --cannon-study` on both renderers and repeat the local paired Brawl test. [Blender source](../art/blender/cannon_flight.py) includes export instructions.

Next try a playable bank shot and shield return lesson in the existing practice space. Let the player see why a straight shot fails. Preserve every map, house, reward and controller setting on exit. Verify repeated attempts and pausing during flight. Avoid adding more setup steps to Quick Brawl.

Review [Electron’s window events](https://www.electronjs.org/docs/latest/api/browser-window#event-unresponsive) and [renderer events](https://www.electronjs.org/docs/latest/api/web-contents#event-render-process-gone). Keep the isolated restart test and fake timers for repeated unresponsive signals, a recovery and a renderer exit. The original crash remains open. Review [combat developers on weapon impact](https://blog.playstation.com/?p=370399) and [Guerrilla on communicating combat timing](https://blog.playstation.com/2021/12/06/horizon-forbidden-west-outsmart-your-enemies/) for the animation and sound pass. Keep the wave 10 and 15 human playtests open. The automated rehearsals use scripted seats and the same six seeds for comparison.

## Verification window

From 07:20 UK freeze gameplay changes. Verify the merged source in an independent checkout. Install locked dependencies, run the full tests, package Windows, check assets and restart with an isolated profile. Verify the portable ZIP against the extracted files and retain the previous verified build. Run the highest-risk packaged checks that fit the window. Record failures or incomplete checks explicitly. Confirm both the game revision and final documentation revision against GitHub.

## Steam release status

- The packaged Windows game, test harnesses and artwork can be reviewed privately. Use [Valve's release process](https://partner.steamgames.com/doc/store/releasing) to track store presence, pricing and build approvals. [Valve's review guidance](https://partner.steamgames.com/doc/store/review_process) recommends submitting the store page at least seven business days ahead.
- Validate all advertised modes with physical controllers, a second lower-spec PC and authorised remote players. Confirm the intermittent crash, music rights and listening review, final store assets, content disclosures, signing and approvals. Track live tests separately from scripted clients and bots.
- The Steam App ID and Windows depot remain deferred. No Steam upload, release or public test host is part of this pass.

## Design references

[Riot's counterplay discussion](https://www.leagueoflegends.com/en-us/news/dev/quick-gameplay-thoughts-may-14/) informed the trade-off between guarding and firing. [Photon's input guidance](https://doc.photonengine.com/fusion/v2/manual/input/player-input) is useful when testing short taps across simulation ticks. The [Gamepad API exception](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/getGamepads#exceptions) explains one reproducible interruption. [Valve's co-op pacing talk](https://cdn.fastly.steamstatic.com/apps/valve/2009/GDC2009_ReplayableCooperativeGameDesign_Left4Dead.pdf) is a reference for the next Horde balance review.
