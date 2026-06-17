import { pgTable, text, timestamp, boolean } from "drizzle-orm/pg-core";

// Define users table
export const users = pgTable("users", {
  uid: text("uid").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  photoUrl: text("photo_url").notNull().default(""),
  createdAt: timestamp("created_at").defaultNow(),
});

// Define chats table
export const chats = pgTable("chats", {
  chatId: text("chat_id").primaryKey(),
  userId: text("user_id")
    .references(() => users.uid)
    .notNull(),
  title: text("title").notNull(),
  folder: text("folder").default("Uncategorized"),
  model: text("model").notNull().default("gemini-3.1-flash-lite"),
  searchGroundingEnabled: boolean("search_grounding_enabled").notNull().default(false),
  highThinkingEnabled: boolean("high_thinking_enabled").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Define messages table
export const messages = pgTable("messages", {
  messageId: text("message_id").primaryKey(),
  chatId: text("chat_id")
    .references(() => chats.chatId, { onDelete: "cascade" })
    .notNull(),
  sender: text("sender").notNull(), // "user" | "assistant"
  text: text("text").notNull(),
  timestamp: timestamp("timestamp").defaultNow(),
  imageUrl: text("image_url"),
  isImageResult: boolean("is_image_result").notNull().default(false),
  groundingSources: text("grounding_sources"),
});
