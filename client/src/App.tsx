// AH WhatsApp Channel Dealing — dark premium marketplace with the AH logo.
// Roman English / Roman Urdu UI. Email-only contact, no phone number,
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
// Admin Panel sirf is alag direct path par khulta hai. Main website ke
// kisi menu, button ya dashboard se admin ka koi link nahi milta.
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
const labelCls = "mb-1.5 block text-xs font-semibold tracking-wide text-[var(--dim)]";
const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 px-5 py-2.5 font-display text-sm font-bold text-[#03130a] transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50";
const btnGhost =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-white/[0.03] px-5 py-2.5 font-display text-sm font-semibold text-[var(--text)] transition hover:border-emerald-400/60 hover:bg-emerald-400/10 active:scale-[0.98] disabled:opacity-50";
const cardCls =
  "tile rounded-3xl border border-[var(--border)] bg-[var(--surface)]/90 shadow-[0_10px_40px_rgba(0,0,0,0.45)]";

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
      <div className={`relative bg-gradient-to-br ${meta.grad} flex h-32 items-end justify-between p-4`}>
        <div className="floaty flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-300/30 bg-black/50 text-emerald-300 shadow-[0_0_24px_rgba(0,230,118,0.25)]">
          {meta.icon}
        </div>
        <div className="flex flex-col items-end gap-1.5">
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
      </div>
    </article>
  );
}

const FAQS = [
  {
    q: "Channel kaise khareedun?",
    a: "Marketplace se channel cart mein add karein, checkout par order place karein, phir email par deal confirm hogi. Payment aur admin access ka tareeqa email par clear kiya jata hai.",
  },
  {
    q: "Apna channel bechna hai, kya karun?",
    a: "Sell Your Channel form bharein — channel ka naam, followers aur apni price likhein. Hum email par jawab dein ge aur listing marketplace mein laga dein ge.",
  },
  {
    q: "Promotion package mein kya milta hai?",
    a: "Har package mein bade channels par aap ke channel ki post hoti hai. Package ke hisaab se din, channels ki tadaad aur report shamil hoti hai. Details har package card par likhi hoti hain.",
  },
  {
    q: "Kya aap OTP ya verification code mangte hain?",
    a: "Kabhi nahi. Hum OTP, PIN ya verification code kabhi nahi mangte. Jo bhi code mange, wo scam hai — foran block karein. Apni account safety ke liye two-step verification hamesha on rakhein.",
  },
  {
    q: "Telegram Bot service mein kya banta hai?",
    a: "Sirf legitimate bots: welcome bot, auto-reply bot, order lene wala bot waghera — aap ke group, channel ya business ke liye. Koi spam ya ghalat istemal wala bot nahi banta.",
  },
  {
    q: "Contact kaise karun?",
    a: `Sirf email par: ${CONTACT_EMAIL} — order, sell request ya kisi bhi sawal ke liye email karein, jawab email par hi milega.`,
  },
];

