# Jharokha

An original tile-drafting game set in an Indian palace courtyard. Take sets of glazed tiles from the plates, fill your workbench rows, and restore your wall. For 2 to 4 players: alone against bots, or with friends in a private room.

## Run it

    npm install
    npm run dev      # multiplayer works locally, with rooms held in memory
    npm test
    npm run build

## Put it online

1. Create a Supabase project and run `supabase/schema.sql` in its SQL editor.
2. Import this repository in Vercel (it detects Vite automatically).
3. Add the three variables from `.env.example` to the Vercel project, then deploy. `SUPABASE_SECRET_KEY` is for the server only: never commit it or give it a `VITE_` prefix.

Single player needs none of this.

## How it fits together

- `src/game`: rules engine and bots, shared by browser and server
- `server/rooms.ts`, `api/room.ts`: rooms. The server checks every move; browsers never touch the database
- `src/art`: shapes and themes for the tiles and plates, the curtain shader and the courtyard scene
- `src/audio.ts`: synthesised sounds and improvised music

After editing `src/art/shapes.ts` or `themes.ts`, repaint the images: with `npm run dev` running, open the game and run this in the browser console.

    (await import('/src/art/render.ts')).bake()
