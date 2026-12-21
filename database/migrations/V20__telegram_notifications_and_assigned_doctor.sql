-- V20: Telegram bot notifications (users) & per-doctor booking assignment (bookings)
ALTER TABLE users ADD COLUMN telegram_chat_id VARCHAR(64) NULL;
ALTER TABLE users ADD COLUMN telegram_username VARCHAR(100) NULL;
ALTER TABLE users ADD COLUMN telegram_link_token VARCHAR(64) NULL;

ALTER TABLE bookings ADD COLUMN assigned_doctor_id VARCHAR(64) NULL;
ALTER TABLE bookings ADD COLUMN assigned_doctor_name VARCHAR(150) NULL;