type View = "home" | "dashboard" | "policy";
type AdminTab = "popup" | "listings" | "orders" | "sell" | "blog" | "gallery" | "users";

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
    showToast(`Cart mein add ho gaya: ${l.title}`);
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
      showToast(`Khush amdeed, ${res.user.name}!`);
      return;
    }
    if (res.popup.enabled && (res.popup.title || res.popup.bodyText)) {
      setPopupAd(res.popup);
    } else {
      setView("dashboard");
      window.scrollTo({ top: 0 });
    }
    showToast(`Khush amdeed, ${res.user.name}!`);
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
      showToast("Sign out ho gaya. Phir milenge!");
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
      desc: "Ready channels khareedein, apna channel bechein",
      icon: <ShoppingBag className="h-7 w-7" />,
      onClick: () => goCategory("channels"),
    },
    {
      key: "promotion",
      label: "Promotion",
      desc: "Bade channels par promotion, followers barhayein",
      icon: <Megaphone className="h-7 w-7" />,
      onClick: () => scrollToId("promotion"),
    },
    {
      key: "whatsapp-services",
      label: "WhatsApp Services",
      desc: "Channel setup, growth aur business services",
      icon: <MessageCircle className="h-7 w-7" />,
      onClick: () => scrollToId("services"),
    },
    {
      key: "telegram-bot",
      label: "Telegram Bot",
      desc: "Welcome, auto-reply aur order bots banwayein",
      icon: <Bot className="h-7 w-7" />,
      onClick: () => scrollToId("telegram-bot"),
    },
    {
      key: "safety",
      label: "Account Safety",
      desc: "Scam se bachein, account mehfooz rakhein",
      icon: <ShieldCheck className="h-7 w-7" />,
      onClick: () => scrollToId("safety"),
    },
    {
      key: "blog",
      label: "Blog",
      desc: "Guides, tips aur dealing ki maloomat",
      icon: <Newspaper className="h-7 w-7" />,
      onClick: () => scrollToId("blog"),
    },
  ];

  // ---------- Separate admin path (/ah-admin-panel) ----------
  // Ye page main website se kahin link nahi hai; sirf direct path likhne
  // se khulta hai, aur andar bhi sign-in + admin role lazmi hai.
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
          <p className="py-20 text-center text-[var(--dim)]">Check ho raha hai…</p>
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
              <p className="mt-2 text-sm text-[var(--dim)]">
                Ye sirf website owner ke liye hai. Apne admin account se sign in karein.
              </p>
              <button
                type="button"
                className={`${btnPrimary} glow-pulse mt-6 w-full py-3`}
                onClick={() => {
                  setAuthMode("signin");
                  setAuthOpen(true);
                }}
              >
                <UserIcon className="h-4 w-4" /> Sign In Karein
              </button>
              <button
                type="button"
                className={`${btnGhost} mt-3 w-full py-3`}
                onClick={() => {
                  setAuthMode("signup");
                  setAuthOpen(true);
                }}
              >
                Owner Account Banayein
              </button>
            </div>
          </main>
        ) : !user.isAdmin ? (
          <main className="mx-auto max-w-xl px-4 py-14">
            <div className={`${cardCls} pop-in p-6 text-center sm:p-8`} role="alert">
              <Lock className="mx-auto h-10 w-10 text-red-300" />
              <h1 className="font-display mt-4 text-2xl font-extrabold">Access Denied</h1>
              <p className="mt-2 text-sm text-[var(--dim)]">
                {user.email} ko admin access nahi hai. Agar aap website ke owner hain to neeche apna
                private one-time setup code lagayein.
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
              aria-label={`Cart kholein, ${cartCount} items`}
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
                  <Sparkles className="h-3.5 w-3.5" /> Pakistan ka professional channel marketplace
                </p>
                <h1 className="font-display mt-5 text-4xl leading-[1.05] font-extrabold sm:text-5xl lg:text-6xl">
                  WhatsApp Channels
                  <br />
                  <span className="grad-text">Buy, Sell &amp; Promote</span>
                </h1>
                <p className="mt-5 max-w-xl text-base text-[var(--dim)] sm:text-lg">
                  Ready-made channels khareedein, apna channel achi price par bechein, aur promotion se
                  followers barhayein — sab kuch ek hi professional jagah, email par confirm deal ke saath.
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <button type="button" className={`${btnPrimary} glow-pulse px-7 py-3 text-base`} onClick={() => scrollToId("marketplace")}>
                    <ShoppingBag className="h-5 w-5" /> Marketplace Dekhein
                  </button>
                  <button type="button" className={`${btnGhost} px-7 py-3 text-base`} onClick={() => scrollToId("sell")}>
                    <TrendingUp className="h-5 w-5" /> Channel Bechna Hai
                  </button>
                </div>
                <div className="mt-8 flex flex-wrap gap-2.5">
                  {[
                    `${listings.filter((l) => !l.isSample).length} asal listings`,
                    listings.some((l) => l.isSample) ? "Sample listings wazeh marked" : "6 categories",
                    "Email par deal confirm",
                    "OTP kabhi nahi mangte",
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
                  <p className="font-display text-sm font-extrabold text-emerald-300">Followers Grow Karein</p>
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
              title="Kya chahiye aap ko?"
              sub="Shopping style tiles — apni category choose karein aur seedha wahan pohanch jayein."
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
                    Dekhein <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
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
                sub="Search karein, category filter lagayein, price sort karein — cart mein add karke order place karein."
              />
              <div className="reveal mb-6 flex flex-col gap-3">
                <div className="flex flex-col gap-3 sm:flex-row">
                  <label className="relative flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4.5 w-4.5 -translate-y-1/2 text-[var(--dim)]" />
                    <input
                      className={`${inputCls} pl-10`}
                      placeholder="Channel ya service search karein…"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      aria-label="Marketplace search"
                    />
                  </label>
                  <select
                    className={`${inputCls} sm:w-52`}
                    value={sort}
                    onChange={(e) => setSort(e.target.value as typeof sort)}
                    aria-label="Price sort"
                  >
                    <option value="new">Sort: Sab se naye</option>
                    <option value="low">Price: Kam se zyada</option>
                    <option value="high">Price: Zyada se kam</option>
                  </select>
                </div>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Category filter">
                  {(
                    [
                      ["all", "Sab Kuch"],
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
                <p className="py-16 text-center text-[var(--dim)]">Listings load ho rahi hain…</p>
              ) : site.isError ? (
                <div className="py-16 text-center">
                  <p className="text-[var(--dim)]">Listings load nahi ho sakin.</p>
                  <button type="button" className={`${btnPrimary} mt-4`} onClick={() => void site.refetch()}>
                    Dobara Try Karein
                  </button>
                </div>
              ) : filtered.length === 0 ? (
                <div className="reveal revealed rounded-3xl border border-dashed border-[var(--border)] py-16 text-center">
                  <Package className="mx-auto h-10 w-10 text-[var(--dim)]" />
                  <p className="font-display mt-3 text-lg font-bold">Is search mein kuch nahi mila</p>
                  <p className="mt-1 text-sm text-[var(--dim)]">Search ya category badal kar dekhein, ya email par apni demand bhejein.</p>
                  <a className={`${btnPrimary} mt-5`} href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Channel demand")}`}>
                    <Mail className="h-4 w-4" /> Email Karein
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
              sub="Apne channel ko bade channels par promote karein aur asal followers barhayein."
            />
            <div className="grid gap-4 md:grid-cols-3">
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
                    <Megaphone className="h-8 w-8 text-emerald-300" />
                    <h3 className="font-display mt-3 text-xl font-extrabold">{l.title}</h3>
                    {l.isSample && <p className="mt-1 text-xs font-bold text-amber-300">Sample package — asal rates jald lag jayenge</p>}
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
                      Package Choose Karein <ArrowRight className="h-4 w-4" />
                    </button>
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
                sub="Setup se growth tak — professional services apne channel aur business ke liye."
              />
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {listings
                  .filter((l) => l.category === "whatsapp-services")
                  .map((l) => (
                    <ListingCard key={l.id} listing={l} onAdd={addToCart} onBuy={buyNow} />
                  ))}
              </div>

              <div id="telegram-bot" className="scroll-mt-28 pt-16">
                <SectionHeading
                  kicker="Telegram Bot"
                  title="Apna Telegram Bot Banwayein"
                  sub="Welcome bot, auto-reply aur order bot — sirf legitimate bots, aap ke group, channel ya business ke liye."
                />
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {listings
                    .filter((l) => l.category === "telegram-bot")
                    .map((l) => (
                      <ListingCard key={l.id} listing={l} onAdd={addToCart} onBuy={buyNow} />
                    ))}
                  <article className={`${cardCls} reveal flex flex-col justify-center p-6`}>
                    <Bot className="h-8 w-8 text-sky-300" />
                    <h3 className="font-display mt-3 text-lg font-extrabold">Custom bot chahiye?</h3>
                    <p className="mt-2 flex-1 text-sm text-[var(--dim)]">
                      Apni zaroorat email par likh kar bhejein — hum bot ki details aur price email par bata dein ge.
                    </p>
                    <a
                      className={`${btnGhost} mt-5`}
                      href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Custom Telegram Bot")}`}
                    >
                      <Mail className="h-4 w-4" /> Email Par Batayein
                    </a>
                  </article>
                </div>
              </div>
            </div>
          </section>

          {/* ---------- Sell your channel ---------- */}
          <section id="sell" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-14">
            <div className="grid items-start gap-8 lg:grid-cols-2">
              <div className="reveal">
                <p className="font-display text-xs font-bold tracking-[0.25em] text-emerald-300 uppercase">Sell Your Channel</p>
                <h2 className="font-display mt-2 text-3xl font-extrabold sm:text-4xl">
                  Apna Channel <span className="grad-text">Achi Price</span> Par Bechiye
                </h2>
                <p className="mt-4 text-[var(--dim)]">
                  Form bharein, hum aap ke channel ki details check karke email par jawab dein ge. Deal confirm
                  hone par channel marketplace mein listing ban kar buyers tak pohanchta hai.
                </p>
                <ul className="mt-6 space-y-3 text-sm">
                  {[
                    "Koi advance fees nahi — pehle details, phir deal",
                    "Price aap batate hain, hum buyer dhoondte hain",
                    "Har deal email par likh kar confirm hoti hai",
                    "OTP ya verification code kabhi nahi manga jata",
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
                sub="Hamari mukammal deals ke screenshots — taake aap tasalli se deal kar sakein."
              />
              {gallery.length === 0 ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="reveal flex aspect-[4/3] flex-col items-center justify-center rounded-3xl border border-dashed border-emerald-400/35 bg-gradient-to-br from-emerald-400/[0.07] to-transparent p-6 text-center"
                    >
                      <ImageIcon className="h-10 w-10 text-emerald-300/70" />
                      <p className="font-display mt-3 font-bold">Deal Screenshot #{n}</p>
                      <p className="mt-1 text-sm text-[var(--dim)]">
                        Yahan asal dealing ka screenshot jald lagega.
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
              sub="Channel dealing, promotion aur account safety par mukammal guides."
            />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {blog.map((post) => (
                <article key={post.id} className={`${cardCls} reveal flex flex-col p-6`}>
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
                    aria-label={`Poora article parhein: ${post.title}`}
                  >
                    Poora Article Parhein <ArrowRight className="h-4 w-4" />
                  </button>
                </article>
              ))}
            </div>

            {/* Clearly-labelled advertisement space (AdSense-ready placeholder) */}
            <div
              className="reveal mx-auto mt-10 flex min-h-28 max-w-3xl flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border)] bg-white/[0.02] p-6 text-center"
              aria-label="Advertisement space"
            >
              <p className="text-[10px] font-bold tracking-[0.3em] text-[var(--dim)] uppercase">Advertisement</p>
              <p className="mt-1 text-xs text-[var(--dim)]">Ye jagah advertisements ke liye rakhi gayi hai.</p>
            </div>
          </section>

          {/* ---------- Account safety ---------- */}
          <section id="safety" className="scroll-mt-24 border-y border-[var(--border)]/60 bg-white/[0.015]">
            <div className="mx-auto max-w-7xl px-4 py-14">
              <SectionHeading
                kicker="Account Safety"
                title="Scam Se Bachein, Mehfooz Rahein"
                sub="Dealing mein sab se ahem cheez aap ke account ki hifazat hai."
              />
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    icon: <Lock className="h-6 w-6" />,
                    title: "OTP Kabhi Share Na Karein",
                    text: "Verification code sirf aap ke liye hai. Hum ya koi asal service kabhi OTP nahi mangti — jo mange, wo scam hai.",
                  },
                  {
                    icon: <ShieldCheck className="h-6 w-6" />,
                    title: "Two-Step Verification On Rakhein",
                    text: "WhatsApp aur Telegram dono par two-step verification PIN laga kar rakhein, aur PIN kisi ko na batayein.",
                  },
                  {
                    icon: <Mail className="h-6 w-6" />,
                    title: "Deal Email Par Confirm Karein",
                    text: "Price, payment aur admin access — har cheez email par likh kar confirm karein taake saboot maujood rahe.",
                  },
                  {
                    icon: <BadgeCheck className="h-6 w-6" />,
                    title: "Pehle Check, Phir Payment",
                    text: "Channel ke followers, activity aur purani posts pehle dekhein. Jaldi mein payment karne ka dabao scam ki nishani hai.",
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

          {/* ---------- FAQ ---------- */}
          <section id="faq" className="mx-auto max-w-4xl scroll-mt-24 px-4 py-14">
            <SectionHeading kicker="FAQ" title="Aksar Poochay Janay Walay Sawal" />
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
              Channels Buy &amp; Sell, Promotion, WhatsApp Services aur Telegram Bot — professional dealing,
              email par confirm har deal ke saath.
            </p>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="mt-4 inline-flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-400/10 px-4 py-2.5 text-sm font-bold text-emerald-200 transition hover:bg-emerald-400/20"
            >
              <Mail className="h-4 w-4" /> {CONTACT_EMAIL}
            </a>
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
              Ye website WhatsApp, Meta ya Telegram se affiliated nahi hai. Tamam trademarks un ke asal
              malikan ki milkiyat hain.
            </p>
          </div>
        </div>
      </footer>

      {/* ---------- Cookie consent ---------- */}
      {cookieChoice === null && (
        <div className="fade-in bottom-safe-offset-4 fixed inset-x-3 z-50 mx-auto max-w-2xl rounded-2xl border border-emerald-400/35 bg-[#0b1512]/97 p-4 shadow-[0_20px_60px_rgba(0,0,0,0.7)] backdrop-blur" role="dialog" aria-label="Cookie consent">
          <p className="text-sm">
            <span className="font-display font-extrabold">Cookies ka istemal</span>
            <span className="text-[var(--dim)]">
              {" "}— hum website ko behtar chalane aur (mustaqbil mein) advertisements dikhane ke liye cookies
              istemal kar sakte hain. Tafseel hamari{" "}
            </span>
            <button type="button" className="font-bold text-emerald-300 underline" onClick={() => openPolicy("privacy")}>
              Privacy Policy
            </button>
            <span className="text-[var(--dim)]"> mein hai.</span>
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
              aria-label="Popup band karein, dashboard par jayein"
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
                  Dashboard Par Jayein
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
                <h2 className="font-display mt-3 text-2xl leading-tight font-extrabold">{blogReader.title}</h2>
                <p className="mt-2 text-xs text-[var(--dim)]">{fmtDate(blogReader.createdAt)} • AH WhatsApp Channel Dealing</p>
              </div>
              <button
                type="button"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border)] transition hover:border-emerald-400/60"
                onClick={() => setBlogReader(null)}
                aria-label="Article band karein"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-5 space-y-4 text-[15px] leading-relaxed whitespace-pre-line text-[var(--text)]/90">
              {blogReader.body}
            </div>
            <div className="mt-8 rounded-2xl border border-[var(--border)] bg-black/30 p-4 text-sm text-[var(--dim)]">
              Sawal hai? Email karein:{" "}
              <a className="font-bold text-emerald-300" href={`mailto:${CONTACT_EMAIL}`}>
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
      showToast("Sell request mil gayi! Email par jawab milega.");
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
        <h3 className="font-display mt-4 text-xl font-extrabold">Request Mil Gayi!</h3>
        <p className="mt-2 text-sm text-[var(--dim)]">
          Aap ke channel ki details save ho gayi hain. Hum <b className="text-emerald-200">{form.email}</b> par
          email karke agla step batayein ge. Jaldi hai to khud bhi email kar dein: {CONTACT_EMAIL}
        </p>
        <button type="button" className={`${btnGhost} mt-6`} onClick={() => setDone(false)}>
          Ek Aur Channel Bechna Hai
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
          setError("Naam, email aur channel ka naam lazmi hai.");
          return;
        }
        submit.mutate();
      }}
    >
      <h3 className="font-display text-xl font-extrabold">Sell Your Channel</h3>
      <p className="mt-1 text-sm text-[var(--dim)]">Details bharein — jawab email par milega.</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label className={labelCls} htmlFor="sell-name">Aap ka naam *</label>
          <input id="sell-name" {...FIELDS.submitSellRequest.name} className={inputCls} value={form.name} onChange={set("name")} placeholder="Masalan: Ali Raza" />
        </div>
        <div>
          <label className={labelCls} htmlFor="sell-email">Email *</label>
          <input id="sell-email" {...FIELDS.submitSellRequest.email} type="email" className={inputCls} value={form.email} onChange={set("email")} placeholder="you@example.com" />
        </div>
        <div>
          <label className={labelCls} htmlFor="sell-channel">Channel ka naam *</label>
          <input id="sell-channel" {...FIELDS.submitSellRequest.channelName} className={inputCls} value={form.channelName} onChange={set("channelName")} placeholder="Masalan: Daily Tech News" />
        </div>
        <div>
          <label className={labelCls} htmlFor="sell-followers">Followers kitne hain?</label>
          <input id="sell-followers" {...FIELDS.submitSellRequest.followers} className={inputCls} value={form.followers} onChange={set("followers")} placeholder="Masalan: 12,000" />
        </div>
        <div>
          <label className={labelCls} htmlFor="sell-link">Channel link (agar hai)</label>
          <input id="sell-link" {...FIELDS.submitSellRequest.channelLink} className={inputCls} value={form.channelLink} onChange={set("channelLink")} placeholder="https://whatsapp.com/channel/…" />
        </div>
        <div>
          <label className={labelCls} htmlFor="sell-price">Aap ki price (Rs)</label>
          <input id="sell-price" type="number" min={0} className={inputCls} value={form.askingPrice} onChange={set("askingPrice")} placeholder="Masalan: 15000" />
        </div>
        <div className="sm:col-span-2">
          <label className={labelCls} htmlFor="sell-message">Channel ke baare mein kuch aur</label>
          <textarea id="sell-message" {...FIELDS.submitSellRequest.message} className={inputCls} rows={3} value={form.message} onChange={set("message")} placeholder="Niche, daily posts, activity waghera…" />
        </div>
      </div>
      {error && <p className="mt-4 rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-2.5 text-sm text-red-200" role="alert">{error}</p>}
      <button type="submit" className={`${btnPrimary} glow-pulse mt-6 w-full py-3`} disabled={submit.isPending}>
        {submit.isPending ? "Bhej rahe hain…" : "Sell Request Bhejein"} <ArrowRight className="h-4 w-4" />
      </button>
      <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-[var(--dim)]">
        <Lock className="h-3.5 w-3.5" /> Hum kabhi OTP ya verification code nahi mangte.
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
      showToast(`Order #${res.order.id} place ho gaya!`);
    },
    onError: (e) => setError(e.message),
  });

  const mailto = placed
    ? `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Order #${placed.id} — AH WhatsApp Channel Dealing`)}&body=${encodeURIComponent(
        `Assalam o Alaikum,\nMera order #${placed.id} hai.\n\n${placed.items
          .map((i) => `- ${i.title} x${i.qty} = Rs ${(i.pricePkr * i.qty).toLocaleString("en-PK")}`)
          .join("\n")}\nTotal: Rs ${placed.totalPkr.toLocaleString("en-PK")}\n\nNaam: ${placed.customerName}\nEmail: ${placed.customerEmail}\n\nDeal confirm kar dein, shukriya.`,
      )}`
    : "";

  return (
    <div className="fade-in fixed inset-0 z-[65] bg-black/70 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Cart">
      <div className="slide-in-right absolute top-0 right-0 flex h-full w-full max-w-md flex-col border-l border-[var(--border)] bg-[#08110d] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border)] p-5">
          <h2 className="font-display flex items-center gap-2 text-lg font-extrabold">
            <ShoppingCart className="h-5 w-5 text-emerald-300" /> Aap Ka Cart
          </h2>
          <button type="button" className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)]" onClick={onClose} aria-label="Cart band karein">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {placed ? (
            <div className="pop-in text-center">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300">
                <Check className="h-8 w-8" />
              </span>
              <h3 className="font-display mt-4 text-xl font-extrabold">Order #{placed.id} Place Ho Gaya!</h3>
              <p className="mt-2 text-sm text-[var(--dim)]">
                Total: <b className="text-[var(--gold)]">{rs(placed.totalPkr)}</b>. Deal confirm karne ke liye
                humein email karein — jawab aap ki email <b className="text-emerald-200">{placed.customerEmail}</b> par
                aayega.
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
                <Mail className="h-4 w-4" /> Email Par Deal Confirm Karein
              </a>
              <p className="mt-3 text-sm text-[var(--dim)]">
                Ya seedha email karein: <b className="text-emerald-200">{CONTACT_EMAIL}</b>
              </p>
              <button type="button" className={`${btnGhost} mt-4 w-full py-3`} onClick={onDashboard}>
                <LayoutDashboard className="h-4 w-4" /> Dashboard Mein Order Dekhein
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center">
              <ShoppingCart className="mx-auto h-12 w-12 text-[var(--dim)]" />
              <p className="font-display mt-4 text-lg font-bold">Cart khaali hai</p>
              <p className="mt-1 text-sm text-[var(--dim)]">Marketplace se channel ya package add karein.</p>
              <button type="button" className={`${btnPrimary} mt-6`} onClick={onClose}>
                Shopping Jaari Rakhein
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
                        <button type="button" className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)]" onClick={() => onQty(listing.id, Math.max(1, qty - 1))} aria-label="Quantity kam karein">
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="font-display w-6 text-center font-extrabold">{qty}</span>
                        <button type="button" className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)]" onClick={() => onQty(listing.id, Math.min(10, qty + 1))} aria-label="Quantity barhayein">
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
                      setError("Naam aur email lazmi hai.");
                      return;
                    }
                    order.mutate();
                  }}
                >
                  <div>
                    <label className={labelCls} htmlFor="co-name">Aap ka naam *</label>
                    <input id="co-name" {...FIELDS.placeOrder.name} className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="co-email">Email *</label>
                    <input id="co-email" {...FIELDS.placeOrder.email} type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="co-note">Note (optional)</label>
                    <textarea id="co-note" {...FIELDS.placeOrder.note} className={inputCls} rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Koi khaas baat likhna chahein to…" />
                  </div>
                  {error && <p className="rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-2.5 text-sm text-red-200" role="alert">{error}</p>}
                  <button type="submit" className={`${btnPrimary} glow-pulse w-full py-3`} disabled={order.isPending}>
                    {order.isPending ? "Order place ho raha hai…" : `Order Place Karein — ${rs(total)}`}
                  </button>
                  <p className="text-center text-xs text-[var(--dim)]">
                    Order ke baad deal email ({CONTACT_EMAIL}) par confirm hogi. OTP kabhi nahi manga jata.
                  </p>
                </form>
              ) : (
                <div className="mt-5 rounded-2xl border border-emerald-400/35 bg-emerald-400/[0.07] p-5 text-center">
                  <p className="font-display font-bold">Order ke liye sign in karein</p>
                  <p className="mt-1 text-sm text-[var(--dim)]">Account se aap apne orders dashboard mein dekh sakte hain.</p>
                  <button type="button" className={`${btnPrimary} mt-4 w-full py-3`} onClick={onSignIn}>
                    <UserIcon className="h-4 w-4" /> Sign In Karein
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
          <button type="button" className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white" onClick={onClose} aria-label="Band karein">
            <X className="h-5 w-5" />
          </button>
          <h2 className="font-display absolute bottom-3 left-6 text-2xl font-extrabold">
            {mode === "signup" ? "Account Banayein" : "Sign In Karein"}
          </h2>
        </div>
        <form
          className="space-y-4 p-6"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            setError("");
            if (mode === "signup" && name.trim().length < 2) return setError("Apna naam likhein.");
            if (!email.trim()) return setError("Email likhein.");
            if (password.length < (mode === "signup" ? 6 : 1))
              return setError(mode === "signup" ? "Password kam az kam 6 characters ka ho." : "Password likhein.");
            auth.mutate();
          }}
        >
          {mode === "signup" && (
            <div>
              <label className={labelCls} htmlFor="auth-name">Naam</label>
              <input id="auth-name" {...FIELDS.signUp.name} className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="Aap ka naam" autoComplete="name" />
            </div>
          )}
          <div>
            <label className={labelCls} htmlFor="auth-email">Email</label>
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
            />
          </div>
          {error && <p className="rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-2.5 text-sm text-red-200" role="alert">{error}</p>}
          <button type="submit" className={`${btnPrimary} glow-pulse w-full py-3`} disabled={auth.isPending}>
            {auth.isPending ? "Wait karein…" : mode === "signup" ? "Sign Up Karein" : "Sign In Karein"}
            <ArrowRight className="h-4 w-4" />
          </button>
          <p className="text-center text-sm text-[var(--dim)]">
            {mode === "signup" ? "Pehle se account hai? " : "Account nahi hai? "}
            <button
              type="button"
              className="font-bold text-emerald-300"
              onClick={() => {
                setError("");
                setMode(mode === "signup" ? "signin" : "signup");
              }}
            >
              {mode === "signup" ? "Sign In karein" : "Sign Up karein"}
            </button>
          </p>
          <p className="flex items-center justify-center gap-1.5 text-center text-xs text-[var(--dim)]">
            <Lock className="h-3.5 w-3.5" /> Password mehfooz (hashed) save hota hai. OTP kabhi nahi manga jata.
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
            Assalam o Alaikum, <span className="grad-text">{user.name}</span>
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
          { icon: <ClipboardList className="h-6 w-6" />, label: "Mere Orders", value: orders.length },
          { icon: <TrendingUp className="h-6 w-6" />, label: "Sell Requests", value: sellRequests.length },
          {
            icon: <Package className="h-6 w-6" />,
            label: "Total Order Value",
            value: rs(orders.reduce((s, o) => s + o.totalPkr, 0)),
          },
        ].map((s) => (
          <div key={s.label} className={`${cardCls} reveal revealed p-6`}>
            <span className="text-emerald-300">{s.icon}</span>
            <p className="font-display mt-3 text-2xl font-extrabold">{s.value}</p>
            <p className="text-sm text-[var(--dim)]">{s.label}</p>
          </div>
        ))}
      </div>

      <section className="mt-10">
        <h2 className="font-display text-2xl font-extrabold">Mere Orders</h2>
        {orders.length === 0 ? (
          <div className="mt-4 rounded-3xl border border-dashed border-[var(--border)] py-12 text-center">
            <Package className="mx-auto h-10 w-10 text-[var(--dim)]" />
            <p className="mt-3 text-[var(--dim)]">Abhi koi order nahi. Marketplace se pehla order karein!</p>
            <button type="button" className={`${btnPrimary} mt-5`} onClick={onShop}>
              <ShoppingBag className="h-4 w-4" /> Marketplace Dekhein
            </button>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {orders.map((o) => (
              <article key={o.id} className={`${cardCls} reveal revealed p-5`}>
                <div className="flex flex-wrap items-center gap-3">
                  <p className="font-display font-extrabold">Order #{o.id}</p>
                  <StatusBadge status={o.status} />
                  <span className="text-xs text-[var(--dim)]">{fmtDate(o.createdAt)}</span>
                  <span className="font-display ml-auto text-lg font-extrabold text-[var(--gold)]">{rs(o.totalPkr)}</span>
                </div>
                <ul className="mt-3 space-y-1 text-sm text-[var(--dim)]">
                  {o.items.map((i) => (
                    <li key={i.listingId} className="flex justify-between gap-3">
                      <span>{i.title} × {i.qty}</span>
                      <span>{rs(i.pricePkr * i.qty)}</span>
                    </li>
                  ))}
                </ul>
                {o.note && <p className="mt-2 text-sm text-[var(--dim)]">Note: {o.note}</p>}
                <a
                  className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-emerald-300"
                  href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Order #${o.id} ke baare mein`)}`}
                >
                  <Mail className="h-4 w-4" /> Is order par email karein
                </a>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="mt-10 pb-6">
        <h2 className="font-display text-2xl font-extrabold">Meri Sell Requests</h2>
        {sellRequests.length === 0 ? (
          <p className="mt-4 rounded-3xl border border-dashed border-[var(--border)] py-10 text-center text-[var(--dim)]">
            Abhi koi sell request nahi bheji.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {sellRequests.map((s) => (
              <article key={s.id} className={`${cardCls} reveal revealed flex flex-wrap items-center gap-3 p-5`}>
                <div className="min-w-0 flex-1">
                  <p className="font-display font-extrabold">{s.channelName}</p>
                  <p className="text-sm text-[var(--dim)]">
                    {s.followers ? `${s.followers} followers • ` : ""}
                    {s.askingPricePkr ? `Mangti price ${rs(s.askingPricePkr)} • ` : ""}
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
  const [tab, setTab] = useState<AdminTab>("popup");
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
      showToast("Listing delete ho gayi");
      setConfirmKey("");
      refresh();
    },
    onError: onErr,
  });
  const deleteBlog = useMutation({
    mutationFn: (id: number) => api.deleteBlogPost({ token, id }),
    onSuccess: () => {
      showToast("Blog post delete ho gayi");
      setConfirmKey("");
      refresh();
    },
    onError: onErr,
  });
  const deleteGallery = useMutation({
    mutationFn: (id: number) => api.deleteGalleryItem({ token, id }),
    onSuccess: () => {
      showToast("Gallery item delete ho gaya");
      setConfirmKey("");
      refresh();
    },
    onError: onErr,
  });
  const orderStatus = useMutation({
    mutationFn: (v: { id: number; status: "pending" | "confirmed" | "completed" | "cancelled" }) =>
      api.updateOrderStatus({ token, ...v }),
    onSuccess: () => {
      showToast("Order status update ho gaya");
      refresh();
    },
    onError: onErr,
  });
  const sellStatus = useMutation({
    mutationFn: (v: { id: number; status: "new" | "reviewing" | "accepted" | "rejected" }) =>
      api.updateSellStatus({ token, ...v }),
    onSuccess: () => {
      showToast("Sell request status update ho gaya");
      refresh();
    },
    onError: onErr,
  });

  const tabs: Array<[AdminTab, string]> = [
    ["popup", "Popup Ad"],
    ["listings", "Listings"],
    ["orders", "Orders"],
    ["sell", "Sell Requests"],
    ["blog", "Blog"],
    ["gallery", "Deal Gallery"],
    ["users", "Users"],
  ];

  const d = data.data;

  return (
    <main className="mx-auto max-w-7xl px-4 py-10">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display flex items-center gap-2.5 text-3xl font-extrabold">
          <ShieldCheck className="h-8 w-8 text-emerald-300" /> Admin <span className="grad-text">Panel</span>
        </h1>
        <button type="button" className={`${btnGhost} ml-auto`} onClick={onBack}>
          Website Par Wapis
        </button>
      </div>
      <p className="mt-2 text-sm text-[var(--dim)]">
        Popup ad, listings, orders, sell requests, blog aur deal gallery — sab yahan se control karein.
      </p>

      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Admin sections">
        {tabs.map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`rounded-full px-4 py-2 text-sm font-bold transition ${
              tab === key
                ? "bg-gradient-to-r from-emerald-400 to-teal-500 text-[#03130a]"
                : "border border-[var(--border)] bg-white/[0.03] text-[var(--dim)] hover:border-emerald-400/50 hover:text-emerald-200"
            }`}
          >
            {label}
            {key === "orders" && d ? ` (${d.orders.length})` : ""}
            {key === "sell" && d ? ` (${d.sellRequests.length})` : ""}
          </button>
        ))}
      </div>

      {error && (
        <p className="mt-4 rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-2.5 text-sm text-red-200" role="alert">
          {error}
        </p>
      )}

      {data.isPending ? (
        <p className="py-16 text-center text-[var(--dim)]">Admin data load ho raha hai…</p>
      ) : data.isError || !d ? (
        <div className="py-16 text-center">
          <p className="text-[var(--dim)]">Admin data load nahi ho saka.</p>
          <button type="button" className={`${btnPrimary} mt-4`} onClick={() => void data.refetch()}>
            Dobara Try Karein
          </button>
        </div>
      ) : (
        <div className="mt-6 pb-8">
          {tab === "popup" && (
            <PopupForm key={JSON.stringify(d.popup)} token={token} initial={d.popup} refresh={refresh} showToast={showToast} />
          )}

          {tab === "listings" && (
            <div className="grid items-start gap-6 lg:grid-cols-[380px_1fr]">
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
                {d.listings.map((l) => (
                  <article key={l.id} className={`${cardCls} reveal revealed flex flex-wrap items-center gap-3 p-4`}>
                    <div className="min-w-0 flex-1">
                      <p className="font-display truncate font-bold">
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
                      <button type="button" className="rounded-xl bg-red-500 px-4 py-2.5 text-sm font-bold text-white" onClick={() => deleteListing.mutate(l.id)}>
                        Confirm Delete?
                      </button>
                    ) : (
                      <button type="button" className="rounded-xl border border-red-400/40 px-4 py-2.5 text-sm font-bold text-red-300 transition hover:bg-red-400/10" onClick={() => setConfirmKey(`listing-${l.id}`)} aria-label={`Delete listing: ${l.title}`}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </article>
                ))}
                {d.listings.length === 0 && <p className="py-10 text-center text-[var(--dim)]">Koi listing nahi. Form se pehli listing add karein.</p>}
              </div>
            </div>
          )}

          {tab === "orders" && (
            <div className="space-y-3">
              {d.orders.length === 0 && <p className="py-10 text-center text-[var(--dim)]">Abhi koi order nahi aaya.</p>}
              {d.orders.map((o) => (
                <article key={o.id} className={`${cardCls} reveal revealed p-5`}>
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="font-display font-extrabold">Order #{o.id}</p>
                    <StatusBadge status={o.status} />
                    <span className="text-xs text-[var(--dim)]">{fmtDate(o.createdAt)}</span>
                    <span className="font-display ml-auto text-lg font-extrabold text-[var(--gold)]">{rs(o.totalPkr)}</span>
                  </div>
                  <p className="mt-2 text-sm">
                    {o.customerName} •{" "}
                    <a className="font-bold text-emerald-300" href={`mailto:${o.customerEmail}?subject=${encodeURIComponent(`Order #${o.id} — AH WhatsApp Channel Dealing`)}`}>
                      {o.customerEmail}
                    </a>
                  </p>
                  <ul className="mt-2 space-y-1 text-sm text-[var(--dim)]">
                    {o.items.map((i) => (
                      <li key={i.listingId} className="flex justify-between gap-3">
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
                      className={`${inputCls} w-44`}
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
          )}

          {tab === "sell" && (
            <div className="space-y-3">
              {d.sellRequests.length === 0 && <p className="py-10 text-center text-[var(--dim)]">Abhi koi sell request nahi aayi.</p>}
              {d.sellRequests.map((s) => (
                <article key={s.id} className={`${cardCls} reveal revealed p-5`}>
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="font-display font-extrabold">{s.channelName}</p>
                    <StatusBadge status={s.status} />
                    <span className="text-xs text-[var(--dim)]">{fmtDate(s.createdAt)}</span>
                    {s.askingPricePkr > 0 && <span className="font-display ml-auto font-extrabold text-[var(--gold)]">{rs(s.askingPricePkr)}</span>}
                  </div>
                  <p className="mt-2 text-sm">
                    {s.name} •{" "}
                    <a className="font-bold text-emerald-300" href={`mailto:${s.email}?subject=${encodeURIComponent(`Aap ke channel "${s.channelName}" ke baare mein`)}`}>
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
                      className={`${inputCls} w-44`}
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
          )}

          {tab === "blog" && (
            <div className="grid items-start gap-6 lg:grid-cols-[380px_1fr]">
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
                  <article key={b.id} className={`${cardCls} reveal revealed flex flex-wrap items-center gap-3 p-4`}>
                    <div className="min-w-0 flex-1">
                      <p className="font-display truncate font-bold">
                        {b.title}
                        {b.isSample && <span className="ml-2 rounded-full border border-amber-400/50 px-2 py-0.5 text-[10px] font-extrabold text-amber-300">SAMPLE</span>}
                      </p>
                      <p className="text-xs text-[var(--dim)]">{b.tag} • {fmtDate(b.createdAt)}</p>
                    </div>
                    <button type="button" className={btnGhost} onClick={() => setEditBlog(b)} aria-label={`Edit blog post: ${b.title}`}>
                      <Pencil className="h-4 w-4" /> Edit
                    </button>
                    {confirmKey === `blog-${b.id}` ? (
                      <button type="button" className="rounded-xl bg-red-500 px-4 py-2.5 text-sm font-bold text-white" onClick={() => deleteBlog.mutate(b.id)}>
                        Confirm Delete?
                      </button>
                    ) : (
                      <button type="button" className="rounded-xl border border-red-400/40 px-4 py-2.5 text-sm font-bold text-red-300 transition hover:bg-red-400/10" onClick={() => setConfirmKey(`blog-${b.id}`)} aria-label={`Delete blog post: ${b.title}`}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </article>
                ))}
              </div>
            </div>
          )}

          {tab === "gallery" && (
            <div className="grid items-start gap-6 lg:grid-cols-[380px_1fr]">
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
                {d.gallery.length === 0 && (
                  <p className="py-10 text-center text-[var(--dim)]">
                    Gallery khaali hai — website par placeholder cards dikh rahe hain. Form se asal deal screenshot add karein.
                  </p>
                )}
                {d.gallery.map((g) => (
                  <article key={g.id} className={`${cardCls} reveal revealed flex flex-wrap items-center gap-3 p-4`}>
                    {g.imageUrl && <img src={g.imageUrl} alt={g.title} className="h-14 w-20 rounded-xl object-cover" />}
                    <div className="min-w-0 flex-1">
                      <p className="font-display truncate font-bold">{g.title}</p>
                      <p className="truncate text-xs text-[var(--dim)]">{g.caption || fmtDate(g.createdAt)}</p>
                    </div>
                    <button type="button" className={btnGhost} onClick={() => setEditGallery(g)} aria-label={`Edit gallery item: ${g.title}`}>
                      <Pencil className="h-4 w-4" /> Edit
                    </button>
                    {confirmKey === `gallery-${g.id}` ? (
                      <button type="button" className="rounded-xl bg-red-500 px-4 py-2.5 text-sm font-bold text-white" onClick={() => deleteGallery.mutate(g.id)}>
                        Confirm Delete?
                      </button>
                    ) : (
                      <button type="button" className="rounded-xl border border-red-400/40 px-4 py-2.5 text-sm font-bold text-red-300 transition hover:bg-red-400/10" onClick={() => setConfirmKey(`gallery-${g.id}`)} aria-label={`Delete gallery item: ${g.title}`}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </article>
                ))}
              </div>
            </div>
          )}

          {tab === "users" && (
            <div className="space-y-3">
              {d.users.map((u) => (
                <article key={u.id} className={`${cardCls} reveal revealed flex flex-wrap items-center gap-3 p-4`}>
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-400/10 font-display font-extrabold text-emerald-300">
                    {u.name.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-display truncate font-bold">
                      {u.name}
                      {u.isAdmin && <span className="ml-2 rounded-full bg-[var(--gold)] px-2 py-0.5 text-[10px] font-extrabold text-black">ADMIN</span>}
                    </p>
                    <p className="truncate text-xs text-[var(--dim)]">{u.email} • {fmtDate(u.createdAt)} se member</p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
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
      showToast(enabled ? "Popup ad save ho gaya — sign in par dikhega" : "Popup ad band kar diya gaya");
      refresh();
    },
    onError: (e) => setError(e.message),
  });

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <form
        className={`${cardCls} reveal revealed p-6`}
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          setError("");
          save.mutate();
        }}
      >
        <h2 className="font-display text-xl font-extrabold">Popup Ad Settings</h2>
        <p className="mt-1 text-sm text-[var(--dim)]">
          Ye ad user ko sign in ke foran baad, dashboard se pehle, ek dafa dikhta hai.
        </p>
        <label className="mt-5 flex cursor-pointer items-center justify-between rounded-2xl border border-[var(--border)] bg-black/30 px-4 py-3.5">
          <span className="font-display text-sm font-bold">Popup Ad {enabled ? "ON hai" : "OFF hai"}</span>
          <input
            type="checkbox"
            className="h-6 w-6 accent-emerald-400"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            aria-label="Popup ad on ya off karein"
          />
        </label>
        <div className="mt-4 space-y-4">
          <div>
            <label className={labelCls} htmlFor="popup-title">Ad ka title</label>
            <input id="popup-title" {...FIELDS.savePopup.title} className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Masalan: Special Promotion Offer!" />
          </div>
          <div>
            <label className={labelCls} htmlFor="popup-body">Ad ka text</label>
            <textarea id="popup-body" {...FIELDS.savePopup.bodyText} className={inputCls} rows={3} value={bodyText} onChange={(e) => setBodyText(e.target.value)} placeholder="Offer ki tafseel likhein…" />
          </div>
          <div>
            <label className={labelCls} htmlFor="popup-image">Image URL (optional)</label>
            <input id="popup-image" {...FIELDS.savePopup.imageUrl} className={inputCls} value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="https://… (khaali chhodein to AH logo lagega)" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls} htmlFor="popup-btn">Button text</label>
              <input id="popup-btn" {...FIELDS.savePopup.buttonText} className={inputCls} value={buttonText} onChange={(e) => setButtonText(e.target.value)} placeholder="Masalan: Offer Dekhein" />
            </div>
            <div>
              <label className={labelCls} htmlFor="popup-link">Button link</label>
              <input id="popup-link" {...FIELDS.savePopup.buttonLink} className={inputCls} value={buttonLink} onChange={(e) => setButtonLink(e.target.value)} placeholder="#marketplace ya https://…" />
            </div>
          </div>
        </div>
        {error && <p className="mt-4 rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-2.5 text-sm text-red-200" role="alert">{error}</p>}
        <button type="submit" className={`${btnPrimary} mt-6 w-full py-3`} disabled={save.isPending}>
          {save.isPending ? "Save ho raha hai…" : "Popup Ad Save Karein"}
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
            <h3 className="font-display text-2xl font-extrabold">{title || "Ad ka title yahan aayega"}</h3>
            <p className="mt-2 text-sm text-[var(--dim)]">{bodyText || "Ad ka text yahan dikhega."}</p>
            <div className="mt-6 flex flex-col gap-2.5">
              {buttonText && <span className={`${btnPrimary} w-full py-3`}>{buttonText}</span>}
              <span className={`${btnGhost} w-full py-3`}>Dashboard Par Jayein</span>
            </div>
            {!enabled && (
              <p className="mt-4 rounded-xl border border-amber-400/40 bg-amber-400/10 px-4 py-2.5 text-center text-sm text-amber-200">
                Popup abhi OFF hai — sign in par nahi dikhega.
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
  const [active, setActive] = useState(initial?.active ?? true);
  const [error, setError] = useState("");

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
        active,
      }),
    onSuccess: () => {
      showToast(initial ? "Listing update ho gayi" : "Nayi listing add ho gayi");
      onDone();
    },
    onError: (e) => setError(e.message),
  });

  return (
    <form
      className={`${cardCls} reveal revealed p-6`}
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        setError("");
        if (title.trim().length < 2) return setError("Title likhein.");
        save.mutate();
      }}
    >
      <h2 className="font-display text-xl font-extrabold">{initial ? "Listing Edit Karein" : "Nayi Listing Add Karein"}</h2>
      <div className="mt-4 space-y-4">
        <div>
          <label className={labelCls} htmlFor="listing-title">Title *</label>
          <input id="listing-title" {...FIELDS.saveListing.title} className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Masalan: Tech Updates Channel 10K" />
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
          <textarea id="listing-desc" {...FIELDS.saveListing.description} className={inputCls} rows={4} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={"Tafseel likhein. Promotion package ke liye har feature alag line mein '•' se shuru karein."} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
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
          <label className="flex cursor-pointer items-end gap-2.5 pb-2.5 text-sm font-semibold">
            <input type="checkbox" className="h-5 w-5 accent-emerald-400" checked={active} onChange={(e) => setActive(e.target.checked)} aria-label="Listing website par dikhayein" />
            Website par dikhayein
          </label>
        </div>
      </div>
      {error && <p className="mt-4 rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-2.5 text-sm text-red-200" role="alert">{error}</p>}
      <div className="mt-6 flex gap-2">
        <button type="submit" className={`${btnPrimary} flex-1 py-3`} disabled={save.isPending}>
          {save.isPending ? "Save ho raha hai…" : initial ? "Update Karein" : "Listing Add Karein"}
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
      }),
    onSuccess: () => {
      showToast(initial ? "Blog post update ho gayi" : "Blog post publish ho gayi");
      onDone();
    },
    onError: (e) => setError(e.message),
  });

  return (
    <form
      className={`${cardCls} reveal revealed p-6`}
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        setError("");
        if (title.trim().length < 3) return setError("Title likhein.");
        save.mutate();
      }}
    >
      <h2 className="font-display text-xl font-extrabold">{initial ? "Blog Post Edit Karein" : "Nayi Blog Post"}</h2>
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
        <div>
          <label className={labelCls} htmlFor="blog-body">Poora article</label>
          <textarea id="blog-body" {...FIELDS.saveBlogPost.body} className={inputCls} rows={8} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Article yahan likhein — paragraphs ke darmiyan khaali line chhodein." />
        </div>
      </div>
      {error && <p className="mt-4 rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-2.5 text-sm text-red-200" role="alert">{error}</p>}
      <div className="mt-6 flex gap-2">
        <button type="submit" className={`${btnPrimary} flex-1 py-3`} disabled={save.isPending}>
          {save.isPending ? "Save ho raha hai…" : initial ? "Update Karein" : "Publish Karein"}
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
      showToast(initial ? "Gallery item update ho gaya" : "Deal screenshot add ho gaya");
      onDone();
    },
    onError: (e) => setError(e.message),
  });

  return (
    <form
      className={`${cardCls} reveal revealed p-6`}
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        setError("");
        if (title.trim().length < 2) return setError("Title likhein.");
        save.mutate();
      }}
    >
      <h2 className="font-display text-xl font-extrabold">{initial ? "Gallery Item Edit Karein" : "Deal Screenshot Add Karein"}</h2>
      <p className="mt-1 text-sm text-[var(--dim)]">
        Screenshot ki image URL lagayein. Kisi ki private maloomat (number, OTP) screenshot mein na dikhayein.
      </p>
      <div className="mt-4 space-y-4">
        <div>
          <label className={labelCls} htmlFor="gallery-title">Title *</label>
          <input id="gallery-title" {...FIELDS.saveGalleryItem.title} className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Masalan: 25K Channel Deal Mukammal" />
        </div>
        <div>
          <label className={labelCls} htmlFor="gallery-caption">Caption</label>
          <input id="gallery-caption" {...FIELDS.saveGalleryItem.caption} className={inputCls} value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Deal ki mukhtasar tafseel" />
        </div>
        <div>
          <label className={labelCls} htmlFor="gallery-image">Image URL</label>
          <input id="gallery-image" {...FIELDS.saveGalleryItem.imageUrl} className={inputCls} value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="https://…" />
        </div>
        {imageUrl.trim() && (
          <img src={imageUrl.trim()} alt="Gallery preview" className="aspect-[4/3] w-full rounded-2xl border border-[var(--border)] object-cover" />
        )}
      </div>
      {error && <p className="mt-4 rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-2.5 text-sm text-red-200" role="alert">{error}</p>}
      <div className="mt-6 flex gap-2">
        <button type="submit" className={`${btnPrimary} flex-1 py-3`} disabled={save.isPending}>
          {save.isPending ? "Save ho raha hai…" : initial ? "Update Karein" : "Add Karein"}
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
      "AH WhatsApp Channel Dealing (\"hum\", \"hamari website\") aap ki privacy ki hifazat ko ahem samajhta hai. Ye policy batati hai ke hum konsi maloomat jama karte hain, kyun karte hain, aur aap ke paas kya ikhtiyarat hain. Website istemal karke aap is policy se ittefaq karte hain.",
    sections: [
      {
        h: "1. Konsi maloomat hum jama karte hain",
        p: [
          "Account banate waqt: aap ka naam, email address aur password. Password kabhi asal shakal (plain text) mein save nahi hota — wo mehfooz hashed shakal mein store hota hai, taake hamari team bhi use parh na sake.",
          "Order ya sell request ke waqt: aap ka naam, email, order ki tafseel, aur channel bechne ki surat mein channel ka naam, link, followers aur mangi gayi price.",
          "Khud-kar (automatic) maloomat: website behtar chalane ke liye bunyadi technical maloomat, masalan browser ki qisam aur pages jo aap ne dekhe. Hum aap ki location track nahi karte aur na hi aap ke phone ki koi private maloomat lete hain.",
          "Hum kabhi bhi aap ka WhatsApp ya Telegram OTP, verification code, PIN ya password nahi mangte. Jo bhi ye mange, wo hum nahi hain — wo scam hai.",
        ],
      },
      {
        h: "2. Maloomat ka istemal",
        p: [
          "Aap ki maloomat sirf in kaamon ke liye istemal hoti hai: account chalana, orders aur sell requests process karna, email par deal confirm karna, aap ke sawalon ka jawab dena, aur website ko mehfooz aur behtar banana.",
          "Hum aap ki maloomat kisi teesri party ko bechte nahi hain. Sirf qanooni taqazay ki surat mein, ya deal mukammal karne ke liye jitna zaroori ho (masalan buyer aur seller ko email par muta'arif karana), maloomat share ho sakti hai.",
        ],
      },
      {
        h: "3. Cookies aur advertisements",
        p: [
          "Website cookies istemal kar sakti hai — chhoti files jo aap ke browser mein save hoti hain taake sign-in yaad rahe, cart mehfooz rahe aur website ka istemal samajhne mein madad mile.",
          "Mustaqbil mein is website par Google AdSense jaisi advertising services ke zariye advertisements dikhaye ja sakte hain. Google aur us ke partners cookies (masalan DoubleClick cookie) istemal karke aap ki is aur doosri websites ki visits ki bunyad par ads dikha sakte hain. Aap Google Ads Settings (adssettings.google.com) par ja kar personalized advertising band kar sakte hain. Teesri party ke ad vendors ki cookies ko aap apne browser ki settings se bhi control kar sakte hain.",
          "Cookie consent banner par \"Decline\" choose karne se ghair-zaroori cookies istemal nahi hongi; website ke bunyadi features (sign-in, cart) phir bhi kaam karenge.",
        ],
      },
      {
        h: "4. Data ki hifazat aur muddat",
        p: [
          "Hum munasib technical iqdamat se aap ka data mehfooz rakhte hain, lekin internet par koi bhi tareeqa sau feesad mehfooz nahi hota. Apna password kisi ke saath share na karein.",
          "Account aur order ki maloomat utni dair rakhi jati hai jitni dair service chalane aur qanooni record ke liye zaroori ho. Aap email karke apna account aur data delete karwane ki darkhwast kar sakte hain.",
        ],
      },
      {
        h: "5. Bachon ki privacy",
        p: [
          "Ye website 18 saal se kam umar afrad ke liye nahi hai. Hum jaan boojh kar bachon ki maloomat jama nahi karte. Agar aap ko lage ke kisi bache ne account banaya hai, to humein email karein, hum account band kar dein ge.",
        ],
      },
      {
        h: "6. Aap ke huqooq aur rabta",
        p: [
          `Aap apni maloomat dekhne, durust karne ya delete karwane ke liye kabhi bhi ${CONTACT_EMAIL} par email kar sakte hain. Hum munasib waqt mein jawab dein ge.`,
          "Ye policy waqt ke saath update ho sakti hai. Tabdeeli ki surat mein naya version isi page par lagaya jayega aur \"Last updated\" ki tareekh badal di jayegi.",
        ],
      },
    ],
  },
  terms: {
    title: "Terms & Conditions",
    intro:
      "AH WhatsApp Channel Dealing istemal karne se pehle ye sharait parh lein. Website par account banana, order karna ya sell request bhejna in sharait se ittefaq samjha jayega.",
    sections: [
      {
        h: "1. Service ki noiyat",
        p: [
          "Hum WhatsApp channels ki khareed-o-farokht mein sahulat, channel promotion packages, WhatsApp se mutalliq services aur legitimate Telegram bots banane ki service faraham karte hain. Har deal email par likh kar confirm ki jati hai.",
          "Hum WhatsApp, Meta ya Telegram ki official service nahi hain aur na hi un se affiliated hain (tafseel Disclaimer mein hai).",
        ],
      },
      {
        h: "2. Account ki zimmedari",
        p: [
          "Account banate waqt sahi maloomat dein. Apne password ki hifazat aap ki zimmedari hai; aap ke account se honay wali activity aap hi ki samjhi jayegi. Agar account mein koi ghair-mamooli activity nazar aaye to foran email karein.",
          "Ek shakhs ek se zyada account bana kar ghalat faida uthane ki koshish kare to hum account band kar sakte hain.",
        ],
      },
      {
        h: "3. Orders, prices aur payment",
        p: [
          "Website par dikhayi gayi prices Pakistani Rupees (Rs) mein hain. Jin listings par \"Sample\" likha hai, wo misaal ke tor par hain — asal deal se pehle price email par confirm ki jati hai, aur wahi confirm shuda price final hoti hai.",
          "Order place karna deal ki darkhwast hai; deal tab mukammal samjhi jati hai jab dono taraf se email par tasdeeq ho jaye. Payment ka tareeqa aur channel admin access ki muntaqili ka amal email par wazeh kiya jata hai.",
          "Agar koi listing ghalti se ghalat price par lag jaye to hum order confirm karne se pehle durust price bata dein ge; aap ko order cancel karne ka poora haq hoga.",
        ],
      },
      {
        h: "4. Channel bechne walon ke liye",
        p: [
          "Channel bechne wala tasdeeq karta hai ke channel usi ka hai, followers asal hain, aur channel kisi qanoon ya WhatsApp ki policies ki khilaf-warzi mein istemal nahi hua. Ghalat maloomat dene par deal cancel aur account band ho sakta hai.",
          "Deal ke baad seller channel par dobara dawa nahi karega aur buyer ke istemal mein mudakhlat nahi karega.",
        ],
      },
      {
        h: "5. Mamnoo istemal",
        p: [
          "Is website ya hamari services ka istemal spam, fraud, scam, kisi ka account churanay, bug/crash tools, ya kisi bhi ghair-qanooni kaam ke liye sakhti se mamnoo hai. Hum aisi koi service faraham nahi karte aur aisi darkhwast foran rad kar di jati hai.",
          "Telegram bots sirf legitimate maqasid (welcome, auto-reply, orders waghera) ke liye banaye jate hain.",
        ],
      },
      {
        h: "6. Refund aur cancellation",
        p: [
          "Agar deal confirm honay se pehle cancel ho jaye to koi charges nahi. Agar hamari taraf se service faraham na ho sake to li gayi raqam wapis ki jayegi. Channel ki muntaqili mukammal honay ke baad, channel ki baad ki performance (followers ka barhna ya kam hona) ki zimmedari buyer ki hoti hai, kyunke ye content aur istemal par munhasir hai.",
        ],
      },
      {
        h: "7. Zimmedari ki hadd",
        p: [
          "Hum imandari se deal karane ki poori koshish karte hain, lekin WhatsApp/Telegram ki apni policies, account bans ya platform ki tabdeeliyon par hamara control nahi. Qanoon ki ijazat ki hadd tak, ghair-mutawaqqa nuqsan ki zimmedari hum par nahi hogi.",
        ],
      },
      {
        h: "8. Sharait mein tabdeeli",
        p: [
          "Hum ye sharait waqt ke saath update kar sakte hain. Nayi sharait isi page par lagte hi laagu hongi. Sawal ho to " +
            CONTACT_EMAIL +
            " par email karein.",
        ],
      },
    ],
  },
  disclaimer: {
    title: "Disclaimer",
    intro:
      "AH WhatsApp Channel Dealing par maujood maloomat aam rehnumai ke liye hai. Website istemal karne se pehle ye wazahat parh lein.",
    sections: [
      {
        h: "1. Kisi platform se affiliation nahi",
        p: [
          "AH WhatsApp Channel Dealing ek independent service hai. Hum WhatsApp, Meta Platforms, Inc. ya Telegram se affiliated, endorsed ya sponsored nahi hain. \"WhatsApp\" aur \"Telegram\" ke naam sirf service ki wazahat ke liye istemal hotay hain; tamam trademarks, logos aur brand names un ke asal malikan ki milkiyat hain.",
        ],
      },
      {
        h: "2. Maloomat ki durustagi",
        p: [
          "Hum listings, prices aur blog maloomat durust rakhne ki koshish karte hain, lekin followers ki tadaad, channel ki activity aur prices waqt ke saath badal sakti hain. Final deal hamesha email par confirm shuda tafseel ke mutabiq hoti hai. \"Sample\" likhi listings misaali hain.",
          "Blog articles aam maloomat ke liye hain, professional mashwara nahi. Koi bhi faisla apni tehqeeq ke baad karein.",
        ],
      },
      {
        h: "3. Natayej ki zamanat nahi",
        p: [
          "Promotion se followers barhne ki raftaar channel ke content, niche aur audience par munhasir hai; hum kisi makhsoos tadaad ki zamanat nahi dete. Isi tarah channel khareedne ke baad ki kamai ya growth ki zamanat nahi di jati.",
        ],
      },
      {
        h: "4. Bahari links aur advertisements",
        p: [
          "Website par bahari websites ke links ya teesri party ke advertisements ho sakte hain. Un websites ke content aur policies par hamara control nahi; un ka istemal aap ki apni zimmedari hai. Advertisements wazeh tor par \"Advertisement\" likh kar dikhaye jate hain.",
        ],
      },
      {
        h: "5. Account safety ki yaad-dehani",
        p: [
          "Hum kabhi OTP, verification code ya PIN nahi mangte. Agar koi hamare naam par ye mange to wo fraud hai — use block karein aur humein email par ittila dein.",
        ],
      },
    ],
  },
  dmca: {
    title: "Copyright / DMCA Notice",
    intro:
      "AH WhatsApp Channel Dealing doosron ke intellectual property huqooq ka ehteram karta hai aur apne users se bhi yahi tawaqqa rakhta hai.",
    sections: [
      {
        h: "1. Hamara content",
        p: [
          "Is website ka tamam asal content — text, blog articles, design, graphics aur AH logo artwork — AH WhatsApp Channel Dealing ki milkiyat hai, jab tak kisi jagah kuch aur na likha ho. Bina ijazat is content ki copy, dobara asha'at (republish) ya tijarati istemal mamnoo hai.",
          "Website par istemal honay wali tamam graphics original hain; hum kisi ki copyrighted tasaveer, logos ya copied text istemal nahi karte.",
        ],
      },
      {
        h: "2. User ka bheja gaya content",
        p: [
          "Jo maloomat aap sell request, order note ya email ke zariye bhejte hain, us ke asal haqooq aap ke paas rehte hain. Aap humein sirf deal process karne ke liye use istemal karne ki ijazat dete hain. Aap tasdeeq karte hain ke bheja gaya content aap ka apna hai ya aap ko use bhejne ka haq hai.",
        ],
      },
      {
        h: "3. Copyright shikayat (DMCA) kaise bhejein",
        p: [
          `Agar aap ko lage ke is website par maujood koi content aap ke copyright ki khilaf-warzi hai, to ${CONTACT_EMAIL} par email karein aur ye maloomat shamil karein: (1) aap ka naam aur rabta email, (2) asal kaam (original work) ki wazahat, (3) website par us content ka exact link ya jagah, (4) ye bayan ke aap ko yaqeen hai ke istemal ghair-majaz hai, aur (5) ye tasdeeq ke di gayi maloomat durust hai.`,
          "Mukammal shikayat milne par hum jald az jald jaiza lein ge aur zaroorat parne par mutalliq content hata dein ge ya us tak rasai band kar dein ge. Baar baar khilaf-warzi karne walon ke accounts band kar diye jate hain.",
        ],
      },
      {
        h: "4. Ghalat shikayat",
        p: [
          "Jhooti ya bad-niyati par mabni copyright shikayat bhejna qanooni nataij ka sabab ban sakta hai. Shikayat bhejne se pehle tasdeeq kar lein ke content waqai aap ka hai.",
        ],
      },
    ],
  },
  about: {
    title: "About Us",
    intro:
      "AH WhatsApp Channel Dealing Pakistan ke WhatsApp channel creators, business owners aur buyers ke liye ek professional marketplace hai — jahan channels ki khareed-o-farokht, promotion aur mutalliq services ek hi jagah, saaf aur mehfooz tareeqay se hoti hain.",
    sections: [
      {
        h: "Hum kya karte hain",
        p: [
          "Bohat se log mehnat se WhatsApp channel banate hain, followers jama karte hain, lekin jab bechne ya grow karne ki baari aati hai to sahi buyer ya sahi promotion nahi milti. Doosri taraf, business owners ko ready audience chahiye hoti hai lekin scam ka dar rehta hai. AH WhatsApp Channel Dealing isi khala ko pur karta hai.",
          "Hamari services mein shamil hain: ready WhatsApp channels ki khareed-o-farokht, bade channels par promotion packages, channel setup aur growth services, aur business ke liye legitimate Telegram bots. Har deal email par likh kar confirm hoti hai taake dono taraf ke paas saboot rahe.",
        ],
      },
      {
        h: "Hamara tareeqa-e-kaar",
        p: [
          "Pehle details, phir deal. Buyer channel ki maloomat dekhta hai, order karta hai, aur deal email par confirm hoti hai. Seller apne channel ki details bhejta hai, hum jaiza le kar listing lagate hain. Payment aur admin access ki muntaqili ka amal pehle se wazeh kar diya jata hai — koi chhupi hui baat nahi.",
          "Account safety hamari pehchan hai: hum kabhi OTP ya verification code nahi mangte, aur apne blog ke zariye logon ko scam se bachne ki maloomat bhi dete hain.",
        ],
      },
      {
        h: "Hamari pehchan — AH Logo",
        p: [
          "Hamara AH logo hamari soch ki alamat hai: tez, focused aur professional dealing — lekin hamesha imandari ke saath. Dark premium design ke peeche maqsad sirf khoobsurti nahi; hum chahte hain ke har visitor ko pehle lamhe se ek sanjeeda, bharosay ke qabil marketplace ka ehsaas ho.",
        ],
      },
      {
        h: "Rabta",
        p: [
          `Kisi bhi sawal, order ya sell request ke liye humein email karein: ${CONTACT_EMAIL}. Hum har email ka jawab dene ki koshish karte hain.`,
        ],
      },
    ],
  },
  contact: {
    title: "Contact Us",
    intro:
      "Sawal hai, order confirm karna hai, ya apna channel bechna hai? Hum se rabta karna asaan hai — sirf ek email.",
    sections: [
      {
        h: "Email par rabta karein",
        p: [
          `Hamara official email hai: ${CONTACT_EMAIL}. Order, sell request, promotion, Telegram bot ya kisi bhi sawal ke liye isi email par likhein. Behtar jawab ke liye subject mein apna maqsad wazeh likhein, masalan \"Order #12 confirm karein\" ya \"Channel bechna hai — 10K followers\".`,
          "Hum aam tor par 24 ghanton ke andar jawab dene ki koshish karte hain. Agar jawab na mile to spam/junk folder bhi check kar lein.",
        ],
      },
      {
        h: "Website ke zariye",
        p: [
          "Aap website par account bana kar order place kar sakte hain aur Sell Your Channel form bhar sakte hain. Dono surat mein deal ki tasdeeq email par hi hoti hai, taake har baat likhi hui mehfooz rahe.",
        ],
      },
      {
        h: "Ahem yaad-dehani",
        p: [
          "Hum sirf isi email se rabta karte hain. Hum kabhi OTP, verification code, PIN ya password nahi mangte, aur na hi kisi aur number ya account se payment mangte hain. Agar koi hamare naam par aisi baat kare to wo fraud hai — use block karein aur humein email par bata dein.",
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
        ← Website Par Wapis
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
          <Mail className="h-5 w-5" /> {CONTACT_EMAIL} Par Email Karein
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
        <p className="font-display mt-2 font-extrabold">Mubarak! Aap admin ban gaye hain.</p>
        <p className="mt-1 text-sm text-[var(--dim)]">Admin Panel ab yahin khul jayega.</p>
      </div>
    );
  }
  return (
    <form
      className={`${cardCls} reveal revealed mt-8 p-6`}
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        setError("");
        if (!code.trim()) return setError("Setup code likhein.");
        claim.mutate();
      }}
    >
      <h2 className="font-display flex items-center gap-2 font-extrabold">
        <ShieldCheck className="h-5 w-5 text-emerald-300" /> Owner Admin Setup
      </h2>
      <p className="mt-1 text-sm text-[var(--dim)]">
        Agar aap is website ke owner hain to apna private admin setup code yahan lagayein. Ye code sirf ek
        dafa kaam karta hai — admin banne ke baad band ho jata hai.
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <label className="sr-only" htmlFor="admin-setup-code">Admin setup code</label>
        <input
          id="admin-setup-code"
          {...FIELDS.claimAdmin.code}
          className={inputCls}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="AH-XXXXXX-XXXXXX"
          autoComplete="off"
        />
        <button type="submit" className={`${btnPrimary} shrink-0`} disabled={claim.isPending}>
          {claim.isPending ? "Check ho raha hai…" : "Admin Banayein"}
        </button>
      </div>
      {error && (
        <p className="mt-3 rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-2.5 text-sm text-red-200" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
