CREATE TABLE `demo_actions` (
	`id` text PRIMARY KEY NOT NULL,
	`session_id` text NOT NULL,
	`action_key` text NOT NULL,
	`action_type` text NOT NULL,
	`incident_id` text NOT NULL,
	`created_at` text NOT NULL,
	`sequence` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `session_action_key_unique` ON `demo_actions` (`session_id`,`action_key`);