# Christmas

MerryPost is a Secret Santa app with private gift exchanges and Christmas party games.

Run `npm ci` and `npm start` with Node 20+ and open http://localhost:3186. The host participates in the draw. Add 2–59 friends by name. Use Copy link next to each friend and send it directly to that person. Save your own host link privately. The single draw locks everyone’s assignment. Links work before and after the draw.

## Host access

Choose Host login to create or manage groups. The host password covers Secret Santa groups and game visibility settings. The separate bot admin PIN still applies. Host sessions expire after eight hours or server restart. Sign out on shared devices. Personal guest links need no password. Host links also require login.

The configured local server reads the salted password hash from DATA_DIR/host-hash. On a fresh deployment, set HOST_PASSWORD from a secret store before starting the server or supply the private hash file in the data volume. Host access stays disabled without a credential. For local testing, sign in via localhost on the host computer. Use HTTPS for remote hosting.

## Hosting for friends

Run one instance behind HTTPS with persistent storage. For Docker, build with `docker build -t merrypost .` and run with `docker run -d -e HOST_PASSWORD --restart unless-stopped -v merrydata:/data -p 127.0.0.1:3186:3000 merrypost`. Point your HTTPS reverse proxy at port 3186 and open the public address before copying invites. Apply request limits at the proxy. For native Node, set PORT and DATA_DIR as needed (defaults 3186 and ./data). Keep data out of public/.

This is for trusted groups. Only the host can add people or copy links for other members. Anyone with a private link can act as that participant. The server operator can read exchange files including private tokens, notes and assignments. Delete the relevant data file after the event to retire it. No email delivery or password recovery.

## Tests

Run `npm ci`, `npx playwright install chromium`, then `npm test`. Tests use temporary exchange storage.

Fonts and icons are vendored in public. See licenses/.





## Personal links

The guest URL grants full access without a password. The host can reopen any member’s link, including their messages and match. Only share privately. My groups remembers a profile in the browser. On a shared computer use separate browser profiles. Each link loads its own identity even if another profile is remembered. Previous unclaimed personal invitations remain valid, as do saved private links. Old group codes cannot open a profile.

For local Wi-Fi testing, open the computer's LAN address on port 3186. To generate LAN links from localhost, set SHARE_ORIGIN to the LAN origin including the port before starting the server. A changing LAN address can break links. Use a stable HTTPS address before distributing real invitations.


## Christmas games

Run npm ci and npm start. Open /games.html on a TV or a laptop connected to the TV. Choose a game and select Open on TV. Scan the first QR on the host phone, enter a name and tap Connect as host. No room password is required. The first successful claim consumes the host link. The TV then shows a different QR and the six-digit code for players. The host also plays. Choose Change host from the host phone in the lobby to display a fresh pairing code. Existing players can scan it without losing their scores. Unclaimed displays expire after 30 minutes.

Choose Full screen on the TV. The screensaver starts after 60 seconds of lobby inactivity or on demand from the TV or host phone. Click the TV, press Enter, choose Show game on TV on the phone or use a host action to return. Timed games never trigger the screensaver. The default is a [Cosy Cotswolds Christmas Fireplace on YouTube](https://www.youtube.com/watch?v=JPLIFfltJcM). The local Kerala fireplace appears while loading and if playback fails. The TV source menu also accepts a local video for the current tab.

One Node instance holds live rooms in memory. Restarting the server ends all games. Rooms expire after six hours without requests. Refreshing the same browser restores the host or player using local storage. Use a separate browser profile for each player. If someone loses their browser session, return to the lobby, remove their old name and let them join again.

For LAN play, use the Wi-Fi IP address of the host and keep all devices on a network that permits peer connections. Opening localhost on the host automatically prefers its Wi-Fi IPv4 address for the QR. Set SHARE_ORIGIN to a reachable origin including protocol and port to override this on machines with multiple networks or behind a proxy. Use a trusted network, or HTTPS and proxy rate limits for internet access. Keep the host tab open and sound enabled for the audio game.

### Game visibility

Open /admin.html from Admin on the Christmas games page. Sign in with the Secret Santa host password. Turn individual games on or off, then choose Save changes. This applies to everyone using the same server. The games page refreshes within ten seconds and room menus refresh on the next poll. Hiding every game is allowed. Running sessions can finish. New rooms and lobby selections only accept visible games.

The selection is stored in DATA_DIR/game-visibility.json. All games start visible. The separate AI player PIN does not grant access to these settings.

### Auto play

Select Start game → on the host phone. Everyone sees the rules for that game until the host chooses Start game. Auto play runs five rounds with shared countdowns. Results stay up for 12 seconds, or 30 seconds for drawing chains. Choose Stay on results to stop the countdown. Back to lobby lets the host change the game, players or Auto play setting. With Auto play off, standard quiz, acting, word entry and voting time limits still apply.

Bingo calls every four seconds. Missed ONNU! turns draw and pass after 20 seconds. Song attempts still need a host decision and time out after 40 seconds. In Kettittundu tap Play on the TV if the browser blocks audio. Keep the TV tab open. Timers advance on the first room request after the deadline.

### Testing with simulated players

Choose Admin login on the paired host phone in the lobby. The server reads ADMIN_PIN or a private admin-pin file under DATA_DIR at startup. If neither is present, login is disabled. Keep leading zeroes. For Docker set the environment variable or mount the file inside /data. Use a stronger secret and HTTPS before internet exposure.

Add AI player adds one seat. Fill to minimum adds enough to start. Bots play through the same server actions as phones, with simulated responses for physical activities. Use either the host phone or the TV to judge songs and review answers. Return to the lobby to remove individual bots, clear the AI seats, or sign out. Signing out clears the bots and keeps human players. Access lasts for the current room on the host browser until sign-out or room closure.

## Group progress

Sign in as host, open a group and choose Group progress. Each member has a first recorded personal link open, first match reveal and last activity time. The link count includes the host when they open their own personal link. Returning through My groups or the host dashboard updates activity without counting as a link open. Profile edits, wishlist changes, reveals and group management count as activity. Messages and background refreshes do not. The progress screen checks for changes every five seconds.

A link identifies a profile. If someone else opens a forwarded link, it counts for the same profile. Earlier events cannot be reconstructed. Unknown means tracking data was unavailable, while Pending means no event has been recorded since tracking began for that member or draw.

### Kettittundu music

The default mix uses 100 SoundCloud links in songs.json. Each group of five draws two recent selections followed by three from the wider film collection. Tracks may be edits or covers. Only the TV loads the player. The four choices and 25-second timer open after playback begins. A failed load skips to another song after 12 seconds at most. Two consecutive failures switch the room to six local instrumental arrangements. Select Use SoundCloud in the TV lobby to retry.

For offline play choose Use offline tunes or select 4–100 audio files on the TV. Filenames become the answer choices. The TV scans each selected file locally for a ten-second section near the middle with minimal silence. Replay uses the same excerpt. If the browser cannot analyze a file, it seeks near the middle instead. Reselect custom files after a refresh. The built-in ten-second MP3s are in public/tunes. Run node make-melodies.cjs with FFmpeg installed to rebuild them. See SONG-SOURCES.md for credits.
