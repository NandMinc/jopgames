# Hosting

One container: no settings, secrets, database or data folder. Image `ghcr.io/nandminc/jopgames:main` (linux/amd64), rebuilt on
every push to `main`. Runs read-only as 568:568, like `compose.yaml`.

## Task for Nathan's Claude
1. Run the image as a TrueNAS app like the others, port 4690, behind the Cloudflare Tunnel. If the pull is denied, the package
   is still private: make it public under NandMinc > Packages > jopgames > Package settings.
2. Address: suggested `https://jopgames.pacificfish.ca`; Nathan decides. The site works at any address, but the tunnel must
   pass the original `Host` header (the default), or every move is refused with "Not from this site."
3. Live updates are Server-Sent Events on `/api/rooms/*/events`, as in Syed Settlers: no buffering or caching there.
4. **Done when** `<address>/healthz` says `ok`, and two browsers can join one lobby and see each other appear at once.

Updating restarts the site and ends games being played. Roll back with the image tagged by an earlier commit's full SHA.
