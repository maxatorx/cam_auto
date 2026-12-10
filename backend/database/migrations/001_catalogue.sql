CREATE TABLE IF NOT EXISTS vehicle_categories (code VARCHAR(16) PRIMARY KEY) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT IGNORE INTO vehicle_categories VALUES ('cars'),('vans'),('trucks'),('equipment');
CREATE TABLE IF NOT EXISTS vehicles (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, category VARCHAR(16) NOT NULL,
 make VARCHAR(100) NOT NULL, model VARCHAR(100) NOT NULL, trim VARCHAR(120), year SMALLINT UNSIGNED,
 first_registration DATE, vehicle_condition VARCHAR(12), condition_grade VARCHAR(12),
 mileage INT UNSIGNED, hours INT UNSIGNED, power INT UNSIGNED, seats SMALLINT UNSIGNED, doors SMALLINT UNSIGNED,
 engine VARCHAR(100), fuel VARCHAR(20), transmission VARCHAR(20), body VARCHAR(24), drivetrain VARCHAR(16),
 axles VARCHAR(12), euro VARCHAR(16), truck_type VARCHAR(24), equipment_type VARCHAR(24),
 gross_weight INT UNSIGNED, combined_weight INT UNSIGNED, operating_weight INT UNSIGNED, payload INT UNSIGNED,
 lifting_capacity INT UNSIGNED, cargo_volume DECIMAL(10,2), cargo_dimensions VARCHAR(120), dimensions VARCHAR(120),
 archived_at DATETIME, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 KEY vehicle_search(category,make,model), FOREIGN KEY(category) REFERENCES vehicle_categories(code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS vehicle_translations (
 vehicle_id BIGINT UNSIGNED NOT NULL, language VARCHAR(5) NOT NULL, description TEXT, exterior_color VARCHAR(100),
 PRIMARY KEY(vehicle_id,language), FOREIGN KEY(vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS sale_offers (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, vehicle_id BIGINT UNSIGNED NOT NULL, slug VARCHAR(180) NOT NULL UNIQUE,
 reference VARCHAR(80), location VARCHAR(120), price DECIMAL(12,2), price_basis ENUM('includingTax','excludingTax','onRequest') NOT NULL,
 status ENUM('draft','available','reserved','sold','unavailable','archived') NOT NULL DEFAULT 'draft',
 featured BOOLEAN NOT NULL DEFAULT FALSE, published_at DATETIME,
 updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 KEY sale_recent(status,published_at,id), KEY sale_price(status,price,id), FOREIGN KEY(vehicle_id) REFERENCES vehicles(id),
 CHECK ((price_basis='onRequest' AND price IS NULL) OR (price_basis<>'onRequest' AND price IS NOT NULL AND price>=0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS rental_offers (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, vehicle_id BIGINT UNSIGNED NOT NULL, slug VARCHAR(180) NOT NULL UNIQUE,
 reference VARCHAR(80), status ENUM('draft','published','paused','archived') NOT NULL DEFAULT 'draft',
 minimum_days SMALLINT UNSIGNED, deposit DECIMAL(12,2), included_km INT UNSIGNED, extra_km_price DECIMAL(12,2),
 terms JSON, information JSON, published_at DATETIME, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 KEY rental_recent(status,published_at,id), FOREIGN KEY(vehicle_id) REFERENCES vehicles(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS rental_rates (
 offer_id BIGINT UNSIGNED NOT NULL, unit ENUM('day','week','month') NOT NULL,
 amount DECIMAL(12,2) NOT NULL, tax ENUM('includingTax','excludingTax'), from_price BOOLEAN NOT NULL DEFAULT FALSE,
 PRIMARY KEY(offer_id,unit), FOREIGN KEY(offer_id) REFERENCES rental_offers(id) ON DELETE CASCADE, CHECK (amount>=0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS vehicle_media (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, vehicle_id BIGINT UNSIGNED NOT NULL,
 storage_key CHAR(48) NOT NULL UNIQUE, mime VARCHAR(40) NOT NULL, bytes INT UNSIGNED NOT NULL,
 width SMALLINT UNSIGNED NOT NULL, height SMALLINT UNSIGNED NOT NULL,
 position SMALLINT UNSIGNED NOT NULL DEFAULT 0, alt JSON, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 KEY media_order(vehicle_id,position,id), FOREIGN KEY(vehicle_id) REFERENCES vehicles(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
