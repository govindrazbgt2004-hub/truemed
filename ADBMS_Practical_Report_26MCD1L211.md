# 26MCD1L211: ADVANCED DATABASE MANAGEMENT SYSTEM PRACTICAL
## Comprehensive Practical Project Dossier & Lab Report

**Project Title:** TrueMed – Distributed Pharmaceutical E-Commerce & Inventory Management System  
**Course Code:** 26MCD1L211  
**Course Type:** DSC | **Credits:** 2 | **Total Lab Hours:** 60  
**Target Program:** Master of Computer Applications (MCA) / M.Sc. Data Science  
**Author & Developer:** **Govind Kumar** (`govindrazbgt2004@gmail.com`)  
**Copyright:** &copy; 2026 Govind Kumar. All Rights Reserved.  
**Academic License:** Educational Fair Use & Practical Examination Demonstration License  
**Assessment Breakdown:** Total Aggregate Marks: 50  
- Formative Assessment (FA): 20 Marks (5 Marks per Phase 1 to Phase 4)  
- Summative Assessment (SA): 30 Marks (Demo & Presentation: 25 Marks, Viva-Voce: 05 Marks)  

---

## Executive Summary & Course Learning Outcomes (CLO) Mapping

| Phase | Phase Title | Practical Focus | CLO Addressed | Marks |
|---|---|---|---|---|
| **Phase 1** | **Data Modelling and Dataset Design** | Healthcare dataset extraction, ER diagram, Schema transformation, 3NF Normalization | **CLO1** | 5 |
| **Phase 2** | **Database Creation and Data Preparation** | DDL with constraints, DML seeding, NULL handling, Basic queries, Aggregate summaries | **CLO2** | 5 |
| **Phase 3** | **Data Querying and Analytical Operations** | Joins (Inner, Left, Multi-table), Subqueries, Analytical Views, `EXPLAIN` query plans, Stored Procedures & Functions | **CLO2, CLO3** | 5 |
| **Phase 4** | **Data Integrity and Transaction Handling** | ACID transactions, `SAVEPOINT`, `ROLLBACK`, Strict 2PL concurrency, Triggers, Dataset validation | **CLO3** | 5 |
| **Phase 5 (SA)** | **Demo, Presentation & Viva-Voce** | Full-stack live demonstration, CLI operations, Examiner Q&A | **CLO1–CLO3** | 30 |

---

# Phase 1: Data Modelling and Dataset Design (CLO1 - 5 Marks)
> **Candidate / Investigator:** Govind Kumar (`govindrazbgt2004@gmail.com`)  
> **Course Code:** 26MCD1L211: Advanced Database Management System Practical | **Rubric:** Formative Assessment (5 Marks)

### 1.1 Real-World Dataset Identification
**Domain:** Healthcare, Pharmaceutical Supply Chain, and Distributed E-Prescription Commerce.  
Modern pharmacies face critical challenges: cold-chain vaccine/insulin spoilage, stockouts during epidemics, cross-regional inventory fragmentation, and regulatory prescription verification. TrueMed addresses these challenges with a distributed architecture partitioned across three regional datacenter clusters:
1. `North-Shard-01`: Delhi NCR Hub (Pincodes 100000–299999)
2. `West-Shard-03`: Mumbai Disaster Recovery & Western Hub (Pincodes 300000–499999 & 700000+)
3. `South-Shard-02`: Bengaluru High-Throughput Tech Hub (Pincodes 500000–699999)

### 1.2 Entity and Attribute Extraction

