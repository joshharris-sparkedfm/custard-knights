# Custard Knights on another PC

The source, compiled game art, local soundtrack, desktop shell, tests, Blender scripts and gameplay data are versioned together. The game needs no cloud generation service to run. A checkout has no personal progress, Steam credentials, installed dependencies or previous test output. Old links under build refer to local evidence. Regenerate results in a fresh directory.

## Windows

Install Git and Node.js 24 with npm. Use PowerShell in the folder where you want the project.

```powershell
git clone https://github.com/joshharris-sparkedfm/custard-knights.git
Set-Location custard-knights
npm.cmd ci
npm.cmd test
npm.cmd start
```

Close the game before packaging. Electron's installer and the first packaging run may need internet access to obtain dependencies.

```powershell
npm.cmd run package:win
node tests/desktop-package.cjs
node tests/desktop-acceptance.cjs "dist/Custard Knights-win32-x64/Custard Knights.exe"
```

Keep the entire Windows folder together. A plain browser can open index.html. Use the packaged harness for canvas capture because local file security can block canvas export.

## Bring progress to a new PC

On the first PC open Wardrobe, scroll down to the collection and choose **Export progress backup**. Move the JSON privately to the other PC and choose **Import progress backup** in the same panel. Keep the backup outside the checkout. The backup includes story progress, coins, earned items and the four outfits. Settings and the current Cup are local to that device.

## What to check first

- Try Quick Brawl with Rice Pudding or Angel Delight. Story follows Custardia and restores your brawl choice afterwards.
- Try Play with Friends, then Horde. Join using F and J. Spend shared wood between waves and fight bosses on waves 5, 10 and 15.
- With Chrome installed, run the simulated online recovery check. The script uses a temporary profile and fake peers by default. Do not use the live option for an offline test.

```powershell
node qa/online-recovery-browser.cjs build/retry --drop-pad
node qa/keyboard-route.cjs build/story --packaged --moments --truce --spoon
node qa/keyboard-route.cjs build/keys --packaged --moments --invite --bran --truce
node qa/keyboard-route.cjs build/films-full --packaged --cinema --invite --bran --truce
node qa/venue-review.cjs build/ring --packaged --flour-keys
node qa/venue-review.cjs build/watch --packaged --two-bakers
node qa/venue-review.cjs build/workshop --packaged --workshop
node qa/venue-review.cjs build/coop --packaged --siege-coop
node qa/venue-review.cjs build/coop-cpu --packaged --siege-coop --software
node qa/venue-review.cjs build/first-win --packaged --pennant-path
node qa/venue-review.cjs build/first-win-small --packaged --pennant-path --small --software
node qa/venue-review.cjs build/all-fronts --packaged --pennant-tour --rice-guard
node qa/venue-review.cjs build/parley --packaged --parley
node qa/venue-review.cjs build/parley-small --packaged --parley --small --software
node qa/venue-review.cjs build/whistle --packaged --after-whistle
node qa/venue-review.cjs build/films --packaged --inserts
node qa/venue-review.cjs build/films-cpu --packaged --inserts --software
node qa/venue-review.cjs build/restore --packaged --context-loss --restore-stage
node qa/venue-review.cjs build/retry-cast --packaged --context-loss --cast-retry
node qa/venue-review.cjs build/light --packaged --portrait-light
node qa/venue-review.cjs build/light-cpu --packaged --portrait-light --software
node qa/venue-review.cjs build/cloth --packaged --kitchen-capes
node qa/venue-review.cjs build/cloth-cpu --packaged --kitchen-capes --software --small
node qa/venue-review.cjs build/on-foot --packaged --armour --grid
node qa/venue-review.cjs build/horse --packaged --armour --grid --pony
node qa/venue-review.cjs build/steve --packaged --armour --grid --steve
node qa/venue-review.cjs build/edges --packaged --blade-visibility
node qa/venue-review.cjs build/house-presets --packaged --house-presets
node qa/venue-review.cjs build/hall-poses --packaged --hall-poses
node qa/venue-review.cjs build/hall-cpu --packaged --hall-poses --software
node qa/venue-review.cjs build/hall-watch --packaged --hall-watch
node qa/venue-review.cjs build/parry-input --packaged --parry-input
node qa/venue-review.cjs build/recover-pad --packaged --faction-recovery
node qa/controls-remap-browser.cjs build/controls
node qa/venue-review.cjs build/route-art --packaged --doorways
node qa/venue-review.cjs build/inside --packaged --interiors
node qa/venue-review.cjs build/muster --packaged --muster-preview
node qa/venue-review.cjs build/skills --packaged --cast-skills
node qa/venue-review.cjs build/card-retry --packaged --stall-cards
node qa/venue-review.cjs build/oven --packaged --oven-watch --hearth
```

