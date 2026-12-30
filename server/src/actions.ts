// AH WhatsApp Channel Dealing — server actions.
// Real backend: accounts with hashed passwords, sessions, marketplace
// listings, orders, sell requests, blog, gallery and popup-ad settings.
// Contact is email only (up14042006@gmail.com); no phone number anywhere.
// No bug/crash tools or services — Telegram Bot means legitimate bots only.

import { defineAction, z, type ActionsModule, type Ctx } from "./runtime";
import { and, asc, desc, eq } from "drizzle-orm";
import { lookup } from "node:dns/promises";
import * as schema from "./schema";

export const CONTACT_EMAIL = "up14042006@gmail.com";

// Owner setup / recovery code: the site owner sets their own private code
// in the ADMIN_SETUP_CODE environment variable on their hosting (or the
// server generates one and prints it in the server logs). Claiming admin
// works once — as soon as an admin exists, no new admin can be claimed —
// but the same code remains the owner password-recovery code, so the
// owner can reset a forgotten password from /ah-admin-panel. No code or
// hash is shipped in this source package.

const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .min(5)
  .max(120)
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please enter a valid email address");
const tokenField = z.string().min(10).max(200);
const channelLinkField = z.string().trim().max(500).default("").refine(
  (v) => v === "" || /^https:\/\/[^\s]+$/i.test(v),
  "Channel link must be a valid https:// link (for example https://whatsapp.com/channel/…).",
);
// Image: an https URL, or an uploaded image stored as a data URI in the
// database (so it survives filesystem resets). Max ~2 MB file.
const imageField = z.string().trim().max(2_900_000, "Image is too large. Please upload an image up to 2 MB.").default("").refine(
  (v) => v === "" || /^https:\/\/[^\s]+$/i.test(v) || /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v),
  "Please upload a JPG, PNG or WebP image (up to 2 MB), or paste an https:// image URL.",
);
const categoryField = z.enum(["channels", "promotion", "whatsapp-services", "telegram-bot"]);

const userOut = z.object({
  id: z.number(),
  name: z.string(),
  email: z.string(),
  isAdmin: z.boolean(),
});
const popupOut = z.object({
  enabled: z.boolean(),
  title: z.string(),
  bodyText: z.string(),
  imageUrl: z.string(),
  buttonText: z.string(),
  buttonLink: z.string(),
});
const listingOut = z.object({
  id: z.number(),
  title: z.string(),
  category: categoryField,
  description: z.string(),
  pricePkr: z.number(),
  followers: z.string(),
  badge: z.string(),
  channelLink: z.string(),
  imageUrl: z.string(),
  isSample: z.boolean(),
  active: z.boolean(),
  createdAt: z.string(),
});
const orderItemOut = z.object({
  listingId: z.number(),
  title: z.string(),
  pricePkr: z.number(),
  qty: z.number(),
});
const orderOut = z.object({
  id: z.number(),
  customerName: z.string(),
  customerEmail: z.string(),
  items: z.array(orderItemOut),
  totalPkr: z.number(),
  note: z.string(),
  status: z.enum(["pending", "confirmed", "completed", "cancelled"]),
  createdAt: z.string(),
});
const sellOut = z.object({
  id: z.number(),
  name: z.string(),
  email: z.string(),
  channelName: z.string(),
  channelLink: z.string(),
  followers: z.string(),
  askingPricePkr: z.number(),
  message: z.string(),
  status: z.enum(["new", "reviewing", "accepted", "rejected"]),
  createdAt: z.string(),
});
const blogOut = z.object({
  id: z.number(),
  title: z.string(),
  excerpt: z.string(),
  body: z.string(),
  tag: z.string(),
  imageUrl: z.string(),
  isSample: z.boolean(),
  createdAt: z.string(),
});
const galleryOut = z.object({
  id: z.number(),
  title: z.string(),
  caption: z.string(),
  imageUrl: z.string(),
  createdAt: z.string(),
});
const authOut = z.object({ token: z.string(), user: userOut, popup: popupOut });

// ---------- crypto helpers (WebCrypto; passwords never stored plain) ----------

function toHex(bytes: Uint8Array): string {
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function fromHex(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}
function randomHex(bytes: number): string {
  return toHex(crypto.getRandomValues(new Uint8Array(bytes)));
}
async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return toHex(new Uint8Array(digest));
}
async function hashPassword(password: string, saltHex: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: fromHex(saltHex) as unknown as ArrayBuffer, iterations: 120_000, hash: "SHA-256" },
    key,
    256,
  );
  return toHex(new Uint8Array(bits));
}


// Timing-safe string comparison (compare SHA-256 digests byte by byte so
// neither length nor content leaks through response timing).
async function timingSafeEqualText(a: string, b: string): Promise<boolean> {
  const [da, db] = await Promise.all([
    crypto.subtle.digest("SHA-256", new TextEncoder().encode(a)),
    crypto.subtle.digest("SHA-256", new TextEncoder().encode(b)),
  ]);
  const ba = new Uint8Array(da);
  const bb = new Uint8Array(db);
  let diff = 0;
  for (let i = 0; i < ba.length; i++) diff |= ba[i] ^ bb[i];
  return diff === 0;
}

