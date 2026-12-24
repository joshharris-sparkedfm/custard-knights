> **Out of date. Use this instead:** [the Steam page text](STEAM-PAGE.md) for what the game is today, and [the rights ledger](RIGHTS-LEDGER.json) for who made what. This file describes October.

> **October archive** · For current Windows builds and checks use the [live release plan](ART-TO-STEAM.md) and [checkout guide](CONTINUE.md). Steam upload files remain pending.

# Sales readiness — reconciled 12 October 2026

**Current exported version: 0.3.0-beta.5 for a private Windows friends beta. Public-sale sign-off is pending.** Use [PREVIEW-BUILD.md](PREVIEW-BUILD.md) for its exact runtime commit, archive hash and local launch path. [RESUME-CHECKPOINT.md](RESUME-CHECKPOINT.md) records development; [ROADMAP-STATUS.md](ROADMAP-STATUS.md) records every original ticket and the genuine engineering gaps. No Steam submission or public release is recorded. Developer/publisher is Sparked FM Ltd; GBP 7.99 / USD 9.99 remains a proposal, not a submitted price.

## Current scope and acceptance

| Area | Available in the preview | Remaining acceptance |
|---|---|---|
| Arena, story and Cup | Eight arena modes, six arenas, eight story encounters, three-round Cup; saved progression and earned cosmetics | Human first-session review, physical pads/Steam Input and final packaged journey on supported hardware |
| Character and combat presentation | Rounded knights, free saved closed/open visors, connected sword motion, authoritative contact cues | Human readability and responsiveness review; earlier controlled art checks are linked below |
| Difficulty and bots | Easy, Medium, Hard and STEVE in arena/story/faction; role and objective decisions reviewed | Human difficulty calibration and multi-seed balance; scripted success does not establish fun or fairness |
| Faction Front | Brawl, capture the flag and castle siege at 4v4, 20v20 and 50v50 total combatants; four roles and bot fill. A real browser plus99 scripted clients passed the local sample | Final timing/bandwidth acceptance, WAN and operating deployment. Anonymous session standings are unranked; private host-issued ratings/queues are implemented, with Steam identity and public competitive acceptance unfinished |
| Desktop | Beta.5 Windows x64 folder/ZIP; all 57 package entries and 73 friends files verified, ZIP integrity and actual EXE save/restart/launcher/relocation passed | Private Steam depot installation/update on a second PC; measured minimum specification; unsigned beta remains unsigned |
| Store and music | Artwork, actual-game captures, 41-second trailer; thirteen enabled cues including twelve native WAV exports and the menu MP3 | Final media selection/content survey, support contact, price approval, musical quality, loudness and loop listening checks |

Alpha.2's faction-only 32 MiB sprite cache improved one fixed-seed ten-second 100-combatant sample from 53.61 to 60.09 FPS. Exact software-canvas comparisons passed 1,044 cases and 34 browser interface/online checks passed. GPU readback has documented 1–2 channel-level rounding differences. These results are specific to the QA host, not minimum specifications. See [render-cache review](../qa/reviews/faction-render-cache-2026-10-09.md).

Independent Windows/Linux CI passed core and server tests; twelve full 100-bot browser matches covered all three faction modes and four profiles. Local native Node crashes remain unresolved. Separate server/client-process loads reached approximately 20 snapshots/sec, but minimum input delivery, receive stalls and 205–212 Mbps aggregate payload leave production timing and hosting acceptance incomplete. See [stability review](../qa/reviews/battle-stability-2026-10-09.md) and [process-load review](../qa/reviews/battle-process-load-2026-10-09.md). None of this is acceptance of a public 100-human service.

## Work required before sales

Beta.5 now supplies CK-04's optional local event/reporting foundation, with 11 module tests, 30 source and 30 packaged browser checks, and all six hosted CI jobs passing run 38220567804. It does not establish a human baseline, controlled experiment, retention or referral attribution. Testers may enable local recording and export a report; no automatic collection service is running.