| Entity | Primary Key | Attributes | Key Constraints & Foreign Keys |
|---|---|---|---|
| **`users`** | `user_id` | `name`, `email`, `phone`, `address`, `pincode`, `assigned_shard`, `role`, `created_at` | `email` UNIQUE, `CHECK (pincode BETWEEN 100000 AND 999999)` |
| **`doctors`** | `doctor_id` | `doctor_name`, `reg_no`, `specialization`, `hospital_name` | `reg_no` UNIQUE |
| **`prescriptions`** | `rx_id` | `user_id`, `doctor_id`, `diagnosis_notes`, `upload_date`, `status` | FK `user_id` $\to$ `users`, FK `doctor_id` $\to$ `doctors` (NULLABLE) |
| **`medicines`** | `medicine_id` | `brand_name`, `generic_salt`, `category`, `dosage_form`, `strength`, `price`, `mrp`, `is_generic`, `requires_rx`, `cold_chain`, `storage_condition` | `CHECK (price > 0 AND price <= mrp)` |
| **`inventory_batches`** | `(batch_id, pincode_prefix)` | `medicine_id`, `batch_no`, `pincode_prefix`, `shard_node`, `stock_qty`, `exp_date`, `storage_temp` | Composite PK; **Range Partitioned** by `pincode_prefix`, `CHECK (stock_qty >= 0)` |
| **`orders`** | `order_id` | `order_code`, `user_id`, `prescription_id`, `total_amount`, `target_shard`, `pincode`, `order_status`, `payment_status` | `order_code` UNIQUE, FK `user_id` $\to$ `users` |
| **`order_items`** | `item_id` | `order_id`, `medicine_id`, `quantity`, `unit_price`, `subtotal` | FK `order_id` $\to$ `orders`, FK `medicine_id` $\to$ `medicines` |
| **`two_phase_commit_log`** | `log_id` | `txn_id`, `order_code`, `phase`, `participant_node`, `status`, `log_details`, `logged_at` | Write-Ahead Log (WAL) auditing |

---

### 1.3 Entity-Relationship (ER) Diagram

```text
       +-----------------------+                    +-----------------------+
       |        DOCTORS        |                    |         USERS         |
       +-----------------------+                    +-----------------------+
       | PK  doctor_id         |                    | PK  user_id           |
       |     doctor_name       |                    |     name, email, phone|
       |     reg_no (UNIQUE)   |                    |     pincode, shard    |
       +-----------+-----------+                    +-----------+-----------+
                   | 1                                          | 1
                   |                                            |
                   | (Issues)                                   | (Uploads / Belongs to)
                   | N                                          | N
       +-----------v-----------+                    +-----------v-----------+
       |     PRESCRIPTIONS     |                    |        ORDERS         |
       +-----------------------+                    +-----------------------+
       | PK  rx_id             |                    | PK  order_id          |
       | FK  user_id           |                    | UK  order_code        |
       | FK  doctor_id (NULL)  |                    | FK  user_id           |
       |     status            |                    | FK  prescription_id   |
       +-----------------------+                    |     target_shard      |
                                                    +-----------+-----------+
                                                                | 1
                                                                |
                                                                | (Contains)
                                                                | N
+-----------------------+        +-----------------------+      |
|       MEDICINES       | 1    N |   INVENTORY_BATCHES   |      |
+-----------------------+<-------+-----------------------+      |
| PK  medicine_id       |        | PK  (batch_id,        |      |
|     brand_name        |        |      pincode_prefix)  |      |
|     generic_salt      |        | FK  medicine_id       |      |
|     price, mrp        |        |     shard_node        |      |
|     cold_chain        |        |     stock_qty, exp    |      |
+-----------+-----------+        +-----------------------+      |
            | 1                                                 |
            |                                                   |
            | (Referenced in)                                   |
            | N                                                 |
+-----------v---------------------------------------------------v-----------+
|                               ORDER_ITEMS                                 |
+---------------------------------------------------------------------------+
| PK  item_id                                                               |
| FK  order_id                                                              |
| FK  medicine_id                                                           |
|     quantity, unit_price, subtotal (Computed)                             |
+---------------------------------------------------------------------------+
```

---

### 1.4 Normalization up to 3NF (Step-by-Step Proof)

#### A. Unnormalized Form (UNF)
In an unnormalized legacy pharmacy table:
$$\text{OrdersUNF}(\underline{\text{OrderID}}, \text{CustomerName}, \text{Address}, \text{Pincode}, \{\text{MedicineName}, \text{GenericSalt}, \text{Qty}, \text{UnitPrice}, \text{BatchNo}\})$$
*Defect:* Repeating multi-valued groups for medicines and batches violate atomicity.

#### B. First Normal Form (1NF)
**Condition:** All attribute values must be atomic (no arrays/repeating groups), and a primary key must uniquely identify each tuple.  
*Action:* Eliminate repeating groups by introducing a composite key:
$$\text{OrderItems1NF}(\underline{\text{OrderID}, \text{MedicineID}}, \text{CustomerName}, \text{Address}, \text{Pincode}, \text{MedicineName}, \text{GenericSalt}, \text{Qty}, \text{UnitPrice})$$

