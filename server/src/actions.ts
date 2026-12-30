// AH WhatsApp Channel Dealing — server actions.
// Real backend: accounts with hashed passwords, sessions, marketplace
// listings, orders, sell requests, blog, gallery and popup-ad settings.
// Contact is email only (up14042006@gmail.com); no phone number anywhere.
// No bug/crash tools or services — Telegram Bot means legitimate bots only.

import { defineAction, z, type ActionsModule, type Ctx } from "./runtime";
import { asc, desc, eq } from "drizzle-orm";
import * as schema from "./schema";

export const CONTACT_EMAIL = "up14042006@gmail.com";

// One-time admin setup: the site owner sets their own private setup code
// in the ADMIN_SETUP_CODE environment variable on their hosting. Claiming
// works once — as soon as an admin exists, the code is dead. No setup code
// or hash is shipped in this source package.

const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .min(5)
  .max(120)
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Sahi email likhein");
const tokenField = z.string().min(10).max(200);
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
      "Sample listing — asal listing jald lag jayegi. Daily tech news aur mobile tips wala channel.",
    pricePkr: 15000,
    followers: "10,000+ followers",
    badge: "Hot Deal",
  },
  {
    title: "[Sample] Islamic Quotes Channel",
    category: "channels",
    description:
      "Sample listing — asal listing jald lag jayegi. Rozana Islamic quotes aur hadees share karne wala channel.",
    pricePkr: 8000,
    followers: "5,000+ followers",
    badge: "",
  },
  {
    title: "[Sample] Jobs Alert Pakistan Channel",
    category: "channels",
    description:
      "Sample listing — asal listing jald lag jayegi. Government aur private jobs ki daily updates wala channel.",
    pricePkr: 25000,
    followers: "25,000+ followers",
    badge: "Premium",
  },
  {
    title: "[Sample] Cricket Live Updates Channel",
    category: "channels",
    description:
      "Sample listing — asal listing jald lag jayegi. Live score aur cricket news wala active channel.",
    pricePkr: 12000,
    followers: "8,500+ followers",
    badge: "",
  },
  {
    title: "[Sample] Starter Promotion",
    category: "promotion",
    description:
      "Sample package — asal rates jald lag jayenge.\n• 1 din channel promotion\n• 2 bade channels par post\n• Basic report",
    pricePkr: 1000,
    followers: "1 din",
    badge: "",
  },
  {
    title: "[Sample] Growth Promotion",
    category: "promotion",
    description:
      "Sample package — asal rates jald lag jayenge.\n• 3 din channel promotion\n• 5 bade channels par post\n• Pin post + report",
    pricePkr: 2500,
    followers: "3 din",
    badge: "Popular",
  },
  {
    title: "[Sample] Pro Promotion",
    category: "promotion",
    description:
      "Sample package — asal rates jald lag jayenge.\n• 7 din full promotion\n• 10+ channels par post\n• Daily report + support",
    pricePkr: 5000,
    followers: "7 din",
    badge: "Best Value",
  },
  {
    title: "[Sample] Channel Setup Service",
    category: "whatsapp-services",
    description:
      "Sample service — asal service jald lag jayegi. Naya WhatsApp channel professional name, logo aur description ke saath setup.",
    pricePkr: 500,
    followers: "Same day",
    badge: "",
  },
  {
    title: "[Sample] Channel Growth Consultancy",
    category: "whatsapp-services",
    description:
      "Sample service — asal service jald lag jayegi. Channel grow karne ki mukammal strategy aur content plan.",
    pricePkr: 1500,
    followers: "1 session",
    badge: "",
  },
  {
    title: "[Sample] Business Catalog Setup",
    category: "whatsapp-services",
    description:
      "Sample service — asal service jald lag jayegi. WhatsApp Business catalog aur auto-reply setup apne business ke liye.",
    pricePkr: 2000,
    followers: "2 din",
    badge: "",
  },
  {
    title: "[Sample] Telegram Welcome Bot",
    category: "telegram-bot",
    description:
      "Sample service — asal service jald lag jayegi. Apne Telegram group/channel ke liye welcome aur auto-reply bot (sirf legitimate use).",
    pricePkr: 3000,
    followers: "Custom bot",
    badge: "New",
  },
  {
    title: "[Sample] Telegram Order Bot",
    category: "telegram-bot",
    description:
      "Sample service — asal service jald lag jayegi. Telegram par orders lene wala simple bot apne business ke liye.",
    pricePkr: 6000,
    followers: "Custom bot",
    badge: "",
  },
];