The community scenery and actor hooks are retained as fallback assets. The main chapter uses the lit Blender set and live cast. The planter collision bounds are shared. The existing detailed actor atlases take priority over the older community walk sheets. Blender source experiments can need local intermediates for rebaking. Shipped art is already present.

## Stress mode changes on Windows

After packaging, use a fresh output directory. This runs a local simulation with separate progress. Each visit lasts about 16 seconds in Quick Brawl or 100-player bot practice and 36 seconds in Horde to include the first attack. The harness leaves via the menu and records samples in tour.json. Visits are partial rounds. The check expects a working WebGL 2 renderer.

```powershell
$env:CK_SOAK_MINUTES='65'
node qa/venue-review.cjs build/mixed --packaged --soak-build --mixed
Remove-Item Env:CK_SOAK_MINUTES
```

## Repeat the local multiplayer timing tests

After packaging, use two isolated Electron clients. The first test simulates a guest receiving delayed, repeated and missing data. The second runs a local server and a delay proxy on loopback. It tests two clients with bots, different kits, riding, combat and rejoining. Both commands wait for Electron and keep the output channel open in PowerShell.

```powershell
node -e "require('node:child_process').execFileSync(require('electron'),['qa/paired-brawl.cjs','build/pair-check'],{windowsHide:true})"
node -e "require('node:child_process').execFileSync(require('electron'),['qa/paired-front.cjs','--trial=112','--saddle','--jitter','--no-stills','--drain'],{windowsHide:true})"
```

Check `build/pair-check/report.json` and `build/Steam-highhall/trials/112/jitter/report.json` for empty error lists and successful rejoining in all three Faction Front modes. For a new capture, change the output name and trial number. These tests leave actual internet connections and controller hardware unverified.

## Inspect every suit across the three houses

After packaging, use Chrome on a WebGL 2 PC. The following commands create a separate [fitting room](../docs/fitting-room.webp) with local files. Allow at least 7 GB for the captures and the assembled copy. Use fresh output folders. The review needs no account, server or player save.

```powershell
node qa/venue-review.cjs build/front-foot --packaged --armour --outfits
node qa/venue-review.cjs build/front-horse --packaged --armour --outfits --pony
node qa/venue-review.cjs build/front-steve --packaged --armour --outfits --steve
node qa/venue-review.cjs build/back-foot --packaged --armour --outfits --reverse
node qa/venue-review.cjs build/back-horse --packaged --armour --outfits --pony --reverse
node qa/venue-review.cjs build/back-steve --packaged --armour --outfits --steve --reverse
node qa/outfit-book.cjs build/FittingRoom build/front-foot build/front-horse build/front-steve build/back-foot build/back-horse build/back-steve
node qa/venue-review.cjs build/check-room --check-outfit-book build/FittingRoom
Start-Process build/FittingRoom/index.html
```

Select a helmet, visor, plume, metal, weapon, shield and cape. Compare the same kit on all three houses. Switch mount and turn the cast around. Bookmark the page to reopen that selection or record the outfit number, mount and side when reporting a defect. The portraits enlarge small gameplay captures. Open the linked sheet to see the original size. Keep the whole FittingRoom folder together if moving it to another PC.

The checks cover visible area and stray pixels on every tile at two fixed angles with the house colours. Some crests replace the plume. Pets, arbitrary tints, movement and the quality of individual details need separate review. The fitting room is a QA tool and ships separately from the game.

## Release checks still open

Try real gamepads, independent networks, a lower-spec Windows PC and the reported intermittent crash. Review store, content and signing requirements before launch. Steam upload files are deferred. See [the live plan](ART-TO-STEAM.md).
