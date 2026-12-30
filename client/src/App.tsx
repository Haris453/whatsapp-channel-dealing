// AH WhatsApp Channel Dealing — dark premium marketplace with the AH logo.
// Professional English UI. Email-only contact, no phone number,
// no bug/crash anything; Telegram Bot = legitimate bots only.

import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  BadgeCheck,
  Bot,
  Check,
  ChevronDown,
  ClipboardList,
  Image as ImageIcon,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Megaphone,
  MessageCircle,
  Minus,
  Newspaper,
  Package,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Star,
  Trash2,
  Upload,
  ExternalLink,
  TrendingUp,
  User as UserIcon,
  Users,
  X,
  Zap,
} from "lucide-react";
import { actionFields } from "./fields";
import type { Actions } from "./types";
import { api, type ApiResponse } from "./api";
import logoImg from "./assets/logo";

const FIELDS = actionFields<Actions>();
const CONTACT_EMAIL = "up14042006@gmail.com";
// Official WhatsApp channel ("Daily Journal"). Paste the real channel link
// here (for example "https://whatsapp.com/channel/XXXX") and the Follow
// button below activates automatically. Leave empty until the owner
// provides the link — never invent a channel URL.
const DAILY_JOURNAL_CHANNEL_URL = "https://whatsapp.com/channel/0029Vb9Kyj3IyPtXcnKrWe0x";
// The Admin Panel opens only at this separate direct path. It is never
// linked from any menu, button, or dashboard on the main website.
const ADMIN_PATH = "/ah-admin-panel";
const IS_ADMIN_PATH =
  typeof window !== "undefined" && window.location.pathname.replace(/\/+$/, "") === ADMIN_PATH;

type Site = ApiResponse<typeof api, "getSite">;
type Listing = Site["listings"][number];
type BlogPost = Site["blog"][number];
type Category = Listing["category"];
type Me = ApiResponse<typeof api, "me">;
type AppUser = NonNullable<Me["user"]>;
type Popup = ApiResponse<typeof api, "signIn">["popup"];
type Order = ApiResponse<typeof api, "placeOrder">["order"];
type AdminData = ApiResponse<typeof api, "adminData">;

const CATEGORY_META: Record<Category, { label: string; icon: ReactNode; grad: string }> = {
  channels: {
    label: "Channels Buy & Sell",
    icon: <ShoppingBag className="h-6 w-6" />,
    grad: "from-emerald-500/35 via-teal-500/15 to-transparent",
  },
  promotion: {
    label: "Promotion",
    icon: <Megaphone className="h-6 w-6" />,
    grad: "from-amber-400/30 via-emerald-500/15 to-transparent",
  },
  "whatsapp-services": {
    label: "WhatsApp Services",
    icon: <MessageCircle className="h-6 w-6" />,
    grad: "from-green-400/30 via-emerald-600/15 to-transparent",
  },
  "telegram-bot": {
    label: "Telegram Bot",
    icon: <Bot className="h-6 w-6" />,
    grad: "from-sky-400/30 via-teal-500/15 to-transparent",
  },
};

const rs = (n: number) => `Rs ${n.toLocaleString("en-PK")}`;
const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

const inputCls =
  "w-full rounded-xl border border-[var(--border)] bg-black/40 px-3.5 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--dim)]/70 outline-none transition focus:border-emerald-400/70 focus:ring-2 focus:ring-emerald-400/20";
