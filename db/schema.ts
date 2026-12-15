import {sqliteTable, text, index, uniqueIndex, integer} from "drizzle-orm/sqlite-core";

// A separate, revisioned tracker for each authenticated visitor.
export const trackers = sqliteTable("trackers", {
  owner: text("owner").primaryKey(),
  revision: integer("revision").notNull(),
  content: text("content").notNull()
});

// Shared feed data never includes an applicant's tracker.
export const feeds=sqliteTable("job_feeds",{
 id:text("id").primaryKey(), checked:integer("checked").notNull(), content:text("content").notNull()
})
export const posts=sqliteTable("job_posts",{
 id:text("id").primaryKey(), owner:text("owner").notNull(), email:text("email").notNull(),
 state:text("state").notNull(), created:integer("created").notNull(), expires:integer("expires").notNull(), content:text("content").notNull()
},t=>[index("posts_owner").on(t.owner,t.created),index("posts_state").on(t.state,t.expires)])
export const submissions=sqliteTable("submissions",{
 id:text("id").primaryKey(), post:text("post").notNull(), applicant:text("applicant").notNull(),
 created:integer("created").notNull(), state:text("state").notNull(), payload:text("payload").notNull()
},t=>[uniqueIndex("one_application").on(t.post,t.applicant),index("sent_by_user").on(t.applicant,t.created)])
export const lessons=sqliteTable("lesson_updates",{
 id:text("id").primaryKey(), note:text("note").notNull(), updated:integer("updated").notNull()
})
export const interest=sqliteTable("service_requests",{
 id:text("id").primaryKey(), owner:text("owner").notNull(), email:text("email").notNull(),
 service:text("service").notNull(), created:integer("created").notNull()
},t=>[uniqueIndex("one_request").on(t.owner,t.service)])