#### C. Second Normal Form (2NF)
**Condition:** The relation must be in 1NF and contain **NO Partial Functional Dependencies** (every non-prime attribute must depend on the *whole* candidate key, not a proper subset).  
*Identified Functional Dependencies:*
- $(\text{OrderID}, \text{MedicineID}) \to \text{Qty}, \text{UnitPrice}$ (Full dependency)
- $\text{OrderID} \to \text{CustomerName}, \text{Address}, \text{Pincode}$ (Partial dependency on $\text{OrderID}$)
- $\text{MedicineID} \to \text{MedicineName}, \text{GenericSalt}$ (Partial dependency on $\text{MedicineID}$)

*Decomposition into 2NF:*
1. $\text{ORDERS}(\underline{\text{OrderID}}, \text{CustomerName}, \text{Address}, \text{Pincode}, \text{TotalAmount})$
2. $\text{MEDICINES}(\underline{\text{MedicineID}}, \text{MedicineName}, \text{GenericSalt}, \text{Price})$
3. $\text{ORDER\_ITEMS}(\underline{\text{ItemID}}, \text{OrderID}, \text{MedicineID}, \text{Qty}, \text{UnitPrice})$

#### D. Third Normal Form (3NF)
**Condition:** The relation must be in 2NF and contain **NO Transitive Functional Dependencies** (non-prime attributes must not depend on other non-prime attributes: $X \to Y \text{ and } Y \to Z$).  
*Identified Transitive Dependency in USERS / ORDERS:*
$$\text{user\_id} \to \text{pincode} \quad\text{and}\quad \text{pincode} \to (\text{city}, \text{state}, \text{assigned\_shard})$$
Here, `assigned_shard` is transitively dependent on `user_id` via `pincode`.

*Decomposition into 3NF:*
1. $\text{USERS}(\underline{\text{user\_id}}, \text{name}, \text{email}, \text{phone}, \text{address}, \text{pincode})$
2. $\text{PINCODE\_DIRECTORY}(\underline{\text{pincode}}, \text{city}, \text{state}, \text{assigned\_shard})$

*Conclusion:* All relations satisfy Boyce-Codd / 3NF properties. Redundancy is minimized, and insertion/deletion/update anomalies are eliminated.

---

# Phase 2: Database Creation and Data Preparation (CLO2 - 5 Marks)
> **Candidate / Investigator:** Govind Kumar (`govindrazbgt2004@gmail.com`)  
> **Course Code:** 26MCD1L211: Advanced Database Management System Practical | **Rubric:** Formative Assessment (5 Marks)

### 2.1 DDL Creation with Advanced Constraints
In `truemed_syllabus_phases.sql`, all tables are created using the MySQL InnoDB storage engine with strict constraints:
- **Range Partitioning on `inventory_batches`**:
  ```sql
  PARTITION BY RANGE (pincode_prefix) (
      PARTITION p_north VALUES LESS THAN (30),
      PARTITION p_west VALUES LESS THAN (50),
      PARTITION p_south VALUES LESS THAN (71),
      PARTITION p_overflow VALUES LESS THAN MAXVALUE
  );
  ```
- **Domain CHECK Constraints**:
  - `CONSTRAINT chk_price_positive CHECK (price > 0)`
  - `CONSTRAINT chk_price_lte_mrp CHECK (price <= mrp)`
  - `CONSTRAINT chk_stock_non_negative CHECK (stock_qty >= 0)`
  - `CONSTRAINT chk_qty_positive CHECK (quantity > 0)`

### 2.2 DML Data Seeding
Realistic clinical records seeded:
- Doctors: Dr. Aris Thorne (Cardiology), Dr. Priya Patel (Pulmonology), Dr. Ramesh Gupta (Endocrinology).
- Medicines: Branded medications (Dolo 650, Augmentin 625 Duo, Lantus Solostar Insulin) alongside generic bioequivalent alternatives (Generic Paracetamol 650, Moxikind-CV 625, Basalog One Insulin Pen).
- Cold-Chain Storage: Temperature tracking (`Refrigerator (2°C - 8°C)` vs `Room Temp`).

