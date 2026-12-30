# AH WhatsApp Channel Dealing — Source Code

Ye wohi website hai jo live chal rahi hai: wohi design, wohi pages, wohi
features. Front end React + Tailwind hai (`client/`), back end Node.js +
SQLite hai (`server/`). Contact sirf email hai: **up14042006@gmail.com**.

Features: Channels Buy & Sell marketplace (search/filter/sort/cart/order),
Sell Your Channel form, Promotion packages, WhatsApp Services, Telegram Bot
(sirf legitimate bots), Deal Screenshots gallery, Blog, Sign Up / Sign In,
sign-in ke baad popup ad, phir Dashboard, aur mukammal Admin Panel (popup
ad, listings, orders, sell requests, blog, gallery).

## Local chalana

```bash
npm install
cp .env.example .env   # .env mein apna ADMIN_SETUP_CODE likhein
npm run build          # dist/client + server.mjs ban jayenge
npm start              # node --experimental-sqlite server.mjs (Node 22.5+)
```

Phir browser mein kholein: http://localhost:3000

## Admin banna (pehli dafa)

1. `.env` ya hosting ke environment variables mein `ADMIN_SETUP_CODE` apna
   khufiya code set karein (khud choose karein, kisi ko na batayein).
2. Browser mein alag admin path kholein: http://localhost:3000/ah-admin-panel
   (Admin Panel main website ke kisi menu/button/dashboard se nahi khulta —
   sirf yehi direct path hai. Ye path kisi ko na batayein.)
3. Wahan apna account Sign Up karein, phir wohi setup code daalein — aap
   admin ban jayenge aur Admin Panel wahin khul jayega.
4. Ek dafa admin ban gaya to setup code dobara kaam nahi karega.

Note: live website par admin Muse ke owner sign-in se banta tha; aap ki
apni hosting par woh sign-in nahi hota, is liye ye setup code wala tareeqa
hai. Yehi ek farq hai, baqi website bilkul wohi hai.

## Hosting par lagana (Node.js hosting lazmi hai)

Ye sirf static website nahi hai — back end (accounts, orders, admin) Node
server par chalta hai. Is liye **Node.js support wali hosting** chahiye
(masalan VPS, Railway, Render, Fly.io, ya cPanel ki Node.js app wali
hosting). Sirf static hosting (sirf HTML files wali) par back end nahi
chalega.

Steps:

1. Poora folder hosting par upload karein (ya Git se deploy karein).
2. Environment variables set karein: `ADMIN_SETUP_CODE` (apna code),
   `PORT` (hosting aksar khud deti hai), `DATABASE_PATH` (agar chahiye to).
3. Build command: `npm install && npm run build`
4. Start command: `npm start` (ya `node --experimental-sqlite server.mjs`)
5. Domain ko is app ki taraf point karein aur HTTPS on karein.

**Database note:** Data ek SQLite file (`data/app.db`) mein save hota hai.
Hosting par ye file **persist** honi chahiye (persistent disk/volume on
karein), warna restart/redeploy par accounts aur orders ur sakte hain.
Waqtan fawaqtan `data/app.db` ka backup bhi rakh lein.

## Sample data

Pehli dafa chalne par 12 sample listings (jin par wazeh "Sample" likha hai),
4 blog articles aur ek sample popup ad khud ban jata hai. Admin panel se
sample listings delete karke apni asal listings, prices aur deal
screenshots lagayein.

## Files

- `client/src/App.tsx` — poori website (pages, marketplace, dashboard, admin)
- `client/src/theme.css` — dark animated theme
- `client/src/assets/logo.png` — AH logo
- `client/index.html` — title/meta/SEO tags
- `server/src/actions.ts` — saari backend logic (auth, orders, admin…)
- `server/src/schema.ts` — database tables
- `server/src/index.ts` — Node server (static files + `/actions` API, built-in `node:sqlite`, koi native module nahi)
- Admin Panel ka alag path: `/ah-admin-panel` (main website se link nahi hai)
- `.env.example` — environment variables ki misaal
