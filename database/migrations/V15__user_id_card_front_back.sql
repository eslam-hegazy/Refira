-- V15: Store National ID Card (front & back) on users for both Doctors and Bloggers
ALTER TABLE users ADD COLUMN id_card_front_url VARCHAR(500) NULL;
ALTER TABLE users ADD COLUMN id_card_back_url VARCHAR(500) NULL;