### 2.3 Data Cleaning & NULL Handling Demonstration
Handling missing or unassigned doctor values in self-uploaded patient prescriptions:
```sql
SELECT 
    p.rx_id,
    u.name AS patient_name,
    COALESCE(d.doctor_name, 'Awaiting Verification / Unassigned') AS doctor_assigned,
    COALESCE(d.reg_no, 'N/A') AS doctor_reg_no,
    p.status
FROM prescriptions p
JOIN users u ON p.user_id = u.user_id
LEFT JOIN doctors d ON p.doctor_id = d.doctor_id;
```

### 2.4 Basic DQL & Filtering Queries
1. **Cold-Chain Medicines Ordered by Price Descending:**
   ```sql
   SELECT medicine_id, brand_name, generic_salt, category, price, storage_condition
   FROM medicines
   WHERE cold_chain = TRUE
   ORDER BY price DESC;
   ```
2. **Distinct Therapeutic Categories:**
   ```sql
   SELECT DISTINCT category FROM medicines ORDER BY category ASC;
   ```

### 2.5 Aggregate Summaries (`GROUP BY` & `HAVING`)
1. **Therapeutic Category Aggregate Summary:**
   ```sql
   SELECT 
       category,
       COUNT(*) AS total_medicines,
       MIN(price) AS min_price,
       MAX(price) AS max_price,
       ROUND(AVG(price), 2) AS avg_price,
       SUM(CASE WHEN is_generic = TRUE THEN 1 ELSE 0 END) AS generic_count
   FROM medicines
   GROUP BY category
   HAVING COUNT(*) >= 1
   ORDER BY total_medicines DESC;
   ```
2. **Distributed Stock by Regional Shard Node:**
   ```sql
   SELECT 
       shard_node,
       COUNT(DISTINCT medicine_id) AS distinct_medicines_stocked,
       SUM(stock_qty) AS total_units_in_stock,
       MIN(exp_date) AS earliest_expiry
   FROM inventory_batches
   GROUP BY shard_node
   ORDER BY total_units_in_stock DESC;
   ```

---

# Phase 3: Data Querying and Analytical Operations (CLO2, CLO3 - 5 Marks)
> **Candidate / Investigator:** Govind Kumar (`govindrazbgt2004@gmail.com`)  
> **Course Code:** 26MCD1L211: Advanced Database Management System Practical | **Rubric:** Formative Assessment (5 Marks)

### 3.1 Multi-Table Relational Joins
1. **4-Way Relational Join (`orders` $\to$ `users` $\to$ `order_items` $\to$ `medicines`):**
   ```sql
   SELECT 
       o.order_code,
       u.name AS customer_name,
       u.assigned_shard,
       m.brand_name AS medicine_name,
       m.generic_salt,
       oi.quantity,
       oi.unit_price,
       oi.subtotal AS item_total,
       o.order_status
   FROM orders o
   JOIN users u ON o.user_id = u.user_id
   JOIN order_items oi ON o.order_id = oi.order_id
   JOIN medicines m ON oi.medicine_id = m.medicine_id
   ORDER BY o.order_code, m.brand_name;
   ```
2. **LEFT OUTER JOIN to Identify Inactive Users:**
   ```sql
   SELECT 
       u.user_id, u.name, u.email, u.assigned_shard,
       COUNT(o.order_id) AS orders_count
   FROM users u
   LEFT JOIN orders o ON u.user_id = o.user_id
   GROUP BY u.user_id, u.name, u.email, u.assigned_shard
   HAVING orders_count = 0;
   ```

### 3.2 Subqueries & Nested Queries
1. **Correlated Subquery:** Identify medicines priced higher than the category average:
   ```sql
   SELECT m1.medicine_id, m1.brand_name, m1.category, m1.price,
          (SELECT ROUND(AVG(m2.price), 2) FROM medicines m2 WHERE m2.category = m1.category) AS cat_avg
   FROM medicines m1
   WHERE m1.price > (
       SELECT AVG(m2.price) FROM medicines m2 WHERE m2.category = m1.category
   );
   ```
2. **Subquery with `EXISTS`:** Find medicines stocked in Bengaluru (`South-Shard-02`):
   ```sql
   SELECT m.medicine_id, m.brand_name, m.generic_salt, m.price
   FROM medicines m
   WHERE EXISTS (
       SELECT 1 FROM inventory_batches ib 
       WHERE ib.medicine_id = m.medicine_id 
         AND ib.shard_node = 'South-Shard-02' 
         AND ib.stock_qty > 0
   );
   ```