// Brute-force protection for setup/recovery code attempts: a few wrong
// tries lock further attempts for a while (per email and overall).
const codeAttempts = new Map<string, { fails: number; lockedUntil: number }>();
const CODE_MAX_FAILS = 5;
const CODE_GLOBAL_MAX_FAILS = 20;
const CODE_LOCK_MS = 15 * 60 * 1000;
function codeLockRemainingMs(key: string): number {
  const now = Date.now();
  const own = codeAttempts.get(key);
  const global = codeAttempts.get("__global__");
  return Math.max(0, (own?.lockedUntil ?? 0) - now, (global?.lockedUntil ?? 0) - now);
}
function recordCodeFailure(key: string) {
  const now = Date.now();
  for (const [k, max] of [[key, CODE_MAX_FAILS], ["__global__", CODE_GLOBAL_MAX_FAILS]] as const) {
    const entry = codeAttempts.get(k) ?? { fails: 0, lockedUntil: 0 };
    entry.fails += 1;
    if (entry.fails >= max) {
      entry.lockedUntil = now + CODE_LOCK_MS;
      entry.fails = 0;
    }
    codeAttempts.set(k, entry);
  }
}
function clearCodeFailures(key: string) {
  codeAttempts.delete(key);
}
function assertCodeNotLocked(key: string) {
  const remaining = codeLockRemainingMs(key);
  if (remaining > 0) {
    const minutes = Math.max(1, Math.ceil(remaining / 60000));
    throw new Error(
      `Too many incorrect attempts. Please wait about ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
    );
  }
}

// ---------- row serializers ----------

type UserRow = typeof schema.users.$inferSelect;
type ListingRow = typeof schema.listings.$inferSelect;
type OrderRow = typeof schema.orders.$inferSelect;
type SellRow = typeof schema.sellRequests.$inferSelect;
type BlogRow = typeof schema.blogPosts.$inferSelect;
type GalleryRow = typeof schema.gallery.$inferSelect;
type PopupRow = typeof schema.popupSettings.$inferSelect;

const pubUser = (u: UserRow) => ({ id: u.id, name: u.name, email: u.email, isAdmin: u.isAdmin === 1 });
const pubPopup = (p: PopupRow) => ({
  enabled: p.enabled === 1,
  title: p.title,
  bodyText: p.bodyText,
  imageUrl: p.imageUrl,
  buttonText: p.buttonText,
  buttonLink: p.buttonLink,
});
const pubListing = (l: ListingRow) => ({
  id: l.id,
  title: l.title,
  category: l.category,
  description: l.description,
  pricePkr: l.pricePkr,
  followers: l.followers,
  badge: l.badge,
  channelLink: l.channelLink,
  imageUrl: l.imageUrl,
  isSample: l.isSample === 1,
  active: l.active === 1,
  createdAt: l.createdAt.toISOString(),
});
const pubOrder = (o: OrderRow) => ({
  id: o.id,
  customerName: o.customerName,
  customerEmail: o.customerEmail,
  items: JSON.parse(o.itemsJson) as z.infer<typeof orderItemOut>[],
  totalPkr: o.totalPkr,
  note: o.note,
  status: o.status,
  createdAt: o.createdAt.toISOString(),
});
const pubSell = (s: SellRow) => ({
  id: s.id,
  name: s.name,
  email: s.email,
  channelName: s.channelName,
  channelLink: s.channelLink,
  followers: s.followers,
  askingPricePkr: s.askingPricePkr,
  message: s.message,
  status: s.status,
  createdAt: s.createdAt.toISOString(),
});
const pubBlog = (b: BlogRow) => ({
  id: b.id,
  title: b.title,
  excerpt: b.excerpt,
  body: b.body,
  tag: b.tag,
  imageUrl: b.imageUrl,
  isSample: b.isSample === 1,
  createdAt: b.createdAt.toISOString(),
});
const pubGallery = (g: GalleryRow) => ({
  id: g.id,
  title: g.title,
  caption: g.caption,
  imageUrl: g.imageUrl,
  createdAt: g.createdAt.toISOString(),
});

// ---------- seed (once; clearly-marked samples the owner replaces in admin) ----------

const SAMPLE_LISTINGS: Array<{
  title: string;
  category: z.infer<typeof categoryField>;
  description: string;
  pricePkr: number;
  followers: string;
  badge: string;
}> = [
  {
    title: "[Sample] Tech Updates Channel",
    category: "channels",
    description:
      "Sample listing — the real listing will be added soon. A channel featuring daily tech news and mobile tips.",
    pricePkr: 15000,
    followers: "10,000+ followers",
    badge: "Hot Deal",
  },
  {
    title: "[Sample] Islamic Quotes Channel",
    category: "channels",
    description:
      "Sample listing — the real listing will be added soon. A channel sharing daily Islamic quotes and hadith.",
    pricePkr: 8000,
    followers: "5,000+ followers",
    badge: "",
  },
  {
    title: "[Sample] Jobs Alert Pakistan Channel",
    category: "channels",
    description:
      "Sample listing — the real listing will be added soon. A channel with daily government and private job updates.",
    pricePkr: 25000,
    followers: "25,000+ followers",
    badge: "Premium",
  },
  {
    title: "[Sample] Cricket Live Updates Channel",
    category: "channels",
    description:
      "Sample listing — the real listing will be added soon. An active channel with live scores and cricket news.",
    pricePkr: 12000,
    followers: "8,500+ followers",
    badge: "",
  },
  {
    title: "[Sample] Starter Promotion",
    category: "promotion",
    description:
      "Sample package — final rates will be added soon.\n• 1-day channel promotion\n• Posts on 2 large channels\n• Basic report",
    pricePkr: 1000,
    followers: "1 day",
    badge: "",
  },
  {
    title: "[Sample] Growth Promotion",
    category: "promotion",
    description:
      "Sample package — final rates will be added soon.\n• 3-day channel promotion\n• Posts on 5 large channels\n• Pinned post + report",
    pricePkr: 2500,
    followers: "3 days",
    badge: "Popular",
  },
  {
    title: "[Sample] Pro Promotion",
    category: "promotion",
    description:
      "Sample package — final rates will be added soon.\n• 7-day full promotion\n• Posts on 10+ channels\n• Daily report + support",
    pricePkr: 5000,
    followers: "7 days",
    badge: "Best Value",
  },
  {
    title: "[Sample] Channel Setup Service",
    category: "whatsapp-services",
    description:
      "Sample service — the real service will be added soon. Professional setup of a new WhatsApp channel, complete with name, logo and description.",
    pricePkr: 500,
    followers: "Same day",
    badge: "",
  },
  {
    title: "[Sample] Channel Growth Consultancy",
    category: "whatsapp-services",
    description:
      "Sample service — the real service will be added soon. A complete channel growth strategy and content plan.",
    pricePkr: 1500,
    followers: "1 session",
    badge: "",
  },
  {
    title: "[Sample] Business Catalog Setup",
    category: "whatsapp-services",
    description:
      "Sample service — the real service will be added soon. WhatsApp Business catalog and auto-reply setup for your business.",
    pricePkr: 2000,
    followers: "2 days",
    badge: "",
  },
  {
    title: "[Sample] Telegram Welcome Bot",
    category: "telegram-bot",
    description:
      "Sample service — the real service will be added soon. A welcome and auto-reply bot for your Telegram group or channel (legitimate use only).",
    pricePkr: 3000,
    followers: "Custom bot",
    badge: "New",
  },
  {
    title: "[Sample] Telegram Order Bot",
    category: "telegram-bot",
    description:
      "Sample service — the real service will be added soon. A simple Telegram bot for taking orders for your business.",
    pricePkr: 6000,
    followers: "Custom bot",
    badge: "",
  },
];

const SAMPLE_BLOG = [
  {
    title: "7 Essential Checks Before Buying a WhatsApp Channel",
    excerpt:
      "Follower count is not everything. Before buying a channel, check its activity, growth history, niche and admin access — this complete checklist will protect you from a bad deal.",
    body: "Buying a WhatsApp channel has become a common investment. Business owners gain a ready-made audience, creators save themselves the effort of starting from zero, and sellers receive a fair price for their hard work. But that same demand has filled the market with poor and dishonest deals. This guide covers the seven things every buyer should check before committing to a purchase.\n\n1. The real size and quality of the audience\nDo not look at the number alone. A channel with 50,000 followers that has sat empty for months may be worth less than a channel with 5,000 active followers. Ask the seller for recent post reactions and view counts. If the follower count jumped sharply in a single day, that is a warning sign of fake followers.\n\n2. Channel activity and older posts\nOpen the channel and review its older posts. Is posting regular? Is the content original, or copied from elsewhere? If the channel is full of spam, unlawful material or other people's copyrighted content, it may be shut down later — and the loss will fall on the buyer.\n\n3. Niche and audience fit\nThe channel's niche should match your purpose. If you try to sell technology products to a cricket channel's followers, most of them will simply leave. The closer the niche match, the more valuable the deal.\n\n4. Growth history\nAsk the seller when the channel was created and how quickly its followers grew. Slow, steady growth is the mark of a genuine audience. Thousands of followers arriving overnight usually means bots or fake promotion, and that kind of audience never becomes customers.\n\n5. Agree the admin transfer process in advance\nBefore the deal, confirm in writing how admin access will be transferred, when the seller will leave the channel, and at what stage payment will be made. Confirm every detail by email so there is no dispute later. If a seller refuses to confirm anything in writing, do not deal with them.\n\n6. Judge the price against the market\nA channel's price depends not only on followers, but also on its niche, activity and audience quality. Compare the prices of two or three channels in the same niche. An unusually cheap deal is often a scam — if the price seems far too low, always ask why.\n\n7. Never share your OTP\nMost importantly, a channel deal never requires your OTP or verification code. Anyone who asks for a code — whether they claim to be the seller, an admin or a support team — is trying to steal your account. End contact immediately.\n\nRemember: a good deal is made calmly, not in a rush. At AH WhatsApp Channel Dealing, every deal is confirmed by email, and you are welcome to ask questions about any listing first. Email us at up14042006@gmail.com — peace of mind before a deal is your right.",
    tag: "Guide",
  },
  {
    title: "How to Grow Real Followers with Channel Promotion: A Complete Guide",
    excerpt:
      "Promotion works when your content is ready. Learn how to choose the right package, timing and channels so that every rupee turns into genuine growth.",
    body: "Every channel owner dreams of followers in the thousands. Promotion is the fastest way to get there — but only when it is done properly. Poorly planned promotion wastes money, and new followers arrive only to leave again. This guide explains the approach that actually works.\n\nStep one: prepare your content\nBefore promoting, publish at least 10 to 15 good, original posts on your channel. When a new visitor opens it, they should immediately understand what the channel is about and what they will gain by joining. Promoting an empty channel is like advertising a closed shop.\n\nStep two: choose channels in your own niche\nAlways promote on larger channels within your niche. If your channel covers jobs, promotion on jobs, education and career channels will pay off; a post on an entertainment channel may bring people in, but they will leave within days. Niche fit is the real key to growth.\n\nStep three: timing and wording of the post\nA promotion post should appear when people are most active — usually in the evening. It should state clearly what joining offers, for example: \"Daily government job updates, delivered first.\" Simply naming the channel is not enough; give people a reason to join.\n\nStep four: match the package size to your budget\nTry a smaller package first, review the results, and then move to a larger one. A single day of promotion is enough to show whether the audience is responding. That is why AH WhatsApp Channel Dealing offers promotion packages in several sizes, from Starter to Pro, so you can begin at a level that suits your budget.\n\nStep five: keep posting after the promotion\nRetaining the followers promotion brings is your content's job. Publish especially strong posts during the promotion period so new members feel they made the right decision. If the channel sits empty, followers will gradually drift away.\n\nCommon mistakes to avoid\nBuying fake followers is the biggest mistake — the number rises, but nobody reads your posts and the channel's reputation suffers. The second mistake is running too many promotion posts in a single day, which annoys people into muting the channel. The third is failing to ask for a report afterwards. Always ask which channels carried your post and how many people it reached.\n\nConclusion\nPromotion is not magic; it is a process: ready content, the right niche, the right timing and consistent effort. With those four elements, even a small channel can reach thousands of followers within a few weeks. If you would like a promotion package, or advice before choosing one, email us at up14042006@gmail.com and we will recommend the best option for your niche.",
    tag: "Promotion",
  },
  {
    title: "Account Safety Guide: Protect Your WhatsApp and Telegram Accounts from OTP Scams",
    excerpt:
      "The scammer's most common weapon is asking for your OTP. This guide explains how to recognise the scam, why two-step verification matters, and what to do if your account is taken over.",
    body: "Every week, thousands of people lose their WhatsApp or Telegram account through a single mistake: telling someone their OTP (verification code). Scammers have become so convincing that they pose as a bank, a support team, a friend, or a channel buyer or seller to extract the code. This guide explains how the scam works and how to keep your account safe.\n\nHow does the OTP scam work?\nThe scammer first attempts to log in with your number, which sends a verification code to your phone. They then call or message you with an excuse: \"I want to buy your channel; send the code to verify it,\" or \"Your account is about to be closed; share the code to verify it.\" The moment you share the code, they log in to your account — and start asking your contacts for money.\n\nRemember: legitimate companies never ask for your OTP. WhatsApp, Telegram and your bank will never request your code. AH WhatsApp Channel Dealing will never ask for your OTP, PIN or password either. A channel deal never requires a code of any kind.\n\nAlways enable two-step verification\nIn WhatsApp, go to Settings > Account > Two-step verification and set a PIN. In Telegram, go to Settings > Privacy and Security > Two-Step Verification and set a password. Afterwards, even if someone obtains your OTP, they cannot log in without the PIN. Do not choose something obvious, such as your date of birth, and never share it with anyone.\n\nRecognising a scam\nLearn these warning signs: (1) someone suddenly asks for a code, (2) they pressure you to hurry — \"share it now or your account will be closed\", (3) they offer an unbelievably cheap deal or a prize, (4) they contact you from an unfamiliar number or email address. If you see even one of these signs, end contact.\n\nWhat if your account is taken over?\nImmediately try to log in again with your own number and request a new code; this ends the scammer's session. If your two-step PIN has also been changed, contact WhatsApp or Telegram's official support by email. Warn your close contacts through another channel that your account has been compromised, so nobody sends money.\n\nExtra care during channel deals\nWhen buying or selling a channel, agree the admin transfer process by email in advance. Making a seller an admin of a channel is one thing; handing over the code to your entire account is something else entirely — never do the second. Anyone who asks for a code in the name of a deal is not a buyer; they are a thief.\n\nFinally, remember: your OTP is the key to your home. A key is never handed to a stranger, no matter how convincing they sound. Keep that one principle in mind and your account will stay safe.",
    tag: "Safety",
  },
  {
    title: "Selling Your WhatsApp Channel? How to Set the Right Price and Find a Buyer",
    excerpt:
      "How to price your channel correctly, what to write in your listing, and how to complete the deal safely — complete guidance for sellers.",
    body: "You built your channel with hard work, gathered your followers, and now you want to sell it — perhaps you no longer have the time, or you are starting a new project. The questions are: what is the right price, and where will you find a buyer? This guide answers both.\n\nWhat determines a channel's price?\nFirst, the number of followers — but not only that. Niche matters a great deal: followers in niches such as jobs, business and finance are more valuable because they are easier to earn from. Channel activity — regular posts, reactions and views — raises the price. The audience's country and language also make a difference; for a Pakistani audience, Pakistani followers are what count. Above all, the followers must be real. A channel with fake followers is easily recognised and will not fetch a good price.\n\nA simple way to set your price\nLook at the prices of similar channels in your niche that are selling in the market, then adjust slightly up or down according to your channel's activity and quality. Price too high and no buyer will come; price too low and your hard work is wasted. If you are unsure, send us your asking price with your listing and we will tell you by email whether it is reasonable for the market.\n\nWhat should your listing include?\nA buyer needs the following information: the channel's name and niche, its follower count, when it was created, how many posts are published each day, and your price. The clearer the information you provide, the sooner a serious buyer will appear. The Sell Your Channel form at AH WhatsApp Channel Dealing asks for exactly these details.\n\nHow do you complete the deal safely?\nAgree everything in writing by email: the final price, the payment method, and when and how admin access will be transferred. Do not hand over full control of the channel before payment is confirmed — and the buyer equally has the right to verify the channel first. Having a trusted platform in the middle reduces the risk on both sides.\n\nThings to avoid\nNever share your OTP or account code — a channel transfer does not require it. An unknown buyer offering a very high price while pressuring you for quick payment is usually running a scam. And after the deal, claiming the channel back or harassing the buyer will permanently damage your reputation.\n\nConclusion\nThe right price, a clear listing and a deal confirmed in writing — these three things will sell your channel at a good price without complications. If you would like to sell your channel, complete the Sell Your Channel form on the website or email us directly at up14042006@gmail.com, and we will list it in the marketplace and present it to buyers.",
    tag: "Selling",
  },
];

// Older databases were seeded with Roman Urdu sample copy. Refresh only
// the clearly-marked sample rows (and legacy blog/popup copy that still
// contains Roman Urdu) to the current professional English text, without
// touching anything the owner has written themselves.
const ROMAN_URDU_MARKERS =
  /\b(karein|karo|aap|hai|mein|nahi|bhi|waghera|dekhein|banayein|khareedein|bechein|chahiye|hoga|hain|khufiya|asal|jald|wala|mukammal|dobara|ghalat|mehfooz|lazmi|rozana)\b/i;

async function ensureSeed(ctx: Ctx): Promise<void> {
  const db = ctx.db<typeof schema>();
  const existingListings = await db.select({ id: schema.listings.id }).from(schema.listings).limit(1);
  if (existingListings.length === 0) {
    await db.insert(schema.listings).values(SAMPLE_LISTINGS.map((l) => ({ ...l, isSample: 1, active: 1 })));
  } else {
    for (const sample of SAMPLE_LISTINGS) {
      await db
        .update(schema.listings)
        .set({ description: sample.description, followers: sample.followers })
        .where(and(eq(schema.listings.title, sample.title), eq(schema.listings.isSample, 1)));
    }
  }
  const existingBlog = await db.select().from(schema.blogPosts).limit(20);
  if (existingBlog.length === 0) {
    await db.insert(schema.blogPosts).values(SAMPLE_BLOG.map((b) => ({ ...b, isSample: 0 })));
  } else {
    for (const post of existingBlog) {
      if (!ROMAN_URDU_MARKERS.test(post.title + " " + post.excerpt + " " + post.body)) continue;
      const sample = SAMPLE_BLOG.find((b) => b.tag === post.tag);
      if (!sample) continue;
      await db
        .update(schema.blogPosts)
        .set({ title: sample.title, excerpt: sample.excerpt, body: sample.body })
        .where(eq(schema.blogPosts.id, post.id));
    }
  }
  const popup = await db.select().from(schema.popupSettings).where(eq(schema.popupSettings.id, 1)).limit(1);
  if (popup.length > 0 && ROMAN_URDU_MARKERS.test(popup[0].title + " " + popup[0].bodyText + " " + popup[0].buttonText)) {
    await db
      .update(schema.popupSettings)
      .set({
        title: "Welcome to AH WhatsApp Channel Dealing!",
        bodyText:
          "Channel buying and selling, promotion and Telegram Bot services — all in one place. This is a sample advertisement; the real advertisement will be added soon.",
        buttonText: "View Marketplace",
      })
      .where(eq(schema.popupSettings.id, 1));
  }
  if (popup.length === 0) {
    await db.insert(schema.popupSettings).values({
      id: 1,
      enabled: 1,
      title: "Welcome to AH WhatsApp Channel Dealing!",
      bodyText:
        "Channel buying and selling, promotion and Telegram Bot services — all in one place. This is a sample advertisement; the real advertisement will be added soon.",
      imageUrl: "",
      buttonText: "View Marketplace",
      buttonLink: "#marketplace",
    });
  }
}

async function getPopup(ctx: Ctx): Promise<PopupRow> {
  await ensureSeed(ctx);
  const rows = await ctx
    .db<typeof schema>()
    .select()
    .from(schema.popupSettings)
    .where(eq(schema.popupSettings.id, 1))
    .limit(1);
  const row = rows[0];
  if (!row) throw new Error("Popup settings not found.");
  return row;
}

// ---------- session helpers ----------

async function createSession(ctx: Ctx, userId: number): Promise<string> {
  const token = randomHex(32);
  await ctx.db<typeof schema>().insert(schema.sessions).values({
    userId,
    tokenHash: await sha256Hex(token),
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
  });
  return token;
}

async function sessionUser(ctx: Ctx, token: string | undefined): Promise<UserRow | null> {
  if (!token) return null;
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select()
    .from(schema.sessions)
    .where(eq(schema.sessions.tokenHash, await sha256Hex(token)))
    .limit(1);
  const session = rows[0];
  if (!session || session.expiresAt.getTime() < Date.now()) return null;
  const users = await db.select().from(schema.users).where(eq(schema.users.id, session.userId)).limit(1);
  return users[0] ?? null;
}

async function requireUser(ctx: Ctx, token: string): Promise<UserRow> {
  const user = await sessionUser(ctx, token);
  if (!user) throw new Error("Please sign in first.");
  return user;
}

async function requireAdmin(ctx: Ctx, token: string): Promise<UserRow> {
  const user = await requireUser(ctx, token);
  if (user.isAdmin !== 1) throw new Error("This area is for administrators only.");
  return user;
}

// ---------- channel image auto-fetch (og:image) ----------
// When the admin pastes a WhatsApp channel link, the server reads the
// public page's og:image / twitter:image so the channel picture appears
// automatically. SSRF-guarded: https only, no credentials, no private /
// localhost / link-local addresses (checked via DNS on every hop),
// limited redirects, timeout and response size. Only an https image
// URL is returned; the page body is never stored or shown.

function isPrivateIp(ip: string): boolean {
  const v4 = ip.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (v4) {
    const [a, b] = [Number(v4[1]), Number(v4[2])];
    return (
      a === 0 || a === 10 || a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127) ||
      a >= 224
    );
  }
  const lower = ip.toLowerCase();
  return (
    lower === "::1" || lower === "::" ||
    lower.startsWith("fe80:") || lower.startsWith("fc") || lower.startsWith("fd") ||
    lower.startsWith("::ffff:127.") || lower.startsWith("::ffff:10.") ||
    lower.startsWith("::ffff:192.168.") || lower.startsWith("::ffff:169.254.")
  );
}

async function assertPublicHttpsUrl(raw: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("Please paste a valid https:// channel link.");
  }
  if (url.protocol !== "https:" || url.username || url.password) {
    throw new Error("Channel link must be a valid https:// link.");
  }
  const host = url.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) {
    throw new Error("That link cannot be used. Please paste the public channel link.");
  }
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(":")) {
    if (isPrivateIp(host.replace(/^\[|\]$/g, ""))) {
      throw new Error("That link cannot be used. Please paste the public channel link.");
    }
    return url;
  }
  let addresses: Array<{ address: string }>;
  try {
    addresses = await lookup(host, { all: true });
  } catch {
    throw new Error("We could not reach that link. Please check it and try again.");
  }
  if (!addresses.length || addresses.some((a) => isPrivateIp(a.address))) {
    throw new Error("That link cannot be used. Please paste the public channel link.");
  }
  return url;
}

function decodeHtmlEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}

function extractMetaImage(html: string, base: URL): string {
  const metas = html.match(/<meta\b[^>]*>/gi) ?? [];
  const wanted = ["og:image:secure_url", "og:image", "twitter:image", "twitter:image:src"];
  for (const key of wanted) {
    for (const tag of metas) {
      const prop = tag.match(/(?:property|name)\s*=\s*["']([^"']+)["']/i)?.[1]?.toLowerCase();
      if (prop !== key) continue;
      const content = tag.match(/content\s*=\s*["']([^"']+)["']/i)?.[1];
      if (!content) continue;
      try {
        const img = new URL(decodeHtmlEntities(content.trim()), base);
        if (img.protocol === "https:" && !img.username && !img.password) return img.toString();
      } catch { /* keep looking */ }
    }
  }
  return "";
}

async function fetchChannelImage(rawLink: string): Promise<string> {
  let url = await assertPublicHttpsUrl(rawLink.trim());
  for (let hop = 0; hop <= 3; hop++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    let res: Response;
    try {
      res = await fetch(url, {
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "user-agent": "Mozilla/5.0 (compatible; AHChannelDealing/1.0; +https://ah-whatsapp-channel-dealing.onrender.com)",
          accept: "text/html,application/xhtml+xml",
        },
      });
    } catch {
      throw new Error("We could not open that channel link. Please check it, or upload the image manually.");
    } finally {
      clearTimeout(timer);
    }
    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (!location || hop === 3) break;
      url = await assertPublicHttpsUrl(new URL(location, url).toString());
      continue;
    }
    if (!res.ok) {
      throw new Error("That channel page could not be opened, so its image could not be fetched. You can upload the image manually.");
    }
    const type = res.headers.get("content-type") ?? "";
    if (!type.includes("text/html") && !type.includes("application/xhtml")) {
      throw new Error("No channel image was found on that link. You can upload the image manually.");
    }
    const reader = res.body?.getReader();
    if (!reader) break;
    const chunks: Uint8Array[] = [];
    let total = 0;
    const MAX_BYTES = 512 * 1024;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BYTES) { await reader.cancel().catch(() => {}); break; }
      chunks.push(value);
      const soFar = new TextDecoder().decode(
        chunks.reduce((acc, c) => { const n = new Uint8Array(acc.length + c.length); n.set(acc); n.set(c, acc.length); return n; }, new Uint8Array()),
      );
      if (/<\/head>/i.test(soFar)) { await reader.cancel().catch(() => {}); break; }
    }
    const html = new TextDecoder().decode(
      chunks.reduce((acc, c) => { const n = new Uint8Array(acc.length + c.length); n.set(acc); n.set(c, acc.length); return n; }, new Uint8Array()),
    );
    const image = extractMetaImage(html, url);
    if (image) {
      await assertPublicHttpsUrl(image);
      return downloadImageAsDataUri(image);
    }
    break;
  }
  throw new Error("No channel image was found on that link. You can upload the image manually.");
}

async function downloadImageAsDataUri(imageUrl: string): Promise<string> {
  // Store the fetched picture itself (data URI in the database) so it
  // keeps showing even if the source CDN link later expires.
  let url = await assertPublicHttpsUrl(imageUrl);
  for (let hop = 0; hop <= 3; hop++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    let res: Response;
    try {
      res = await fetch(url, {
        redirect: "manual",
        signal: controller.signal,
        headers: { "user-agent": "Mozilla/5.0 (compatible; AHChannelDealing/1.0)", accept: "image/jpeg,image/png,image/webp" },
      });
    } catch {
      return imageUrl;
    } finally {
      clearTimeout(timer);
    }
    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (!location || hop === 3) return imageUrl;
      url = await assertPublicHttpsUrl(new URL(location, url).toString()).catch(() => url);
      continue;
    }
    if (!res.ok) return imageUrl;
    let type = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    const buf = new Uint8Array(await res.arrayBuffer());
    if (!["image/jpeg", "image/png", "image/webp"].includes(type)) {
      // Some CDNs (WhatsApp's included) send no content-type: sniff the
      // file signature instead of trusting the header.
      if (buf[0] === 0xff && buf[1] === 0xd8) type = "image/jpeg";
      else if (buf[0] === 0x89 && buf[1] === 0x50) type = "image/png";
      else if (buf[0] === 0x52 && buf[1] === 0x49 && buf[8] === 0x57) type = "image/webp";
      else return imageUrl;
    }
    if (!buf.byteLength || buf.byteLength > 2 * 1024 * 1024) return imageUrl;
    let binary = "";
    for (let i = 0; i < buf.length; i += 0x8000) {
      binary += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    }
    return `data:${type};base64,${btoa(binary)}`;
  }
  return imageUrl;
}

export const Actions = {
  getSite: defineAction({
    description: "Public site data: active listings, blog posts and deal gallery.",
    request: z.object({}),
    response: z.object({
      listings: z.array(listingOut),
      blog: z.array(blogOut),
      gallery: z.array(galleryOut),
      contactEmail: z.string(),
    }),
    async handler(ctx) {
      await ensureSeed(ctx);
      const db = ctx.db<typeof schema>();
      const listings = await db
        .select()
        .from(schema.listings)
        .where(eq(schema.listings.active, 1))
        .orderBy(desc(schema.listings.id));
      const blog = await db.select().from(schema.blogPosts).orderBy(desc(schema.blogPosts.id));
      const gallery = await db.select().from(schema.gallery).orderBy(desc(schema.gallery.id));
      return {
        listings: listings.map(pubListing),
        blog: blog.map(pubBlog),
        gallery: gallery.map(pubGallery),
        contactEmail: CONTACT_EMAIL,
      };
    },
  }),

  signUp: defineAction({
    description:
      "Create an account (password hashed server-side). Admin is granted only via the one-time setup code (claimAdmin), never merely for registering first. Returns a session token and the popup ad to show before the dashboard.",
    request: z.object({
      name: z.string().trim().min(2, "Please enter your name").max(80),
      email: emailField,
      password: z.string().min(6, "Password must be at least 6 characters long").max(100),
    }),
    response: authOut,
    async handler(ctx, args) {
      await ensureSeed(ctx);
      const db = ctx.db<typeof schema>();
      const dupe = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.email, args.email)).limit(1);
      if (dupe.length > 0) throw new Error("This email address is already registered. Please sign in.");
      const salt = randomHex(16);
      const [user] = await db
        .insert(schema.users)
        .values({
          name: args.name,
          email: args.email,
          salt,
          passwordHash: await hashPassword(args.password, salt),
          // Registering first, or with any particular email, never grants
          // admin. The owner claims admin once with ADMIN_SETUP_CODE.
          isAdmin: 0,
        })
        .returning();
      if (!user) throw new Error("Your account could not be created. Please try again.");
      const token = await createSession(ctx, user.id);
      ctx.invalidateQueries();
      return { token, user: pubUser(user), popup: pubPopup(await getPopup(ctx)) };
    },
  }),

  signIn: defineAction({
    description:
      "Sign in with email and password. Returns a session token and the popup ad to show once before the dashboard.",
    request: z.object({ email: emailField, password: z.string().min(1).max(100) }),
    response: authOut,
    async handler(ctx, args) {
      await ensureSeed(ctx);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.users).where(eq(schema.users.email, args.email)).limit(1);
      const user = rows[0];
      if (!user || (await hashPassword(args.password, user.salt)) !== user.passwordHash) {
        throw new Error("Incorrect email address or password.");
      }
      const account = user;
      const token = await createSession(ctx, account.id);
      return { token, user: pubUser(account), popup: pubPopup(await getPopup(ctx)) };
    },
  }),

  signOut: defineAction({
    description: "Sign out by deleting the session.",
    request: z.object({ token: tokenField }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      await ctx
        .db<typeof schema>()
        .delete(schema.sessions)
        .where(eq(schema.sessions.tokenHash, await sha256Hex(args.token)));
      return { ok: true };
    },
  }),

  me: defineAction({
    description: "Current signed-in user with their own orders and sell requests (dashboard data).",
    request: z.object({ token: tokenField }),
    response: z.object({
      user: userOut.nullable(),
      orders: z.array(orderOut),
      sellRequests: z.array(sellOut),
    }),
    async handler(ctx, args) {
      const user = await sessionUser(ctx, args.token);
      if (!user) return { user: null, orders: [], sellRequests: [] };
      const db = ctx.db<typeof schema>();
      const orders = await db
        .select()
        .from(schema.orders)
        .where(eq(schema.orders.userId, user.id))
        .orderBy(desc(schema.orders.id));
      const sell = await db
        .select()
        .from(schema.sellRequests)
        .where(eq(schema.sellRequests.userId, user.id))
        .orderBy(desc(schema.sellRequests.id));
      return { user: pubUser(user), orders: orders.map(pubOrder), sellRequests: sell.map(pubSell) };
    },
  }),

  placeOrder: defineAction({
    description:
      "Place a marketplace order; totals are computed server-side from listing prices and the order is saved for the admin and the buyer's dashboard.",
    request: z.object({
      token: tokenField.optional(),
      name: z.string().trim().min(2, "Please enter your name").max(80),
      email: emailField,
      note: z.string().trim().max(500).default(""),
      items: z
        .array(z.object({ listingId: z.number().int().positive(), qty: z.number().int().min(1).max(10) }))
        .min(1, "Your cart is empty.")
        .max(20),
    }),
    response: z.object({ order: orderOut, contactEmail: z.string() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const user = await sessionUser(ctx, args.token);
      const items: z.infer<typeof orderItemOut>[] = [];
      let total = 0;
      for (const item of args.items) {
        const rows = await db.select().from(schema.listings).where(eq(schema.listings.id, item.listingId)).limit(1);
        const listing = rows[0];
        if (!listing || listing.active !== 1) throw new Error("One of the listings in your cart is no longer available. Please refresh your cart.");
        items.push({ listingId: listing.id, title: listing.title, pricePkr: listing.pricePkr, qty: item.qty });
        total += listing.pricePkr * item.qty;
      }
      const [order] = await db
        .insert(schema.orders)
        .values({
          userId: user?.id ?? null,
          customerName: args.name,
          customerEmail: args.email,
          itemsJson: JSON.stringify(items),
          totalPkr: total,
          note: args.note,
          status: "pending",
        })
        .returning();
      if (!order) throw new Error("Your order could not be saved. Please try again.");
      ctx.invalidateQueries();
      return { order: pubOrder(order), contactEmail: CONTACT_EMAIL };
    },
  }),

  submitSellRequest: defineAction({
    description: "Submit a Sell Your Channel request, saved for the admin to review.",
    request: z.object({
      token: tokenField.optional(),
      name: z.string().trim().min(2, "Please enter your name").max(80),
      email: emailField,
      channelName: z.string().trim().min(2, "Please enter the channel name").max(120),
      channelLink: z.string().trim().max(300).default(""),
      followers: z.string().trim().max(60).default(""),
      askingPricePkr: z.number().int().min(0).max(100_000_000).default(0),
      message: z.string().trim().max(1000).default(""),
    }),
    response: z.object({ request: sellOut, contactEmail: z.string() }),
    async handler(ctx, args) {
      const user = await sessionUser(ctx, args.token);
      const [row] = await ctx
        .db<typeof schema>()
        .insert(schema.sellRequests)
        .values({
          userId: user?.id ?? null,
          name: args.name,
          email: args.email,
          channelName: args.channelName,
          channelLink: args.channelLink,
          followers: args.followers,
          askingPricePkr: args.askingPricePkr,
          message: args.message,
          status: "new",
        })
        .returning();
      if (!row) throw new Error("Your request could not be saved. Please try again.");
      ctx.invalidateQueries();
      return { request: pubSell(row), contactEmail: CONTACT_EMAIL };
    },
  }),

  claimAdmin: defineAction({
    description:
      "One-time admin setup: the signed-in owner enters the private setup code set in the ADMIN_SETUP_CODE environment variable to become admin. Works only while no admin exists; afterwards no new admin can be claimed, and the same code serves as the owner password-recovery code.",
    request: z.object({ token: tokenField, code: z.string().trim().min(4).max(60) }),
    response: z.object({ user: userOut }),
    async handler(ctx, args) {
      const user = await requireUser(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const admins = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.isAdmin, 1)).limit(1);
      if (admins.length > 0 && user.isAdmin !== 1) {
        throw new Error("An administrator account already exists, so the setup code can no longer be used.");
      }
      assertCodeNotLocked(user.email);
      const setupCode = process.env.ADMIN_SETUP_CODE ?? "";
      if (!setupCode || !(await timingSafeEqualText(args.code, setupCode))) {
        recordCodeFailure(user.email);
        throw new Error("Incorrect setup code.");
      }
      clearCodeFailures(user.email);
      const [promoted] = await db
        .update(schema.users)
        .set({ isAdmin: 1 })
        .where(eq(schema.users.id, user.id))
        .returning();
      if (!promoted) throw new Error("Administrator setup could not be completed. Please try again.");
      ctx.invalidateQueries();
      return { user: pubUser(promoted) };
    },
  }),

  resetOwnerPassword: defineAction({
    description:
      "Owner password recovery: the existing administrator resets a forgotten password using the private owner recovery code (the ADMIN_SETUP_CODE value, or the code printed in the server logs). The email address is optional — if it is left blank and the recovery code is correct, the existing owner account is reset; a wrong email address is rejected. Only an existing admin account can be reset — this never creates or promotes an account. All existing sessions are invalidated.",
    request: z.object({
      // Optional: blank means "I forgot which email I used" — the correct
      // recovery code alone then resets the existing owner account.
      email: z.string().trim().toLowerCase().max(120).optional().default(""),
      code: z.string().trim().min(4).max(60),
      newPassword: z.string().min(6, "Password must be at least 6 characters").max(100),
      confirmPassword: z.string().min(6).max(100),
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      if (args.newPassword !== args.confirmPassword) {
        throw new Error("The new passwords do not match. Please enter the same password twice.");
      }
      const lockKey = args.email || "__owner_recovery__";
      assertCodeNotLocked(lockKey);
      const db = ctx.db<typeof schema>();
      const rows = args.email
        ? await db.select().from(schema.users).where(eq(schema.users.email, args.email)).limit(1)
        : await db
            .select()
            .from(schema.users)
            .where(eq(schema.users.isAdmin, 1))
            .orderBy(asc(schema.users.id))
            .limit(1);
      const user = rows[0];
      const recoveryCode = process.env.ADMIN_SETUP_CODE ?? "";
      const codeOk = recoveryCode !== "" && (await timingSafeEqualText(args.code, recoveryCode));
      if (!user || user.isAdmin !== 1 || !codeOk) {
        recordCodeFailure(lockKey);
        throw new Error("Incorrect email address or recovery code.");
      }
      clearCodeFailures(lockKey);
      const salt = randomHex(16);
      await db
        .update(schema.users)
        .set({ salt, passwordHash: await hashPassword(args.newPassword, salt) })
        .where(eq(schema.users.id, user.id));
      // Invalidate every existing session for the owner account.
      await db.delete(schema.sessions).where(eq(schema.sessions.userId, user.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  // ---------- admin (server-side checked on every call) ----------

  adminData: defineAction({
    description:
      "Admin only: all listings, orders, sell requests, blog posts, gallery, popup settings and registered users.",
    request: z.object({ token: tokenField }),
    response: z.object({
      listings: z.array(listingOut),
      orders: z.array(orderOut),
      sellRequests: z.array(sellOut),
      blog: z.array(blogOut),
      gallery: z.array(galleryOut),
      popup: popupOut,
      users: z.array(z.object({ id: z.number(), name: z.string(), email: z.string(), isAdmin: z.boolean(), createdAt: z.string() })),
    }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const listings = await db.select().from(schema.listings).orderBy(desc(schema.listings.id));
      const orders = await db.select().from(schema.orders).orderBy(desc(schema.orders.id));
      const sell = await db.select().from(schema.sellRequests).orderBy(desc(schema.sellRequests.id));
      const blog = await db.select().from(schema.blogPosts).orderBy(desc(schema.blogPosts.id));
      const gallery = await db.select().from(schema.gallery).orderBy(desc(schema.gallery.id));
      const users = await db.select().from(schema.users).orderBy(asc(schema.users.id));
      return {
        listings: listings.map(pubListing),
        orders: orders.map(pubOrder),
        sellRequests: sell.map(pubSell),
        blog: blog.map(pubBlog),
        gallery: gallery.map(pubGallery),
        popup: pubPopup(await getPopup(ctx)),
        users: users.map((u) => ({ ...pubUser(u), createdAt: u.createdAt.toISOString() })),
      };
    },
  }),

  savePopup: defineAction({
    description: "Admin only: enable/disable and edit the popup ad shown after sign-in.",
    request: z.object({
      token: tokenField,
      enabled: z.boolean(),
      title: z.string().trim().max(120),
      bodyText: z.string().trim().max(600),
      imageUrl: imageField,
      buttonText: z.string().trim().max(60),
      buttonLink: z.string().trim().max(600),
    }),
    response: z.object({ popup: popupOut }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      await ensureSeed(ctx);
      const [row] = await ctx
        .db<typeof schema>()
        .update(schema.popupSettings)
        .set({
          enabled: args.enabled ? 1 : 0,
          title: args.title,
          bodyText: args.bodyText,
          imageUrl: args.imageUrl,
          buttonText: args.buttonText,
          buttonLink: args.buttonLink,
        })
        .where(eq(schema.popupSettings.id, 1))
        .returning();
      if (!row) throw new Error("The popup advertisement could not be saved. Please try again.");
      ctx.invalidateQueries();
      return { popup: pubPopup(row) };
    },
  }),

  fetchChannelImage: defineAction({
    description: "Admin only: fetch the public channel picture (og:image) for a pasted channel link.",
    request: z.object({ token: tokenField, channelLink: channelLinkField }),
    response: z.object({ imageUrl: z.string() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      if (!args.channelLink) throw new Error("Please paste the channel link first.");
      return { imageUrl: await fetchChannelImage(args.channelLink) };
    },
  }),

  saveListing: defineAction({
    description: "Admin only: add or edit a marketplace listing (channels, promotion packages, services, bots).",
    request: z.object({
      token: tokenField,
      id: z.number().int().positive().optional(),
      title: z.string().trim().min(2, "Please enter a title").max(140),
      category: categoryField,
      description: z.string().trim().max(2000).default(""),
      pricePkr: z.number().int().min(0).max(100_000_000),
      followers: z.string().trim().max(60).default(""),
      badge: z.string().trim().max(40).default(""),
      channelLink: channelLinkField,
      imageUrl: imageField,
      active: z.boolean().default(true),
    }),
    response: z.object({ listing: listingOut }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      // Auto image: if a channel link is given but no image was chosen,
      // fetch the channel picture from the link. A manually uploaded /
      // pasted image always wins. Fetch failure never blocks saving.
      let imageUrl = args.imageUrl;
      if (!imageUrl && args.channelLink) {
        imageUrl = await fetchChannelImage(args.channelLink).catch(() => "");
      }
      const values = {
        title: args.title,
        category: args.category,
        description: args.description,
        pricePkr: args.pricePkr,
        followers: args.followers,
        badge: args.badge,
        channelLink: args.channelLink,
        imageUrl,
        active: args.active ? 1 : 0,
        isSample: 0,
      };
      const [row] = args.id
        ? await db.update(schema.listings).set(values).where(eq(schema.listings.id, args.id)).returning()
        : await db.insert(schema.listings).values(values).returning();
      if (!row) throw new Error("The listing could not be saved. Please try again.");
      ctx.invalidateQueries();
      return { listing: pubListing(row) };
    },
  }),

  deleteListing: defineAction({
    description: "Admin only: delete a marketplace listing.",
    request: z.object({ token: tokenField, id: z.number().int().positive() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      await ctx.db<typeof schema>().delete(schema.listings).where(eq(schema.listings.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  saveBlogPost: defineAction({
    description: "Admin only: add or edit a blog post.",
    request: z.object({
      token: tokenField,
      id: z.number().int().positive().optional(),
      title: z.string().trim().min(3, "Please enter a title").max(180),
      excerpt: z.string().trim().max(400).default(""),
      body: z.string().trim().max(8000).default(""),
      tag: z.string().trim().max(40).default("Guide"),
      imageUrl: imageField,
    }),
    response: z.object({ post: blogOut }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const values = { title: args.title, excerpt: args.excerpt, body: args.body, tag: args.tag, imageUrl: args.imageUrl, isSample: 0 };
      const [row] = args.id
        ? await db.update(schema.blogPosts).set(values).where(eq(schema.blogPosts.id, args.id)).returning()
        : await db.insert(schema.blogPosts).values(values).returning();
      if (!row) throw new Error("The blog post could not be saved. Please try again.");
      ctx.invalidateQueries();
      return { post: pubBlog(row) };
    },
  }),

  deleteBlogPost: defineAction({
    description: "Admin only: delete a blog post.",
    request: z.object({ token: tokenField, id: z.number().int().positive() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      await ctx.db<typeof schema>().delete(schema.blogPosts).where(eq(schema.blogPosts.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  saveGalleryItem: defineAction({
    description: "Admin only: add or edit a deal-screenshot gallery entry.",
    request: z.object({
      token: tokenField,
      id: z.number().int().positive().optional(),
      title: z.string().trim().min(2, "Please enter a title").max(140),
      caption: z.string().trim().max(400).default(""),
      imageUrl: imageField,
    }),
    response: z.object({ item: galleryOut }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const values = { title: args.title, caption: args.caption, imageUrl: args.imageUrl };
      const [row] = args.id
        ? await db.update(schema.gallery).set(values).where(eq(schema.gallery.id, args.id)).returning()
        : await db.insert(schema.gallery).values(values).returning();
      if (!row) throw new Error("The gallery item could not be saved. Please try again.");
      ctx.invalidateQueries();
      return { item: pubGallery(row) };
    },
  }),

  deleteGalleryItem: defineAction({
    description: "Admin only: delete a gallery entry.",
    request: z.object({ token: tokenField, id: z.number().int().positive() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      await ctx.db<typeof schema>().delete(schema.gallery).where(eq(schema.gallery.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  updateOrderStatus: defineAction({
    description: "Admin only: change an order's status.",
    request: z.object({
      token: tokenField,
      id: z.number().int().positive(),
      status: z.enum(["pending", "confirmed", "completed", "cancelled"]),
    }),
    response: z.object({ order: orderOut }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const [row] = await ctx
        .db<typeof schema>()
        .update(schema.orders)
        .set({ status: args.status })
        .where(eq(schema.orders.id, args.id))
        .returning();
      if (!row) throw new Error("Order not found.");
      ctx.invalidateQueries();
      return { order: pubOrder(row) };
    },
  }),

  updateSellStatus: defineAction({
    description: "Admin only: change a sell request's status.",
    request: z.object({
      token: tokenField,
      id: z.number().int().positive(),
      status: z.enum(["new", "reviewing", "accepted", "rejected"]),
    }),
    response: z.object({ request: sellOut }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const [row] = await ctx
        .db<typeof schema>()
        .update(schema.sellRequests)
        .set({ status: args.status })
        .where(eq(schema.sellRequests.id, args.id))
        .returning();
      if (!row) throw new Error("Request not found.");
      ctx.invalidateQueries();
      return { request: pubSell(row) };
    },
  }),
} satisfies ActionsModule;