const SAMPLE_BLOG = [
  {
    title: "WhatsApp Channel Khareedne Se Pehle Ye 7 Cheezein Lazmi Check Karein",
    excerpt:
      "Followers ki tadaad hi sab kuch nahi hoti. Channel khareedne se pehle activity, growth history, niche aur admin access — ye mukammal checklist aap ko ghalat deal se bachayegi.",
    body: "WhatsApp channel khareedna aaj kal ek aam investment ban gaya hai. Business owners ko ready audience mil jati hai, creators ko shuruaat se mehnat nahi karni parti, aur sellers ko apni mehnat ki price mil jati hai. Lekin isi demand ki wajah se market mein ghalat deals bhi bohat hain. Ye guide un 7 cheezon par hai jo har buyer ko deal se pehle lazmi check karni chahiyein.\n\n1. Followers ki asal tadaad aur quality\nSirf number na dekhein. 50,000 followers wala channel agar mahinon se khaali para hai to us ki value 5,000 active followers wale channel se kam ho sakti hai. Seller se recent posts par reactions aur views ki maloomat mangein. Agar followers achanak ek din mein bohat zyada barhe hon to ye fake followers ki nishani ho sakti hai.\n\n2. Channel ki activity aur purani posts\nChannel khol kar purani posts dekhein. Kya posts regular hain? Content original hai ya kahin se copy kiya gaya hai? Agar channel par spam, ghair-qanooni content ya doosron ki copyrighted cheezein bhari hui hain to baad mein channel band honay ka khatra rehta hai — aur nuqsan buyer ka hota hai.\n\n3. Niche aur audience ka match\nChannel ki niche aap ke maqsad se match karni chahiye. Cricket channel ke followers ko aap tech products bechne ki koshish karein ge to zyada tar log channel chhor dein ge. Jitna qareeb niche match hoga, utni hi deal faidamand hogi.\n\n4. Growth history\nSeller se poochhein ke channel kab banaya gaya tha aur followers kis raftaar se barhe. Aahista aur musalsal growth asal audience ki pehchan hai. Ek raat mein hazaron followers aana aam tor par bots ya fake promotion ki alamat hai, aur aisi audience kabhi customer nahi banti.\n\n5. Admin access ka tareeqa pehle clear karein\nDeal se pehle likh kar tay karein ke admin access kaise transfer hoga, seller kab channel chhorega, aur payment kis marhalay par hogi. Har baat email par confirm karein taake baad mein koi jhagra na ho. Jo seller likh kar confirm karne se katraye, us se deal na karein.\n\n6. Price ka andaza market se lagayein\nChannel ki price sirf followers par nahi, niche, activity aur audience ki quality par hoti hai. Ek hi niche ke do teen channels ki prices compare karein. Bohat sasti deal aksar scam hoti hai — agar price ghair-mamooli tor par kam hai to wajah zaroor poochhein.\n\n7. OTP kabhi share na karein\nSab se ahem baat: channel ki dealing mein aap ke OTP ya verification code ki kabhi zaroorat nahi hoti. Jo shakhs code mange — chahe wo khud ko seller, admin ya support team kahe — wo aap ka account churanay ki koshish kar raha hai. Aisi surat mein foran rabta khatam karein.\n\nAakhir mein yaad rakhein: achi deal wo hai jo jaldi mein nahi, tasalli se ho. AH WhatsApp Channel Dealing par har deal email par confirm hoti hai, aur aap kisi bhi listing ke baare mein pehle sawal pooch sakte hain. Sawal ho to humein email karein — deal se pehle tasalli aap ka haq hai.",
    tag: "Guide",
  },
  {
    title: "Channel Promotion Se Asal Followers Kaise Barhayein — Mukammal Guide",
    excerpt:
      "Promotion tab kaam karti hai jab content ready ho. Sahi package, sahi timing aur sahi channels choose karne ka tareeqa, taake har rupee asal growth mein badle.",
    body: "Har channel owner ka khawab hota hai ke us ke followers hazaron mein hon. Promotion is ka sab se tez tareeqa hai — lekin sirf tab, jab sahi tareeqay se ki jaye. Ghalat promotion par paisa zaya hota hai aur followers aa kar wapis chale jate hain. Is guide mein hum wohi tareeqa batayein ge jo asal mein kaam karta hai.\n\nPehla qadam: content ready karein\nPromotion se pehle apne channel par kam az kam 10 se 15 achi, original posts laga lein. Jab naya visitor channel khole to use foran samajh aana chahiye ke ye channel kis baare mein hai aur use join karke kya milega. Khaali channel ki promotion aise hi hai jaise band dukaan ka ishtehaar lagana.\n\nDoosra qadam: apni niche ke channels choose karein\nPromotion hamesha apni niche ke bade channels par lein. Agar aap ka channel jobs ke baare mein hai to jobs, education aur career channels par promotion faida degi; entertainment channel par post karne se log aayenge zaroor, lekin do din mein chhor jayenge. Niche match hi asal growth ki kunji hai.\n\nTeesra qadam: post ka waqt aur andaz\nPromotion post us waqt lagni chahiye jab log zyada active hon — aam tor par shaam ke auqaat mein. Post mein wazeh likha ho ke channel join karne se kya milega: masalan \"Rozana government jobs ki updates, sab se pehle.\" Sirf channel ka naam likh dena kafi nahi hota; wajah batana zaroori hai.\n\nChotha qadam: package ka size apne budget se match karein\nChhota package pehle try karein, natija dekhein, phir bara package lein. Ek din ki promotion se andaza ho jata hai ke audience respond kar rahi hai ya nahi. AH WhatsApp Channel Dealing ke promotion packages isi liye mukhtalif sizes mein hain — Starter se Pro tak — taake har budget ke hisaab se shuruaat ho sake.\n\nPaanchwa qadam: promotion ke baad content jaari rakhein\nPromotion se aaye hue followers ko rokna aap ke content ka kaam hai. Promotion walay dinon mein khaas tor par achi posts lagayein, taake naye logon ko lage ke join karna sahi faisla tha. Agar channel khaali para raha to followers aahista aahista kam honay lagte hain.\n\nAam ghaltiyan jin se bachein\nFake followers khareedna sab se bari ghalti hai — number barh jata hai lekin koi post nahi dekhta, aur channel ki saakh kharab hoti hai. Doosri ghalti: ek hi din mein bohat zyada promotion posts karwana, jis se log tang aa kar channel mute kar dete hain. Teesri ghalti: promotion ke baad report na lena. Hamesha poochhein ke post kin channels par lagi aur kitne logon tak pohanchi.\n\nNatija\nPromotion koi jadoo nahi, ek amal hai: ready content, sahi niche, sahi waqt aur musalsal mehnat. In chaar cheezon ke saath chhota sa channel bhi kuch hafton mein hazaron followers tak pohanch sakta hai. Agar aap promotion package lena chahte hain ya pehle mashwara chahiye, to humein email karein — hum aap ki niche ke hisaab se behtareen package suggest karein ge.",
    tag: "Promotion",
  },
  {
    title: "Account Safety Guide: OTP Scam Se Apna WhatsApp Aur Telegram Kaise Bachayein",
    excerpt:
      "Scammers ka sab se aam hathiyar OTP mangna hai. Ye guide batati hai ke scam pehchanein kaise, two-step verification kyun zaroori hai, aur account chala jaye to kya karein.",
    body: "Har haftay hazaron log apna WhatsApp ya Telegram account sirf ek ghalti ki wajah se kho dete hain: unhon ne apna OTP (verification code) kisi ko bata diya. Scammers itne chaalaak ho gaye hain ke wo khud ko bank, support team, dost, ya channel buyer/seller zahir karke code mang lete hain. Is guide mein hum aap ko batayein ge ke ye scam kaise kaam karta hai aur aap apna account kaise mehfooz rakh sakte hain.\n\nOTP scam kaam kaise karta hai?\nScammer pehle aap ke number par login ki koshish karta hai, jis se aap ke phone par ek verification code aata hai. Phir wo aap ko call ya message karke koi bahana banata hai: \"Main channel khareedna chahta hoon, tasdeeq ke liye code bhejein\" ya \"Aap ka account band honay wala hai, code bata kar verify karein.\" Jaise hi aap code batate hain, wo aap ke account mein login ho jata hai — aur phir aap ke contacts se paisay mangna shuru kar deta hai.\n\nYaad rakhein: asal companies kabhi OTP nahi mangti. WhatsApp, Telegram, bank — koi bhi aap se code nahi mangta. AH WhatsApp Channel Dealing bhi kabhi OTP, PIN ya password nahi mangta. Channel ki dealing mein code ki kabhi zaroorat hi nahi hoti.\n\nTwo-step verification lazmi on karein\nWhatsApp mein Settings > Account > Two-step verification mein ja kar ek PIN lagayein. Telegram mein Settings > Privacy and Security > Two-Step Verification se password lagayein. Is ke baad agar kisi ko aap ka OTP mil bhi jaye to wo PIN ke baghair login nahi kar sakta. PIN apni date of birth jaisa asaan na rakhein aur kisi ko na batayein.\n\nScam ki pehchan\nChand nishaniyan yaad kar lein: (1) koi achanak code mange, (2) jaldi karne ka dabao dalay — \"abhi batao warna account band\", (3) ghair-mamooli sasti deal ya inaam ka lalach de, (4) ajeeb se number ya email se rabta kare. In mein se koi ek bhi nazar aaye to rabta khatam kar dein.\n\nAgar account chala jaye to kya karein?\nForan apne number se dobara login karne ki koshish karein — naya code mangwayein, is se scammer ka session band ho jata hai. Agar two-step PIN bhi badal diya gaya ho to WhatsApp/Telegram ki official support se email ke zariye rabta karein. Apne qareebi contacts ko kisi doosray zariye se ittila dein ke aap ka account compromise ho gaya hai, taake koi paisay na bhejay.\n\nChannel dealing mein khaas ehtiyaat\nChannel bechte ya khareedte waqt admin access ki muntaqili ka amal pehle email par tay karein. Seller ko channel ka admin banana ek baat hai, apne poore account ka code dena bilkul doosri baat — doosri baat kabhi na karein. Jo shakhs deal ke naam par code mange, wo buyer nahi, chor hai.\n\nAakhir mein: aap ka OTP aap ke ghar ki chaabi hai. Chaabi kabhi ajnabi ko nahi di jati — chahe wo kitni hi achi baat kyun na kare. Ye ek usool yaad kar lein, aap ka account hamesha mehfooz rahega.",
    tag: "Safety",
  },
  {
    title: "Apna WhatsApp Channel Bechna Hai? Price Tay Karne Aur Buyer Dhoondne Ka Tareeqa",
    excerpt:
      "Channel ki sahi price kaise lagayein, listing mein kya likhein, aur deal mehfooz tareeqay se mukammal kaise karein — sellers ke liye mukammal rehnumai.",
    body: "Aap ne mehnat se channel banaya, followers jama kiye, aur ab aap use bechna chahte hain — shayad waqt nahi milta, shayad naya project shuru karna hai. Sawal ye hai: channel ki sahi price kya hai, aur buyer kahan milega? Is guide mein dono sawalon ka jawab hai.\n\nChannel ki price kin cheezon par hoti hai?\nSab se pehle followers ki tadaad, lekin sirf yehi nahi. Niche bohat ahem hai: jobs, business aur finance jaisi niches ke followers zyada qeemti hotay hain kyunke un se kamai asaan hoti hai. Channel ki activity — regular posts, reactions, views — price barhati hai. Audience ka mulk aur zaban bhi farq dalti hai; Pakistani audience ke liye Pakistani followers hi kaam ke hain. Aur sab se barh kar: followers asal hon. Fake followers wala channel pehchan liya jata hai aur us ki koi price nahi milti.\n\nPrice lagane ka asaan tareeqa\nApni niche ke milte-julte channels ki prices dekhein jo market mein bik rahe hain. Phir apne channel ki activity aur quality ke hisaab se thora upar ya neeche rakhein. Bohat zyada price lagane se buyer nahi milta; bohat kam lagane se aap ki mehnat zaya hoti hai. Agar andaza na ho to listing mein apni mangi hui price likh kar bhej dein — hum email par bata dein ge ke market ke hisaab se ye munasib hai ya nahi.\n\nListing mein kya likhna chahiye?\nBuyer ko ye maloomat chahiyein: channel ka naam aur niche, followers ki tadaad, channel kab banaya gaya, rozana kitni posts hoti hain, aur aap ki price. Jitni wazeh maloomat dein ge, utni jaldi sanjeeda buyer milega. AH WhatsApp Channel Dealing par Sell Your Channel form mein yehi maloomat mangi jati hain.\n\nDeal mehfooz tareeqay se kaise karein?\nHar baat email par likh kar tay karein: final price, payment ka tareeqa, aur admin access kab aur kaise transfer hoga. Payment milne ki tasdeeq ke baghair channel ka poora control na dein, aur buyer ko bhi yehi haq hai ke wo pehle channel ki tasdeeq kare. Isi liye darmiyan mein ek bharosay wala platform honay se dono taraf ka khatra kam ho jata hai.\n\nIn baaton se bachein\nApna OTP ya account ka code kabhi na dein — channel transfer ke liye is ki zaroorat nahi hoti. Ajnabi buyer jo bohat zyada price ki peshkash kare aur jaldi payment ka dabao dalay, aam tor par scam hota hai. Aur deal ke baad channel par dobara dawa karna ya buyer ko tang karna aap ki saakh hamesha ke liye kharab kar deta hai.\n\nNatija\nSahi price, wazeh listing aur likhi hui deal — ye teen cheezein aap ke channel ko achi price par aur bina jhanjhat bech deti hain. Agar aap apna channel bechna chahte hain to website par Sell Your Channel form bharein ya seedha email karein; hum aap ki listing marketplace mein laga kar buyers tak pohanchayein ge.",
    tag: "Selling",
  },
];

