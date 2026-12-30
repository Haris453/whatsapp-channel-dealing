// Drizzle schema for AH WhatsApp Channel Dealing.
// Accounts, sessions, marketplace listings, orders, sell requests, blog,
// deal-screenshot gallery and the popup-ad settings row.

import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

const createdAt = () =>
  integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date());

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  salt: text("salt").notNull(),
  isAdmin: integer("is_admin").notNull().default(0),
  createdAt: createdAt(),
});

export const sessions = sqliteTable("sessions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  createdAt: createdAt(),
});

export const listings = sqliteTable("listings", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  category: text("category", {
    enum: ["channels", "promotion", "whatsapp-services", "telegram-bot"],
  }).notNull(),
  description: text("description").notNull().default(""),
  pricePkr: integer("price_pkr").notNull().default(0),
  followers: text("followers").notNull().default(""),
  badge: text("badge").notNull().default(""),
  channelLink: text("channel_link").notNull().default(""),
  imageUrl: text("image_url").notNull().default(""),
  isSample: integer("is_sample").notNull().default(0),
  active: integer("active").notNull().default(1),
  createdAt: createdAt(),
});

export const orders = sqliteTable("orders", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id"),
  customerName: text("customer_name").notNull(),
  customerEmail: text("customer_email").notNull(),
  itemsJson: text("items_json").notNull(),
  totalPkr: integer("total_pkr").notNull(),
  note: text("note").notNull().default(""),
  status: text("status", {
    enum: ["pending", "confirmed", "completed", "cancelled"],
  })
    .notNull()
    .default("pending"),
  createdAt: createdAt(),
});

export const sellRequests = sqliteTable("sell_requests", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id"),
  name: text("name").notNull(),
  email: text("email").notNull(),
  channelName: text("channel_name").notNull(),
  channelLink: text("channel_link").notNull().default(""),
  followers: text("followers").notNull().default(""),
  askingPricePkr: integer("asking_price_pkr").notNull().default(0),
  message: text("message").notNull().default(""),
  status: text("status", { enum: ["new", "reviewing", "accepted", "rejected"] })
    .notNull()
    .default("new"),
  createdAt: createdAt(),
});

export const blogPosts = sqliteTable("blog_posts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  excerpt: text("excerpt").notNull().default(""),
  body: text("body").notNull().default(""),
  tag: text("tag").notNull().default("Guide"),
  imageUrl: text("image_url").notNull().default(""),
  isSample: integer("is_sample").notNull().default(0),
  createdAt: createdAt(),
});

export const gallery = sqliteTable("gallery", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  caption: text("caption").notNull().default(""),
  imageUrl: text("image_url").notNull().default(""),
  createdAt: createdAt(),
});

export const popupSettings = sqliteTable("popup_settings", {
  id: integer("id").primaryKey(),
  enabled: integer("enabled").notNull().default(1),
  title: text("title").notNull().default(""),
  bodyText: text("body_text").notNull().default(""),
  imageUrl: text("image_url").notNull().default(""),
  buttonText: text("button_text").notNull().default(""),
  buttonLink: text("button_link").notNull().default(""),
});