3. **Generic Drug Substitution Cost-Savings Optimizer:**
   ```sql
   SELECT 
       generic_salt,
       COUNT(*) AS variants,
       MIN(price) AS cheapest_generic,
       MAX(price) AS branded_patent,
       ROUND(((MAX(price) - MIN(price)) / MAX(price)) * 100, 1) AS max_savings_pct
   FROM medicines
   GROUP BY generic_salt
   HAVING COUNT(*) > 1
   ORDER BY max_savings_pct DESC;
   ```

### 3.3 Reusable Database Views
1. `v_medicine_inventory_summary`: Aggregates nationwide stock, shard availability, and cold-chain flags.
2. `v_cold_chain_compliance`: Tracks batch numbers, storage temperatures, and days remaining until expiry for temperature-sensitive drugs.
3. `v_patient_orders_dispatch`: Unified dispatch view for warehouse fulfillment staff.

### 3.4 Query Execution Behaviour & Optimization (`EXPLAIN`)
- Demonstrates **Partition Pruning**:
  ```sql
  EXPLAIN SELECT * FROM inventory_batches WHERE pincode_prefix = 56;
  ```
  *Analysis:* In the `partitions` column, MySQL displays `p_south`. Partitions `p_north` and `p_west` are completely skipped, demonstrating sub-millisecond query response time.
- Demonstrates **B-Tree Index Lookup**:
  ```sql
  EXPLAIN SELECT * FROM medicines WHERE generic_salt = 'Paracetamol / Acetaminophen';
  ```
  *Analysis:* `key = idx_med_salt`, reducing `rows` examined from 12 to 3.

### 3.5 Stored Procedures & User-Defined Functions
1. **User-Defined Function `fn_calculate_generic_savings`:** Computes percentage savings between branded and generic alternatives.
2. **Stored Procedure `sp_calculate_order_subtotal`:** Takes `order_id`, computes subtotal, evaluates dynamic business rules (e.g., free delivery on orders $\ge$ ₹400), and outputs grand total.

---

# Phase 4: Data Integrity and Transaction Handling (CLO3 - 5 Marks)
> **Candidate / Investigator:** Govind Kumar (`govindrazbgt2004@gmail.com`)  
> **Course Code:** 26MCD1L211: Advanced Database Management System Practical | **Rubric:** Formative Assessment (5 Marks)

### 4.1 Transaction Management (`COMMIT`, `ROLLBACK`, `SAVEPOINT`)
Demonstrated via `sp_demo_savepoint_transaction()`:
1. `START TRANSACTION;`
2. Creates order with `PENDING` status.
3. `SAVEPOINT sp_order_created;`
4. Attempts stock deduction.
5. If payment fails: `ROLLBACK TO SAVEPOINT sp_order_created;` (order audit record is preserved, stock is reverted, and status is marked `CANCELLED`).
6. `COMMIT;`

### 4.2 Concurrency Control & Strict Two-Phase Locking (Strict 2PL)
Implemented in `sp_place_order_2pc()`:
- **Phase 1 (Prepare):**
  - Acquires an **Exclusive Row Lock** using:
    ```sql
    SELECT stock_qty INTO v_available_stock 
    FROM inventory_batches 
    WHERE medicine_id = p_medicine_id AND pincode_prefix = v_prefix
    LIMIT 1
    FOR UPDATE; -- <--- Strict 2PL Exclusive (X) Lock
    ```
  - Writes to Write-Ahead Log (`two_phase_commit_log`) with phase `PREPARE`.
- **Phase 2 (Commit or Abort):**
  - If stock is insufficient: Writes `GLOBAL_ABORT` to WAL and executes `ROLLBACK`.
  - If stock is sufficient: Deducts stock, creates order item, writes `GLOBAL_COMMIT` to WAL, and executes `COMMIT`.

### 4.3 Database Audit Triggers
Trigger `trg_audit_inventory_update` automatically intercepts any `UPDATE` on `inventory_batches` and writes a non-repudiable audit trail into `two_phase_commit_log` with before and after stock levels.

