-- ====================================================================
-- TrueMed Distributed Pharmacy ADBMS Database Script
-- System: MySQL 8.0+
-- Copyright (c) 2026 Govind Kumar. All Rights Reserved.
-- Author: Govind Kumar
-- Email: govindrazbgt2004@gmail.com
-- Course: 26MCD1L211 - ADVANCED DATABASE MANAGEMENT SYSTEM PRACTICAL
-- Topics: Horizontal Partitioning, ACID Transactions, Strict 2PL (Locking),
--         Stored Procedures, Audit Triggers, and Partition Pruning.
-- ====================================================================

DROP DATABASE IF EXISTS truemed_adbms;
CREATE DATABASE truemed_adbms;
USE truemed_adbms;

-- --------------------------------------------------------------------
-- 1. USERS & PATIENT PROFILES
-- --------------------------------------------------------------------
CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(120) NOT NULL UNIQUE,
    phone VARCHAR(20) NOT NULL,
    address TEXT NOT NULL,
    pincode INT NOT NULL,
    assigned_shard ENUM('North-Shard-01', 'South-Shard-02', 'West-Shard-03') NOT NULL,
    role ENUM('patient', 'pharmacist', 'admin') DEFAULT 'patient',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_user_pincode (pincode),
    INDEX idx_user_shard (assigned_shard)
) ENGINE=InnoDB;

-- --------------------------------------------------------------------
-- 2. MEDICINES MASTER CATALOG
-- --------------------------------------------------------------------
CREATE TABLE medicines (
    medicine_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    brand_company VARCHAR(120) NOT NULL,
    active_salt VARCHAR(200) NOT NULL,
    category VARCHAR(60) NOT NULL,
    dosage_form VARCHAR(50) NOT NULL,
    strength VARCHAR(50) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    mrp DECIMAL(10, 2) NOT NULL,
    is_generic BOOLEAN DEFAULT FALSE,
    requires_rx BOOLEAN DEFAULT FALSE,
    cold_chain BOOLEAN DEFAULT FALSE,
    storage_condition VARCHAR(100) DEFAULT 'Store in cool dry place',
    INDEX idx_active_salt (active_salt),
    INDEX idx_category (category)
) ENGINE=InnoDB;

-- --------------------------------------------------------------------
-- 3. INVENTORY WITH NATIVE MYSQL RANGE PARTITIONING (ADBMS CORE TOPIC)
-- Horizontal fragmentation based on Pincode range (North, South, West)
-- --------------------------------------------------------------------
CREATE TABLE inventory_batches (
    batch_id INT AUTO_INCREMENT,
    medicine_id INT NOT NULL,
    batch_no VARCHAR(50) NOT NULL,
    pincode_prefix INT NOT NULL, -- e.g., 11 for North (110001), 56 for South (560001)
    shard_node ENUM('North-Shard-01', 'South-Shard-02', 'West-Shard-03') NOT NULL,
    stock_qty INT NOT NULL DEFAULT 0,
    exp_date DATE NOT NULL,
    storage_temp VARCHAR(30) DEFAULT 'Room Temp (15-25°C)',
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (batch_id, pincode_prefix),
    INDEX idx_inv_med (medicine_id),
    INDEX idx_inv_stock (stock_qty)
) ENGINE=InnoDB
PARTITION BY RANGE (pincode_prefix) (
    -- North Shard covers PIN ranges 100000 - 299999 (prefixes 10 to 29)
    PARTITION p_north VALUES LESS THAN (30),
    -- West Shard covers PIN ranges 300000 - 499999 (prefixes 30 to 49)
    PARTITION p_west VALUES LESS THAN (50),
    -- South Shard covers PIN ranges 500000 - 699999 (prefixes 50 to 70)
    PARTITION p_south VALUES LESS THAN (71),
    -- Catch-all overflow partition for other territories
    PARTITION p_overflow VALUES LESS THAN MAXVALUE
);

-- --------------------------------------------------------------------
-- 4. DISTRIBUTED ORDERS TABLE
-- --------------------------------------------------------------------
CREATE TABLE orders (
    order_id INT AUTO_INCREMENT PRIMARY KEY,
    order_code VARCHAR(30) NOT NULL UNIQUE,
    user_id INT NOT NULL,
    total_amount DECIMAL(10, 2) NOT NULL,
    target_shard ENUM('North-Shard-01', 'South-Shard-02', 'West-Shard-03') NOT NULL,
    pincode INT NOT NULL,
    delivery_address TEXT NOT NULL,
    order_status ENUM('PENDING', '2PC_PREPARED', 'COMMITTED', 'DISPATCHED', 'ABORTED') DEFAULT 'PENDING',
    payment_method VARCHAR(30) DEFAULT 'UPI',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    INDEX idx_order_status (order_status)
) ENGINE=InnoDB;

