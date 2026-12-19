# Sidearm • developer edition

This private build enables all weapons and removes level requirements from daily challenge selection. Everyone using this build gets these privileges. Before sharing a normal player build, set developerBuild to false in progress.js.

A standalone mobile web game based on Gippetto315/Sidearm at 963c7a3e063dada4bf32c437b5fc199c4b6cada3. The original eight weapon images, weapon progression, daily challenges, icon and selected sounds come from that project. This is a replacement frontend with a new match engine. The public repository has not been updated. Keep the original project in version control if adopting this revision.

## Run

Serve this directory at the root of an HTTPS static site or in a GitHub Pages subdirectory. Use the same build on every phone. There is no install or build step. For local desktop review, run python3 -m http.server 8080 and open http://localhost:8080. Direct file previews do not provide the camera and module environment. Host .wasm as application/wasm and .mjs as JavaScript. Browser policies must allow WebAssembly, Workers, camera, orientation and PeerJS networking.

Select any card to see its stats. Tap the large image to inspect and compare. Test fire allows all weapons. Return to the equipped weapon for Play. Test fire and Play → Camera range use a passive moving disc. Allow motion and camera access, face forward, and turn and tilt the phone to line up the crosshair. Practice uses direction only and does not change XP. Career shows daily goals, medals and mastery. Local saves use sidearm.v1 in browser storage, scoped to each origin. Review progress will be separate from the original GitHub Pages site. Retain a backup of existing player data before adopting. The latest 40 games retain impact events. Older games keep summaries.

## Try an incoming throw on one iPhone

Open the site in Safari. Choose Play → Incoming throw → Use rear camera and allow access. Face a willing player standing opposite you or point at a clear space. The first throw plays automatically. Turn right during flight to move the object left out of view. Turn back before impact to see it further along its original path. Camera modes require motion data. The practice backdrop works without sensors. The effect source stays at the landing point. Smoke can still obscure vision while you are inside the cloud. Tap Frag, Smoke, or Pulse to replay from the receiving side. If camera access is blocked, choose Use practice range. This demonstration has a simulated opponent and never changes XP or match history.

## Review hits

Open Matches → Sample hit map for an example without playing. The Armory shortcut opens the latest detailed match with impacts or the demo. Select the player struck, tap a body zone, then step through the impacts using the arrows or timeline. The sample does not write to history. Direct hits show estimated placements in camera mode. Frag damage shows distance only.

## Impact lab

Use Play → Impact lab or open #impact-lab. The lab.js module animates a separate 3D training dummy. Tap a region or select it, drag to rotate, and use the timeline to scrub through the effect. A direct hit in a report can open the corresponding region. This is a generic animation for that region, with no medical model or personalized injury estimate.

## Play with friends

Use a deployment all participants can open. Private review links can require the owner's login. No account credentials need to be shared. Choose Play, Create room, and the match type. Others use Join room and the 6 digit code. The host starts once all players are ready. For another round, create a new code. Hosting ends if the host quits. The bundled PeerJS client uses its public signaling service and WebRTC. Internet is required for signaling. Network restrictions, NAT, and backgrounded phones can interrupt the match. There is no dedicated relay or reconnection service. This build is for trusted players. A client supplies the detected zone and the host resolves timing, ammunition, damage, and outcomes. No video is sent. Keep a browser tab active on each device.

Stand at the numbered positions in a clear circle with the selected diameter. During countdown face the center, holding each phone level at about chest height. Tap Center to recalibrate. Only the virtual arena allows drag aiming. Camera mode estimates two-dimensional body regions with the bundled MediaPipe pose model. It uses visible landmarks, the same centered crop as the video and angular matching to fixed player positions. Keep players in separate lanes. It cannot identify people or handle participants trading places reliably. Estimated FOV, camera height, sensor drift, occlusion and motion all affect alignment. No shared physical room mesh or wall collision is available. Avoid bystanders.

In camera play, aim the center crosshair by moving your phone and press Fire. The ammo counter reloads. Switch throwable type with the name button. Tap Throw for a straight throw over the arena diameter or drag up and sideways for a custom range and direction. Slide down to cancel. All players project the same time-stamped arc and area of effect. The receiving phone uses its own camera to align the launch with a visible wrist or shoulder. If tracking is unavailable, it uses the thrower’s assigned position. The initial adjustment fades during flight. An arrow points to an incoming throw outside the view. A countdown shows the sender and time to impact. Frag causes splash damage, smoke temporarily blocks shots and pulse briefly disables firing. Damage and the landing point come from the host. The game estimates physical alignment from calibrated positions and cannot map a room. The impact map is frontal and schematic. Limb hits are mapped along their segment. Area effects show distance only. No medical inference is possible from gameplay.

## Source map

- index.html and style.css provide the shell and responsive layout.
- progress.js adapts the original save and unlock tables. ui.js provides the Armory, controls, sound and settings.
- engine.js contains event resolution, virtual world physics and hit tests. match.js handles input, camera projection and display. rooms.js owns WebRTC connections, lobby and pose setup. report.js records XP, history and received hits.
- throws.js handles projection, flight effects, warnings and the one-phone preview. throw-models.js creates the three rotating objects rendered in viewmodel.js. If the 3D renderer is unavailable, a canvas fallback draws the objects. All phones must run this version of the room protocol (v4).
- assets/guns contains the original game images, displayed using CSS. assets/credits.json is the upstream attribution manifest and includes unused assets. The current recording credits are in Settings. The M9, 686 Plus, cap gun and Desert Eagle clips are CC0. Glock 17 uses glock17_01.wav by gezortenplotz, https://freesound.org/people/gezortenplotz/sounds/33452/ under https://creativecommons.org/licenses/by/3.0/ with trimming, mono conversion, level and fade edits. The Model 29 effect is a substitute. Retain the credits and vendor notices.
- The first-person overlay uses the compact GLB from the original game. Its animation tracks match the supplied Pistol-Animation.glb. The shared pistol model plays idle, fire, and separate reloading animations for partly full and empty magazines. Car detection and the old Supabase lobby are absent. The old and new lobby protocols cannot interoperate.

## Device acceptance before release

Check iPhone Safari camera permissions, first load, sound, safe areas and rotation. Compare both screens during crosshair and off-center taps, deliberately missed shots, smoke, self splash, center resets, disconnects and a timeout. Repeat with three or more players in fixed positions and test network changes. Confirm both phones show the same elimination and report timestamps. If free movement or room-scale collision is required, plan native shared spatial anchors and device calibration. Test with real devices before claiming physical accuracy.
