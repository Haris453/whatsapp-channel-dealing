# AH WhatsApp Channel Dealing — Source Code

This is the complete source code of the live website: the same design, the
same pages and the same features. The front end is built with React and
Tailwind CSS (`client/`), and the back end runs on Node.js with SQLite
(`server/`). Contact is by email only: **up14042006@gmail.com**.

Features: a Channels Buy & Sell marketplace (search, filters, sorting, cart
and ordering), a Sell Your Channel form, Promotion packages, WhatsApp
Services, Telegram Bot services (legitimate bots only), a Deal Screenshots
gallery, a Blog, Sign Up / Sign In, a popup advertisement shown after
sign-in followed by the Dashboard, and a complete Admin Panel (popup
advertisement, listings, orders, sell requests, blog and gallery).

## Running Locally

```bash
npm install
cp .env.example .env   # set your own ADMIN_SETUP_CODE in .env
npm run build          # produces dist/client and server.mjs
npm start              # node --experimental-sqlite server.mjs (Node 22.5+)
```

Then open the site in your browser: http://localhost:3000

## Permanent Owner Account (Recommended on Render Free)

Render Free par database file har deploy/restart par ur jati hai, is liye
owner account bhi khatam ho jata tha aur password "incorrect" aata tha.
Is ka permanent hal ye hai:

1. Render dashboard kholo → apni service **ah-whatsapp-channel-dealing**
   par click karo → **Environment** par jao.
2. Ye do variables add karo (values khud choose karo, kisi ko mat bhejo):
   - `OWNER_EMAIL` — tumhari owner email
   - `OWNER_PASSWORD` — tumhara owner password (kam se kam 6 characters)
3. **Save** karo — Render khud dobara deploy kar dega.
4. Us ke baad har restart/deploy par server owner/admin account khud bana
   dega (agar admin pehle se maujood ho to kuch nahi badlega). Bas
   `/ah-admin-panel` par isi email aur password se sign in karo.
5. Password bhool jao to Environment mein `OWNER_PASSWORD` badal kar
   dobara deploy kar do — naya password chal jayega.

Password sirf hash ho kar store hota hai aur logs mein kabhi nahi aata.
Logs mein sirf `OWNER ACCOUNT EMAIL: ...` wali line aati hai.

## Becoming the Administrator (First-Time Setup)

1. Set `ADMIN_SETUP_CODE` to a private code of your own choosing in `.env`
   or in your hosting provider's environment variables. Keep it secret and
   do not share it with anyone. If you do not set it, the server generates
   a code automatically and prints it in the server logs on every start as
   `OWNER SETUP / RECOVERY CODE` (also saved in `data/admin-setup-code.txt`).
   On Render, open your service and then **Logs** to read the current code.
2. Open the separate admin path in your browser:
   http://localhost:3000/ah-admin-panel
   (The Admin Panel is not linked from any menu, button or dashboard on the
   main website; this direct path is the only way in. Do not share it.)
3. Create your account there with Sign Up, then enter the setup code. You
   will become the administrator and the Admin Panel will open.
4. Once an administrator exists, no new administrator can be claimed. The
   same code then works as your **owner password-recovery code**: if you
   forget the owner password, open `/ah-admin-panel`, choose
   **Forgot owner password?**, and enter the recovery code (from the server
   logs, or your `ADMIN_SETUP_CODE` value) and a new password. The email
   field is optional — leave it blank if you forgot which email address
   you used. On every start the server logs also print
   `OWNER ACCOUNT EMAIL: ...` (or say the owner account is not created
   yet), so you can always check the owner email in your hosting logs.
   Several wrong attempts pause recovery for a short time.

Note: on the original live website, administrator access was granted through
the owner's sign-in. That sign-in does not exist on your own hosting, which
is why this setup-code method is used instead. This is the only difference;
the rest of the website is exactly the same.

## Deploying to Hosting (Node.js Hosting Required)

