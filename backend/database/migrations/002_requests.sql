CREATE TABLE IF NOT EXISTS admins (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, email VARCHAR(254) NOT NULL UNIQUE,
 password_hash VARCHAR(255) NOT NULL, active BOOLEAN NOT NULL DEFAULT TRUE, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS requests (
 id CHAR(32) PRIMARY KEY, kind ENUM('contact','consignment','custom-search','rental') NOT NULL,
 first_name VARCHAR(100) NOT NULL, last_name VARCHAR(100) NOT NULL, email VARCHAR(254) NOT NULL,
 phone VARCHAR(32), company VARCHAR(150), city VARCHAR(120), country VARCHAR(120),
 language ENUM('fr-FR','pt-PT') NOT NULL, status VARCHAR(32) NOT NULL DEFAULT 'new',
 category VARCHAR(16), service VARCHAR(32), subject VARCHAR(180), message TEXT,
 budget_min DECIMAL(12,2), budget_max DECIMAL(12,2),
 sale_offer_id BIGINT UNSIGNED, rental_offer_id BIGINT UNSIGNED, start_date DATE, end_date DATE,
 details JSON NOT NULL, fingerprint CHAR(64) NOT NULL UNIQUE,
 notice_version VARCHAR(40), acknowledged_at DATETIME,
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 KEY request_queue(kind,status,created_at), KEY request_email(email),
 FOREIGN KEY(sale_offer_id) REFERENCES sale_offers(id), FOREIGN KEY(rental_offer_id) REFERENCES rental_offers(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS request_files (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, request_id CHAR(32) NOT NULL, storage_key CHAR(48) NOT NULL UNIQUE,
 mime VARCHAR(40) NOT NULL, bytes INT UNSIGNED NOT NULL,
 FOREIGN KEY(request_id) REFERENCES requests(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS notification_queue (
 request_id CHAR(32) PRIMARY KEY, attempts SMALLINT UNSIGNED NOT NULL DEFAULT 0,
 next_attempt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, sent_at DATETIME,
 KEY notification_ready(sent_at,next_attempt),
 FOREIGN KEY(request_id) REFERENCES requests(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS rate_limits (
 bucket CHAR(64) NOT NULL, window_start BIGINT UNSIGNED NOT NULL,
 hits INT UNSIGNED NOT NULL, PRIMARY KEY(bucket,window_start), KEY rate_expiry(window_start)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
