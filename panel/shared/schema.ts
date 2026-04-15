import { pgTable, text, serial, integer, timestamp, json, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const sessions = pgTable("sessions", {
  id: serial("id").primaryKey(),
  phishlet: text("phishlet").notNull(),
  landingUrl: text("landing_url").notNull(),
  username: text("username"),
  password: text("password"),
  custom: json("custom").$type<Record<string, string>>(),
  bodyTokens: json("body_tokens").$type<Record<string, string>>(),
  httpTokens: json("http_tokens").$type<Record<string, string>>(),
  tokens: json("tokens").$type<Record<string, Record<string, {
    Name: string;
    Value: string;
    Path: string;
    HttpOnly: boolean;
  }>>>(),
  sessionId: text("session_id").notNull(),
  userAgent: text("useragent").notNull(),
  remoteAddr: text("remote_addr").notNull(),
  createTime: integer("create_time").notNull(),
  updateTime: integer("update_time").notNull()
});

export const telegramConfig = pgTable("telegram_config", {
  id: serial("id").primaryKey(),
  botToken: text("bot_token").notNull(),
  chatId: text("chat_id").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const websocketConfig = pgTable("websocket_config", {
  id: serial("id").primaryKey(),
  serverUrl: text("server_url").notNull(),
  enabled: boolean("enabled").default(false).notNull(),
  dataPath: text("data_path").default('/root/.evilginx/data.db').notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertSessionSchema = createInsertSchema(sessions);
export const insertTelegramConfigSchema = createInsertSchema(telegramConfig);
export const insertWebsocketConfigSchema = createInsertSchema(websocketConfig);

export type InsertSession = z.infer<typeof insertSessionSchema>;
export type Session = typeof sessions.$inferSelect;
export type TelegramConfig = typeof telegramConfig.$inferSelect;
export type WebsocketConfig = typeof websocketConfig.$inferSelect;
export type InsertTelegramConfig = z.infer<typeof insertTelegramConfigSchema>;
export type InsertWebsocketConfig = z.infer<typeof insertWebsocketConfigSchema>;