This is not a static website: the back end (accounts, orders and the Admin
Panel) runs on a Node.js server. You therefore need **hosting with Node.js
support**, such as a VPS, Railway, Render, Fly.io, or cPanel hosting with a
Node.js app option. The back end will not run on static-only hosting (plain
HTML file hosting).

Steps:

1. Upload the entire folder to your hosting, or deploy it from Git.
2. Set the environment variables: `ADMIN_SETUP_CODE` (your private code),
   `PORT` (most hosts provide this automatically) and `DATABASE_PATH` (if
   required).
3. Build command: `npm install && npm run build`
4. Start command: `npm start` (or `node --experimental-sqlite server.mjs`)
5. Point your domain to the app and enable HTTPS.

### Deploying on Render

1. Push this folder to a private GitHub repository (see
   `GITHUB-PUSH-AUR-LIVE.txt`).
2. On render.com, choose **New → Web Service** and connect the repository.
3. Build command: `npm install && npm run build`
4. Start command: `npm start`
5. Add the environment variable `ADMIN_SETUP_CODE` with your private code.

**Free-tier notes:** Render's free web services spin down after a period of
inactivity, so the first visit after a quiet period can take a while to
load, and the free tier does not include a persistent disk. That makes the
free tier suitable for testing, but for the live business use a paid
instance with a persistent disk attached (see the database note below).
Always check Render's current free-tier terms, as they may change.

**Database note:** All data is stored in a single SQLite file
(`data/app.db`). On your hosting, this file **must persist**: enable a
persistent disk or volume and point `DATABASE_PATH` to a file on that disk,
otherwise accounts and orders may be lost on restart or redeployment. Keep
regular backups of `data/app.db` as well.

## Sample Data

On first run, the site automatically creates 12 sample listings (clearly
marked "Sample"), 4 blog articles and one sample popup advertisement. Use
the Admin Panel to delete the sample listings and add your real listings,
prices and deal screenshots.

## Project Files

- `client/src/App.tsx` — the complete website (pages, marketplace, dashboard, admin)
- `client/src/theme.css` — the dark animated theme
- `client/src/assets/logo.png` — the AH logo
- `client/index.html` — title, meta and SEO tags
- `server/src/actions.ts` — all back-end logic (authentication, orders, admin, etc.)
- `server/src/schema.ts` — database tables
- `server/src/index.ts` — the Node.js server (static files plus the `/actions` API, using the built-in `node:sqlite`; no native modules required)
- Admin Panel path: `/ah-admin-panel` (not linked from the main website)
- `.env.example` — example environment variables

## Channel Links and Image Uploads (Admin Panel)

- **View Channel button:** Every listing card (channels, promotion
  packages, WhatsApp services and Telegram bots) shows Add to Cart,
  Buy Now and **View Channel**. In Admin Panel → Listings, paste the real
  channel link in **Channel Link** (must be an `https://` link, for
  example `https://whatsapp.com/channel/…`). View Channel then opens that
  link in a new tab. Until a link is added, the button shows
  "View Channel — Link Coming Soon" and cannot be clicked.
- **Automatic channel image:** When you paste a WhatsApp channel link in
  Admin Panel → Listings, the channel's picture is fetched automatically
  from the link and previewed as the listing image (or tap **Fetch
  Image**). Saving a listing with a channel link but no image also fills
  the image automatically. The fetched picture is stored in the
  database. If no image can be fetched, a message explains and manual
  upload still works. Uploading your own image always overrides the
  automatic one.
- **Image upload:** Listings, blog posts, deal-gallery screenshots and
  the popup ad all have an **Upload Image** option in the Admin Panel
  (JPG, PNG or WebP, up to 2 MB), or you can paste an `https://` image
  URL instead. Uploaded images are stored inside the database, so they
  are not lost when the hosting file system resets — but on Render's
  free tier the database itself can still reset on redeploy/restart, so
  keep copies of your images and use a persistent disk for the live site.
