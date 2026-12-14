-- V14: Store clinic owner's National ID Card document for clinic verification & approval
ALTER TABLE clinics
    ADD COLUMN owner_id_card_url VARCHAR(500) NULL;
