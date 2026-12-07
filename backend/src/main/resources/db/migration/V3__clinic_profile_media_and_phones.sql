-- Add clinic location link, clinic photo URL, and additional phone numbers
ALTER TABLE clinics ADD COLUMN location_url VARCHAR(500) NULL;
ALTER TABLE clinics ADD COLUMN image_url VARCHAR(400) NULL;
ALTER TABLE clinics ADD COLUMN additional_phones VARCHAR(300) NULL;
