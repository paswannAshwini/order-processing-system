# Order Processing System (SDE-2 Assignment)

A resilient, multi-database order processing system featuring parallel step execution, idempotency, automatic retries, SAGA compensation rollbacks, and restart recovery.

---

## 📺 Demo Video

**Watch the project walkthrough here:** [Demo Video Link](https://drive.google.com/file/d/11gVcArYM1N29QGFk8fa7m6RS55KfqDqt/view?usp=sharing)

## 🚀 How to Run the Project

### Option A: Using Docker Compose (Recommended for Evaluators)

Ensure Docker Desktop is running on your machine and execute:

```bash
docker-compose up --build

Frontend Dashboard: http://localhost:4200

Backend API: http://localhost:3000

Option B: Local Manual Setup
Start MySQL Server:
Import and run the SQL schema initialization scripts to create order_db, inventory_db, and shipping_db.

Start Backend Server:
cd backend
npm install
npm run dev


Start Angular Frontend:
cd frontend
npm install
npm start


Running Automated Tests (Deliverable D3)
Run the four mandated system tests covering forward success, SAGA compensation rollbacks, idempotency, and single-dispatch constraints:

cd backend
npm test


Design Notes (Deliverable D4)
1. Scale
The "never do a step twice" check stays fast because it is enforced at the database layer using indexed UNIQUE key constraints (uq_order_sku on stock_reservations and order_id on shipments), avoiding full-table scans.

To cache this under heavy load without staleness, idempotency states (order_id + step_name) can be stored in Redis using a Write-Through Caching strategy: any step status mutation in the primary database within an atomic transaction synchronously updates or invalidates the corresponding Redis key.

2. Multiple Instances
With multiple coordinator instances, stock reservations and shipping dispatches remain correct due to database-level atomic transactions and UNIQUE key constraints handling row collisions.

To prevent instances from picking up the same pending orders during crash recovery or batch processing, we would implement distributed locking via Redis Redlock (or database row locking with SELECT ... FOR UPDATE) and move background processing to a queue worker pattern like BullMQ or RabbitMQ.


---

### Summary Checklist Before Submission
* **D1:** Frontend Dashboard built and running.
* **D2:** Dockerfiles & `docker-compose.yml` created.
* **D3:** System tests in `backend/tests/system.test.js` passing green via `npm test`.
* **D4:** `README.md` created with project instructions and Design Notes.
* **D5:** Screen recording of order creation, rollback, and manual retry.