### 4.4 Final Dataset Validation
Queries that verify:
1. Zero orphaned child rows (`order_items` without valid parent `orders`).
2. Write-Ahead Log (WAL) consistency.
3. Non-negative inventory verification across all shards.

---

# Phase 5: Summative Assessment & Viva-Voce Examination (SA - 30 Marks)
> **Candidate / Investigator:** Govind Kumar (`govindrazbgt2004@gmail.com`)  
> **Course Code:** 26MCD1L211: Advanced Database Management System Practical | **Rubric:** Summative Assessment (Component 1 Demo: 25 Marks, Component 2 Viva: 5 Marks)

Here are the most frequently asked questions and model responses during external practical examinations:

**Q1: What is the primary difference between Horizontal Partitioning and Vertical Partitioning?**  
*Answer:* Horizontal partitioning divides rows of a single table into distinct subsets (partitions) based on a key (e.g. `pincode_prefix`), keeping schema identical. Vertical partitioning divides columns into different tables to separate frequently accessed data from rarely accessed BLOBs/text.

**Q2: What is Partition Pruning and why is it crucial in ADBMS?**  
*Answer:* Partition pruning is a query optimization technique where the database engine analyzes the `WHERE` clause and automatically excludes partitions that cannot contain matching rows. In TrueMed, querying for Pincode `560001` only reads `p_south`, reducing I/O by 66%.

**Q3: How does Strict Two-Phase Locking (Strict 2PL) prevent Cascading Aborts?**  
*Answer:* Under Strict 2PL, a transaction acquires locks during its growing phase and holds all Exclusive (X) locks until the transaction terminates (`COMMIT` or `ROLLBACK`). Because uncommitted changes cannot be read or overwritten by other transactions, dirty reads and cascading rollbacks are impossible.

**Q4: What is the purpose of Write-Ahead Logging (WAL) in distributed transactions?**  
*Answer:* The WAL protocol mandates that any change to data must first be written to stable non-volatile storage in a log record before the change is applied to the actual database pages. If a node crashes mid-transaction, the recovery manager replays the WAL (`REDO`) or unrolls changes (`UNDO`) to guarantee Atomicity and Durability.

**Q5: What are the two phases of the Two-Phase Commit (2PC) protocol?**  
*Answer:* 
1. *Prepare Phase (Voting):* Coordinator asks participants `PREPARE`. Participants lock resources and vote `VOTE_COMMIT` or `VOTE_ABORT`.
2. *Commit Phase:* If all vote YES, Coordinator issues `GLOBAL_COMMIT`. If any node votes NO or times out, Coordinator issues `GLOBAL_ABORT`.

---

# Student Academic Declaration & Copyright Certificate

### Academic Declaration
I hereby certify and declare that the project titled **"TrueMed – Distributed Pharmaceutical E-Commerce & Advanced Database Management System"** submitted in partial fulfillment of the requirements for the practical coursework of **26MCD1L211: ADVANCED DATABASE MANAGEMENT SYSTEM PRACTICAL** (Master of Computer Applications / M.Sc. Data Science) represents authentic and bona-fide work carried out by me. 

All database schemas, 3NF normalization transformations, MySQL range partitioning scripts, stored procedures, Strict 2PL concurrency locking mechanisms, and Two-Phase Commit transaction protocols have been engineered and tested by me as per the laboratory blueprint.

### Formal Copyright Statement
**Copyright &copy; 2026 Govind Kumar. All Rights Reserved.**  
- **Primary Investigator / Student Developer:** Govind Kumar  
- **Official Contact Email:** `govindrazbgt2004@gmail.com`  
- **Course Code:** 26MCD1L211 (Advanced Database Management System Practical)  
- **Academic Discipline:** Postgraduate Department of Computer Applications & Data Science  
- **Repository Artifacts:**  
  - Relational Schema & Partition DDL: `truemed_syllabus_phases.sql`  
  - Practical Lab Report & Viva Dossier: `ADBMS_Practical_Report_26MCD1L211.md`  
  - Full-Stack Interactive Web Client: Vite + React + Tailwind CSS  
- **Permitted Use:** Granted under Academic Fair Use for university assessment, external viva-voce grading, and educational review. No unauthorized commercial distribution without author consent.

**Candidate Signature:**  
*Govind Kumar*  
Department of Computer Applications & Data Science
