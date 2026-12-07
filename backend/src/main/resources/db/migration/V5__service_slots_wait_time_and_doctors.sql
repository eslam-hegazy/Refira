-- Add waiting time (minutes), available booking slots (JSON), and performing doctors (JSON) per service
ALTER TABLE services ADD COLUMN waiting_time_minutes INT NULL;
ALTER TABLE services ADD COLUMN available_slots VARCHAR(2000) NULL;
ALTER TABLE services ADD COLUMN performing_doctors VARCHAR(1000) NULL;