The audit also found unfinished CK-04 product events/baseline, CK-05 onboarding experiment, CK-09 priority mixing/banner policy, CK-22 House Rules/chain-reaction prototype and CK-24 sharing/creator work. Their full requirements and distinction from conditional later ideas are recorded in [ROADMAP-STATUS.md](ROADMAP-STATUS.md). The current beta's completed movement, spawn, new weapon, guest-prediction and rare-event work is documented in the checkpoint; this does not complete those other tickets.

Alpha.3 fixes controller pause navigation and the packaged faction Origin rejection. Seven focused pause tests, 36 browser pad checks, 1260 exact wire comparisons and both hosted full suites (121 tests each) passed. A deployment container passed isolated CI health/custom-origin/delta checks; the HTTPS overlay is prepared but not deployed or TLS-tested. See [sales preparation review](../qa/reviews/sales-readiness-2026-10-09.md) and [deployment preparation](../deploy/README.md).

1. Close the recorded native-runtime and faction timing investigations, then freeze a candidate and retest only affected behavior plus a packaged launch/save journey. Record exact source/build identity and remaining known issues.
2. Complete [PLAYER-REVIEW.md](PLAYER-REVIEW.md) on actual people, physical controllers, another PC and separate networks. Fix observed blockers and record retests; measure supported minimum hardware.
3. Complete the faction service deployment/operating plan and distributed acceptance before promising hosted online faction battles. Complete Steam identity and public competitive policies/acceptance beyond the implemented private ladder if ranking remains a launch promise. Bot practice and anonymous session standings do not satisfy those promises.
4. Supply the public support contact; audition the installed soundtrack and finalize store copy/media against the frozen candidate. Existing artwork ownership and the existing Suno recording's commercial rights are already confirmed.
5. Complete Steam onboarding, real App/depot configuration, private-branch installation/update and store/build reviews. [STEAM-HANDOFF.md](STEAM-HANDOFF.md) gives the concrete sequence and current official timing sources. Fee payment, legal declarations, public pricing and publication require the owner's authorization for those final actions.

## Historical acceptance — version 0.2.2, 8–9 October 2026

Everything below records the earlier 0.2.2 candidate. References to "current" in this historical section mean that version's source freeze. These checks remain useful regression evidence but do not certify the later faction/difficulty/cache changes or the alpha.2 package. Detailed records remain in [GAMEPLAY-REVIEW.md](GAMEPLAY-REVIEW.md), [DESKTOP-ACCEPTANCE.md](DESKTOP-ACCEPTANCE.md) and [FACE-AND-GRIP-REVIEW.md](FACE-AND-GRIP-REVIEW.md).

The expanded release and requested animation/gameplay refinements are implemented and packaged in 0.2.2. See GAMEPLAY-REVIEW.md and DESKTOP-ACCEPTANCE.md. Joshua requires the Great Pudding War's first eight encounters, Custard Cup and six additional earned cosmetics alongside the original game; the earlier arena-only cutline is superseded. Developer/publisher: Sparked FM Ltd. Recommended price: £7.99 / US$9.99.

The 0.1.0 ZIP is the earlier arena-only test candidate. Version 0.2.2 is the current refined expanded candidate; its BUILD-INFO records the final source revision and package hash. A working candidate is not Steam approval or public release.

The owner selected the existing rounded character style and improved sword grip/motion. Version 0.2.2 includes both free saved visor options: closed by default, or open with small eyes recessed inside the helmet. The connected shoulder/elbow/wrist renderer and corrected shield glove are integrated with four complete new sprite roots. All six helmets, tint layers, capes, earned headgear, mount, victory poses and attack directions passed actual visual review. The independent blockier and large exposed-eye studies are superseded. See FACE-AND-GRIP-REVIEW.md. Controlled pose reviews are not human playtests.

Current character acceptance: 3,225 closed and 3,207 open grip assertions; 31 visor/controller/save/reload/loading checks; 41 actual-sprite and 41 classic animation/collision checks. The current source also passed 59 unit tests, 24 regressions and 25 live PeerJS checks. Mixed open/closed knights measured 60.0–60.2 FPS across six short arena samples on the documented host. Packaged offline/online/restart/relocation and eight desktop journey checks passed. All 35 packaged runtime payloads match source byte-for-byte; generated package metadata matches field-by-field. Both open sprite resolutions decode offline, and per-player visor choices/presets survive restart and relocation. The previous 0.2.1 ZIP remains available separately.

