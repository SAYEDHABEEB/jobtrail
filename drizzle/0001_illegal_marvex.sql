CREATE TABLE `job_feeds` (
	`id` text PRIMARY KEY NOT NULL,
	`checked` integer NOT NULL,
	`content` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `service_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`email` text NOT NULL,
	`service` text NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `one_request` ON `service_requests` (`owner`,`service`);--> statement-breakpoint
CREATE TABLE `lesson_updates` (
	`id` text PRIMARY KEY NOT NULL,
	`note` text NOT NULL,
	`updated` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `job_posts` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`email` text NOT NULL,
	`state` text NOT NULL,
	`created` integer NOT NULL,
	`expires` integer NOT NULL,
	`content` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `posts_owner` ON `job_posts` (`owner`,`created`);--> statement-breakpoint
CREATE INDEX `posts_state` ON `job_posts` (`state`,`expires`);--> statement-breakpoint
CREATE TABLE `submissions` (
	`id` text PRIMARY KEY NOT NULL,
	`post` text NOT NULL,
	`applicant` text NOT NULL,
	`created` integer NOT NULL,
	`state` text NOT NULL,
	`payload` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `one_application` ON `submissions` (`post`,`applicant`);--> statement-breakpoint
CREATE INDEX `sent_by_user` ON `submissions` (`applicant`,`created`);