-- --------------------------------------------------------------------
-- 5. ORDER LINE ITEMS
-- --------------------------------------------------------------------
CREATE TABLE order_items (
    item_id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    medicine_id INT NOT NULL,
    quantity INT NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE,
    FOREIGN KEY (medicine_id) REFERENCES medicines(medicine_id)
) ENGINE=InnoDB;

-- --------------------------------------------------------------------
-- 6. WRITE-AHEAD TRANSACTION LOG (WAL & 2-PHASE COMMIT AUDITING)
-- --------------------------------------------------------------------
CREATE TABLE two_phase_commit_log (
    log_id INT AUTO_INCREMENT PRIMARY KEY,
    txn_id VARCHAR(50) NOT NULL,
    order_code VARCHAR(30) NOT NULL,
    phase ENUM('PREPARE', 'VOTE_COMMIT', 'VOTE_ABORT', 'GLOBAL_COMMIT', 'GLOBAL_ABORT') NOT NULL,
    participant_node VARCHAR(50) NOT NULL,
    status ENUM('SUCCESS', 'VOTED_YES', 'VOTED_NO', 'ROLLED_BACK') NOT NULL,
    log_details TEXT,
    logged_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_txn_id (txn_id)
) ENGINE=InnoDB;

-- --------------------------------------------------------------------
-- 7. LOCK MONITOR TABLE (Strict 2-Phase Locking S/X Locks)
-- --------------------------------------------------------------------
CREATE TABLE lock_table_monitor (
    lock_id INT AUTO_INCREMENT PRIMARY KEY,
    resource_type VARCHAR(50) NOT NULL,
    resource_id VARCHAR(50) NOT NULL,
    transaction_id VARCHAR(50) NOT NULL,
    lock_mode ENUM('SHARED_S', 'EXCLUSIVE_X') NOT NULL,
    status ENUM('GRANTED', 'WAITING') DEFAULT 'GRANTED',
    acquired_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- --------------------------------------------------------------------
-- 8. AUDIT TRIGGER: Log Every Inventory Update (ACID Atomicity)
-- --------------------------------------------------------------------
DROP TRIGGER IF EXISTS trg_after_inventory_update;
DELIMITER $$
CREATE TRIGGER trg_after_inventory_update
AFTER UPDATE ON inventory_batches
FOR EACH ROW
BEGIN
    INSERT INTO two_phase_commit_log (
        txn_id, 
        order_code, 
        phase, 
        participant_node, 
        status, 
        log_details
    ) VALUES (
        CONCAT('TXN-TRG-', UUID_SHORT()),
        'SYSTEM-INVENTORY',
        'VOTE_COMMIT',
        NEW.shard_node,
        'SUCCESS',
        CONCAT('Batch ', NEW.batch_no, ' stock changed from ', OLD.stock_qty, ' to ', NEW.stock_qty)
    );
END$$
DELIMITER ;

-- --------------------------------------------------------------------
-- 9. STORED PROCEDURE: Atomic Order Placement via 2PC & Row Locking
-- --------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_place_order_2pc;
DELIMITER $$
CREATE PROCEDURE sp_place_order_2pc (
    IN p_user_id INT,
    IN p_medicine_id INT,
    IN p_quantity INT,
    IN p_pincode INT,
    IN p_address TEXT,
    OUT p_order_code VARCHAR(30),
    OUT p_status_message VARCHAR(255)
)
proc_label: BEGIN
    DECLARE v_prefix INT;
    DECLARE v_shard ENUM('North-Shard-01', 'South-Shard-02', 'West-Shard-03');
    DECLARE v_available_stock INT;
    DECLARE v_unit_price DECIMAL(10, 2);
    DECLARE v_total DECIMAL(10, 2);
    DECLARE v_new_order_id INT;
    DECLARE v_txn_id VARCHAR(50);

    -- Generate Unique Transaction IDs
    SET v_txn_id = CONCAT('TXN-2PC-', FLOOR(100000 + RAND() * 900000));
    SET p_order_code = CONCAT('TM-ORD-', FLOOR(10000 + RAND() * 90000));
    SET v_prefix = CAST(LEFT(p_pincode, 2) AS UNSIGNED);

    -- Determine Shard based on range partitioning (MySQL uses ELSEIF)
    IF v_prefix < 30 THEN
        SET v_shard = 'North-Shard-01';
    ELSEIF v_prefix < 50 THEN
        SET v_shard = 'West-Shard-03';
    ELSE
        SET v_shard = 'South-Shard-02';
    END IF;

    -- START ATOMIC TRANSACTION
    START TRANSACTION;

    -- 2PC Phase 1: PREPARE (Write Coordinator Log)
    INSERT INTO two_phase_commit_log (txn_id, order_code, phase, participant_node, status, log_details)
    VALUES (v_txn_id, p_order_code, 'PREPARE', 'Coordinator-Master', 'SUCCESS', 'Begin Phase 1: Stock verification & lock acquisition');

    -- STRICT 2PL: Acquire EXCLUSIVE LOCK (FOR UPDATE) on medicine price & inventory
    SELECT price INTO v_unit_price FROM medicines WHERE medicine_id = p_medicine_id;
    
    SELECT stock_qty INTO v_available_stock 
    FROM inventory_batches 
    WHERE medicine_id = p_medicine_id AND pincode_prefix = v_prefix
    LIMIT 1
    FOR UPDATE; -- <--- STRICT 2PL EXCLUSIVE LOCK!

    -- Check if stock exists
    IF v_available_stock IS NULL OR v_available_stock < p_quantity THEN
        -- 2PC Phase 2: GLOBAL ABORT & ROLLBACK
        INSERT INTO two_phase_commit_log (txn_id, order_code, phase, participant_node, status, log_details)
        VALUES (v_txn_id, p_order_code, 'GLOBAL_ABORT', v_shard, 'VOTED_NO', 'Insufficient stock on target shard. Aborting.');
        
        ROLLBACK;
        SET p_status_message = 'ERROR: Insufficient inventory on assigned shard node. Transaction aborted.';
        LEAVE proc_label;
    END IF;

    -- Deduct inventory on shard
    UPDATE inventory_batches 
    SET stock_qty = stock_qty - p_quantity
    WHERE medicine_id = p_medicine_id AND pincode_prefix = v_prefix;

    -- Compute Total
    SET v_total = v_unit_price * p_quantity;

    -- Insert Order
    INSERT INTO orders (order_code, user_id, total_amount, target_shard, pincode, delivery_address, order_status)
    VALUES (p_order_code, p_user_id, v_total, v_shard, p_pincode, p_address, 'COMMITTED');
    
    SET v_new_order_id = LAST_INSERT_ID();

    -- Insert Order Item
    INSERT INTO order_items (order_id, medicine_id, quantity, unit_price)
    VALUES (v_new_order_id, p_medicine_id, p_quantity, v_unit_price);

    -- 2PC Phase 2: GLOBAL COMMIT (Write WAL Log)
    INSERT INTO two_phase_commit_log (txn_id, order_code, phase, participant_node, status, log_details)
    VALUES (v_txn_id, p_order_code, 'GLOBAL_COMMIT', v_shard, 'SUCCESS', 'All nodes voted YES. Order atomically committed.');

    COMMIT;
    SET p_status_message = CONCAT('SUCCESS: Order ', p_order_code, ' committed on ', v_shard);
END$$
DELIMITER ;

-- --------------------------------------------------------------------
-- 10. SAMPLE DATA SEEDING
-- --------------------------------------------------------------------

-- Seed Users
INSERT INTO users (name, email, phone, address, pincode, assigned_shard, role) VALUES
('Govind Kumar', 'govindrazbgt2004@gmail.com', '+91 98765 43210', 'Flat 402, Green Valley Apartments, Bengaluru', 560001, 'South-Shard-02', 'patient'),
('Dr. Priya Patel', 'priya.patel@truemed.in', '+91 98200 11223', 'Suite 12, Lifecare Medical Hub, Mumbai', 400050, 'West-Shard-03', 'pharmacist'),
('Aarav Sharma', 'aarav.sharma@example.com', '+91 98111 22334', 'House 88, Sector 15, New Delhi', 110001, 'North-Shard-01', 'patient');

-- Seed Medicines
INSERT INTO medicines (name, brand_company, active_salt, category, dosage_form, strength, price, mrp, is_generic, requires_rx, cold_chain, storage_condition) VALUES
('Dolo 650', 'Micro Labs Ltd', 'Paracetamol / Acetaminophen', 'Analgesic / Antipyretic', 'Tablet', '650mg', 30.50, 34.00, FALSE, FALSE, FALSE, 'Room Temp (15-25°C)'),
('Crocin 650 Advance', 'GlaxoSmithKline', 'Paracetamol / Acetaminophen', 'Analgesic / Antipyretic', 'Tablet', '650mg', 32.00, 36.00, FALSE, FALSE, FALSE, 'Room Temp (15-25°C)'),
('Generic Paracetamol 650', 'Jan Aushadhi', 'Paracetamol / Acetaminophen', 'Analgesic / Antipyretic', 'Tablet', '650mg', 9.50, 30.00, TRUE, FALSE, FALSE, 'Room Temp (15-25°C)'),
('Augmentin 625 Duo', 'GSK Pharmaceuticals', 'Amoxicillin + Clavulanic Acid', 'Antibiotic', 'Tablet', '500mg + 125mg', 185.00, 223.00, FALSE, TRUE, FALSE, 'Room Temp (<25°C)'),
('Moxikind-CV 625', 'Mankind Pharma', 'Amoxicillin + Clavulanic Acid', 'Antibiotic', 'Tablet', '500mg + 125mg', 98.00, 185.00, TRUE, TRUE, FALSE, 'Room Temp (<25°C)'),
('Lantus Solostar Insulin Pen', 'Sanofi India', 'Insulin Glargine', 'Antidiabetic', 'Injectable', '100 IU/ml', 645.00, 720.00, FALSE, TRUE, TRUE, 'Refrigerator (2°C - 8°C)'),
('Basalog One Insulin Pen', 'Biocon Biologics', 'Insulin Glargine', 'Antidiabetic', 'Injectable', '100 IU/ml', 399.00, 645.00, TRUE, TRUE, TRUE, 'Refrigerator (2°C - 8°C)'),
('Pan-D Capsule', 'Alkem Laboratories', 'Pantoprazole + Domperidone', 'Gastrointestinal', 'Capsule', '40mg + 30mg', 165.00, 199.00, FALSE, TRUE, FALSE, 'Room Temp (15-25°C)'),
('Telmikind 40', 'Mankind Pharma', 'Telmisartan', 'Cardiovascular', 'Tablet', '40mg', 45.00, 58.00, TRUE, TRUE, FALSE, 'Room Temp (<30°C)');

-- Seed Distributed Inventory Batches across Partitions
-- North Shard (Prefix 11 for Delhi 110001)
INSERT INTO inventory_batches (medicine_id, batch_no, pincode_prefix, shard_node, stock_qty, exp_date, storage_temp) VALUES
(1, 'BAT-ND-001', 11, 'North-Shard-01', 500, '2027-06-30', 'Room Temp (15-25°C)'),
(4, 'BAT-ND-004', 11, 'North-Shard-01', 120, '2026-11-30', 'Room Temp (<25°C)'),
(6, 'BAT-ND-006', 11, 'North-Shard-01', 45, '2026-08-15', 'Refrigerator (2°C - 8°C)');

-- South Shard (Prefix 56 for Bengaluru 560001)
INSERT INTO inventory_batches (medicine_id, batch_no, pincode_prefix, shard_node, stock_qty, exp_date, storage_temp) VALUES
(1, 'BAT-BLR-001', 56, 'South-Shard-02', 850, '2027-05-31', 'Room Temp (15-25°C)'),
(3, 'BAT-BLR-003', 56, 'South-Shard-02', 400, '2027-12-31', 'Room Temp (15-25°C)'),
(4, 'BAT-BLR-004', 56, 'South-Shard-02', 210, '2026-10-31', 'Room Temp (<25°C)'),
(6, 'BAT-BLR-006', 56, 'South-Shard-02', 60, '2026-09-30', 'Refrigerator (2°C - 8°C)'),
(7, 'BAT-BLR-007', 56, 'South-Shard-02', 90, '2026-12-15', 'Refrigerator (2°C - 8°C)');

-- West Shard (Prefix 40 for Mumbai 400050)
INSERT INTO inventory_batches (medicine_id, batch_no, pincode_prefix, shard_node, stock_qty, exp_date, storage_temp) VALUES
(1, 'BAT-MUM-001', 40, 'West-Shard-03', 600, '2027-04-30', 'Room Temp (15-25°C)'),
(4, 'BAT-MUM-004', 40, 'West-Shard-03', 180, '2026-09-30', 'Room Temp (<25°C)'),
(6, 'BAT-MUM-006', 40, 'West-Shard-03', 35, '2026-07-31', 'Refrigerator (2°C - 8°C)'),
(8, 'BAT-MUM-008', 40, 'West-Shard-03', 300, '2027-08-31', 'Room Temp (15-25°C)');

-- Seed Simulated Lock Table
INSERT INTO lock_table_monitor (resource_type, resource_id, transaction_id, lock_mode, status) VALUES
('INVENTORY_ROW', 'MED-001/P56', 'TXN-9021', 'SHARED_S', 'GRANTED'),
('INVENTORY_ROW', 'MED-004/P56', 'TXN-9022', 'EXCLUSIVE_X', 'GRANTED');

-- ====================================================================
-- End of Initialization Script
-- ====================================================================
