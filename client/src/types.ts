// Action request/response types — same shapes the server validates and
// returns (see server/src/actions.ts). Kept local so the client bundle
// never pulls in server runtime code.

export type Category = "channels" | "promotion" | "whatsapp-services" | "telegram-bot";

export interface UserOut { id: number; name: string; email: string; isAdmin: boolean }
export interface PopupOut {
  enabled: boolean; title: string; bodyText: string;
  imageUrl: string; buttonText: string; buttonLink: string;
}
export interface ListingOut {
  id: number; title: string; category: Category; description: string;
  pricePkr: number; followers: string; badge: string;
  channelLink: string; imageUrl: string;
  isSample: boolean; active: boolean; createdAt: string;
}
export interface OrderItemOut { listingId: number; title: string; pricePkr: number; qty: number }
export interface OrderOut {
  id: number; customerName: string; customerEmail: string;
  items: OrderItemOut[]; totalPkr: number; note: string;
  status: "pending" | "confirmed" | "completed" | "cancelled"; createdAt: string;
}
export interface SellOut {
  id: number; name: string; email: string; channelName: string;
  channelLink: string; followers: string; askingPricePkr: number;
  message: string; status: "new" | "reviewing" | "accepted" | "rejected"; createdAt: string;
}
export interface BlogOut {
  id: number; title: string; excerpt: string; body: string;
  tag: string; imageUrl: string; isSample: boolean; createdAt: string;
}
export interface GalleryOut {
  id: number; title: string; caption: string; imageUrl: string; createdAt: string;
}
export interface AuthOut { token: string; user: UserOut; popup: PopupOut }

export interface Actions {
  getSite: {
    request: Record<string, never>;
    response: { listings: ListingOut[]; blog: BlogOut[]; gallery: GalleryOut[]; contactEmail: string };
  };
  signUp: { request: { name: string; email: string; password: string }; response: AuthOut };
  signIn: { request: { email: string; password: string }; response: AuthOut };
  signOut: { request: { token: string }; response: { ok: boolean } };
  me: {
    request: { token: string };
    response: { user: UserOut | null; orders: OrderOut[]; sellRequests: SellOut[] };
  };
  placeOrder: {
    request: {
      token?: string; name: string; email: string; note?: string;
      items: Array<{ listingId: number; qty: number }>;
    };
    response: { order: OrderOut; contactEmail: string };
  };
  submitSellRequest: {
    request: {
      token?: string; name: string; email: string; channelName: string;
      channelLink?: string; followers?: string; askingPricePkr?: number; message?: string;
    };
    response: { request: SellOut; contactEmail: string };
  };
  claimAdmin: { request: { token: string; code: string }; response: { user: UserOut } };
  resetOwnerPassword: {
    request: { email?: string; code: string; newPassword: string; confirmPassword: string };
    response: { ok: boolean };
  };
  adminData: {
    request: { token: string };
    response: {
      listings: ListingOut[]; orders: OrderOut[]; sellRequests: SellOut[];
      blog: BlogOut[]; gallery: GalleryOut[]; popup: PopupOut;
      users: Array<{ id: number; name: string; email: string; isAdmin: boolean; createdAt: string }>;
    };
  };
  savePopup: {
    request: {
      token: string; enabled: boolean; title: string; bodyText: string;
      imageUrl: string; buttonText: string; buttonLink: string;
    };
    response: { popup: PopupOut };
  };
  fetchChannelImage: {
    request: { token: string; channelLink: string };
    response: { imageUrl: string };
  };
  saveListing: {
    request: {
      token: string; id?: number; title: string; category: Category;
      description?: string; pricePkr: number; followers?: string;
      badge?: string; channelLink?: string; imageUrl?: string; active?: boolean;
    };
    response: { listing: ListingOut };
  };
  deleteListing: { request: { token: string; id: number }; response: { ok: boolean } };
  saveBlogPost: {
    request: { token: string; id?: number; title: string; excerpt?: string; body?: string; tag?: string; imageUrl?: string };
    response: { post: BlogOut };
  };
  deleteBlogPost: { request: { token: string; id: number }; response: { ok: boolean } };
  saveGalleryItem: {
    request: { token: string; id?: number; title: string; caption?: string; imageUrl?: string };
    response: { item: GalleryOut };
  };
  deleteGalleryItem: { request: { token: string; id: number }; response: { ok: boolean } };
  updateOrderStatus: {
    request: { token: string; id: number; status: OrderOut["status"] };
    response: { order: OrderOut };
  };
  updateSellStatus: {
    request: { token: string; id: number; status: SellOut["status"] };
    response: { request: SellOut };
  };
}