const labelCls = "mb-1.5 block text-[11px] font-bold tracking-[0.08em] text-[var(--dim)] uppercase";
const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 px-5 py-2.5 font-display text-sm font-bold text-[#03130a] transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50";
const btnGhost =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-white/[0.03] px-5 py-2.5 font-display text-sm font-semibold text-[var(--text)] transition hover:border-emerald-400/60 hover:bg-emerald-400/10 active:scale-[0.98] disabled:opacity-50";
const cardCls =
  "tile rounded-3xl border border-[var(--border)] bg-[var(--surface)]/90 shadow-[0_10px_40px_rgba(0,0,0,0.45)]";

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

// Admin image picker: upload a JPG/PNG/WebP file (max 2 MB) or paste an
// https image URL. Uploaded files are stored as data URIs in the database.
function ImageUploadField({
  id, label, value, onChange, hint,
}: {
  id: string; label: string; value: string;
  onChange: (v: string) => void; hint?: string;
}) {
  const [err, setErr] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const isUpload = value.startsWith("data:image/");
  const pick = (file: File | undefined) => {
    setErr("");
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setErr("Please choose a JPG, PNG or WebP image.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setErr("Image is too large. Please upload an image up to 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => onChange(String(reader.result ?? ""));
    reader.onerror = () => setErr("The image could not be read. Please try another file.");
    reader.readAsDataURL(file);
  };
  return (
    <div>
      <label className={labelCls} htmlFor={id}>{label}</label>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={`${btnGhost} flex-1`} onClick={() => fileRef.current?.click()}>
          <Upload className="h-4 w-4" /> {isUpload ? "Change Image" : "Upload Image"}
        </button>
        {value && (
          <button type="button" className="rounded-xl border border-red-400/40 px-4 py-2.5 text-sm font-bold text-red-300 transition hover:bg-red-400/10" onClick={() => { onChange(""); setErr(""); }}>
            Remove
          </button>
        )}
      </div>
      <input
        ref={fileRef}
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        aria-label={label}
        onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }}
      />
      <input
        className={`${inputCls} mt-2`}
        value={isUpload ? "" : value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="…or paste an https:// image URL"
        aria-label={`${label} URL`}
      />
      <p className="mt-1.5 text-xs text-[var(--dim)]">{hint ?? "JPG, PNG or WebP, up to 2 MB. The image is saved with the listing."}</p>
      {err && <p className="mt-2 rounded-xl border border-red-400/40 bg-red-400/10 px-3 py-2 text-sm text-red-200" role="alert">{err}</p>}
      {value && (
        <img src={value} alt="Image preview" className="mt-3 aspect-[16/9] w-full rounded-2xl border border-[var(--border)] object-cover" />
      )}
    </div>
  );
}

function SectionHeading({ kicker, title, sub }: { kicker: string; title: string; sub?: string }) {
  return (
    <div className="reveal mb-8 text-center">
      <p className="font-display text-xs font-bold tracking-[0.25em] text-emerald-300 uppercase">{kicker}</p>
      <h2 className="font-display mt-2 text-3xl font-extrabold sm:text-4xl">
        <span className="grad-text">{title}</span>
      </h2>
      {sub && <p className="mx-auto mt-3 max-w-2xl text-sm text-[var(--dim)]">{sub}</p>}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    pending: "bg-amber-400/15 text-amber-300 border-amber-400/40",
    confirmed: "bg-sky-400/15 text-sky-300 border-sky-400/40",
    completed: "bg-emerald-400/15 text-emerald-300 border-emerald-400/40",
    cancelled: "bg-red-400/15 text-red-300 border-red-400/40",
    new: "bg-amber-400/15 text-amber-300 border-amber-400/40",
    reviewing: "bg-sky-400/15 text-sky-300 border-sky-400/40",
    accepted: "bg-emerald-400/15 text-emerald-300 border-emerald-400/40",
    rejected: "bg-red-400/15 text-red-300 border-red-400/40",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-wide uppercase ${colors[status] ?? colors.pending}`}
    >
      {status}
    </span>
  );
}

function ViewChannelButton({ listing }: { listing: Listing }) {
  return listing.channelLink ? (
    <a
      className={`${btnGhost} mt-2 w-full border-emerald-400/50 text-emerald-200 hover:bg-emerald-400/15`}
      href={listing.channelLink}
      target="_blank"
      rel="noreferrer"
      aria-label={`View channel: ${listing.title}`}
    >
      <ExternalLink className="h-4 w-4" /> View Channel
    </a>
  ) : (
    <button type="button" className={`${btnGhost} mt-2 w-full cursor-not-allowed opacity-50`} disabled aria-label={`View channel link coming soon: ${listing.title}`}>
      <ExternalLink className="h-4 w-4" /> View Channel — Link Coming Soon
    </button>
  );
}

function ListingCard({
  listing,
  onAdd,
  onBuy,
}: {
  listing: Listing;
  onAdd: (l: Listing) => void;
  onBuy: (l: Listing) => void;
}) {
  const meta = CATEGORY_META[listing.category];
  return (
    <article className={`${cardCls} reveal flex flex-col overflow-hidden`}>
      <div className={`relative bg-gradient-to-br ${meta.grad} flex h-32 items-end justify-between overflow-hidden p-4`}>
        {listing.imageUrl && (
          <img src={listing.imageUrl} alt={listing.title} className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
        )}
        <div className="floaty relative flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-300/30 bg-black/50 text-emerald-300 shadow-[0_0_24px_rgba(0,230,118,0.25)]">
          {meta.icon}
        </div>
        <div className="relative flex flex-col items-end gap-1.5">
          {listing.badge && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--gold)] px-2.5 py-0.5 text-[11px] font-extrabold text-black">
              <Star className="h-3 w-3" /> {listing.badge}
            </span>
          )}
          {listing.isSample && (
            <span className="rounded-full border border-white/25 bg-black/50 px-2.5 py-0.5 text-[11px] font-bold text-white/85">
              Sample
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-[11px] font-bold tracking-widest text-emerald-300/90 uppercase">{meta.label}</p>
        <h3 className="font-display mt-1 text-lg leading-snug font-bold">{listing.title}</h3>
        {listing.followers && (
          <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--dim)]">
            <Users className="h-3.5 w-3.5 text-emerald-300" /> {listing.followers}
          </p>
        )}
        <p className="mt-2 line-clamp-3 flex-1 text-sm whitespace-pre-line text-[var(--dim)]">{listing.description}</p>
        <div className="mt-4 flex items-end justify-between gap-2">
          <div>
            <p className="text-[11px] tracking-wide text-[var(--dim)] uppercase">Price</p>
            <p className="font-display text-xl font-extrabold text-[var(--gold)]">{rs(listing.pricePkr)}</p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" className={btnGhost} onClick={() => onAdd(listing)} aria-label={`Add to cart: ${listing.title}`}>
            <ShoppingCart className="h-4 w-4" /> Add to Cart
          </button>
          <button type="button" className={btnPrimary} onClick={() => onBuy(listing)} aria-label={`Buy now: ${listing.title}`}>
            <Zap className="h-4 w-4" /> Buy Now
          </button>
        </div>
        <ViewChannelButton listing={listing} />
      </div>
    </article>
  );
}

const FAQS = [
  {
    q: "How do I buy a channel?",
    a: "Add the channel to your cart in the Marketplace and place your order at checkout. We then confirm the deal by email, where the payment method and admin-access transfer process are explained clearly.",
  },
  {
    q: "I want to sell my channel. What should I do?",
    a: "Complete the Sell Your Channel form with your channel name, follower count, and asking price. We will reply by email and, once agreed, publish your listing in the Marketplace.",
  },
  {
    q: "What is included in a promotion package?",
    a: "Each package promotes your channel with posts on larger channels. Depending on the package, it includes a set number of days, channels, and a results report. Full details are shown on each package card.",
  },
  {
    q: "Will you ever ask for my OTP or verification code?",
    a: "Never. We will never ask for your OTP, PIN, or verification code. Anyone who asks for a code is running a scam — block them immediately. For your account safety, always keep two-step verification switched on.",
  },
  {
    q: "What kind of Telegram bots do you build?",
    a: "Only legitimate bots — such as welcome bots, auto-reply bots, and order-taking bots — for your group, channel, or business. We do not build spam bots or bots for misuse.",
  },
  {
    q: "How do I contact you?",
    a: `By email only: ${CONTACT_EMAIL}. Email us about an order, a sell request, or any question, and we will reply by email.`,
  },
];

type View = "home" | "dashboard" | "policy";
type AdminTab = "overview" | "popup" | "listings" | "orders" | "sell" | "blog" | "gallery" | "users";

export function App() {
  const qc = useQueryClient();
  const [view, setView] = useState<View>("home");
  const [token, setToken] = useState<string>(() => {
    try {
      return localStorage.getItem("ah-token") ?? "";
    } catch {
      return "";
    }
  });
  const [cart, setCart] = useState<Record<number, number>>(() => {
    try {
      return JSON.parse(localStorage.getItem("ah-cart") ?? "{}") as Record<number, number>;
    } catch {
      return {};
    }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [showRecovery, setShowRecovery] = useState(false);
  const [popupAd, setPopupAd] = useState<Popup | null>(null);
  const [category, setCategory] = useState<Category | "all">("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<"new" | "low" | "high">("new");
  const [blogReader, setBlogReader] = useState<BlogPost | null>(null);
  const [toast, setToast] = useState("");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [policyPage, setPolicyPage] = useState<PolicyKey>("privacy");
  const [cookieChoice, setCookieChoice] = useState<string | null>(() => {
    try {
      return localStorage.getItem("ah-cookie-consent");
    } catch {
      return "accepted";
    }
  });
  const toastTimer = useRef<number | undefined>(undefined);

  const openPolicy = (key: PolicyKey) => {
    setPolicyPage(key);
    setView("policy");
    window.scrollTo({ top: 0 });
  };
  const chooseCookies = (choice: "accepted" | "declined") => {
    setCookieChoice(choice);
    try {
      localStorage.setItem("ah-cookie-consent", choice);
    } catch {
      /* ignore */
    }
  };

  const site = useQuery({ queryKey: ["site"], queryFn: () => api.getSite({}) });
  const me = useQuery({
    queryKey: ["me", token],
    queryFn: () => api.me({ token }),
    enabled: token.length > 0,
  });
  const user: AppUser | null = me.data?.user ?? null;

  useEffect(() => {
    try {
      localStorage.setItem("ah-cart", JSON.stringify(cart));
    } catch {
      /* ignore */
    }
  }, [cart]);

  useEffect(() => {
    if (token && me.data && !me.data.user) {
      setToken("");
      try {
        localStorage.removeItem("ah-token");
      } catch {
        /* ignore */
      }
    }
  }, [token, me.data]);

  // Scroll-reveal for .reveal elements (re-armed when content changes).
  useEffect(() => {
    const els = document.querySelectorAll(".reveal:not(.revealed)");
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("revealed");
            io.unobserve(e.target);
          }
        }
      },
      { threshold: 0.08 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [site.data, view, category, search, sort]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 3200);
  };

  const listings = useMemo(() => site.data?.listings ?? [], [site.data]);
  const blog = site.data?.blog ?? [];
  const gallery = site.data?.gallery ?? [];

  const filtered = useMemo(() => {
    let rows = listings.filter(
      (l) =>
        (category === "all" || l.category === category) &&
        (search.trim() === "" ||
          `${l.title} ${l.description} ${l.followers}`.toLowerCase().includes(search.trim().toLowerCase())),
    );
    if (sort === "low") rows = [...rows].sort((a, b) => a.pricePkr - b.pricePkr);
    if (sort === "high") rows = [...rows].sort((a, b) => b.pricePkr - a.pricePkr);
    return rows;
  }, [listings, category, search, sort]);

  const cartItems = useMemo(
    () =>
      Object.entries(cart)
        .map(([id, qty]) => ({ listing: listings.find((l) => l.id === Number(id)), qty }))
        .filter((x): x is { listing: Listing; qty: number } => !!x.listing && x.qty > 0),
    [cart, listings],
  );
  const cartCount = cartItems.reduce((s, x) => s + x.qty, 0);
  const cartTotal = cartItems.reduce((s, x) => s + x.listing.pricePkr * x.qty, 0);

  const addToCart = (l: Listing) => {
    setCart((c) => ({ ...c, [l.id]: Math.min(10, (c[l.id] ?? 0) + 1) }));
    showToast(`Added to cart: ${l.title}`);
  };
  const buyNow = (l: Listing) => {
    setCart((c) => ({ ...c, [l.id]: Math.max(1, c[l.id] ?? 0) }));
    setCartOpen(true);
  };

  const scrollToId = (id: string) => {
    setView("home");
    window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };

  const goCategory = (cat: Category | "all") => {
    setCategory(cat);
    scrollToId("marketplace");
  };

  const afterAuth = (res: { token: string; user: AppUser; popup: Popup }) => {
    setToken(res.token);
    try {
      localStorage.setItem("ah-token", res.token);
    } catch {
      /* ignore */
    }
    setAuthOpen(false);
    void qc.invalidateQueries({ queryKey: ["me"] });
    if (IS_ADMIN_PATH) {
      showToast(`Welcome, ${res.user.name}!`);
      return;
    }
    if (res.popup.enabled && (res.popup.title || res.popup.bodyText)) {
      setPopupAd(res.popup);
    } else {
      setView("dashboard");
      window.scrollTo({ top: 0 });
    }
    showToast(`Welcome, ${res.user.name}!`);
  };

  const signOut = useMutation({
    mutationFn: () => api.signOut({ token }),
    onError: () => {},
    onSettled: () => {
      setToken("");
      try {
        localStorage.removeItem("ah-token");
      } catch {
        /* ignore */
      }
      setView("home");
      void qc.invalidateQueries({ queryKey: ["me"] });
      showToast("You have been signed out. See you soon!");
    },
  });

  const closePopupToDashboard = () => {
    setPopupAd(null);
    setView("dashboard");
    window.scrollTo({ top: 0 });
  };

  const marqueeItems = [
    "Channels Buy & Sell",
    "Promotion Packages",
    "WhatsApp Services",
    "Telegram Bot",
    "Account Safety",
    "Deal Screenshots",
    "Blog & Guides",
    `Email: ${CONTACT_EMAIL}`,
  ];

  const categoryTiles: Array<{ key: string; label: string; desc: string; icon: ReactNode; onClick: () => void }> = [
    {
      key: "channels",
      label: "Channels Buy & Sell",
      desc: "Buy ready-made channels or sell your own",
      icon: <ShoppingBag className="h-7 w-7" />,
      onClick: () => goCategory("channels"),
    },
    {
      key: "promotion",
      label: "Promotion",
      desc: "Get promoted on larger channels and grow your followers",
      icon: <Megaphone className="h-7 w-7" />,
      onClick: () => scrollToId("promotion"),
    },
    {
      key: "whatsapp-services",
      label: "WhatsApp Services",
      desc: "Channel setup, growth, and business services",
      icon: <MessageCircle className="h-7 w-7" />,
      onClick: () => scrollToId("services"),
    },
    {
      key: "telegram-bot",
      label: "Telegram Bot",
      desc: "Welcome, auto-reply, and order bots, built for you",
      icon: <Bot className="h-7 w-7" />,
      onClick: () => scrollToId("telegram-bot"),
    },
    {
      key: "safety",
      label: "Account Safety",
      desc: "Avoid scams and keep your account secure",
      icon: <ShieldCheck className="h-7 w-7" />,
      onClick: () => scrollToId("safety"),
    },
    {
      key: "blog",
      label: "Blog",
      desc: "Guides, tips, and dealing advice",
      icon: <Newspaper className="h-7 w-7" />,
      onClick: () => scrollToId("blog"),
    },
  ];

  // ---------- Separate admin path (/ah-admin-panel) ----------
  // This page is never linked from the main website; it opens only via
  // the direct path, and sign-in plus the admin role are still required.
  if (IS_ADMIN_PATH) {
    return (
      <div className="bubbles min-h-screen bg-[var(--bg)] text-[var(--text)]">
        <header className="pt-safe sticky top-0 z-40 border-b border-[var(--border)]/70 bg-[#050807]/85 backdrop-blur-xl">
          <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
            <img
              src={logoImg}
              alt="AH WhatsApp Channels Dealer logo"
              className="h-11 w-11 shrink-0 rounded-full border border-emerald-400/40 object-cover shadow-[0_0_18px_rgba(0,230,118,0.35)]"
            />
            <span className="font-display min-w-0 flex-1 text-sm font-extrabold sm:text-base">
              AH <span className="grad-text">Admin Panel</span>
            </span>
            <a href="/" className={btnGhost}>
              Website
            </a>
            {user && (
              <button type="button" className={btnGhost} onClick={() => signOut.mutate()}>
                <LogOut className="h-4 w-4" /> <span className="hidden sm:inline">Sign Out</span>
              </button>
            )}
          </div>
        </header>

        {token && me.isPending ? (
          <p className="py-20 text-center text-[var(--dim)]">Verifying your session…</p>
        ) : !user ? (
          <main className="mx-auto max-w-md px-4 py-14">
            <div className={`${cardCls} pop-in p-6 text-center sm:p-8`}>
              <img
                src={logoImg}
                alt="AH WhatsApp Channels Dealer logo"
                className="mx-auto h-24 w-24 rounded-full border border-emerald-400/40 object-cover shadow-[0_0_30px_rgba(0,230,118,0.35)]"
              />
              <h1 className="font-display mt-5 text-2xl font-extrabold">
                Admin <span className="grad-text">Sign In</span>
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">
                Restricted area — this sign-in is for the website owner only. Please sign in with your
                administrator account to manage listings, orders, and site content.
              </p>
              <button
                type="button"
                className={`${btnPrimary} glow-pulse mt-6 w-full py-3`}
                onClick={() => {
                  setAuthMode("signin");
                  setAuthOpen(true);
                }}
              >
                <UserIcon className="h-4 w-4" /> Sign In as Administrator
              </button>
              <button
                type="button"
                className={`${btnGhost} mt-3 w-full py-3`}
                onClick={() => {
                  setAuthMode("signup");
                  setAuthOpen(true);
                }}
              >
                Create Owner Account
              </button>
              <button
                type="button"
                className="mt-4 text-sm font-semibold text-emerald-300 underline-offset-4 transition hover:text-emerald-200 hover:underline"
                onClick={() => setShowRecovery((v) => !v)}
                aria-expanded={showRecovery}
              >
                Forgot owner password?
              </button>
              {showRecovery && <OwnerRecoveryCard onDone={() => setShowRecovery(false)} />}
              <p className="mt-5 border-t border-[var(--border)] pt-4 text-xs leading-relaxed text-[var(--dim)]">
                First time here? Create your owner account, then sign in and enter your private
                owner setup code to activate administrator access. Keep that code safe — it is also
                your password-recovery code. Never share it with anyone.
              </p>
            </div>
          </main>
        ) : !user.isAdmin ? (
          <main className="mx-auto max-w-xl px-4 py-14">
            <div className={`${cardCls} pop-in p-6 text-center sm:p-8`} role="alert">
              <Lock className="mx-auto h-10 w-10 text-red-300" />
              <h1 className="font-display mt-4 text-2xl font-extrabold">Access Denied</h1>
              <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">
                The account <span className="font-semibold text-[var(--text)]">{user.email}</span> does not
                have administrator access. If you are the website owner, enter your private
                owner setup code below to activate admin access for this account.
              </p>
            </div>
            <AdminSetupCard token={token} onClaimed={() => void qc.invalidateQueries({ queryKey: ["me"] })} />
          </main>
        ) : (
          <AdminPanel
            token={token}
            onBack={() => {
              window.location.href = "/";
            }}
            showToast={showToast}
          />
        )}

        {authOpen && (
          <AuthModal mode={authMode} setMode={setAuthMode} onClose={() => setAuthOpen(false)} onSuccess={afterAuth} />
        )}
        {toast && (
          <div
            className="pop-in fixed bottom-6 left-1/2 z-[60] w-max max-w-[92vw] -translate-x-1/2 rounded-full border border-emerald-400/50 bg-[#0b1512] px-5 py-2.5 text-center text-sm font-semibold shadow-2xl"
            role="status"
          >
            {toast}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      {/* ---------- Header ---------- */}
      <header className="pt-safe sticky top-0 z-40 border-b border-[var(--border)]/70 bg-[#050807]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
          <button
            type="button"
            className="flex min-w-0 items-center gap-3 text-left"
            onClick={() => {
              setView("home");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            aria-label="AH WhatsApp Channel Dealing — home"
          >
            <img
              src={logoImg}
              alt="AH WhatsApp Channels Dealer logo"
              className="h-11 w-11 shrink-0 rounded-full border border-emerald-400/40 object-cover shadow-[0_0_18px_rgba(0,230,118,0.35)]"
            />
            <span className="min-w-0">
              <span className="font-display block text-[13px] leading-tight font-extrabold break-words sm:text-base">
                AH <span className="grad-text">WhatsApp Channel</span> Dealing
              </span>
              <span className="hidden text-[11px] tracking-widest text-[var(--dim)] uppercase sm:block">
                Buy • Sell • Promote
              </span>
            </span>
          </button>

          <nav className="ml-auto hidden items-center gap-1 lg:flex" aria-label="Main">
            {[
              ["Marketplace", () => scrollToId("marketplace")],
              ["Promotion", () => scrollToId("promotion")],
              ["Telegram Bot", () => scrollToId("telegram-bot")],
              ["Deals", () => scrollToId("deals")],
              ["Blog", () => scrollToId("blog")],
              ["FAQ", () => scrollToId("faq")],
            ].map(([label, fn]) => (
              <button
                key={label as string}
                type="button"
                onClick={fn as () => void}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-[var(--dim)] transition hover:bg-emerald-400/10 hover:text-emerald-200"
              >
                {label as string}
              </button>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2 lg:ml-4">
            <button
              type="button"
              className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border)] bg-white/[0.03] transition hover:border-emerald-400/60"
              onClick={() => setCartOpen(true)}
              aria-label={`Open cart, ${cartCount} items`}
            >
              <ShoppingCart className="h-5 w-5" />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-400 px-1 text-[11px] font-extrabold text-black">
                  {cartCount}
                </span>
              )}
            </button>
            {user ? (
              <>
                <button
                  type="button"
                  className={btnGhost}
                  onClick={() => {
                    setView("dashboard");
                    window.scrollTo({ top: 0 });
                  }}
                >
                  <LayoutDashboard className="h-4 w-4" />
                  <span className="max-w-16 truncate sm:max-w-24">{user.name}</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                className={`${btnPrimary} glow-pulse whitespace-nowrap`}
                onClick={() => {
                  setAuthMode("signin");
                  setAuthOpen(true);
                }}
              >
                <UserIcon className="h-4 w-4" /> Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {view === "policy" ? (
        <PolicyPage pageKey={policyPage} onBack={() => setView("home")} openPolicy={openPolicy} />
      ) : view === "dashboard" && user ? (
        <Dashboard
          user={user}
          orders={me.data?.orders ?? []}
          sellRequests={me.data?.sellRequests ?? []}
          onShop={() => scrollToId("marketplace")}
          onSignOut={() => signOut.mutate()}
        />
      ) : (
        <main>
          {/* ---------- Hero ---------- */}
          <section className="bubbles relative overflow-hidden">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(0,230,118,0.14),transparent_55%)]" />
            <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pt-12 pb-10 lg:grid-cols-2 lg:pt-20 lg:pb-16">
              <div className="reveal revealed">
                <p className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-400/10 px-3.5 py-1.5 text-xs font-bold tracking-wide text-emerald-200">
                  <Sparkles className="h-3.5 w-3.5" /> Pakistan’s professional channel marketplace
                </p>
                <h1 className="font-display mt-5 text-4xl leading-[1.05] font-extrabold sm:text-5xl lg:text-6xl">
                  WhatsApp Channels
                  <br />
                  <span className="grad-text">Buy, Sell &amp; Promote</span>
                </h1>
                <p className="mt-5 max-w-xl text-base text-[var(--dim)] sm:text-lg">
                  Buy ready-made channels, sell your channel at a fair price, and grow your followers
                  with professional promotion — all in one trusted marketplace, with every deal
                  confirmed in writing by email.
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <button type="button" className={`${btnPrimary} glow-pulse px-7 py-3 text-base`} onClick={() => scrollToId("marketplace")}>
                    <ShoppingBag className="h-5 w-5" /> Browse the Marketplace
                  </button>
                  <button type="button" className={`${btnGhost} px-7 py-3 text-base`} onClick={() => scrollToId("sell")}>
                    <TrendingUp className="h-5 w-5" /> Sell Your Channel
                  </button>
                </div>
                <div className="mt-8 flex flex-wrap gap-2.5">
                  {[
                    `${listings.filter((l) => !l.isSample).length} live listings`,
                    listings.some((l) => l.isSample) ? "Sample listings clearly marked" : "6 categories",
                    "Every deal confirmed by email",
                    "We never ask for your OTP",
                  ].map((chip) => (
                    <span
                      key={chip}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-white/[0.03] px-3 py-1.5 text-xs font-semibold text-[var(--dim)]"
                    >
                      <BadgeCheck className="h-3.5 w-3.5 text-emerald-300" /> {chip}
                    </span>
                  ))}
                </div>
              </div>
              <div className="relative mx-auto w-full max-w-md lg:max-w-none">
                <div className="floaty-slow relative overflow-hidden rounded-[2rem] border border-emerald-400/30 shadow-[0_30px_80px_rgba(0,0,0,0.7),0_0_60px_rgba(0,230,118,0.18)]">
                  <img
                    src={logoImg}
                    alt="AH WhatsApp Channels Dealer logo"
                    className="aspect-square w-full object-cover"
                  />
                </div>
                <div className="floaty absolute -top-3 -left-2 rounded-2xl border border-emerald-400/40 bg-[#0b1512]/95 px-4 py-2.5 shadow-xl sm:-left-6">
                  <p className="text-[11px] tracking-widest text-[var(--dim)] uppercase">Promotion</p>
                  <p className="font-display text-sm font-extrabold text-emerald-300">Grow Your Followers</p>
                </div>
                <div
                  className="floaty absolute -right-2 -bottom-3 rounded-2xl border border-amber-400/40 bg-[#0b1512]/95 px-4 py-2.5 shadow-xl sm:-right-4"
                  style={{ animationDelay: "1.2s" }}
                >
                  <p className="text-[11px] tracking-widest text-[var(--dim)] uppercase">Contact</p>
                  <p className="font-display text-sm font-extrabold text-[var(--gold)]">{CONTACT_EMAIL}</p>
                </div>
              </div>
            </div>

            {/* Marquee */}
            <div className="relative overflow-hidden border-y border-[var(--border)] bg-emerald-400/[0.06] py-3">
              <div className="marquee-track gap-0">
                {[0, 1].map((dup) => (
                  <div key={dup} className="flex shrink-0 items-center" aria-hidden={dup === 1}>
                    {marqueeItems.map((item) => (
                      <span key={`${dup}-${item}`} className="font-display flex items-center gap-6 pr-6 text-sm font-bold whitespace-nowrap text-emerald-200/90">
                        {item} <Sparkles className="h-4 w-4 text-emerald-400" />
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* ---------- Category tiles ---------- */}
          <section className="mx-auto max-w-7xl px-4 py-14">
            <SectionHeading
              kicker="Categories"
              title="What Are You Looking For?"
              sub="Choose a category below and go straight to the service you need."
            />
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
              {categoryTiles.map((tile, i) => (
                <button
                  key={tile.key}
                  type="button"
                  onClick={tile.onClick}
                  className={`${cardCls} reveal group p-5 text-left sm:p-6`}
                  style={{ transitionDelay: `${i * 60}ms` }}
                  aria-label={`${tile.label} — ${tile.desc}`}
                >
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-300/30 bg-gradient-to-br from-emerald-400/25 to-teal-500/10 text-emerald-300 transition group-hover:scale-110 group-hover:shadow-[0_0_26px_rgba(0,230,118,0.4)]">
                    {tile.icon}
                  </span>
                  <span className="font-display mt-4 block text-base font-extrabold sm:text-lg">{tile.label}</span>
                  <span className="mt-1 block text-sm text-[var(--dim)]">{tile.desc}</span>
                  <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-emerald-300">
                    Explore <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* ---------- Marketplace ---------- */}
          <section id="marketplace" className="scroll-mt-24 border-y border-[var(--border)]/60 bg-white/[0.015]">
            <div className="mx-auto max-w-7xl px-4 py-14">
              <SectionHeading
                kicker="Marketplace"
                title="Channels & Services"
                sub="Search, filter by category, and sort by price — then add to cart and place your order."
              />
              <div className="reveal mb-6 flex flex-col gap-3">
                <div className="flex flex-col gap-3 sm:flex-row">
                  <label className="relative flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4.5 w-4.5 -translate-y-1/2 text-[var(--dim)]" />
                    <input
                      className={`${inputCls} pl-10`}
                      placeholder="Search channels and services…"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      aria-label="Marketplace search"
                    />
                  </label>
                  <select
                    className={`${inputCls} sm:w-52`}
                    value={sort}
                    onChange={(e) => setSort(e.target.value as typeof sort)}
                    aria-label="Sort by price"
                  >
                    <option value="new">Sort: Newest first</option>
                    <option value="low">Price: Low to high</option>
                    <option value="high">Price: High to low</option>
                  </select>
                </div>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Category filter">
                  {(
                    [
                      ["all", "All Categories"],
                      ["channels", "Channels Buy & Sell"],
                      ["promotion", "Promotion"],
                      ["whatsapp-services", "WhatsApp Services"],
                      ["telegram-bot", "Telegram Bot"],
                    ] as Array<[Category | "all", string]>
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setCategory(key)}
                      aria-pressed={category === key}
                      className={`rounded-full px-4 py-2 text-sm font-bold transition ${
                        category === key
                          ? "bg-gradient-to-r from-emerald-400 to-teal-500 text-[#03130a] shadow-[0_0_20px_rgba(0,230,118,0.35)]"
                          : "border border-[var(--border)] bg-white/[0.03] text-[var(--dim)] hover:border-emerald-400/50 hover:text-emerald-200"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {site.isPending ? (
                <p className="py-16 text-center text-[var(--dim)]">Loading listings…</p>
              ) : site.isError ? (
                <div className="py-16 text-center">
                  <p className="text-[var(--dim)]">We could not load the listings. Please check your connection and try again.</p>
                  <button type="button" className={`${btnPrimary} mt-4`} onClick={() => void site.refetch()}>
                    Try Again
                  </button>
                </div>
              ) : filtered.length === 0 ? (
                <div className="reveal revealed rounded-3xl border border-dashed border-[var(--border)] py-16 text-center">
                  <Package className="mx-auto h-10 w-10 text-[var(--dim)]" />
                  <p className="font-display mt-3 text-lg font-bold">No results found</p>
                  <p className="mt-1 text-sm text-[var(--dim)]">Try a different search or category, or email us with what you are looking for.</p>
                  <a className={`${btnPrimary} mt-5`} href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Channel demand")}`}>
                    <Mail className="h-4 w-4" /> Email Us
                  </a>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {filtered.map((l) => (
                    <ListingCard key={l.id} listing={l} onAdd={addToCart} onBuy={buyNow} />
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* ---------- Promotion packages ---------- */}
          <section id="promotion" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-14">
            <SectionHeading
              kicker="Promotion"
              title="Promotion Packages"
              sub="Promote your channel on larger, established channels and gain genuine followers."
            />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {listings
                .filter((l) => l.category === "promotion")
                .map((l, i) => (
                  <article
                    key={l.id}
                    className={`${cardCls} reveal relative flex flex-col overflow-hidden p-6 ${i === 1 ? "border-emerald-400/60 shadow-[0_0_40px_rgba(0,230,118,0.18)]" : ""}`}
                  >
                    {l.badge && (
                      <span className="absolute top-4 right-4 rounded-full bg-[var(--gold)] px-2.5 py-0.5 text-[11px] font-extrabold text-black">
                        {l.badge}
                      </span>
                    )}
                    {l.imageUrl && <img src={l.imageUrl} alt={l.title} className="-mx-6 -mt-6 mb-4 aspect-[16/9] w-[calc(100%+3rem)] max-w-none object-cover" loading="lazy" />}
                    <Megaphone className="h-8 w-8 text-emerald-300" />
                    <h3 className="font-display mt-3 text-xl font-extrabold">{l.title}</h3>
                    {l.isSample && <p className="mt-1 text-xs font-bold text-amber-300">Sample package — live rates coming soon</p>}
                    <p className="font-display mt-3 text-3xl font-extrabold text-[var(--gold)]">
                      {rs(l.pricePkr)}
                      <span className="ml-2 text-sm font-semibold text-[var(--dim)]">/ {l.followers || "package"}</span>
                    </p>
                    <ul className="mt-4 flex-1 space-y-2 text-sm text-[var(--dim)]">
                      {l.description
                        .split("\n")
                        .filter((line) => line.trim().startsWith("•"))
                        .map((line) => (
                          <li key={line} className="flex items-start gap-2">
                            <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                            {line.replace("•", "").trim()}
                          </li>
                        ))}
                    </ul>
                    <button type="button" className={`${btnPrimary} mt-6 w-full`} onClick={() => buyNow(l)} aria-label={`Choose package: ${l.title}`}>
                      Choose This Package <ArrowRight className="h-4 w-4" />
                    </button>
                    <ViewChannelButton listing={l} />
                  </article>
                ))}
            </div>
          </section>

          {/* ---------- WhatsApp services + Telegram bot ---------- */}
          <section id="services" className="scroll-mt-24 border-y border-[var(--border)]/60 bg-white/[0.015]">
            <div className="mx-auto max-w-7xl px-4 py-14">
              <SectionHeading
                kicker="WhatsApp Services"
                title="Channel Services"
                sub="From setup to growth — professional services for your channel and your business."
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {listings
                  .filter((l) => l.category === "whatsapp-services")
                  .map((l) => (
                    <ListingCard key={l.id} listing={l} onAdd={addToCart} onBuy={buyNow} />
                  ))}
              </div>

              <div id="telegram-bot" className="scroll-mt-28 pt-16">
                <SectionHeading
                  kicker="Telegram Bot"
                  title="Get Your Own Telegram Bot"
                  sub="Welcome bots, auto-reply bots, and order bots — legitimate bots only, built for your group, channel, or business."
                />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {listings
                    .filter((l) => l.category === "telegram-bot")
                    .map((l) => (
                      <ListingCard key={l.id} listing={l} onAdd={addToCart} onBuy={buyNow} />
                    ))}
                  <article className={`${cardCls} reveal flex flex-col justify-center p-6`}>
                    <Bot className="h-8 w-8 text-sky-300" />
                    <h3 className="font-display mt-3 text-lg font-extrabold">Need a custom bot?</h3>
                    <p className="mt-2 flex-1 text-sm text-[var(--dim)]">
                      Tell us what you need by email, and we will reply with the bot details and a price quote.
                    </p>
                    <a
                      className={`${btnGhost} mt-5`}
                      href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Custom Telegram Bot")}`}
                    >
                      <Mail className="h-4 w-4" /> Email Your Requirements
                    </a>
                  </article>
                </div>
              </div>
            </div>
          </section>

          {/* ---------- Sell your channel ---------- */}
          <section id="sell" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-14">
            <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-2">
              <div className="reveal">
                <p className="font-display text-xs font-bold tracking-[0.25em] text-emerald-300 uppercase">Sell Your Channel</p>
                <h2 className="font-display mt-2 text-3xl font-extrabold sm:text-4xl">
                  Sell Your Channel at a <span className="grad-text">Fair Price</span>
                </h2>
                <p className="mt-4 text-[var(--dim)]">
                  Complete the form and we will review your channel details and reply by email. Once the
                  deal is agreed, your channel is listed in the Marketplace where buyers can find it.
                </p>
                <ul className="mt-6 space-y-3 text-sm">
                  {[
                    "No advance fees — details first, then the deal",
                    "You set your price; we find the buyer",
                    "Every deal is confirmed in writing by email",
                    "We never ask for your OTP or verification code",
                  ].map((line) => (
                    <li key={line} className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                      {line}
                    </li>
                  ))}
                </ul>
                <img
                  src={logoImg}
                  alt="AH WhatsApp Channels Dealer logo"
                  className="floaty-slow mt-8 hidden aspect-[16/9] w-full rounded-3xl border border-emerald-400/25 object-cover object-[center_30%] lg:block"
                />
              </div>
              <SellForm token={token} user={user} showToast={showToast} />
            </div>
          </section>

          {/* ---------- Deal screenshots gallery ---------- */}
          <section id="deals" className="scroll-mt-24 border-y border-[var(--border)]/60 bg-white/[0.015]">
            <div className="mx-auto max-w-7xl px-4 py-14">
              <SectionHeading
                kicker="Deal Proof"
                title="Dealing Screenshots"
                sub="Screenshots from our completed deals, so you can trade with confidence."
              />
              {gallery.length === 0 ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="reveal flex aspect-[4/3] flex-col items-center justify-center rounded-3xl border border-dashed border-emerald-400/35 bg-gradient-to-br from-emerald-400/[0.07] to-transparent p-6 text-center"
                    >
                      <ImageIcon className="h-10 w-10 text-emerald-300/70" />
                      <p className="font-display mt-3 font-bold">Deal Screenshot #{n}</p>
                      <p className="mt-1 text-sm text-[var(--dim)]">
                        A screenshot from a completed deal will be posted here soon.
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {gallery.map((g) => (
                    <figure key={g.id} className={`${cardCls} reveal overflow-hidden`}>
                      {g.imageUrl ? (
                        <img src={g.imageUrl} alt={g.title} className="aspect-[4/3] w-full object-cover" loading="lazy" />
                      ) : (
                        <div className="flex aspect-[4/3] items-center justify-center bg-gradient-to-br from-emerald-400/15 to-transparent">
                          <ImageIcon className="h-10 w-10 text-emerald-300/70" />
                        </div>
                      )}
                      <figcaption className="p-4">
                        <p className="font-display font-bold">{g.title}</p>
                        {g.caption && <p className="mt-1 text-sm text-[var(--dim)]">{g.caption}</p>}
                        <p className="mt-2 text-xs text-[var(--dim)]">{fmtDate(g.createdAt)}</p>
                      </figcaption>
                    </figure>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* ---------- Blog ---------- */}
          <section id="blog" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-14">
            <SectionHeading
              kicker="Blog"
              title="Guides & Tips"
              sub="In-depth guides on channel dealing, promotion, and account safety."
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {blog.map((post) => (
                <article key={post.id} className={`${cardCls} reveal flex flex-col overflow-hidden`}>
                  {post.imageUrl && <img src={post.imageUrl} alt={post.title} className="aspect-[16/9] w-full object-cover" loading="lazy" />}
                  <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-emerald-400/12 px-2.5 py-0.5 text-[11px] font-extrabold tracking-wide text-emerald-300 uppercase">
                      {post.tag}
                    </span>
                    {post.isSample && (
                      <span className="rounded-full border border-white/25 px-2.5 py-0.5 text-[11px] font-bold text-white/80">Sample</span>
                    )}
                    <span className="ml-auto text-xs text-[var(--dim)]">{fmtDate(post.createdAt)}</span>
                  </div>
                  <h3 className="font-display mt-3 text-lg leading-snug font-extrabold">{post.title}</h3>
                  <p className="mt-2 line-clamp-3 flex-1 text-sm text-[var(--dim)]">{post.excerpt}</p>
                  <button
                    type="button"
                    className="mt-4 inline-flex items-center gap-1.5 self-start text-sm font-bold text-emerald-300 transition hover:gap-2.5"
                    onClick={() => setBlogReader(post)}
                    aria-label={`Read the full article: ${post.title}`}
                  >
                    Read Full Article <ArrowRight className="h-4 w-4" />
                  </button>
                  </div>
                </article>
              ))}
            </div>

            {/* Clearly-labelled advertisement space (AdSense-ready placeholder) */}
            <div
              className="reveal mx-auto mt-10 flex min-h-28 max-w-3xl flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border)] bg-white/[0.02] p-6 text-center"
              aria-label="Advertisement space"
            >
              <p className="text-[10px] font-bold tracking-[0.3em] text-[var(--dim)] uppercase">Advertisement</p>
              <p className="mt-1 text-xs text-[var(--dim)]">This space is reserved for advertisements.</p>
            </div>
          </section>

          {/* ---------- Account safety ---------- */}
          <section id="safety" className="scroll-mt-24 border-y border-[var(--border)]/60 bg-white/[0.015]">
            <div className="mx-auto max-w-7xl px-4 py-14">
              <SectionHeading
                kicker="Account Safety"
                title="Avoid Scams. Stay Secure."
                sub="Protecting your account is the most important part of every deal."
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    icon: <Lock className="h-6 w-6" />,
                    title: "Never Share Your OTP",
                    text: "Your verification code is for you alone. We — and any genuine service — will never ask for it. Anyone who does is running a scam.",
                  },
                  {
                    icon: <ShieldCheck className="h-6 w-6" />,
                    title: "Keep Two-Step Verification On",
                    text: "Set a two-step verification PIN on both WhatsApp and Telegram, and never share that PIN with anyone.",
                  },
                  {
                    icon: <Mail className="h-6 w-6" />,
                    title: "Confirm Every Deal by Email",
                    text: "Confirm the price, payment, and admin-access transfer in writing by email, so there is always a clear record.",
                  },
                  {
                    icon: <BadgeCheck className="h-6 w-6" />,
                    title: "Check First, Pay Later",
                    text: "Review the channel\u2019s followers, activity, and past posts first. Pressure to pay in a hurry is a classic sign of a scam.",
                  },
                ].map((c) => (
                  <article key={c.title} className={`${cardCls} reveal p-6`}>
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-300/30 bg-emerald-400/10 text-emerald-300">
                      {c.icon}
                    </span>
                    <h3 className="font-display mt-4 font-extrabold">{c.title}</h3>
                    <p className="mt-2 text-sm text-[var(--dim)]">{c.text}</p>
                  </article>
                ))}
              </div>
            </div>
          </section>

                    {/* ---------- Daily Journal WhatsApp channel ---------- */}
          <section id="daily-journal" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-14">
            <div className={`${cardCls} reveal relative overflow-hidden p-8 text-center sm:p-12`}>
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-emerald-500/15 via-transparent to-teal-500/10" />
              <div className="relative">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-300/30 bg-emerald-400/10 text-emerald-300">
                  <Megaphone className="h-7 w-7" />
                </span>
                <p className="mt-5 text-[11px] font-bold tracking-[0.3em] text-emerald-300 uppercase">
                  Our Official WhatsApp Channel
                </p>
                <h2 className="font-display mt-2 text-3xl font-extrabold sm:text-4xl">
                  Follow <span className="grad-text">Daily Journal</span> on WhatsApp
                </h2>
                <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[var(--dim)] sm:text-base">
                  Join our official WhatsApp channel, Daily Journal, for daily updates, new channel
                  listings, promotion offers, and important announcements — delivered straight to
                  your WhatsApp.
                </p>
                {DAILY_JOURNAL_CHANNEL_URL ? (
                  <a
                    href={DAILY_JOURNAL_CHANNEL_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${btnPrimary} glow-pulse mt-7 px-7 py-3`}
                  >
                    <Megaphone className="h-5 w-5" /> Follow Our WhatsApp Channel
                  </a>
                ) : (
                  <p className="mt-7 inline-flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-5 py-3 text-sm font-bold text-emerald-200">
                    <Megaphone className="h-4 w-4" /> Channel link coming soon
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* ---------- FAQ ---------- */}
          <section id="faq" className="mx-auto max-w-4xl scroll-mt-24 px-4 py-14">
            <SectionHeading kicker="FAQ" title="Frequently Asked Questions" />
            <div className="space-y-3">
              {FAQS.map((faq, i) => (
                <div key={faq.q} className={`${cardCls} reveal overflow-hidden`}>
                  <button
                    type="button"
                    className="flex w-full items-center justify-between gap-3 p-5 text-left"
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                    aria-expanded={openFaq === i}
                  >
                    <span className="font-display font-bold">{faq.q}</span>
                    <ChevronDown className={`h-5 w-5 shrink-0 text-emerald-300 transition ${openFaq === i ? "rotate-180" : ""}`} />
                  </button>
                  {openFaq === i && <p className="fade-in px-5 pb-5 text-sm text-[var(--dim)]">{faq.a}</p>}
                </div>
              ))}
            </div>
          </section>
        </main>
      )}

      {/* ---------- Footer ---------- */}
      <footer className="border-t border-[var(--border)] bg-black/50">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-3">
              <img src={logoImg} alt="AH WhatsApp Channels Dealer logo" className="h-11 w-11 rounded-full border border-emerald-400/40 object-cover" />
              <p className="font-display text-lg font-extrabold">
                AH <span className="grad-text">WhatsApp Channel</span> Dealing
              </p>
            </div>
            <p className="mt-4 max-w-md text-sm text-[var(--dim)]">
              Channels Buy &amp; Sell, Promotion, WhatsApp Services, and Telegram Bots — professional
              dealing, with every deal confirmed by email.
            </p>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="mt-4 inline-flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-400/10 px-4 py-2.5 text-sm font-bold text-emerald-200 transition hover:bg-emerald-400/20"
            >
              <Mail className="h-4 w-4" /> {CONTACT_EMAIL}
            </a>
            {DAILY_JOURNAL_CHANNEL_URL ? (
              <a
                href={DAILY_JOURNAL_CHANNEL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 ml-0 inline-flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-400/10 px-4 py-2.5 text-sm font-bold text-emerald-200 transition hover:bg-emerald-400/20 sm:ml-3"
              >
                <Megaphone className="h-4 w-4" /> Daily Journal on WhatsApp
              </a>
            ) : null}
          </div>
          <nav aria-label="Categories">
            <p className="font-display text-sm font-extrabold tracking-widest text-emerald-300 uppercase">Categories</p>
            <ul className="mt-4 space-y-2.5 text-sm text-[var(--dim)]">
              <li><button type="button" className="transition hover:text-emerald-200" onClick={() => goCategory("channels")}>Channels Buy &amp; Sell</button></li>
              <li><button type="button" className="transition hover:text-emerald-200" onClick={() => scrollToId("promotion")}>Promotion</button></li>
              <li><button type="button" className="transition hover:text-emerald-200" onClick={() => scrollToId("services")}>WhatsApp Services</button></li>
              <li><button type="button" className="transition hover:text-emerald-200" onClick={() => scrollToId("telegram-bot")}>Telegram Bot</button></li>
              <li><button type="button" className="transition hover:text-emerald-200" onClick={() => scrollToId("blog")}>Blog</button></li>
            </ul>
          </nav>
          <nav aria-label="Policies">
            <p className="font-display text-sm font-extrabold tracking-widest text-emerald-300 uppercase">Policies &amp; Info</p>
            <ul className="mt-4 space-y-2.5 text-sm text-[var(--dim)]">
              {POLICY_LINKS.map((p) => (
                <li key={p.key}>
                  <button type="button" className="transition hover:text-emerald-200" onClick={() => openPolicy(p.key)}>
                    {p.label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="border-t border-[var(--border)]/60">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-[var(--dim)] sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} AH WhatsApp Channel Dealing. All rights reserved.</p>
            <p>
              This website is not affiliated with WhatsApp, Meta, or Telegram. All trademarks belong
              to their respective owners.
            </p>
          </div>
        </div>
      </footer>

      {/* ---------- Cookie consent ---------- */}
      {cookieChoice === null && (
        <div className="fade-in bottom-safe-offset-4 fixed inset-x-3 z-50 mx-auto max-w-2xl rounded-2xl border border-emerald-400/35 bg-[#0b1512]/97 p-4 shadow-[0_20px_60px_rgba(0,0,0,0.7)] backdrop-blur" role="dialog" aria-label="Cookie consent">
          <p className="text-sm">
            <span className="font-display font-extrabold">We use cookies</span>
            <span className="text-[var(--dim)]">
              {" "}— we may use cookies to keep the website running smoothly and, in future, to show
              advertisements. See our{" "}
            </span>
            <button type="button" className="font-bold text-emerald-300 underline" onClick={() => openPolicy("privacy")}>
              Privacy Policy
            </button>
            <span className="text-[var(--dim)]"> for details.</span>
          </p>
          <div className="mt-3 flex gap-2">
            <button type="button" className={btnPrimary} onClick={() => chooseCookies("accepted")}>
              Accept
            </button>
            <button type="button" className={btnGhost} onClick={() => chooseCookies("declined")}>
              Decline
            </button>
          </div>
        </div>
      )}

      {/* ---------- Toast ---------- */}
      {toast && (
        <div className="pop-in fixed bottom-24 left-1/2 z-[60] w-max max-w-[92vw] -translate-x-1/2 rounded-full border border-emerald-400/50 bg-[#0b1512] px-5 py-2.5 text-sm font-semibold shadow-2xl" role="status">
          {toast}
        </div>
      )}

      {/* ---------- Cart drawer ---------- */}
      {cartOpen && (
        <CartDrawer
          items={cartItems}
          total={cartTotal}
          user={user}
          token={token}
          onClose={() => setCartOpen(false)}
          onQty={(id, qty) => setCart((c) => ({ ...c, [id]: qty }))}
          onRemove={(id) =>
            setCart((c) => {
              const next = { ...c };
              delete next[id];
              return next;
            })
          }
          onSignIn={() => {
            setCartOpen(false);
            setAuthMode("signin");
            setAuthOpen(true);
          }}
          onOrdered={() => setCart({})}
          onDashboard={() => {
            setCartOpen(false);
            setView("dashboard");
            window.scrollTo({ top: 0 });
            void qc.invalidateQueries({ queryKey: ["me"] });
          }}
          showToast={showToast}
        />
      )}

      {/* ---------- Auth modal ---------- */}
      {authOpen && (
        <AuthModal
          mode={authMode}
          setMode={setAuthMode}
          onClose={() => setAuthOpen(false)}
          onSuccess={afterAuth}
        />
      )}

      {/* ---------- Popup ad (once per sign-in, before dashboard) ---------- */}
      {popupAd && (
        <div className="fade-in fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Advertisement popup">
          <div className="pop-in relative w-full max-w-md overflow-hidden rounded-3xl border border-emerald-400/40 bg-[var(--surface)] shadow-[0_30px_90px_rgba(0,0,0,0.8),0_0_50px_rgba(0,230,118,0.2)]">
            <p className="absolute top-3 left-4 text-[10px] font-bold tracking-[0.3em] text-white/60 uppercase">Advertisement</p>
            <button
              type="button"
              className="absolute top-2.5 right-2.5 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/85"
              onClick={closePopupToDashboard}
              aria-label="Close this advertisement and go to your dashboard"
            >
              <X className="h-5 w-5" />
            </button>
            {popupAd.imageUrl ? (
              <img src={popupAd.imageUrl} alt={popupAd.title} className="aspect-[16/9] w-full object-cover" />
            ) : (
              <img src={logoImg} alt="AH WhatsApp Channels Dealer logo" className="aspect-[16/9] w-full object-cover object-[center_30%]" />
            )}
            <div className="p-6">
              <h2 className="font-display text-2xl font-extrabold">{popupAd.title}</h2>
              <p className="mt-2 text-sm text-[var(--dim)]">{popupAd.bodyText}</p>
              <div className="mt-6 flex flex-col gap-2.5">
                {popupAd.buttonText &&
                  (popupAd.buttonLink.startsWith("#") ? (
                    <button
                      type="button"
                      className={`${btnPrimary} w-full py-3`}
                      onClick={() => {
                        const target = popupAd.buttonLink.slice(1);
                        setPopupAd(null);
                        scrollToId(target || "marketplace");
                      }}
                    >
                      {popupAd.buttonText} <ArrowRight className="h-4 w-4" />
                    </button>
                  ) : popupAd.buttonLink ? (
                    <a className={`${btnPrimary} w-full py-3`} href={popupAd.buttonLink} target="_blank" rel="noreferrer">
                      {popupAd.buttonText} <ArrowRight className="h-4 w-4" />
                    </a>
                  ) : null)}
                <button type="button" className={`${btnGhost} w-full py-3`} onClick={closePopupToDashboard}>
                  Continue to Dashboard
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------- Blog reader ---------- */}
      {blogReader && (
        <div className="fade-in fixed inset-0 z-[65] flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={blogReader.title}>
          <article className="pop-in max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:rounded-3xl sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="rounded-full bg-emerald-400/12 px-2.5 py-0.5 text-[11px] font-extrabold tracking-wide text-emerald-300 uppercase">
                  {blogReader.tag}
                </span>
                {blogReader.imageUrl && <img src={blogReader.imageUrl} alt={blogReader.title} className="mb-4 aspect-[16/9] w-full rounded-2xl object-cover" />}
                <h2 className="font-display mt-3 text-2xl leading-tight font-extrabold">{blogReader.title}</h2>
                <p className="mt-2 text-xs text-[var(--dim)]">{fmtDate(blogReader.createdAt)} • AH WhatsApp Channel Dealing</p>
              </div>
              <button
                type="button"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border)] transition hover:border-emerald-400/60"
                onClick={() => setBlogReader(null)}
                aria-label="Close article"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-5 space-y-4 text-[15px] leading-relaxed whitespace-pre-line text-[var(--text)]/90">
              {blogReader.body}
            </div>
            <div className="mt-8 rounded-2xl border border-[var(--border)] bg-black/30 p-4 text-sm text-[var(--dim)]">
              Have a question? Email us at{" "}
              <a className="font-bold break-all text-emerald-300" href={`mailto:${CONTACT_EMAIL}`}>
                {CONTACT_EMAIL}
              </a>
            </div>
          </article>
        </div>
      )}
    </div>
  );
}

// ---------------- Sell form ----------------

function SellForm({
  token,
  user,
  showToast,
}: {
  token: string;
  user: AppUser | null;
  showToast: (m: string) => void;
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    name: user?.name ?? "",
    email: user?.email ?? "",
    channelName: "",
    channelLink: "",
    followers: "",
    askingPrice: "",
    message: "",
  });
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const submit = useMutation({
    mutationFn: () =>
      api.submitSellRequest({
        ...(token ? { token } : {}),
        name: form.name.trim(),
        email: form.email.trim(),
        channelName: form.channelName.trim(),
        channelLink: form.channelLink.trim(),
        followers: form.followers.trim(),
        askingPricePkr: Math.max(0, Math.floor(Number(form.askingPrice) || 0)),
        message: form.message.trim(),
      }),
    onSuccess: () => {
      setDone(true);
      showToast("Sell request received! We will reply by email.");
      void qc.invalidateQueries({ queryKey: ["me"] });
    },
    onError: (e) => setError(e.message),
  });

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  if (done) {
    return (
      <div className={`${cardCls} reveal revealed p-8 text-center`}>
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300">
          <Check className="h-8 w-8" />
        </span>
        <h3 className="font-display mt-4 text-xl font-extrabold">Request Received!</h3>
        <p className="mt-2 text-sm text-[var(--dim)]">
          Your channel details have been saved. We will email <b className="text-emerald-200">{form.email}</b> with
          the next steps. In a hurry? You can also email us directly at {CONTACT_EMAIL}.
        </p>
        <button type="button" className={`${btnGhost} mt-6`} onClick={() => setDone(false)}>
          Sell Another Channel
        </button>
      </div>
    );
  }

  return (
    <form
      className={`${cardCls} reveal p-6 sm:p-8`}
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        setError("");
        if (!form.name.trim() || !form.email.trim() || !form.channelName.trim()) {
          setError("Please enter your name, email address, and channel name.");
          return;
        }
        submit.mutate();
      }}
    >
      <h3 className="font-display text-xl font-extrabold">Sell Your Channel</h3>
      <p className="mt-1 text-sm text-[var(--dim)]">Fill in your details below — we will reply by email.</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label className={labelCls} htmlFor="sell-name">Your name *</label>
          <input id="sell-name" {...FIELDS.submitSellRequest.name} className={inputCls} value={form.name} onChange={set("name")} placeholder="e.g. Ali Raza" />
        </div>
        <div>
          <label className={labelCls} htmlFor="sell-email">Email *</label>
          <input id="sell-email" {...FIELDS.submitSellRequest.email} type="email" className={inputCls} value={form.email} onChange={set("email")} placeholder="you@example.com" />
        </div>
        <div>
          <label className={labelCls} htmlFor="sell-channel">Channel name *</label>
          <input id="sell-channel" {...FIELDS.submitSellRequest.channelName} className={inputCls} value={form.channelName} onChange={set("channelName")} placeholder="e.g. Daily Tech News" />
        </div>
        <div>
          <label className={labelCls} htmlFor="sell-followers">Number of followers</label>
          <input id="sell-followers" {...FIELDS.submitSellRequest.followers} className={inputCls} value={form.followers} onChange={set("followers")} placeholder="e.g. 12,000" />
        </div>
        <div>
          <label className={labelCls} htmlFor="sell-link">Channel link (if available)</label>
          <input id="sell-link" {...FIELDS.submitSellRequest.channelLink} className={inputCls} value={form.channelLink} onChange={set("channelLink")} placeholder="https://whatsapp.com/channel/…" />
        </div>
        <div>
          <label className={labelCls} htmlFor="sell-price">Your asking price (Rs)</label>
          <input id="sell-price" type="number" min={0} className={inputCls} value={form.askingPrice} onChange={set("askingPrice")} placeholder="e.g. 15000" />
        </div>
        <div className="sm:col-span-2">
          <label className={labelCls} htmlFor="sell-message">Anything else about your channel?</label>
          <textarea id="sell-message" {...FIELDS.submitSellRequest.message} className={inputCls} rows={3} value={form.message} onChange={set("message")} placeholder="Niche, posting frequency, activity, etc." />
        </div>
      </div>
      {error && <p className="mt-4 rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-2.5 text-sm text-red-200" role="alert">{error}</p>}
      <button type="submit" className={`${btnPrimary} glow-pulse mt-6 w-full py-3`} disabled={submit.isPending}>
        {submit.isPending ? "Submitting…" : "Submit Sell Request"} <ArrowRight className="h-4 w-4" />
      </button>
      <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-[var(--dim)]">
        <Lock className="h-3.5 w-3.5" /> We never ask for your OTP or verification code.
      </p>
    </form>
  );
}

// ---------------- Cart drawer / checkout ----------------

function CartDrawer({
  items,
  total,
  user,
  token,
  onClose,
  onQty,
  onRemove,
  onSignIn,
  onOrdered,
  onDashboard,
  showToast,
}: {
  items: Array<{ listing: Listing; qty: number }>;
  total: number;
  user: AppUser | null;
  token: string;
  onClose: () => void;
  onQty: (id: number, qty: number) => void;
  onRemove: (id: number) => void;
  onSignIn: () => void;
  onOrdered: () => void;
  onDashboard: () => void;
  showToast: (m: string) => void;
}) {
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [placed, setPlaced] = useState<Order | null>(null);

  const order = useMutation({
    mutationFn: () =>
      api.placeOrder({
        ...(token ? { token } : {}),
        name: name.trim(),
        email: email.trim(),
        note: note.trim(),
        items: items.map((x) => ({ listingId: x.listing.id, qty: x.qty })),
      }),
    onSuccess: (res) => {
      setPlaced(res.order);
      onOrdered();
      showToast(`Order #${res.order.id} placed successfully!`);
    },
    onError: (e) => setError(e.message),
  });

  const mailto = placed
    ? `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Order #${placed.id} — AH WhatsApp Channel Dealing`)}&body=${encodeURIComponent(
        `Hello,\nI have just placed order #${placed.id}.\n\n${placed.items
          .map((i) => `- ${i.title} x${i.qty} = Rs ${(i.pricePkr * i.qty).toLocaleString("en-PK")}`)
          .join("\n")}\nTotal: Rs ${placed.totalPkr.toLocaleString("en-PK")}\n\nName: ${placed.customerName}\nEmail: ${placed.customerEmail}\n\nPlease confirm this deal. Thank you.`,
      )}`
    : "";

  return (
    <div className="fade-in fixed inset-0 z-[65] bg-black/70 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Cart">
      <div className="slide-in-right absolute top-0 right-0 flex h-full w-full max-w-md flex-col border-l border-[var(--border)] bg-[#08110d] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border)] p-5">
          <h2 className="font-display flex items-center gap-2 text-lg font-extrabold">
            <ShoppingCart className="h-5 w-5 text-emerald-300" /> Your Cart
          </h2>
          <button type="button" className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)]" onClick={onClose} aria-label="Close cart">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {placed ? (
            <div className="pop-in text-center">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300">
                <Check className="h-8 w-8" />
              </span>
              <h3 className="font-display mt-4 text-xl font-extrabold">Order #{placed.id} Placed Successfully!</h3>
              <p className="mt-2 text-sm text-[var(--dim)]">
                Total: <b className="text-[var(--gold)]">{rs(placed.totalPkr)}</b>. To confirm the deal,
                please email us — we will reply to <b className="text-emerald-200">{placed.customerEmail}</b>.
              </p>
              <div className="mt-5 space-y-2 text-left">
                {placed.items.map((i) => (
                  <div key={i.listingId} className="flex justify-between rounded-xl border border-[var(--border)] bg-white/[0.03] px-4 py-2.5 text-sm">
                    <span>{i.title} × {i.qty}</span>
                    <b>{rs(i.pricePkr * i.qty)}</b>
                  </div>
                ))}
              </div>
              <a href={mailto} className={`${btnPrimary} glow-pulse mt-6 w-full py-3`}>
                <Mail className="h-4 w-4" /> Confirm This Deal by Email
              </a>
              <p className="mt-3 text-sm text-[var(--dim)]">
                Or email us directly at <b className="text-emerald-200">{CONTACT_EMAIL}</b>
              </p>
              <button type="button" className={`${btnGhost} mt-4 w-full py-3`} onClick={onDashboard}>
                <LayoutDashboard className="h-4 w-4" /> View Order in Dashboard
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center">
              <ShoppingCart className="mx-auto h-12 w-12 text-[var(--dim)]" />
              <p className="font-display mt-4 text-lg font-bold">Your cart is empty</p>
              <p className="mt-1 text-sm text-[var(--dim)]">Add a channel or package from the Marketplace to get started.</p>
              <button type="button" className={`${btnPrimary} mt-6`} onClick={onClose}>
                Continue Shopping
              </button>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {items.map(({ listing, qty }) => (
                  <div key={listing.id} className="rounded-2xl border border-[var(--border)] bg-white/[0.03] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-display truncate font-bold">{listing.title}</p>
                        <p className="text-xs text-[var(--dim)]">{CATEGORY_META[listing.category].label}</p>
                      </div>
                      <button type="button" className="text-red-300 transition hover:text-red-200" onClick={() => onRemove(listing.id)} aria-label={`Remove: ${listing.title}`}>
                        <Trash2 className="h-4.5 w-4.5" />
                      </button>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <button type="button" className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)]" onClick={() => onQty(listing.id, Math.max(1, qty - 1))} aria-label="Decrease quantity">
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="font-display w-6 text-center font-extrabold">{qty}</span>
                        <button type="button" className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)]" onClick={() => onQty(listing.id, Math.min(10, qty + 1))} aria-label="Increase quantity">
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="font-display font-extrabold text-[var(--gold)]">{rs(listing.pricePkr * qty)}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[var(--border)] pt-4">
                <span className="text-sm text-[var(--dim)]">Total</span>
                <span className="font-display text-2xl font-extrabold text-[var(--gold)]">{rs(total)}</span>
              </div>

              {user ? (
                <form
                  className="mt-5 space-y-4"
                  onSubmit={(e: FormEvent) => {
                    e.preventDefault();
                    setError("");
                    if (!name.trim() || !email.trim()) {
                      setError("Please enter your name and email address.");
                      return;
                    }
                    order.mutate();
                  }}
                >
                  <div>
                    <label className={labelCls} htmlFor="co-name">Your name *</label>
                    <input id="co-name" {...FIELDS.placeOrder.name} className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="co-email">Email *</label>
                    <input id="co-email" {...FIELDS.placeOrder.email} type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="co-note">Note (optional)</label>
                    <textarea id="co-note" {...FIELDS.placeOrder.note} className={inputCls} rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Anything we should know about this order?" />
                  </div>
                  {error && <p className="rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-2.5 text-sm text-red-200" role="alert">{error}</p>}
                  <button type="submit" className={`${btnPrimary} glow-pulse w-full py-3`} disabled={order.isPending}>
                    {order.isPending ? "Placing your order…" : `Place Order — ${rs(total)}`}
                  </button>
                  <p className="text-center text-xs text-[var(--dim)]">
                    After ordering, the deal is confirmed by email ({CONTACT_EMAIL}). We never ask for your OTP.
                  </p>
                </form>
              ) : (
                <div className="mt-5 rounded-2xl border border-emerald-400/35 bg-emerald-400/[0.07] p-5 text-center">
                  <p className="font-display font-bold">Sign in to complete your order</p>
                  <p className="mt-1 text-sm text-[var(--dim)]">With an account, you can track your orders in your dashboard.</p>
                  <button type="button" className={`${btnPrimary} mt-4 w-full py-3`} onClick={onSignIn}>
                    <UserIcon className="h-4 w-4" /> Sign In as Administrator
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------------- Auth modal ----------------

function AuthModal({
  mode,
  setMode,
  onClose,
  onSuccess,
}: {
  mode: "signin" | "signup";
  setMode: (m: "signin" | "signup") => void;
  onClose: () => void;
  onSuccess: (res: { token: string; user: AppUser; popup: Popup }) => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const auth = useMutation({
    mutationFn: async () =>
      mode === "signup"
        ? await api.signUp({ name: name.trim(), email: email.trim(), password })
        : await api.signIn({ email: email.trim(), password }),
    onSuccess,
    onError: (e) => setError(e.message),
  });

  return (
    <div className="fade-in fixed inset-0 z-[65] flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={mode === "signup" ? "Sign up" : "Sign in"}>
      <div className="pop-in w-full max-w-md overflow-hidden rounded-t-3xl border border-[var(--border)] bg-[var(--surface)] sm:rounded-3xl">
        <div className="relative">
          <img src={logoImg} alt="AH WhatsApp Channels Dealer logo" className="h-36 w-full object-cover object-[center_30%]" />
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--surface)] via-black/30 to-transparent" />
          <button type="button" className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white" onClick={onClose} aria-label="Close">
            <X className="h-5 w-5" />
          </button>
          <h2 className="font-display absolute bottom-3 left-6 text-2xl font-extrabold">
            {mode === "signup" ? "Create Your Account" : "Welcome Back"}
          </h2>
        </div>
        <form
          className="space-y-4 p-6"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            setError("");
            if (mode === "signup" && name.trim().length < 2) return setError("Please enter your full name.");
            if (!email.trim()) return setError("Please enter your email address.");
            if (password.length < (mode === "signup" ? 6 : 1))
              return setError(mode === "signup" ? "Your password must be at least 6 characters long." : "Please enter your password.");
            auth.mutate();
          }}
        >
          <p className="-mt-1 text-sm leading-relaxed text-[var(--dim)]">
            {mode === "signup"
              ? "Create your free account to place orders, sell your channel, and track everything from your dashboard."
              : "Sign in to manage your orders and sell requests from your dashboard."}
          </p>
          {mode === "signup" && (
            <div>
              <label className={labelCls} htmlFor="auth-name">Full name</label>
              <input id="auth-name" {...FIELDS.signUp.name} className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" autoComplete="name" />
            </div>
          )}
          <div>
            <label className={labelCls} htmlFor="auth-email">Email address</label>
            <input id="auth-email" {...FIELDS.signIn.email} type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" />
          </div>
          <div>
            <label className={labelCls} htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              {...FIELDS.signUp.password}
              type="password"
              className={inputCls}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              aria-describedby={mode === "signup" ? "auth-password-help" : undefined}
            />
            {mode === "signup" && (
              <p id="auth-password-help" className="mt-1.5 text-xs text-[var(--dim)]">
                Use at least 6 characters. Never reuse your WhatsApp or Telegram password here.
              </p>
            )}
          </div>
          {error && <p className="rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-2.5 text-sm text-red-200" role="alert">{error}</p>}
          <button type="submit" className={`${btnPrimary} glow-pulse w-full py-3`} disabled={auth.isPending}>
            {auth.isPending ? "Please wait…" : mode === "signup" ? "Create Account" : "Sign In"}
            <ArrowRight className="h-4 w-4" />
          </button>
          <p className="text-center text-sm text-[var(--dim)]">
            {mode === "signup" ? "Already have an account? " : "New to AH Channel Dealing? "}
            <button
              type="button"
              className="font-bold text-emerald-300"
              onClick={() => {
                setError("");
                setMode(mode === "signup" ? "signin" : "signup");
              }}
            >
              {mode === "signup" ? "Sign in" : "Create an account"}
            </button>
          </p>
          <p className="flex items-center justify-center gap-1.5 text-center text-xs text-[var(--dim)]">
            <Lock className="h-3.5 w-3.5" /> Passwords are stored securely (hashed). We never ask for your OTP.
          </p>
        </form>
      </div>
    </div>
  );
}

// ---------------- Dashboard ----------------

function Dashboard({
  user,
  orders,
  sellRequests,
  onShop,
  onSignOut,
}: {
  user: AppUser;
  orders: Me["orders"];
  sellRequests: Me["sellRequests"];
  onShop: () => void;
  onSignOut: () => void;
}) {
  return (
    <main className="bubbles mx-auto max-w-7xl px-4 py-10">
      <div className="reveal revealed flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-3xl border border-emerald-400/40 bg-emerald-400/10 font-display text-2xl font-extrabold text-emerald-300">
          {user.name.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-3xl font-extrabold">
            Welcome back, <span className="grad-text">{user.name}</span>
          </h1>
          <p className="mt-1 text-sm break-all text-[var(--dim)]">{user.email}</p>
        </div>
        <div className="flex gap-2">
          <button type="button" className={btnGhost} onClick={onSignOut}>
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </div>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {[
          { icon: <ClipboardList className="h-6 w-6" />, label: "My Orders", value: orders.length },
          { icon: <TrendingUp className="h-6 w-6" />, label: "Sell Requests", value: sellRequests.length },
          {
            icon: <Package className="h-6 w-6" />,
            label: "Total Order Value",
            value: rs(orders.reduce((s, o) => s + o.totalPkr, 0)),
          },
        ].map((s) => (
          <div key={s.label} className={`${cardCls} reveal revealed w-full min-w-0 p-5 sm:p-6`}>
            <span className="text-emerald-300">{s.icon}</span>
            <p className="font-display mt-3 text-2xl font-extrabold">{s.value}</p>
            <p className="text-sm text-[var(--dim)]">{s.label}</p>
          </div>
        ))}
      </div>

      <section className="mt-10">
        <h2 className="font-display text-2xl font-extrabold">My Orders</h2>
        {orders.length === 0 ? (
          <div className="mt-4 rounded-3xl border border-dashed border-[var(--border)] py-12 text-center">
            <Package className="mx-auto h-10 w-10 text-[var(--dim)]" />
            <p className="mt-3 text-[var(--dim)]">You have no orders yet. Place your first order in the Marketplace.</p>
            <button type="button" className={`${btnPrimary} mt-5`} onClick={onShop}>
              <ShoppingBag className="h-4 w-4" /> Browse the Marketplace
            </button>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {orders.map((o) => (
              <article key={o.id} className={`${cardCls} reveal revealed w-full min-w-0 p-4 sm:p-5`}>
                <div className="flex flex-wrap items-center gap-3">
                  <p className="font-display font-extrabold">Order #{o.id}</p>
                  <StatusBadge status={o.status} />
                  <span className="text-xs text-[var(--dim)]">{fmtDate(o.createdAt)}</span>
                  <span className="font-display ml-auto text-lg font-extrabold text-[var(--gold)]">{rs(o.totalPkr)}</span>
                </div>
                <ul className="mt-3 space-y-1 text-sm text-[var(--dim)]">
                  {o.items.map((i) => (
                    <li key={i.listingId} className="flex flex-wrap justify-between gap-x-3 gap-y-0.5">
                      <span>{i.title} × {i.qty}</span>
                      <span>{rs(i.pricePkr * i.qty)}</span>
                    </li>
                  ))}
                </ul>
                {o.note && <p className="mt-2 text-sm text-[var(--dim)]">Note: {o.note}</p>}
                <a
                  className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-emerald-300"
                  href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`About order #${o.id}`)}`}
                >
                  <Mail className="h-4 w-4" /> Email us about this order
                </a>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="mt-10 pb-6">
        <h2 className="font-display text-2xl font-extrabold">My Sell Requests</h2>
        {sellRequests.length === 0 ? (
          <p className="mt-4 rounded-3xl border border-dashed border-[var(--border)] py-10 text-center text-[var(--dim)]">
            You have not submitted any sell requests yet.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {sellRequests.map((s) => (
              <article key={s.id} className={`${cardCls} reveal revealed flex flex-wrap items-center gap-3 p-5`}>
                <div className="min-w-0 flex-1">
                  <p className="font-display font-extrabold">{s.channelName}</p>
                  <p className="text-sm text-[var(--dim)]">
                    {s.followers ? `${s.followers} followers • ` : ""}
                    {s.askingPricePkr ? `Asking price ${rs(s.askingPricePkr)} • ` : ""}
                    {fmtDate(s.createdAt)}
                  </p>
                </div>
                <StatusBadge status={s.status} />
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

// ---------------- Admin panel ----------------

function AdminSectionHeader({ title, desc, count }: { title: string; desc: string; count?: string }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
      <div>
        <h2 className="font-display text-xl font-extrabold break-words sm:text-2xl">{title}</h2>
        <p className="mt-1 max-w-2xl text-sm text-[var(--dim)]">{desc}</p>
      </div>
      {count && <span className="rounded-full border border-emerald-400/40 bg-emerald-400/10 px-3 py-1 text-xs font-extrabold text-emerald-200">{count}</span>}
    </div>
  );
}

function AdminEmpty({ title, desc }: { title: string; desc: string }) {
  return (
    <div className={`${cardCls} w-full min-w-0 px-5 py-12 text-center sm:px-6`}>
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-400/10 text-emerald-300">
        <ClipboardList className="h-7 w-7" />
      </span>
      <p className="font-display mt-4 text-lg font-bold">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-[var(--dim)]">{desc}</p>
    </div>
  );
}

function AdminStat({ label, value, hint, icon, onClick }: { label: string; value: string; hint: string; icon: ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={`${cardCls} group w-full min-w-0 p-5 text-left transition hover:border-emerald-400/60 hover:bg-emerald-400/[0.04]`}>
      <span className="flex items-center justify-between gap-3">
        <span className="text-[11px] font-extrabold tracking-[0.14em] text-[var(--dim)] uppercase">{label}</span>
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-300 transition group-hover:scale-105">{icon}</span>
      </span>
      <span className="font-display mt-3 block text-3xl font-extrabold break-words">{value}</span>
      <span className="mt-1 block text-xs text-[var(--dim)]">{hint}</span>
    </button>
  );
}

function AdminPanel({
  token,
  onBack,
  showToast,
}: {
  token: string;
  onBack: () => void;
  showToast: (m: string) => void;
}) {
  const qc = useQueryClient();
  const [tab, setTab] = useState<AdminTab>("overview");
  const [search, setSearch] = useState("");
  const [editListing, setEditListing] = useState<Listing | null>(null);
  const [editBlog, setEditBlog] = useState<BlogPost | null>(null);
  const [editGallery, setEditGallery] = useState<AdminData["gallery"][number] | null>(null);
  const [confirmKey, setConfirmKey] = useState("");
  const [error, setError] = useState("");

  const data = useQuery({ queryKey: ["admin", token], queryFn: () => api.adminData({ token }) });
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["admin"] });
    void qc.invalidateQueries({ queryKey: ["site"] });
  };
  const onErr = (e: Error) => setError(e.message);

  const deleteListing = useMutation({
    mutationFn: (id: number) => api.deleteListing({ token, id }),
    onSuccess: () => {
      showToast("Listing deleted.");
      setConfirmKey("");
      refresh();
    },
    onError: onErr,
  });
  const deleteBlog = useMutation({
    mutationFn: (id: number) => api.deleteBlogPost({ token, id }),
    onSuccess: () => {
      showToast("Blog post deleted.");
      setConfirmKey("");
      refresh();
    },
    onError: onErr,
  });
  const deleteGallery = useMutation({
    mutationFn: (id: number) => api.deleteGalleryItem({ token, id }),
    onSuccess: () => {
      showToast("Gallery item deleted.");
      setConfirmKey("");
      refresh();
    },
    onError: onErr,
  });
  const orderStatus = useMutation({
    mutationFn: (v: { id: number; status: "pending" | "confirmed" | "completed" | "cancelled" }) =>
      api.updateOrderStatus({ token, ...v }),
    onSuccess: () => {
      showToast("Order status updated.");
      refresh();
    },
    onError: onErr,
  });
  const sellStatus = useMutation({
    mutationFn: (v: { id: number; status: "new" | "reviewing" | "accepted" | "rejected" }) =>
      api.updateSellStatus({ token, ...v }),
    onSuccess: () => {
      showToast("Sell request status updated.");
      refresh();
    },
    onError: onErr,
  });

  const d = data.data;
  const tabs: Array<{ key: AdminTab; label: string; icon: ReactNode; count?: number; alert?: boolean }> = [
    { key: "overview", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
    { key: "popup", label: "Popup Ad", icon: <Megaphone className="h-4 w-4" /> },
    { key: "listings", label: "Listings", icon: <ShoppingBag className="h-4 w-4" />, count: d?.listings.length },
    { key: "orders", label: "Orders", icon: <ClipboardList className="h-4 w-4" />, count: d?.orders.length, alert: !!d?.orders.some((o) => o.status === "pending") },
    { key: "sell", label: "Sell Requests", icon: <TrendingUp className="h-4 w-4" />, count: d?.sellRequests.length, alert: !!d?.sellRequests.some((r) => r.status === "new") },
    { key: "blog", label: "Blog", icon: <Newspaper className="h-4 w-4" />, count: d?.blog.length },
    { key: "gallery", label: "Deal Gallery", icon: <ImageIcon className="h-4 w-4" />, count: d?.gallery.length },
    { key: "users", label: "Users", icon: <Users className="h-4 w-4" />, count: d?.users.length },
  ];
  const q = search.trim().toLowerCase();
  const match = (...vals: Array<string | number>) => !q || vals.join(" ").toLowerCase().includes(q);
  const revenue = d ? d.orders.filter((o) => o.status === "completed").reduce((sum, o) => sum + o.totalPkr, 0) : 0;
  const pendingOrders = d ? d.orders.filter((o) => o.status === "pending").length : 0;
  const newSell = d ? d.sellRequests.filter((r) => r.status === "new").length : 0;

  return (
    <main className="mx-auto w-full max-w-7xl overflow-x-clip px-3 py-6 sm:px-4 sm:py-10">
      <div className={`${cardCls} relative overflow-hidden p-5 sm:p-8`}>
        <div className="pointer-events-none absolute -top-24 right-0 h-56 w-56 rounded-full bg-emerald-400/15 blur-3xl" />
        <div className="relative flex flex-wrap items-center gap-4">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-400/40 bg-emerald-400/10 text-emerald-300 shadow-[0_0_24px_rgba(0,230,118,0.25)]">
            <ShieldCheck className="h-7 w-7" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-extrabold tracking-[0.22em] text-emerald-300 uppercase">Administrator Dashboard</p>
            <h1 className="font-display mt-1 text-2xl font-extrabold break-words sm:text-4xl">Admin <span className="grad-text">Panel</span></h1>
            <p className="mt-1.5 max-w-2xl text-sm text-[var(--dim)]">Manage listings, orders, sell requests, blog posts, the deal gallery, and the popup advertisement from one secure place.</p>
          </div>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <button type="button" className={`${btnGhost} flex-1 sm:flex-none`} onClick={() => { refresh(); showToast("Admin data refreshed."); }}>Refresh Data</button>
            <button type="button" className={`${btnPrimary} flex-1 sm:flex-none`} onClick={onBack}>View Website</button>
          </div>
        </div>
        {d && (pendingOrders > 0 || newSell > 0) && (
          <div className="relative mt-5 flex flex-wrap gap-2 text-xs font-bold">
            {pendingOrders > 0 && <button type="button" onClick={() => setTab("orders")} className="rounded-full border border-amber-400/50 bg-amber-400/10 px-3 py-1.5 text-amber-200">{pendingOrders} pending order{pendingOrders === 1 ? "" : "s"} need attention</button>}
            {newSell > 0 && <button type="button" onClick={() => setTab("sell")} className="rounded-full border border-amber-400/50 bg-amber-400/10 px-3 py-1.5 text-amber-200">{newSell} new sell request{newSell === 1 ? "" : "s"} to review</button>}
          </div>
        )}
      </div>

      {error && (
        <div className="mt-4 flex items-start gap-3 rounded-2xl border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-200" role="alert">
          <p className="flex-1">{error}</p>
          <button type="button" aria-label="Dismiss error" className="shrink-0 rounded-lg p-1 transition hover:bg-red-400/15" onClick={() => setError("")}><X className="h-4 w-4" /></button>
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[248px_minmax(0,1fr)]">
        <nav className={`${cardCls} w-full min-w-0 p-3 lg:sticky lg:top-24`} aria-label="Admin sections">
          <p className="hidden px-3 pt-2 pb-3 text-[11px] font-extrabold tracking-[0.18em] text-[var(--dim)] uppercase lg:block">Management</p>
          <div className="grid grid-cols-2 gap-2 lg:flex lg:flex-col" role="tablist" aria-label="Admin sections">
            {tabs.map((t) => (
              <button key={t.key} type="button" role="tab" aria-selected={tab === t.key}
                onClick={() => { setTab(t.key); setSearch(""); setConfirmKey(""); }}
                className={`flex w-full min-w-0 items-center gap-2 rounded-xl px-3 py-3 text-left text-[13px] leading-tight font-bold transition sm:text-sm lg:w-full ${tab === t.key ? "bg-gradient-to-r from-emerald-400 to-teal-500 text-[#03130a] shadow-[0_8px_24px_rgba(0,230,118,0.25)]" : "text-[var(--dim)] hover:bg-white/[0.04] hover:text-emerald-200"}`}>
                {t.icon}<span className="min-w-0 flex-1 text-left break-words">{t.label}</span>
                {typeof t.count === "number" && <span className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${tab === t.key ? "bg-black/20 text-[#03130a]" : t.alert ? "bg-amber-400/20 text-amber-200" : "bg-white/[0.06] text-[var(--dim)]"}`}>{t.count}</span>}
              </button>
            ))}
          </div>
          <p className="mt-3 hidden border-t border-[var(--border)] px-3 pt-3 pb-2 text-xs leading-relaxed text-[var(--dim)] lg:block">Changes you save here appear on the live website immediately.</p>
        </nav>

        <section className="w-full min-w-0 max-w-full">
      {data.isPending ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Loading admin data">
          {[0,1,2,3].map((i) => <div key={i} className={`${cardCls} animate-pulse p-5`}><div className="h-3 w-24 rounded bg-white/10" /><div className="mt-4 h-9 w-16 rounded bg-white/10" /><div className="mt-3 h-3 w-32 rounded bg-white/[0.06]" /></div>)}
          <p className="text-sm text-[var(--dim)] sm:col-span-2 xl:col-span-4">Loading your dashboard…</p>
        </div>
      ) : data.isError || !d ? (
        <div className={`${cardCls} px-6 py-14 text-center`}>
          <p className="font-display text-lg font-bold">Dashboard could not be loaded</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-[var(--dim)]">Your session may have expired, or the server is waking up. Please try again in a moment.</p>
          <button type="button" className={`${btnPrimary} mt-5`} onClick={() => void data.refetch()}>Try Again</button>
        </div>
      ) : (
        <div className="pb-8">
          {tab === "overview" && (
            <div>
              <AdminSectionHeader title="Overview" desc="A quick summary of your store. Select any card to open that section." count={d.popup.enabled ? "Popup ad: ON" : "Popup ad: OFF"} />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <AdminStat label="Active Listings" value={String(d.listings.filter((l) => l.active).length)} hint={`${d.listings.length} total \u2022 ${d.listings.filter((l) => l.isSample).length} sample`} icon={<ShoppingBag className="h-5 w-5" />} onClick={() => setTab("listings")} />
                <AdminStat label="Orders" value={String(d.orders.length)} hint={`${pendingOrders} pending \u2022 ${rs(revenue)} completed`} icon={<ClipboardList className="h-5 w-5" />} onClick={() => setTab("orders")} />
                <AdminStat label="Sell Requests" value={String(d.sellRequests.length)} hint={`${newSell} new to review`} icon={<TrendingUp className="h-5 w-5" />} onClick={() => setTab("sell")} />
                <AdminStat label="Registered Users" value={String(d.users.length)} hint={`${d.blog.length} blog posts \u2022 ${d.gallery.length} gallery items`} icon={<Users className="h-5 w-5" />} onClick={() => setTab("users")} />
              </div>
              <div className="mt-6 grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
                <div className={`${cardCls} w-full min-w-0 p-4 sm:p-5`}>
                  <div className="flex items-center justify-between gap-3"><h3 className="font-display text-lg font-extrabold">Recent Orders</h3><button type="button" className="text-sm font-bold text-emerald-300 hover:underline" onClick={() => setTab("orders")}>View all</button></div>
                  {d.orders.length === 0 ? <p className="py-8 text-center text-sm text-[var(--dim)]">No orders yet. New orders will appear here.</p> : (
                    <ul className="mt-4 divide-y divide-[var(--border)]">{d.orders.slice(0,5).map((o) => (
                      <li key={o.id} className="flex flex-wrap items-center gap-2 py-3 text-sm"><span className="font-bold">Order #{o.id}</span><StatusBadge status={o.status} /><span className="text-[var(--dim)]">{o.customerName}</span><span className="ml-auto font-bold text-[var(--gold)]">{rs(o.totalPkr)}</span></li>))}
                    </ul>)}
                </div>
                <div className={`${cardCls} w-full min-w-0 p-4 sm:p-5`}>
                  <div className="flex items-center justify-between gap-3"><h3 className="font-display text-lg font-extrabold">Recent Sell Requests</h3><button type="button" className="text-sm font-bold text-emerald-300 hover:underline" onClick={() => setTab("sell")}>View all</button></div>
                  {d.sellRequests.length === 0 ? <p className="py-8 text-center text-sm text-[var(--dim)]">No sell requests yet. New requests will appear here.</p> : (
                    <ul className="mt-4 divide-y divide-[var(--border)]">{d.sellRequests.slice(0,5).map((r) => (
                      <li key={r.id} className="flex flex-wrap items-center gap-2 py-3 text-sm"><span className="max-w-[55%] truncate font-bold">{r.channelName}</span><StatusBadge status={r.status} /><span className="ml-auto text-[var(--dim)]">{fmtDate(r.createdAt)}</span></li>))}
                    </ul>)}
                </div>
              </div>
              <div className={`${cardCls} mt-6 flex flex-wrap items-center gap-4 p-4 sm:p-5`}>
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-400/10 text-emerald-300"><Megaphone className="h-5 w-5" /></span>
                <div className="min-w-0 flex-1"><p className="font-display font-extrabold">Popup Advertisement</p><p className="text-sm break-words text-[var(--dim)]">{d.popup.enabled ? `Live after sign-in: ${d.popup.title}` : "Currently switched off. Turn it on to show an offer after sign-in."}</p></div>
                <button type="button" className={btnGhost} onClick={() => setTab("popup")}>Manage Popup</button>
              </div>
            </div>
          )}

          {tab === "popup" && (
            <div>
              <AdminSectionHeader title="Popup Advertisement" desc="This advertisement appears once after a visitor signs in, before they reach their dashboard. Preview updates as you type." count={d.popup.enabled ? "Status: ON" : "Status: OFF"} />
            <PopupForm key={JSON.stringify(d.popup)} token={token} initial={d.popup} refresh={refresh} showToast={showToast} />
            </div>
          )}

          {tab === "listings" && (
            <div>
              <AdminSectionHeader title="Listings" desc="Add, edit, hide, or delete marketplace listings. Sample listings stay clearly marked until you replace them with real offers." count={`${d.listings.length} listings`} />
              <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
              <ListingForm
                key={editListing ? `edit-${editListing.id}` : "new"}
                token={token}
                initial={editListing}
                onDone={() => {
                  setEditListing(null);
                  refresh();
                }}
                showToast={showToast}
              />
              <div className="space-y-3">
                <label className="relative block"><Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--dim)]" /><input className={`${inputCls} pl-10`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search listings by title or category\u2026" aria-label="Search listings" /></label>
                {d.listings.filter((l) => match(l.title, CATEGORY_META[l.category].label)).map((l) => (
                  <article key={l.id} className={`${cardCls} reveal revealed flex flex-wrap items-center gap-3 p-4`} >
                    <div className="w-full min-w-0 flex-1 basis-full sm:w-auto sm:basis-auto">
                      <p className="font-display font-bold break-words sm:truncate">
                        {l.title}{" "}
                        {l.isSample && <span className="ml-1 rounded-full border border-amber-400/50 px-2 py-0.5 text-[10px] font-extrabold text-amber-300">SAMPLE</span>}
                        {!l.active && <span className="ml-1 rounded-full border border-red-400/50 px-2 py-0.5 text-[10px] font-extrabold text-red-300">HIDDEN</span>}
                      </p>
                      <p className="text-xs text-[var(--dim)]">
                        {CATEGORY_META[l.category].label} • {l.followers || "—"} • <span className="font-bold text-[var(--gold)]">{rs(l.pricePkr)}</span>
                      </p>
                    </div>
                    <button type="button" className={btnGhost} onClick={() => setEditListing(l)} aria-label={`Edit listing: ${l.title}`}>
                      <Pencil className="h-4 w-4" /> Edit
                    </button>
                    {confirmKey === `listing-${l.id}` ? (
                      <>
                      <button type="button" className="rounded-xl bg-red-500 px-4 py-2.5 text-sm font-bold text-white" onClick={() => deleteListing.mutate(l.id)}>
                        Confirm Delete?
                      </button>
                      <button type="button" className={btnGhost} onClick={() => setConfirmKey("")}>Cancel</button>
                      </>
                    ) : (
                      <button type="button" className="rounded-xl border border-red-400/40 px-4 py-2.5 text-sm font-bold text-red-300 transition hover:bg-red-400/10" onClick={() => setConfirmKey(`listing-${l.id}`)} aria-label={`Delete listing: ${l.title}`}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </article>
                ))}
                {d.listings.filter((l) => match(l.title, CATEGORY_META[l.category].label)).length === 0 && <AdminEmpty title="No listings found" desc={q ? "No listing matches your search. Try a different keyword." : "Add your first listing using the form."} />}
              </div>
              </div>
            </div>
          )}

          {tab === "orders" && (
            <div>
              <AdminSectionHeader title="Orders" desc="Review customer orders, contact buyers by email, and keep every order status up to date." count={`${d.orders.length} orders`} />
              <label className="relative mb-4 block"><Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--dim)]" /><input className={`${inputCls} pl-10`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, email, or ID\u2026" aria-label="Search orders" /></label>
            <div className="space-y-3">
              {d.orders.filter((o) => match(o.id, o.customerName, o.customerEmail, o.status)).length === 0 && <AdminEmpty title="No orders found" desc={q ? "No order matches your search." : "No orders have been received yet. New orders will appear here automatically."} />}
              {d.orders.filter((o) => match(o.id, o.customerName, o.customerEmail, o.status)).map((o) => (
                <article key={o.id} className={`${cardCls} reveal revealed w-full min-w-0 p-4 sm:p-5`}>
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="font-display font-extrabold">Order #{o.id}</p>
                    <StatusBadge status={o.status} />
                    <span className="text-xs text-[var(--dim)]">{fmtDate(o.createdAt)}</span>
                    <span className="font-display ml-auto text-lg font-extrabold text-[var(--gold)]">{rs(o.totalPkr)}</span>
                  </div>
                  <p className="mt-2 text-sm">
                    {o.customerName} •{" "}
                    <a className="font-bold break-all text-emerald-300" href={`mailto:${o.customerEmail}?subject=${encodeURIComponent(`Order #${o.id} — AH WhatsApp Channel Dealing`)}`}>
                      {o.customerEmail}
                    </a>
                  </p>
                  <ul className="mt-2 space-y-1 text-sm text-[var(--dim)]">
                    {o.items.map((i) => (
                      <li key={i.listingId} className="flex flex-wrap justify-between gap-x-3 gap-y-0.5">
                        <span>{i.title} × {i.qty}</span>
                        <span>{rs(i.pricePkr * i.qty)}</span>
                      </li>
                    ))}
                  </ul>
                  {o.note && <p className="mt-2 text-sm text-[var(--dim)]">Note: {o.note}</p>}
                  <div className="mt-4 flex items-center gap-2">
                    <label className="text-xs font-bold text-[var(--dim)]" htmlFor={`order-status-${o.id}`}>Status</label>
                    <select
                      id={`order-status-${o.id}`}
                      className={`${inputCls} w-full min-w-0 flex-1 sm:w-44 sm:flex-none`}
                      value={o.status}
                      onChange={(e) => orderStatus.mutate({ id: o.id, status: e.target.value as typeof o.status })}
                    >
                      <option value="pending">Pending</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                </article>
              ))}
            </div>
            </div>
          )}

          {tab === "sell" && (
            <div>
              <AdminSectionHeader title="Sell Requests" desc="Review channels offered for sale, contact sellers by email, and track each request." count={`${d.sellRequests.length} requests`} />
              <label className="relative mb-4 block"><Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--dim)]" /><input className={`${inputCls} pl-10`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, email, or ID\u2026" aria-label="Search sell requests" /></label>
            <div className="space-y-3">
              {d.sellRequests.filter((r) => match(r.channelName, r.name, r.email, r.status)).length === 0 && <AdminEmpty title="No sell requests found" desc={q ? "No sell request matches your search." : "No sell requests have been received yet. New requests will appear here automatically."} />}
              {d.sellRequests.filter((r) => match(r.channelName, r.name, r.email, r.status)).map((s) => (
                <article key={s.id} className={`${cardCls} reveal revealed w-full min-w-0 p-4 sm:p-5`}>
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="font-display font-extrabold">{s.channelName}</p>
                    <StatusBadge status={s.status} />
                    <span className="text-xs text-[var(--dim)]">{fmtDate(s.createdAt)}</span>
                    {s.askingPricePkr > 0 && <span className="font-display ml-auto font-extrabold text-[var(--gold)]">{rs(s.askingPricePkr)}</span>}
                  </div>
                  <p className="mt-2 text-sm">
                    {s.name} •{" "}
                    <a className="font-bold break-all text-emerald-300" href={`mailto:${s.email}?subject=${encodeURIComponent(`About your channel "${s.channelName}"`)}`}>
                      {s.email}
                    </a>
                    {s.followers && <span className="text-[var(--dim)]"> • {s.followers} followers</span>}
                  </p>
                  {s.channelLink && (
                    <p className="mt-1 text-sm break-all text-[var(--dim)]">
                      Link:{" "}
                      <a className="text-emerald-300 underline" href={s.channelLink} target="_blank" rel="noreferrer">
                        {s.channelLink}
                      </a>
                    </p>
                  )}
                  {s.message && <p className="mt-2 text-sm text-[var(--dim)]">{s.message}</p>}
                  <div className="mt-4 flex items-center gap-2">
                    <label className="text-xs font-bold text-[var(--dim)]" htmlFor={`sell-status-${s.id}`}>Status</label>
                    <select
                      id={`sell-status-${s.id}`}
                      className={`${inputCls} w-full min-w-0 flex-1 sm:w-44 sm:flex-none`}
                      value={s.status}
                      onChange={(e) => sellStatus.mutate({ id: s.id, status: e.target.value as typeof s.status })}
                    >
                      <option value="new">New</option>
                      <option value="reviewing">Reviewing</option>
                      <option value="accepted">Accepted</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>
                </article>
              ))}
            </div>
            </div>
          )}

          {tab === "blog" && (
            <div>
              <AdminSectionHeader title="Blog" desc="Publish helpful guides for buyers and sellers. Good articles also support your AdSense application." count={`${d.blog.length} posts`} />
              <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
              <BlogForm
                key={editBlog ? `edit-${editBlog.id}` : "new"}
                token={token}
                initial={editBlog}
                onDone={() => {
                  setEditBlog(null);
                  refresh();
                }}
                showToast={showToast}
              />
              <div className="space-y-3">
                {d.blog.map((b) => (
                  <article key={b.id} className={`${cardCls} reveal revealed flex flex-wrap items-center gap-3 p-4`} >
                    <div className="w-full min-w-0 flex-1 basis-full sm:w-auto sm:basis-auto">
                      <p className="font-display font-bold break-words sm:truncate">
                        {b.title}
                        {b.isSample && <span className="ml-2 rounded-full border border-amber-400/50 px-2 py-0.5 text-[10px] font-extrabold text-amber-300">SAMPLE</span>}
                      </p>
                      <p className="text-xs text-[var(--dim)]">{b.tag} • {fmtDate(b.createdAt)}</p>
                    </div>
                    <button type="button" className={btnGhost} onClick={() => setEditBlog(b)} aria-label={`Edit blog post: ${b.title}`}>
                      <Pencil className="h-4 w-4" /> Edit
                    </button>
                    {confirmKey === `blog-${b.id}` ? (
                      <>
                      <button type="button" className="rounded-xl bg-red-500 px-4 py-2.5 text-sm font-bold text-white" onClick={() => deleteBlog.mutate(b.id)}>
                        Confirm Delete?
                      </button>
                      <button type="button" className={btnGhost} onClick={() => setConfirmKey("")}>Cancel</button>
                      </>
                    ) : (
                      <button type="button" className="rounded-xl border border-red-400/40 px-4 py-2.5 text-sm font-bold text-red-300 transition hover:bg-red-400/10" onClick={() => setConfirmKey(`blog-${b.id}`)} aria-label={`Delete blog post: ${b.title}`}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </article>
                ))}
                {d.blog.length === 0 && <AdminEmpty title="No blog posts yet" desc="Write your first guide using the form." />}
              </div>
              </div>
            </div>
          )}

          {tab === "gallery" && (
            <div>
              <AdminSectionHeader title="Deal Gallery" desc="Show real deal screenshots to build buyer trust. Only upload screenshots you have permission to share." count={`${d.gallery.length} items`} />
              <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
              <GalleryForm
                key={editGallery ? `edit-${editGallery.id}` : "new"}
                token={token}
                initial={editGallery}
                onDone={() => {
                  setEditGallery(null);
                  refresh();
                }}
                showToast={showToast}
              />
              <div className="space-y-3">
                {d.gallery.length === 0 && <AdminEmpty title="Gallery is empty" desc="Placeholder cards are shown on the website for now. Add a real deal screenshot using the form." />}
                {d.gallery.map((g) => (
                  <article key={g.id} className={`${cardCls} reveal revealed flex flex-wrap items-center gap-3 p-4`} >
                    {g.imageUrl && <img src={g.imageUrl} alt={g.title} className="h-14 w-20 rounded-xl object-cover" />}
                    <div className="w-full min-w-0 flex-1 basis-full sm:w-auto sm:basis-auto">
                      <p className="font-display font-bold break-words sm:truncate">{g.title}</p>
                      <p className="truncate text-xs text-[var(--dim)]">{g.caption || fmtDate(g.createdAt)}</p>
                    </div>
                    <button type="button" className={btnGhost} onClick={() => setEditGallery(g)} aria-label={`Edit gallery item: ${g.title}`}>
                      <Pencil className="h-4 w-4" /> Edit
                    </button>
                    {confirmKey === `gallery-${g.id}` ? (
                      <>
                      <button type="button" className="rounded-xl bg-red-500 px-4 py-2.5 text-sm font-bold text-white" onClick={() => deleteGallery.mutate(g.id)}>
                        Confirm Delete?
                      </button>
                      <button type="button" className={btnGhost} onClick={() => setConfirmKey("")}>Cancel</button>
                      </>
                    ) : (
                      <button type="button" className="rounded-xl border border-red-400/40 px-4 py-2.5 text-sm font-bold text-red-300 transition hover:bg-red-400/10" onClick={() => setConfirmKey(`gallery-${g.id}`)} aria-label={`Delete gallery item: ${g.title}`}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </article>
                ))}
              </div>
              </div>
            </div>
          )}

          {tab === "users" && (
            <div>
              <AdminSectionHeader title="Users" desc="Everyone who has created an account on your website. The administrator account is marked with an ADMIN badge." count={`${d.users.length} users`} />
              <label className="relative mb-4 block"><Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--dim)]" /><input className={`${inputCls} pl-10`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search users by name or email\u2026" aria-label="Search users" /></label>
            <div className="space-y-3">
              {d.users.filter((u) => match(u.name, u.email)).length === 0 && <AdminEmpty title="No users found" desc={q ? "No user matches your search." : "No registered users yet."} />}
              {d.users.filter((u) => match(u.name, u.email)).map((u) => (
                <article key={u.id} className={`${cardCls} reveal revealed flex flex-wrap items-center gap-3 p-4`} >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-400/10 font-display font-extrabold text-emerald-300">
                    {u.name.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1 basis-[calc(100%-3.5rem)] sm:basis-auto">
                    <p className="font-display font-bold break-words">
                      {u.name}
                      {u.isAdmin && <span className="ml-2 inline-block rounded-full bg-[var(--gold)] px-2 py-0.5 align-middle text-[10px] font-extrabold text-black">ADMIN</span>}
                    </p>
                    <p className="text-xs break-all text-[var(--dim)]">{u.email} • Member since {fmtDate(u.createdAt)}</p>
                  </div>
                </article>
              ))}
            </div>
            </div>
          )}
        </div>
      )}
        </section>
      </div>
    </main>
  );
}

function PopupForm({
  token,
  initial,
  refresh,
  showToast,
}: {
  token: string;
  initial: Popup;
  refresh: () => void;
  showToast: (m: string) => void;
}) {
  const [enabled, setEnabled] = useState(initial.enabled);
  const [title, setTitle] = useState(initial.title);
  const [bodyText, setBodyText] = useState(initial.bodyText);
  const [imageUrl, setImageUrl] = useState(initial.imageUrl);
  const [buttonText, setButtonText] = useState(initial.buttonText);
  const [buttonLink, setButtonLink] = useState(initial.buttonLink);
  const [error, setError] = useState("");

  const save = useMutation({
    mutationFn: () =>
      api.savePopup({
        token,
        enabled,
        title: title.trim(),
        bodyText: bodyText.trim(),
        imageUrl: imageUrl.trim(),
        buttonText: buttonText.trim(),
        buttonLink: buttonLink.trim(),
      }),
    onSuccess: () => {
      showToast(enabled ? "Popup advertisement saved — it will appear after sign-in." : "Popup advertisement switched off.");
      refresh();
    },
    onError: (e) => setError(e.message),
  });

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
      <form
        className={`${cardCls} reveal revealed w-full min-w-0 p-5 sm:p-6`}
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          setError("");
          save.mutate();
        }}
      >
        <h2 className="font-display text-xl font-extrabold">Popup Ad Settings</h2>
        <p className="mt-1 text-sm text-[var(--dim)]">
          This advertisement is shown once, immediately after a user signs in and before they reach their dashboard.
        </p>
        <label className="mt-5 flex cursor-pointer items-center justify-between rounded-2xl border border-[var(--border)] bg-black/30 px-4 py-3.5">
          <span className="font-display text-sm font-bold">Popup Advertisement is {enabled ? "ON" : "OFF"}</span>
          <input
            type="checkbox"
            className="h-6 w-6 accent-emerald-400"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            aria-label="Switch the popup advertisement on or off"
          />
        </label>
        <div className="mt-4 space-y-4">
          <div>
            <label className={labelCls} htmlFor="popup-title">Advertisement title</label>
            <input id="popup-title" {...FIELDS.savePopup.title} className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Special Promotion Offer!" />
          </div>
          <div>
            <label className={labelCls} htmlFor="popup-body">Advertisement text</label>
            <textarea id="popup-body" {...FIELDS.savePopup.bodyText} className={inputCls} rows={3} value={bodyText} onChange={(e) => setBodyText(e.target.value)} placeholder="Describe the offer…" />
          </div>
          <ImageUploadField id="popup-image" label="Advertisement Image (optional)" value={imageUrl} onChange={setImageUrl} hint="Upload an image (JPG, PNG or WebP, up to 2 MB), or leave blank to use the AH logo." />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls} htmlFor="popup-btn">Button text</label>
              <input id="popup-btn" {...FIELDS.savePopup.buttonText} className={inputCls} value={buttonText} onChange={(e) => setButtonText(e.target.value)} placeholder="e.g. View Offer" />
            </div>
            <div>
              <label className={labelCls} htmlFor="popup-link">Button link</label>
              <input id="popup-link" {...FIELDS.savePopup.buttonLink} className={inputCls} value={buttonLink} onChange={(e) => setButtonLink(e.target.value)} placeholder="#marketplace or https://…" />
            </div>
          </div>
        </div>
        {error && <p className="mt-4 rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-2.5 text-sm text-red-200" role="alert">{error}</p>}
        <button type="submit" className={`${btnPrimary} mt-6 w-full py-3`} disabled={save.isPending}>
          {save.isPending ? "Saving…" : "Save Popup Advertisement"}
        </button>
      </form>

      <div className="reveal revealed">
        <p className="font-display mb-3 text-sm font-extrabold tracking-widest text-[var(--dim)] uppercase">Live Preview</p>
        <div className="relative mx-auto w-full max-w-md overflow-hidden rounded-3xl border border-emerald-400/40 bg-[var(--surface)] shadow-2xl">
          <p className="absolute top-3 left-4 z-10 text-[10px] font-bold tracking-[0.3em] text-white/60 uppercase">Advertisement</p>
          <img
            src={imageUrl.trim() || logoImg}
            alt="Popup ad preview"
            className="aspect-[16/9] w-full object-cover object-[center_30%]"
          />
          <div className="p-6">
            <h3 className="font-display text-2xl font-extrabold">{title || "Your advertisement title will appear here"}</h3>
            <p className="mt-2 text-sm text-[var(--dim)]">{bodyText || "Your advertisement text will appear here."}</p>
            <div className="mt-6 flex flex-col gap-2.5">
              {buttonText && <span className={`${btnPrimary} w-full py-3`}>{buttonText}</span>}
              <span className={`${btnGhost} w-full py-3`}>Continue to Dashboard</span>
            </div>
            {!enabled && (
              <p className="mt-4 rounded-xl border border-amber-400/40 bg-amber-400/10 px-4 py-2.5 text-center text-sm text-amber-200">
                The popup is currently OFF — it will not appear after sign-in.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ListingForm({
  token,
  initial,
  onDone,
  showToast,
}: {
  token: string;
  initial: Listing | null;
  onDone: () => void;
  showToast: (m: string) => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [category, setCategory] = useState<Category>(initial?.category ?? "channels");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [price, setPrice] = useState(initial ? String(initial.pricePkr) : "");
  const [followers, setFollowers] = useState(initial?.followers ?? "");
  const [badge, setBadge] = useState(initial?.badge ?? "");
  const [channelLink, setChannelLink] = useState(initial?.channelLink ?? "");
  const [imageUrl, setImageUrl] = useState(initial?.imageUrl ?? "");
  const [active, setActive] = useState(initial?.active ?? true);
  const [error, setError] = useState("");
  const [imageStatus, setImageStatus] = useState("");
  const [fetchingImage, setFetchingImage] = useState(false);
  // A manually uploaded/pasted image wins over the auto-fetched one.
  const manualImageRef = useRef(Boolean(initial?.imageUrl));
  const lastFetchedLinkRef = useRef("");

  const fetchImageFromLink = async (link: string) => {
    const trimmed = link.trim();
    if (!/^https:\/\/[^\s]+$/i.test(trimmed) || manualImageRef.current) return;
    if (lastFetchedLinkRef.current === trimmed) return;
    lastFetchedLinkRef.current = trimmed;
    setFetchingImage(true);
    setImageStatus("Fetching the channel image from your link…");
    try {
      const res = await api.fetchChannelImage({ token, channelLink: trimmed });
      if (!manualImageRef.current) {
        setImageUrl(res.imageUrl);
        setImageStatus("Channel image added automatically. You can still upload a different image below.");
      }
    } catch (e) {
      setImageStatus(
        e instanceof Error
          ? `${e.message} Manual upload below still works.`
          : "The channel image could not be fetched automatically. Manual upload below still works.",
      );
    } finally {
      setFetchingImage(false);
    }
  };

  const save = useMutation({
    mutationFn: () =>
      api.saveListing({
        token,
        ...(initial ? { id: initial.id } : {}),
        title: title.trim(),
        category,
        description: description.trim(),
        pricePkr: Math.max(0, Math.floor(Number(price) || 0)),
        followers: followers.trim(),
        badge: badge.trim(),
        channelLink: channelLink.trim(),
        imageUrl: imageUrl.trim(),
        active,
      }),
    onSuccess: () => {
      showToast(initial ? "Listing updated." : "New listing added.");
      onDone();
    },
    onError: (e) => setError(e.message),
  });

  return (
    <form
      className={`${cardCls} reveal revealed w-full min-w-0 p-5 sm:p-6`}
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        setError("");
        if (title.trim().length < 2) return setError("Please enter a title.");
        if (channelLink.trim() && !/^https:\/\/[^\s]+$/i.test(channelLink.trim()))
          return setError("Channel link must be a valid https:// link (for example https://whatsapp.com/channel/…).");
        save.mutate();
      }}
    >
      <h2 className="font-display text-xl font-extrabold">{initial ? "Edit Listing" : "Add New Listing"}</h2>
      <div className="mt-4 space-y-4">
        <div>
          <label className={labelCls} htmlFor="listing-title">Title *</label>
          <input id="listing-title" {...FIELDS.saveListing.title} className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Tech Updates Channel 10K" />
        </div>
        <div>
          <label className={labelCls} htmlFor="listing-category">Category</label>
          <select id="listing-category" className={inputCls} value={category} onChange={(e) => setCategory(e.target.value as Category)}>
            <option value="channels">Channels Buy &amp; Sell</option>
            <option value="promotion">Promotion Package</option>
            <option value="whatsapp-services">WhatsApp Services</option>
            <option value="telegram-bot">Telegram Bot</option>
          </select>
        </div>
        <div>
          <label className={labelCls} htmlFor="listing-desc">Description</label>
          <textarea id="listing-desc" {...FIELDS.saveListing.description} className={inputCls} rows={4} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={"Write the details. For a promotion package, start each feature on its own line with '•'."} />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelCls} htmlFor="listing-price">Price (Rs) *</label>
            <input id="listing-price" type="number" min={0} className={inputCls} value={price} onChange={(e) => setPrice(e.target.value)} placeholder="15000" />
          </div>
          <div>
            <label className={labelCls} htmlFor="listing-followers">Followers / Duration</label>
            <input id="listing-followers" {...FIELDS.saveListing.followers} className={inputCls} value={followers} onChange={(e) => setFollowers(e.target.value)} placeholder="10,000+ followers" />
          </div>
          <div>
            <label className={labelCls} htmlFor="listing-badge">Badge (optional)</label>
            <input id="listing-badge" {...FIELDS.saveListing.badge} className={inputCls} value={badge} onChange={(e) => setBadge(e.target.value)} placeholder="Hot Deal / Popular" />
          </div>
          <label className="flex cursor-pointer items-center gap-2.5 pb-2.5 text-sm font-semibold sm:items-end">
            <input type="checkbox" className="h-5 w-5 accent-emerald-400" checked={active} onChange={(e) => setActive(e.target.checked)} aria-label="Show this listing on the website" />
            Show on website
          </label>
        </div>
        <div>
          <label className={labelCls} htmlFor="listing-channel-link">Channel Link (for View Channel button)</label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="listing-channel-link"
              type="url"
              className={`${inputCls} min-w-0 flex-1`}
              value={channelLink}
              onChange={(e) => setChannelLink(e.target.value)}
              onBlur={(e) => void fetchImageFromLink(e.target.value)}
              onPaste={(e) => {
                const pasted = e.clipboardData.getData("text");
                if (pasted) setTimeout(() => void fetchImageFromLink(pasted), 0);
              }}
              placeholder="https://whatsapp.com/channel/…"
            />
            <button
              type="button"
              className={`${btnGhost} shrink-0`}
              disabled={fetchingImage || !channelLink.trim()}
              onClick={() => { lastFetchedLinkRef.current = ""; manualImageRef.current = false; void fetchImageFromLink(channelLink); }}
            >
              {fetchingImage ? "Fetching…" : "Fetch Image"}
            </button>
          </div>
          <p className="mt-1.5 text-xs text-[var(--dim)]">Paste the real WhatsApp channel link — the channel image is fetched automatically and visitors open the channel with the View Channel button. Leave blank until the link is ready — the button then shows "Link Coming Soon".</p>
          {imageStatus && (
            <p className="mt-2 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-sm text-emerald-100" role="status">{imageStatus}</p>
          )}
        </div>
        <ImageUploadField
          id="listing-image"
          label="Listing Image (optional — auto-filled from the channel link)"
          value={imageUrl}
          onChange={(v) => { manualImageRef.current = Boolean(v); setImageUrl(v); }}
          hint="Filled automatically from the channel link above. Upload your own JPG, PNG or WebP (up to 2 MB) to override it."
        />
      </div>
      {error && <p className="mt-4 rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-2.5 text-sm text-red-200" role="alert">{error}</p>}
      <div className="mt-6 flex gap-2">
        <button type="submit" className={`${btnPrimary} flex-1 py-3`} disabled={save.isPending}>
          {save.isPending ? "Saving…" : initial ? "Update Listing" : "Add Listing"}
        </button>
        {initial && (
          <button type="button" className={btnGhost} onClick={onDone}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

function BlogForm({
  token,
  initial,
  onDone,
  showToast,
}: {
  token: string;
  initial: BlogPost | null;
  onDone: () => void;
  showToast: (m: string) => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [excerpt, setExcerpt] = useState(initial?.excerpt ?? "");
  const [body, setBody] = useState(initial?.body ?? "");
  const [tag, setTag] = useState(initial?.tag ?? "Guide");
  const [imageUrl, setImageUrl] = useState(initial?.imageUrl ?? "");
  const [error, setError] = useState("");

  const save = useMutation({
    mutationFn: () =>
      api.saveBlogPost({
        token,
        ...(initial ? { id: initial.id } : {}),
        title: title.trim(),
        excerpt: excerpt.trim(),
        body: body.trim(),
        tag: tag.trim() || "Guide",
        imageUrl: imageUrl.trim(),
      }),
    onSuccess: () => {
      showToast(initial ? "Blog post updated." : "Blog post published.");
      onDone();
    },
    onError: (e) => setError(e.message),
  });

  return (
    <form
      className={`${cardCls} reveal revealed w-full min-w-0 p-5 sm:p-6`}
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        setError("");
        if (title.trim().length < 3) return setError("Please enter a title.");
        save.mutate();
      }}
    >
      <h2 className="font-display text-xl font-extrabold">{initial ? "Edit Blog Post" : "New Blog Post"}</h2>
      <div className="mt-4 space-y-4">
        <div>
          <label className={labelCls} htmlFor="blog-title">Title *</label>
          <input id="blog-title" {...FIELDS.saveBlogPost.title} className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div>
          <label className={labelCls} htmlFor="blog-tag">Tag</label>
          <input id="blog-tag" {...FIELDS.saveBlogPost.tag} className={inputCls} value={tag} onChange={(e) => setTag(e.target.value)} placeholder="Guide / Promotion / Safety" />
        </div>
        <div>
          <label className={labelCls} htmlFor="blog-excerpt">Short excerpt</label>
          <textarea id="blog-excerpt" {...FIELDS.saveBlogPost.excerpt} className={inputCls} rows={2} value={excerpt} onChange={(e) => setExcerpt(e.target.value)} />
        </div>
        <ImageUploadField id="blog-image" label="Blog Image (optional)" value={imageUrl} onChange={setImageUrl} />
        <div>
          <label className={labelCls} htmlFor="blog-body">Full article</label>
          <textarea id="blog-body" {...FIELDS.saveBlogPost.body} className={inputCls} rows={8} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write the article here — leave a blank line between paragraphs." />
        </div>
      </div>
      {error && <p className="mt-4 rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-2.5 text-sm text-red-200" role="alert">{error}</p>}
      <div className="mt-6 flex gap-2">
        <button type="submit" className={`${btnPrimary} flex-1 py-3`} disabled={save.isPending}>
          {save.isPending ? "Saving…" : initial ? "Update Post" : "Publish Post"}
        </button>
        {initial && (
          <button type="button" className={btnGhost} onClick={onDone}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

function GalleryForm({
  token,
  initial,
  onDone,
  showToast,
}: {
  token: string;
  initial: AdminData["gallery"][number] | null;
  onDone: () => void;
  showToast: (m: string) => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [caption, setCaption] = useState(initial?.caption ?? "");
  const [imageUrl, setImageUrl] = useState(initial?.imageUrl ?? "");
  const [error, setError] = useState("");

  const save = useMutation({
    mutationFn: () =>
      api.saveGalleryItem({
        token,
        ...(initial ? { id: initial.id } : {}),
        title: title.trim(),
        caption: caption.trim(),
        imageUrl: imageUrl.trim(),
      }),
    onSuccess: () => {
      showToast(initial ? "Gallery item updated." : "Deal screenshot added.");
      onDone();
    },
    onError: (e) => setError(e.message),
  });

  return (
    <form
      className={`${cardCls} reveal revealed w-full min-w-0 p-5 sm:p-6`}
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        setError("");
        if (title.trim().length < 2) return setError("Please enter a title.");
        save.mutate();
      }}
    >
      <h2 className="font-display text-xl font-extrabold">{initial ? "Edit Gallery Item" : "Add Deal Screenshot"}</h2>
      <p className="mt-1 text-sm text-[var(--dim)]">
        Upload the screenshot image. Never show anyone\u2019s private information (phone number, OTP) in a screenshot.
      </p>
      <div className="mt-4 space-y-4">
        <div>
          <label className={labelCls} htmlFor="gallery-title">Title *</label>
          <input id="gallery-title" {...FIELDS.saveGalleryItem.title} className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. 25K Channel Deal Completed" />
        </div>
        <div>
          <label className={labelCls} htmlFor="gallery-caption">Caption</label>
          <input id="gallery-caption" {...FIELDS.saveGalleryItem.caption} className={inputCls} value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="A short description of the deal" />
        </div>
        <ImageUploadField id="gallery-image" label="Screenshot Image" value={imageUrl} onChange={setImageUrl} hint="Upload the deal screenshot (JPG, PNG or WebP, up to 2 MB), or paste an https:// image URL." />
      </div>
      {error && <p className="mt-4 rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-2.5 text-sm text-red-200" role="alert">{error}</p>}
      <div className="mt-6 flex gap-2">
        <button type="submit" className={`${btnPrimary} flex-1 py-3`} disabled={save.isPending}>
          {save.isPending ? "Saving…" : initial ? "Update Item" : "Add Screenshot"}
        </button>
        {initial && (
          <button type="button" className={btnGhost} onClick={onDone}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

// ---------------- Policy / trust pages (AdSense-ready, original text) ----------------

type PolicyKey = "privacy" | "terms" | "disclaimer" | "dmca" | "about" | "contact";

const POLICY_LINKS: Array<{ key: PolicyKey; label: string }> = [
  { key: "about", label: "About Us" },
  { key: "contact", label: "Contact Us" },
  { key: "privacy", label: "Privacy Policy" },
  { key: "terms", label: "Terms & Conditions" },
  { key: "disclaimer", label: "Disclaimer" },
  { key: "dmca", label: "Copyright / DMCA" },
];

const POLICY_CONTENT: Record<
  PolicyKey,
  { title: string; intro: string; sections: Array<{ h: string; p: string[] }> }
> = {
  privacy: {
    title: "Privacy Policy",
    intro:
      "AH WhatsApp Channel Dealing (\"we\", \"our website\") takes your privacy seriously. This policy explains what information we collect, why we collect it, and the choices available to you. By using this website, you agree to this policy.",
    sections: [
      {
        h: "1. Information we collect",
        p: [
          "When you create an account: your name, email address, and password. Your password is never stored in plain text — it is kept in a secure hashed form, so not even our team can read it.",
          "When you place an order or submit a sell request: your name, email address, order details and, if you are selling a channel, the channel name, link, follower count, and asking price.",
          "Automatic information: basic technical information needed to run the website reliably, such as your browser type and the pages you visit. We do not track your location or access any private information on your phone.",
          "We will never ask for your WhatsApp or Telegram OTP, verification code, PIN, or password. Anyone who asks for these is not us — it is a scam.",
        ],
      },
      {
        h: "2. How we use your information",
        p: [
          "Your information is used only to operate your account, process orders and sell requests, confirm deals by email, answer your questions, and keep the website secure and improving.",
          "We do not sell your information to third parties. Information may be shared only where legally required, or to the limited extent needed to complete a deal (for example, introducing a buyer and seller by email).",
        ],
      },
      {
        h: "3. Cookies and advertising",
        p: [
          "The website may use cookies — small files stored in your browser — to remember your sign-in, keep your cart, and help us understand how the website is used.",
          "In future, advertisements may be shown on this website through advertising services such as Google AdSense. Google and its partners may use cookies (such as the DoubleClick cookie) to serve ads based on your visits to this and other websites. You can switch off personalised advertising in Google Ads Settings (adssettings.google.com), and you can also control third-party advertising cookies in your browser settings.",
          "Choosing \"Decline\" on the cookie consent banner means non-essential cookies will not be used; the website's core features (sign-in and cart) will continue to work.",
        ],
      },
      {
        h: "4. Data security and retention",
        p: [
          "We protect your data with appropriate technical measures, but no method of transmission over the internet is completely secure. Please never share your password with anyone.",
          "Account and order information is kept only for as long as needed to provide the service and meet legal record-keeping requirements. You may email us at any time to request deletion of your account and data.",
        ],
      },
      {
        h: "5. Children's privacy",
        p: [
          "This website is not intended for anyone under the age of 18. We do not knowingly collect information from children. If you believe a child has created an account, please email us and we will close it.",
        ],
      },
      {
        h: "6. Your rights and contacting us",
        p: [
          `You may email ${CONTACT_EMAIL} at any time to view, correct, or delete your information. We will respond within a reasonable time.`,
          "This policy may be updated from time to time. Any new version will be published on this page and the \"Last updated\" date will be changed.",
        ],
      },
    ],
  },
  terms: {
    title: "Terms & Conditions",
    intro:
      "Please read these terms before using AH WhatsApp Channel Dealing. Creating an account, placing an order, or submitting a sell request on this website means you agree to these terms.",
    sections: [
      {
        h: "1. Nature of the service",
        p: [
          "We facilitate the buying and selling of WhatsApp channels, offer channel promotion packages and WhatsApp-related services, and build legitimate Telegram bots. Every deal is confirmed in writing by email.",
          "We are not an official service of WhatsApp, Meta, or Telegram, and we are not affiliated with them (see the Disclaimer for details).",
        ],
      },
      {
        h: "2. Account responsibility",
        p: [
          "Please provide accurate information when creating your account. Keeping your password secure is your responsibility, and activity on your account will be treated as yours. If you notice anything unusual on your account, email us immediately.",
          "We may close accounts created to gain an unfair advantage, including multiple accounts operated by the same person for that purpose.",
        ],
      },
      {
        h: "3. Orders, prices, and payment",
        p: [
          "Prices shown on the website are in Pakistani Rupees (Rs). Listings marked \"Sample\" are examples only — the price is always confirmed by email before a real deal, and that confirmed price is final.",
          "Placing an order is a request to deal; a deal is complete only once both sides have confirmed it by email. The payment method and the process for transferring channel admin access are explained clearly by email.",
          "If a listing is ever shown at an incorrect price by mistake, we will tell you the correct price before confirming the order, and you will have the full right to cancel.",
        ],
      },
      {
        h: "4. For channel sellers",
        p: [
          "By selling a channel, you confirm that the channel belongs to you, its followers are genuine, and it has not been used in violation of any law or of WhatsApp's policies. Providing false information may result in the deal being cancelled and your account closed.",
          "After a completed deal, the seller will not claim the channel back or interfere with the buyer's use of it.",
        ],
      },
      {
        h: "5. Prohibited use",
        p: [
          "Using this website or our services for spam, fraud, scams, stealing anyone's account, or any unlawful activity is strictly prohibited. We do not provide any such service, and any such request will be refused immediately.",
          "Telegram bots are built only for legitimate purposes, such as welcome messages, auto-replies, and taking orders.",
        ],
      },
      {
        h: "6. Refunds and cancellation",
        p: [
          "There are no charges if a deal is cancelled before it is confirmed. If we are unable to provide a service you have paid for, the amount paid will be refunded. Once a channel transfer is complete, the channel's future performance (whether followers grow or decline) is the buyer's responsibility, as it depends on content and how the channel is run.",
        ],
      },
      {
        h: "7. Limitation of liability",
        p: [
          "We make every effort to arrange deals honestly and fairly, but we have no control over WhatsApp's or Telegram's own policies, account bans, or platform changes. To the extent permitted by law, we are not liable for unforeseen losses arising from such matters.",
        ],
      },
      {
        h: "8. Changes to these terms",
        p: [
          "We may update these terms from time to time. New terms take effect as soon as they are published on this page. If you have any questions, email " +
            CONTACT_EMAIL +
            ".",
        ],
      },
    ],
  },
  disclaimer: {
    title: "Disclaimer",
    intro:
      "The information on AH WhatsApp Channel Dealing is provided for general guidance. Please read this disclaimer before using the website.",
    sections: [
      {
        h: "1. No affiliation with any platform",
        p: [
          "AH WhatsApp Channel Dealing is an independent service. We are not affiliated with, endorsed by, or sponsored by WhatsApp, Meta Platforms, Inc., or Telegram. The names \"WhatsApp\" and \"Telegram\" are used only to describe the service; all trademarks, logos, and brand names belong to their respective owners.",
        ],
      },
      {
        h: "2. Accuracy of information",
        p: [
          "We work to keep listings, prices, and blog information accurate, but follower counts, channel activity, and prices can change over time. Every final deal follows the details confirmed by email. Listings marked \"Sample\" are examples.",
          "Blog articles are general information, not professional advice. Please do your own research before making any decision.",
        ],
      },
      {
        h: "3. No guarantee of results",
        p: [
          "How quickly promotion grows your followers depends on your channel's content, niche, and audience; we do not guarantee any specific number. Likewise, we do not guarantee earnings or growth after you buy a channel.",
        ],
      },
      {
        h: "4. External links and advertisements",
        p: [
          "The website may contain links to external websites or third-party advertisements. We have no control over the content or policies of those websites, and using them is at your own responsibility. Advertisements are clearly labelled \"Advertisement\".",
        ],
      },
      {
        h: "5. Account safety reminder",
        p: [
          "We never ask for your OTP, verification code, or PIN. If anyone asks for these in our name, it is fraud — block them and let us know by email.",
        ],
      },
    ],
  },
  dmca: {
    title: "Copyright / DMCA Notice",
    intro:
      "AH WhatsApp Channel Dealing respects the intellectual property rights of others and expects the same from its users.",
    sections: [
      {
        h: "1. Our content",
        p: [
          "All original content on this website — text, blog articles, design, graphics, and the AH logo artwork — belongs to AH WhatsApp Channel Dealing unless stated otherwise. Copying, republishing, or commercially using this content without permission is prohibited.",
          "All graphics used on this website are original; we do not use anyone else's copyrighted images, logos, or copied text.",
        ],
      },
      {
        h: "2. Content you submit",
        p: [
          "You keep ownership of information you send through a sell request, order note, or email. You give us permission to use it only to process your deal. You confirm that anything you submit is your own, or that you have the right to submit it.",
        ],
      },
      {
        h: "3. How to send a copyright (DMCA) complaint",
        p: [
          `If you believe content on this website infringes your copyright, email ${CONTACT_EMAIL} and include: (1) your name and contact email, (2) a description of the original work, (3) the exact link or location of the content on this website, (4) a statement that you believe the use is unauthorised, and (5) confirmation that the information you have provided is accurate.`,
          "Once we receive a complete complaint, we will review it promptly and, where necessary, remove the content or disable access to it. Accounts of repeat infringers will be closed.",
        ],
      },
      {
        h: "4. False complaints",
        p: [
          "Sending a false or bad-faith copyright complaint can have legal consequences. Please make sure the content really is yours before complaining.",
        ],
      },
    ],
  },
  about: {
    title: "About Us",
    intro:
      "AH WhatsApp Channel Dealing is a professional marketplace for Pakistan's WhatsApp channel creators, business owners, and buyers — a place where buying and selling channels, promotion, and related services happen in one place, clearly and safely.",
    sections: [
      {
        h: "What we do",
        p: [
          "Many people work hard to build a WhatsApp channel and gather followers, but when it is time to sell or grow, the right buyer or the right promotion is hard to find. Business owners, on the other hand, need a ready audience but worry about scams. AH WhatsApp Channel Dealing bridges that gap.",
          "Our services include buying and selling ready-made WhatsApp channels, promotion packages on larger channels, channel setup and growth services, and legitimate Telegram bots for businesses. Every deal is confirmed in writing by email, so both sides have a clear record.",
        ],
      },
      {
        h: "How we work",
        p: [
          "Details first, then the deal. A buyer reviews the channel information, places an order, and the deal is confirmed by email. A seller sends their channel details, we review them and publish the listing. The payment method and admin-access transfer process are explained in advance — nothing is hidden.",
          "Account safety is part of who we are: we never ask for your OTP or verification code, and our blog helps people recognise and avoid scams.",
        ],
      },
      {
        h: "Our identity — the AH logo",
        p: [
          "Our AH logo represents how we work: fast, focused, and professional dealing — always with honesty. The dark, premium design is about more than looks; we want every visitor to feel, from the first moment, that this is a serious marketplace they can trust.",
        ],
      },
      {
        h: "Contact",
        p: [
          `For any question, order, or sell request, email us at ${CONTACT_EMAIL}. We do our best to reply to every email.`,
        ],
      },
    ],
  },
  contact: {
    title: "Contact Us",
    intro:
      "Have a question, need to confirm an order, or want to sell your channel? Getting in touch is easy — just send one email.",
    sections: [
      {
        h: "Contact us by email",
        p: [
          `Our official email address is ${CONTACT_EMAIL}. Write to us there about orders, sell requests, promotion, Telegram bots, or any other question. For a faster, clearer reply, state your purpose in the subject line — for example, \"Please confirm order #12\" or \"Channel for sale — 10K followers\".`,
          "We aim to reply within 24 hours. If you do not hear back, please also check your spam or junk folder.",
        ],
      },
      {
        h: "Through the website",
        p: [
          "You can also create an account on the website to place an order, or complete the Sell Your Channel form. In both cases, the deal itself is confirmed by email, so everything stays safely in writing.",
        ],
      },
      {
        h: "Important reminder",
        p: [
          "We only ever contact you from this email address. We never ask for your OTP, verification code, PIN, or password, and we never request payment through any other number or account. If anyone does this in our name, it is fraud — block them and let us know by email.",
        ],
      },
    ],
  },
};


function PolicyPage({ pageKey, onBack, openPolicy }: { pageKey: PolicyKey; onBack: () => void; openPolicy: (k: PolicyKey) => void }) {
  const page = POLICY_CONTENT[pageKey];
  return (
    <main className="bubbles mx-auto max-w-4xl px-4 py-12">
      <button type="button" className={btnGhost} onClick={onBack}>
        ← Back to Website
      </button>
      <h1 className="font-display mt-6 text-4xl font-extrabold">
        <span className="grad-text">{page.title}</span>
      </h1>
      <p className="mt-2 text-sm text-[var(--dim)]">AH WhatsApp Channel Dealing • Last updated: 30 December 2026</p>
      <p className="mt-6 text-[15px] leading-relaxed text-[var(--text)]/90">{page.intro}</p>
      {page.sections.map((s) => (
        <section key={s.h} className="mt-8">
          <h2 className="font-display text-xl font-extrabold">{s.h}</h2>
          {s.p.map((para, i) => (
            <p key={i} className="mt-3 text-[15px] leading-relaxed text-[var(--text)]/85">
              {para}
            </p>
          ))}
        </section>
      ))}
      {pageKey === "contact" && (
        <a href={`mailto:${CONTACT_EMAIL}`} className={`${btnPrimary} glow-pulse mt-8 px-7 py-3`}>
          <Mail className="h-5 w-5" /> Email Us at {CONTACT_EMAIL}
        </a>
      )}
      <nav className="mt-12 flex flex-wrap gap-2 border-t border-[var(--border)] pt-6" aria-label="Policy pages">
        {POLICY_LINKS.map((p) => (
          <button
            key={p.key}
            type="button"
            onClick={() => openPolicy(p.key)}
            aria-current={p.key === pageKey ? "page" : undefined}
            className={`rounded-full px-4 py-2 text-sm font-bold transition ${
              p.key === pageKey
                ? "bg-gradient-to-r from-emerald-400 to-teal-500 text-[#03130a]"
                : "border border-[var(--border)] bg-white/[0.03] text-[var(--dim)] hover:border-emerald-400/50 hover:text-emerald-200"
            }`}
          >
            {p.label}
          </button>
        ))}
      </nav>
    </main>
  );
}


function OwnerRecoveryCard({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const reset = useMutation({
    mutationFn: () =>
      api.resetOwnerPassword({
        email: email.trim(),
        code: code.trim(),
        newPassword,
        confirmPassword,
      }),
    onSuccess: () => setDone(true),
    onError: (e) => setError(e.message),
  });
  if (done) {
    return (
      <div className="mt-5 rounded-2xl border border-emerald-400/40 bg-emerald-400/10 p-5 text-left" role="status">
        <ShieldCheck className="h-7 w-7 text-emerald-300" />
        <p className="font-display mt-2 font-extrabold">Owner password reset successfully.</p>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
          All previous sessions have been signed out. Please sign in above with your owner email
          address (see "OWNER ACCOUNT EMAIL" in your hosting logs) and your new password, and store
          the password somewhere safe this time.
        </p>
        <button type="button" className={`${btnGhost} mt-4`} onClick={onDone}>
          Back to Sign In
        </button>
      </div>
    );
  }
  return (
    <form
      className="mt-5 rounded-2xl border border-[var(--border)] bg-black/30 p-5 text-left"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        setError("");
        if (!code.trim()) return setError("Please enter your owner recovery code.");
        if (newPassword.length < 6) return setError("Password must be at least 6 characters.");
        if (newPassword !== confirmPassword)
          return setError("The new passwords do not match. Please enter the same password twice.");
        reset.mutate();
      }}
    >
      <h2 className="font-display flex items-center gap-2 text-base font-extrabold">
        <Lock className="h-5 w-5 text-emerald-300" /> Reset Owner Password
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">
        Enter your private recovery code, then choose a new password. If you have forgotten which
        email address you used for the owner account, simply leave the email field blank. You will
        find both the owner email address and the recovery code in your hosting logs (on Render:
        your service, then Logs — look for "OWNER ACCOUNT EMAIL" and "OWNER SETUP / RECOVERY
        CODE"), or use the ADMIN_SETUP_CODE environment variable if you set one. Never share that
        code with anyone.
      </p>
      <div className="mt-4 space-y-3">
        <div>
          <label className={labelCls} htmlFor="recovery-email">Owner email address (optional)</label>
          <input
            id="recovery-email"
            {...FIELDS.resetOwnerPassword.email}
            type="email"
            className={inputCls}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Leave blank if you forgot it"
            autoComplete="username"
          />
        </div>
        <div>
          <label className={labelCls} htmlFor="recovery-code">Owner recovery code</label>
          <input
            id="recovery-code"
            {...FIELDS.resetOwnerPassword.code}
            className={`${inputCls} font-mono tracking-wider uppercase`}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="AH-XXXXXXXXXXXX"
            autoComplete="off"
          />
        </div>
        <div>
          <label className={labelCls} htmlFor="recovery-new-password">New password</label>
          <input
            id="recovery-new-password"
            {...FIELDS.resetOwnerPassword.newPassword}
            type="password"
            className={inputCls}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="At least 6 characters"
            autoComplete="new-password"
          />
        </div>
        <div>
          <label className={labelCls} htmlFor="recovery-confirm-password">Confirm new password</label>
          <input
            id="recovery-confirm-password"
            {...FIELDS.resetOwnerPassword.confirmPassword}
            type="password"
            className={inputCls}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Enter the new password again"
            autoComplete="new-password"
          />
        </div>
      </div>
      {error && (
        <p className="mt-3 rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-2.5 text-sm text-red-200" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className={`${btnPrimary} mt-4 w-full py-3`} disabled={reset.isPending}>
        {reset.isPending ? "Resetting password…" : "Reset Owner Password"}
      </button>
      <p className="mt-3 text-xs leading-relaxed text-[var(--dim)]">
        For your protection, several incorrect attempts will pause recovery for a short time.
      </p>
    </form>
  );
}

function AdminSetupCard({ token, onClaimed }: { token: string; onClaimed: () => void }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const claim = useMutation({
    mutationFn: () => api.claimAdmin({ token, code: code.trim() }),
    onSuccess: () => {
      setDone(true);
      onClaimed();
    },
    onError: (e) => setError(e.message),
  });
  if (done) {
    return (
      <div className={`${cardCls} reveal revealed mt-8 p-6 text-center`}>
        <ShieldCheck className="mx-auto h-8 w-8 text-emerald-300" />
        <p className="font-display mt-2 font-extrabold">Congratulations — you are now an administrator.</p>
        <p className="mt-1 text-sm text-[var(--dim)]">The Admin Panel will now open on this page.</p>
      </div>
    );
  }
  return (
    <form
      className={`${cardCls} reveal revealed mt-8 p-6`}
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        setError("");
        if (!code.trim()) return setError("Please enter your owner setup code.");
        claim.mutate();
      }}
    >
      <h2 className="font-display flex items-center gap-2 text-lg font-extrabold">
        <ShieldCheck className="h-5 w-5 text-emerald-300" /> Owner Setup — Activate Admin Access
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">
        If you are the owner of this website, enter your private owner setup code below to grant
        this account full administrator access. Admin access can be activated only once; afterwards
        the same code becomes your password-recovery code, so keep it safe.
      </p>
      <div className="mt-5">
        <label className={labelCls} htmlFor="admin-setup-code">
          Owner setup code (access code)
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="admin-setup-code"
            {...FIELDS.claimAdmin.code}
            className={`${inputCls} font-mono tracking-wider uppercase`}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="AH-XXXXXX-XXXXXX"
            autoComplete="off"
            aria-describedby="admin-setup-code-help"
          />
          <button type="submit" className={`${btnPrimary} shrink-0`} disabled={claim.isPending}>
            {claim.isPending ? "Verifying code…" : "Activate Admin Access"}
          </button>
        </div>
        <p id="admin-setup-code-help" className="mt-2 text-xs leading-relaxed text-[var(--dim)]">
          You will find this code in your hosting logs (on Render: your service, then Logs — look
          for "OWNER SETUP / RECOVERY CODE"), or in the ADMIN_SETUP_CODE environment variable if
          you set one. Keep it secret — never share it by email, chat, or screenshot.
        </p>
      </div>
      {error && (
        <p className="mt-3 rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-2.5 text-sm text-red-200" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
