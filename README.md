# TrueMed — Distributed Pharmacy ADBMS Platform

TrueMed is a full-stack distributed pharmacy and Advanced Database Management Systems (ADBMS) demonstration application built with **React**, **TypeScript**, **Vite**, **Express**, and **MySQL 8.0+**.

## Key Features

- **Horizontal Partitioning & Pincode Shard Routing**: Routes users, inventory, and orders across `North-Shard-01` (10–29), `West-Shard-03` (30–49), and `South-Shard-02` (50–70) partitions.
- **ACID Transactions & Two-Phase Commit (2PC)**: Atomic checkout workflow with `FOR UPDATE` row-level locking, write-ahead transaction logging (`two_phase_commit_log`), and automatic rollback on failure.
- **Live MySQL Integration + In-Browser Fallback**: Connects directly to local MySQL (`truemed_adbms`) with an in-memory ADBMS simulation fallback when offline.
- **Generic Medicine Finder & Rx Verification**: Compares branded vs. generic equivalents by active salt and validates prescription items.
- **Interactive ADBMS Console & SQL Studio**: Inspect shard topology, 2PL locks, deadlock simulation, and execute live SQL queries.

## Prerequisites

- **Node.js** (v18+ recommended)
- **MySQL 8.0+** (optional for live DB mode; falls back to in-memory ADBMS engine if unavailable)

## Setup & Running Locally

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment**
   Copy `.env.example` to `.env` and set your MySQL credentials:
   ```env
   DB_HOST="127.0.0.1"
   DB_PORT="3306"
   DB_USER="root"
   DB_PASSWORD="your_password"
   DB_NAME="truemed_adbms"
   ```

3. **Initialize the MySQL database**
   Import `truemed_adbms.sql` (or `truemed_syllabus_phases.sql`) into MySQL:
   ```bash
   mysql -u root -p < truemed_adbms.sql
   ```

4. **Start the app**
   - Development mode:
     ```bash
     npm run dev
     ```
   - Or on Windows, double-click `Run-TrueMed.bat` (starts `node server.run.mjs` and opens `http://localhost:3000`).

5. **Typecheck & Production Build**
   ```bash
   npm run lint
   npm run build
   ```