async function ensureSeed(ctx: Ctx): Promise<void> {
  const db = ctx.db<typeof schema>();
  const existingListings = await db.select({ id: schema.listings.id }).from(schema.listings).limit(1);
  if (existingListings.length === 0) {
    await db.insert(schema.listings).values(SAMPLE_LISTINGS.map((l) => ({ ...l, isSample: 1, active: 1 })));
  }
  const existingBlog = await db.select({ id: schema.blogPosts.id }).from(schema.blogPosts).limit(1);
  if (existingBlog.length === 0) {
    await db.insert(schema.blogPosts).values(SAMPLE_BLOG.map((b) => ({ ...b, isSample: 0 })));
  }
  const popup = await db.select().from(schema.popupSettings).where(eq(schema.popupSettings.id, 1)).limit(1);
  if (popup.length === 0) {
    await db.insert(schema.popupSettings).values({
      id: 1,
      enabled: 1,
      title: "AH WhatsApp Channel Dealing mein khush amdeed!",
      bodyText:
        "Channels Buy & Sell, Promotion aur Telegram Bot services — sab ek hi jagah. Ye sample ad hai, asal ad jald lag jayega.",
      imageUrl: "",
      buttonText: "Marketplace dekhein",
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
  if (!row) throw new Error("Popup settings nahi milin");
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
  if (!user) throw new Error("Pehle sign in karein");
  return user;
}

async function requireAdmin(ctx: Ctx, token: string): Promise<UserRow> {
  const user = await requireUser(ctx, token);
  if (user.isAdmin !== 1) throw new Error("Ye sirf admin ke liye hai");
  return user;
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
      name: z.string().trim().min(2, "Apna naam likhein").max(80),
      email: emailField,
      password: z.string().min(6, "Password kam az kam 6 characters ka ho").max(100),
    }),
    response: authOut,
    async handler(ctx, args) {
      await ensureSeed(ctx);
      const db = ctx.db<typeof schema>();
      const dupe = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.email, args.email)).limit(1);
      if (dupe.length > 0) throw new Error("Ye email pehle se registered hai, sign in karein");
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
      if (!user) throw new Error("Account nahi ban saka, dobara try karein");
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
        throw new Error("Email ya password ghalat hai");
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
      name: z.string().trim().min(2, "Apna naam likhein").max(80),
      email: emailField,
      note: z.string().trim().max(500).default(""),
      items: z
        .array(z.object({ listingId: z.number().int().positive(), qty: z.number().int().min(1).max(10) }))
        .min(1, "Cart khaali hai")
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
        if (!listing || listing.active !== 1) throw new Error("Ek listing ab available nahi hai, cart refresh karein");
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
      if (!order) throw new Error("Order save nahi ho saka, dobara try karein");
      ctx.invalidateQueries();
      return { order: pubOrder(order), contactEmail: CONTACT_EMAIL };
    },
  }),

  submitSellRequest: defineAction({
    description: "Submit a Sell Your Channel request, saved for the admin to review.",
    request: z.object({
      token: tokenField.optional(),
      name: z.string().trim().min(2, "Apna naam likhein").max(80),
      email: emailField,
      channelName: z.string().trim().min(2, "Channel ka naam likhein").max(120),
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
      if (!row) throw new Error("Request save nahi ho saki, dobara try karein");
      ctx.invalidateQueries();
      return { request: pubSell(row), contactEmail: CONTACT_EMAIL };
    },
  }),

  claimAdmin: defineAction({
    description:
      "One-time admin setup: the signed-in owner enters the private setup code set in the ADMIN_SETUP_CODE environment variable to become admin. Works only while no admin exists; afterwards the code is dead.",
    request: z.object({ token: tokenField, code: z.string().trim().min(4).max(60) }),
    response: z.object({ user: userOut }),
    async handler(ctx, args) {
      const user = await requireUser(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const admins = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.isAdmin, 1)).limit(1);
      if (admins.length > 0 && user.isAdmin !== 1) {
        throw new Error("Admin pehle se maujood hai, setup code ab kaam nahi karega");
      }
      const setupCode = process.env.ADMIN_SETUP_CODE ?? "";
      if (!setupCode || args.code !== setupCode) {
        throw new Error("Setup code ghalat hai");
      }
      const [promoted] = await db
        .update(schema.users)
        .set({ isAdmin: 1 })
        .where(eq(schema.users.id, user.id))
        .returning();
      if (!promoted) throw new Error("Admin setup nahi ho saka");
      ctx.invalidateQueries();
      return { user: pubUser(promoted) };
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
      imageUrl: z.string().trim().max(600),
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
      if (!row) throw new Error("Popup save nahi ho saka");
      ctx.invalidateQueries();
      return { popup: pubPopup(row) };
    },
  }),

  saveListing: defineAction({
    description: "Admin only: add or edit a marketplace listing (channels, promotion packages, services, bots).",
    request: z.object({
      token: tokenField,
      id: z.number().int().positive().optional(),
      title: z.string().trim().min(2, "Title likhein").max(140),
      category: categoryField,
      description: z.string().trim().max(2000).default(""),
      pricePkr: z.number().int().min(0).max(100_000_000),
      followers: z.string().trim().max(60).default(""),
      badge: z.string().trim().max(40).default(""),
      active: z.boolean().default(true),
    }),
    response: z.object({ listing: listingOut }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const values = {
        title: args.title,
        category: args.category,
        description: args.description,
        pricePkr: args.pricePkr,
        followers: args.followers,
        badge: args.badge,
        active: args.active ? 1 : 0,
        isSample: 0,
      };
      const [row] = args.id
        ? await db.update(schema.listings).set(values).where(eq(schema.listings.id, args.id)).returning()
        : await db.insert(schema.listings).values(values).returning();
      if (!row) throw new Error("Listing save nahi ho saki");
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
      title: z.string().trim().min(3, "Title likhein").max(180),
      excerpt: z.string().trim().max(400).default(""),
      body: z.string().trim().max(8000).default(""),
      tag: z.string().trim().max(40).default("Guide"),
    }),
    response: z.object({ post: blogOut }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const values = { title: args.title, excerpt: args.excerpt, body: args.body, tag: args.tag, isSample: 0 };
      const [row] = args.id
        ? await db.update(schema.blogPosts).set(values).where(eq(schema.blogPosts.id, args.id)).returning()
        : await db.insert(schema.blogPosts).values(values).returning();
      if (!row) throw new Error("Post save nahi ho saki");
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
      title: z.string().trim().min(2, "Title likhein").max(140),
      caption: z.string().trim().max(400).default(""),
      imageUrl: z.string().trim().max(600).default(""),
    }),
    response: z.object({ item: galleryOut }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const values = { title: args.title, caption: args.caption, imageUrl: args.imageUrl };
      const [row] = args.id
        ? await db.update(schema.gallery).set(values).where(eq(schema.gallery.id, args.id)).returning()
        : await db.insert(schema.gallery).values(values).returning();
      if (!row) throw new Error("Gallery item save nahi ho saka");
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
      if (!row) throw new Error("Order nahi mila");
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
      if (!row) throw new Error("Request nahi mili");
      ctx.invalidateQueries();
      return { request: pubSell(row) };
    },
  }),
} satisfies ActionsModule;
