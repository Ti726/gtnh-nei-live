import { mysqlTable, varchar, text, timestamp, boolean } from "drizzle-orm/mysql-core";

export const datasetSources = mysqlTable("dataset_sources", {
  id: varchar("id", { length: 128 }).primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  packVersion: varchar("pack_version", { length: 64 }).notNull(),
  dataUrl: text("data_url").notNull(),
  atlasUrl: text("atlas_url").notNull(),
  projectUrl: text("project_url").notNull(),
  sourceLabel: varchar("source_label", { length: 255 }).notNull(),
  sourceKind: varchar("source_kind", { length: 32 }).notNull().default("community"),
  isDefault: boolean("is_default").notNull().default(false),
  etag: varchar("etag", { length: 255 }),
  lastModified: varchar("last_modified", { length: 255 }),
  lastCheckedAt: timestamp("last_checked_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type DatasetSource = typeof datasetSources.$inferSelect;
