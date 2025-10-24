ALTER TABLE `patients` ADD `seen` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `patients` ADD `notes` text;--> statement-breakpoint
ALTER TABLE `users` ADD `role` varchar(50) DEFAULT 'ADMIN' NOT NULL;