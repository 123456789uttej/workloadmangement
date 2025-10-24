CREATE TABLE `doctors` (
	`id` varchar(36) NOT NULL,
	`name` varchar(255) NOT NULL,
	`specialization` varchar(255) NOT NULL,
	`experience` int NOT NULL,
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `doctors_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `patients` (
	`id` varchar(36) NOT NULL,
	`name` varchar(255) NOT NULL,
	`age` int NOT NULL,
	`disease` varchar(255) NOT NULL,
	`condition` varchar(50) NOT NULL,
	`mobile` varchar(20),
	`assigned_doctor_id` varchar(36),
	`room_number` varchar(50),
	`status` varchar(50) NOT NULL DEFAULT 'Active',
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `patients_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `rooms` (
	`id` varchar(36) NOT NULL,
	`number` varchar(50) NOT NULL,
	`type` varchar(50) NOT NULL,
	`status` varchar(50) NOT NULL DEFAULT 'Available',
	`floor` int NOT NULL,
	`patient_id` varchar(36),
	CONSTRAINT `rooms_id` PRIMARY KEY(`id`),
	CONSTRAINT `rooms_number_unique` UNIQUE(`number`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` varchar(36) NOT NULL,
	`username` varchar(255) NOT NULL,
	`password` varchar(255) NOT NULL,
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_username_unique` UNIQUE(`username`)
);
--> statement-breakpoint
ALTER TABLE `patients` ADD CONSTRAINT `patients_assigned_doctor_id_doctors_id_fk` FOREIGN KEY (`assigned_doctor_id`) REFERENCES `doctors`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `rooms` ADD CONSTRAINT `rooms_patient_id_patients_id_fk` FOREIGN KEY (`patient_id`) REFERENCES `patients`(`id`) ON DELETE no action ON UPDATE no action;