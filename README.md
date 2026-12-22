# Christmas

MerryPost is a Secret Santa app with private gift exchanges and Christmas party games.

Run `npm ci` and `npm start` with Node 20+ and open http://localhost:3186. The host participates in the draw. Add 2–59 friends by name. Use Copy link next to each friend and send it directly to that person. Save your own host link privately. The single draw locks everyone’s assignment. Links work before and after the draw.

## Host access

Choose Host login to create or manage groups. The host password covers every group on this server and TV game hosting. The separate bot admin PIN still applies. Host sessions expire after eight hours or server restart. Sign out on shared devices. Personal guest links need no password. Host links also require login.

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

Run npm ci and npm start. Open /games.html on a TV or a laptop connected to the TV. Choose Host on TV. Scan the room QR with a phone camera or open /room.html and enter the six-digit code. Join before the host starts. The TV serves as the referee and does not count as a player. Return to the lobby to change games or players. Changing games resets scores.

One Node instance holds live rooms in memory. Restarting the server ends all games. Rooms expire after six hours without requests. Refreshing the same browser restores the host or player using local storage. Use a separate browser profile for each player. If someone loses their browser session, return to the lobby, remove their old name and let them join again.

For LAN play, use the Wi-Fi IP address of the host and keep all devices on a network that permits peer connections. Opening localhost on the host automatically prefers its Wi-Fi IPv4 address for the QR. Set SHARE_ORIGIN to a reachable origin including protocol and port to override this on machines with multiple networks or behind a proxy. Use a trusted network, or HTTPS and proxy rate limits for internet access. Keep the host tab open and sound enabled for the audio game.

### Testing with simulated players

Choose Host on TV, then Admin login in the TV lobby. The server reads ADMIN_PIN or a private admin-pin file under DATA_DIR at startup. If neither is present, login is disabled. Keep leading zeroes. For Docker set the environment variable or mount the file inside /data. Use a stronger secret and HTTPS before internet exposure.

Add AI player adds one seat. Fill to minimum adds enough to start. Bots play through the same server actions as phones, with simulated responses for physical activities. The host still runs the TV controls, such as judging songs and calling Bingo numbers. Return to the lobby to remove individual bots, clear the AI seats, or sign out. Signing out clears the bots and keeps human players. Access lasts for the current room on the host browser until sign-out or room closure.

## Group progress

Sign in as host, open a group and choose Group progress. Each member has a first recorded personal link open, first match reveal and last activity time. The link count includes the host when they open their own personal link. Returning through My groups or the host dashboard updates activity without counting as a link open. Profile edits, wishlist changes, reveals and group management count as activity. Messages and background refreshes do not. The progress screen checks for changes every five seconds.

A link identifies a profile. If someone else opens a forwarded link, it counts for the same profile. Earlier events cannot be reconstructed. Unknown means tracking data was unavailable, while Pending means no event has been recorded since tracking began for that member or draw.
