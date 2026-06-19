CREATE DATABASE IF NOT EXISTS auth_db;
CREATE DATABASE IF NOT EXISTS inventory_db;
CREATE DATABASE IF NOT EXISTS request_db;

-- Optionally create a user and grant privileges if not using root for services
-- CREATE USER 'stationery_user'@'%' IDENTIFIED BY 'password';
-- GRANT ALL PRIVILEGES ON auth_db.* TO 'stationery_user'@'%';
-- GRANT ALL PRIVILEGES ON inventory_db.* TO 'stationery_user'@'%';
-- GRANT ALL PRIVILEGES ON request_db.* TO 'stationery_user'@'%';
-- FLUSH PRIVILEGES;
