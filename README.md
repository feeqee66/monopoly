# Brass Meridian

An original property-trading game by War Room Studios. Fly between real cities or real star systems, claim them, light them up and collect tolls. It has its own name, rules, boards, pilots, art and music.

## Put it online (GitHub + Cloudflare)

1. Make a new GitHub repository, for example `brass-meridian`.
2. Upload everything in this folder to it. `package.json` must sit at the top level of the repo.
3. In the Cloudflare dashboard, open Workers & Pages, create an application and import the repository.
4. Use these settings:
   - Project name: `brass-meridian` (it must match `name` in `wrangler.jsonc`)
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy`
5. Deploy, then open the `workers.dev` link. "Start an online room" now shows on the title screen.

Create it as a Worker, not a Pages site. Online rooms need the server in `src/worker`.
Every push to the repository deploys again.

## Run it on your computer

    npm install
    npm run dev

## Where things are

- `src/shared/maps.js` cities, planets, prices and routes
- `src/shared/engine.js` the rules, pilots, events and tolls
- `src/shared/bot.js` how bots play
- `src/client/` the 3D world, screens and sound
- `src/worker/index.js` online rooms (one Durable Object per room)
- `tools/paint.py` the script that painted the art
- `test/sim.mjs` plays 1,800 bot games to check balance (`npm test`)

## Credits

Earth shape and relief come from NASA imagery, repainted in code. 3D by three.js (MIT). Fonts: Grenze and Alegreya Sans (SIL Open Font License).
