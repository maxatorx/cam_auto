ALTER TABLE vehicles ADD COLUMN sold_at DATETIME;
ALTER TABLE vehicle_translations ADD COLUMN description_sections JSON, ADD COLUMN equipment JSON, ADD COLUMN seo JSON;
UPDATE vehicles v JOIN sale_offers o ON o.vehicle_id=v.id AND o.status='sold' SET v.sold_at=UTC_TIMESTAMP() WHERE v.sold_at IS NULL;