| Area | Implemented | Evidence / remaining work |
|---|---|---|
| Existing arenas/combat | Eight modes, six arenas, existing swordplay, bots, hazards and power-ups preserved; audio voices bounded and released | Latest expanded-source 72-match full suite completed without errors. Original 108-mode sweep passed. Expanded-source ten-minute real-time soak passed with four completed matches. The separate arena baseline hour passed with 27 completed matches. Current mixed-visor performance is 60.0–60.2 FPS across all six arenas on the documented QA host. |
| Local and online | Round-bound input/results, seat continuity, capacity, late joins, departures, guest outfit updates on rematch | 24 browser regressions and 25 live PeerJS checks pass on this machine; physical controllers and different networks remain external tests. |
| Great Pudding War | Eight authored encounters, winding map/story, spoons, assistance, checkpoints, Steve rescue, two-phase boss, playable final rescue | 22 unit tests, 49 engine checks and all eight normal encounters completed by real-input-only automated policy. Pause/resume checked. Human playtime/usability still unmeasured. |
| Custard Cup | Three rounds, human standings/ties, arena vote, ready-up, recorded-event awards, late-join policy | Six unit checks, fourteen Cup browser checks, live complete Cup and malformed/stale packet validation pass. |
| New collection | First reward choice, pinned goals, partial progress, two-scale previews, three presets and six authored cosmetics | Thirteen collection unit checks and 42 collection/integration/packet checks pass. Actual baked/classic costume renders inspected. Legacy ownership and campaign backups preserved. |
| Desktop delivery | Offline assets, restricted protocol, single instance, fresh install save directory, genuine process restart, relocation and SteamPipe preview generation | Source acceptance passes for campaign spoons/assistance, legacy kit, first cape choice, pinned partial progress, preset and settings. Packaged restart/relocation acceptance and offline smoke pass; all 35 runtime payloads match source byte-for-byte and generated package metadata matches field-by-field. |
| Store presentation | Eleven capsule/library/icon exports, actual gameplay screenshots, 41-second 1080p H.264/AAC trailer and revised copy | Art sizes and alpha verified; review sheet inspected. Steamworks account preview/submission still required. |
| Soundtrack | Twelve named slots, fallback routing and detailed Suno prompts | Only the existing commercially cleared menu theme recording is supplied. New songs still need Suno exports and listening checks. |

Combined unit suite: **59 passing tests** at current source freeze. Automated tests use isolated saves. Campaign integration uses controlled setup for collision cases; the separate input-only policy injects no combat damage or positions during play. Neither is a human playtest. Headless soak speakers are muted while the audio graph runs.

The baseline hour passed at 10:46 UTC with 27 completed matches and no captured browser errors, stopped animation frames or audio voice-limit violations. It started before the new formats were implemented and cannot certify them. The expanded ten-minute soak passed at 10:24 UTC. These runs exercise arena rendering/audio; campaign, Cup and collection have separate acceptance evidence.

Remaining release gates: Steam account/fee/bank/tax verification and App/depot IDs; private-branch installation on a second PC; physical controller and Steam Input testing; different-network online acceptance; measured minimum specifications; additional soundtrack exports; public support contact; final store content/price selection and Valve review/timing. Existing asset ownership and Suno commercial rights were confirmed by Joshua. New generated store art is recorded separately for the content survey.

No public publication, Steam fee payment or store price submission has been performed. The 30-minute follow-up continues remaining actionable preparation and reports meaningful changes rather than claiming launch approval.

Historical baseline: the final 0.2.1 source also passed its separate ten-minute real-time arena/audio soak with 4 completed matches. Animation validation passed 41 focused checks plus 24 browser regressions and 21 live PeerJS checks. Six packaged desktop journey checks passed, covering controller settings, wardrobe focus, couch joining, Cup focus and minimum-window layout. All 34 packaged runtime files match the frozen source. Human enjoyment, novice difficulty and physical hardware acceptance remain unmeasured.
