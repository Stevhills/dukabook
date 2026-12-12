CREATE DATABASE IF NOT EXISTS dukabook_db;
USE dukabook_db;

CREATE TABLE stocks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    category VARCHAR(100) NOT NULL,
    name VARCHAR(150) NOT NULL,
    qty DOUBLE NOT NULL,
    cost INT DEFAULT 0,
    price INT NOT NULL
);

CREATE TABLE sales (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    qty DOUBLE NOT NULL,
    amount INT NOT NULL,
    cost INT DEFAULT 0,
    method VARCHAR(20) NOT NULL,
    recorded_at VARCHAR(50)
);

CREATE TABLE mabanja_debts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    customer_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    items VARCHAR(255),
    amount INT NOT NULL,
    recorded_at VARCHAR(50)
);

CREATE TABLE expenses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    reason VARCHAR(255) NOT NULL,
    amount INT NOT NULL,
    recorded_at VARCHAR(50)
);

CREATE TABLE production_batches (
    id INT AUTO_INCREMENT PRIMARY KEY,
    product_name VARCHAR(150) NOT NULL,
    target_qty INT NOT NULL,
    total_spent INT DEFAULT 0,
    planned_steps TEXT,
    completed_steps TEXT,
    started_at VARCHAR(50)
);
