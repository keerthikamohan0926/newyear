# Ammukutty & Mohan: New Year site

Files: index.html, style.css, app.js, config.js, supabase-setup.sql

Without Supabase the site still opens (demo mode, saved only on that one phone).
To let you BOTH upload photos and edit the letters, Spotify list and vision board live, do Part 1.

## Part 1: free Supabase (about 10 minutes, once)
1. Go to supabase.com, sign up (free, no card), click New project.
   Name: newyear. Choose a database password (save it). Region: South Asia (Mumbai). Create.
2. Wait about 2 minutes. Left menu: SQL Editor > New query.
   Open supabase-setup.sql, copy everything, paste, click Run. It should say "Success".
3. Left menu: Project Settings (gear) > API.
   Copy "Project URL" and the "anon public" key.
4. Open config.js, paste them between the quotes:
   SUPABASE_URL: "https://xxxx.supabase.co",
   SUPABASE_ANON_KEY: "eyJ...",
   (Change PASSCODE there too if you ever want a different code.)

## Part 2: GitHub Pages (free)
1. Log in to GitHub as keerthikamohan0926.
2. New repository: name `newyear`, Public, Create.
3. "uploading an existing file": drag in ALL five files (index.html, style.css, app.js, config.js, supabase-setup.sql), Commit.
4. Settings > Pages > Deploy from a branch > main, / (root) > Save.
5. After 1 to 3 minutes: https://keerthikamohan0926.github.io/newyear/

Open that link on both phones. Passcode 1111.

## Using it
- 2026 / 2027 buttons at the top switch pages. Everything is saved per year.
- Memories: tap + in a month to add photos (stored in Supabase, not in GitHub). Tap a caption to type. Tap a photo to open or share.
- Songs: in Spotify tap Share > Copy link, paste, Add. Use Prev / Next to move through the list.
- Letters: Write, type, Save. The typewriter replays for whoever opens the page.
- Vision board: Note, Photo, Sticker. Drag to move, tap to select (rotate, front, delete), drag the green corner to resize. Changes appear on the other phone live.
- The board on each year's page is the dream board for the NEXT year (the 2026 page is "Our 2027 Vision Board").

## Good to know
- Spotify: the player gives 30-second previews unless that browser is logged in to Spotify (Premium plays full songs).
- Privacy: the passcode is only a front door. Anyone who has the link AND reads the code files can open it, so do not post the link publicly. The database is open to the site's key, so keep the link between you two.
- Supabase free projects pause after about 7 days with no use. If the site stops saving, open your Supabase dashboard and click Restore project.
- Back-up: Supabase > Table Editor > each table > Export to CSV. Photos: Storage > photos.
- To change text or colours later, edit app.js (words are near the top) or style.css, and commit.
