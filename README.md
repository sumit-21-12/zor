Finance Dashboard API
A robust, logically structured backend system for managing financial records and generating dashboard summaries, featuring strict Role-Based Access Control (RBAC).

##  Tech Stack-
Runtime: Node.js
Framework: Express.js
Language: TypeScript
Database: PostgreSQL (via Neon)
ORM: Prisma 
Security & Auth: JSON Web Tokens (JWT) & bcrypt
Validation: Manual TypeScript checks / Zod 


 ##  Setup Process:-

1. Clone the repository and install dependencies:-
      git clone <repository_url>
      cd <project_folder>
      npm install
2. Configure Environment Variables:
Create a .env file in the root directory and add the following:
        DATABASE_URL="postgresql://username:password@localhost:5432/dbname"
        JWT_SECRET="your_jwt_secret"
3. Setup the Database:
Apply the Prisma schema to your database to create the necessary tables:
        npx prisma migrate dev --name init
        npx prisma generate
4. Start the Development Server:
        npm run dev

 ##  Role-Based Access Control (RBAC):-
 
The system relies on strict role enforcement to protect financial data:

ADMIN: Full system access. Can manage users, create/edit/delete financial records, and view all data.

ANALYST: Read-only data access. Can view lists of financial records and all dashboard analytics, but cannot modify records or manage users.

VIEWER: Restricted dashboard access. Can only view aggregated summary data (totals, trends). Cannot view raw transaction lists or manage users.

Note: All new registrations default to the VIEWER role for security.


##  API Documentation
All protected routes require an Authorization header formatted as: Bearer <token>

1. Authentication
POST /api/auth/signup - Register a new user (Defaults to VIEWER, returns token).
POST /api/auth/login - Authenticate and receive a JWT.

2. User Management (ADMIN Only)
GET /api/user - List all users.

POST /api/user - Create a user with a specific role.

PATCH /api/user/:id/role - Upgrade/Downgrade a user's role.

PATCH /api/user/:id/status - Activate/Deactivate a user (Soft delete).

PATCH /api/user/:id - Soft delete a user by setting isDeleted = true instead of permanently removing them.

3. Financial Records
GET /api/records - List all transactions (VIEWER, ANALYST, ADMIN).

GET /api/records/:id - Get a specific transaction (VIEWER, ANALYST, ADMIN).

POST /api/records - Create a transaction (ADMIN).

PATCH /api/records/:id - Update a transaction (ADMIN).

DELETE /api/records/:id - Delete a transaction (ADMIN).

4. Dashboard Analytics
GET /api/dashboard/summary - Get total income, expenses, and net balance (VIEWER, ANALYST, ADMIN).

GET /api/dashboard/categories - Get expenses grouped by category (VIEWER, ANALYST, ADMIN).

GET /api/dashboard/trends - Get timeline data for charts (VIEWER, ANALYST, ADMIN).

GET /api/dashboard/recent - Get the last 5 transactions (VIEWER, ANALYST, ADMIN).

GET /api/dashboard/insights - Advanced metrics like largest expense and averages (ANALYST, ADMIN).

(Dashboard endpoints support optional ?startDate and ?endDate query parameters).


## 🗄️ Database Design

### User
- **id** (String, UUID) — Primary Key  
- **email** (String) — Unique identifier for login  
- **passwordHash** (String) — Stores bcrypt-hashed password (never plain text)  
- **role** (Enum) — ['VIEWER', 'ANALYST', 'ADMIN'] (Default: VIEWER)  
- **isActive** (Boolean) — Indicates if the account is active (Default: true)  
- **isDeleted** (Boolean) — Indicates if the account is soft-deleted (Default: false)  
- **createdAt** (DateTime) — Timestamp of account creation (Default: now())  

### Transaction
- **id** (String, UUID) — Primary Key  
- **amount** (Float) — Monetary value of the transaction  
- **type** (Enum) — ['INCOME', 'EXPENSE']  
- **category** (String) — e.g., "Software", "Salary", "Office Supplies"  
- **date** (DateTime) — Date when the transaction occurred (ISO 8601 format)  
- **notes** (String, Nullable) — Optional additional details  
- **userId** (String, UUID) — Foreign Key referencing `User.id`  
- **createdAt** (DateTime) — Timestamp when record was created (Default: now())  

## 🔗 Relationships

- One User can create multiple Transactions
- Each Transaction is linked to a single User via `createdBy`

User (1) ──────── (N) Transaction

##  Tradeoffs Considered
 
Relational DB (PostgreSQL) vs. NoSQL (MongoDB): * Choice: PostgreSQL.

Tradeoff: While NoSQL is faster to set up initially, a finance dashboard requires strict schema validation, ACID compliance, and relational joins (Users to Transactions). SQL is significantly safer for money-related data.

Database Aggregation vs. In-Memory Calculation: * Choice: Database Aggregation (Prisma.groupBy).

Tradeoff: For the dashboard summaries, calculating totals in the database is drastically faster and uses less server memory than fetching all records and running reduce() in JavaScript. The tradeoff is slightly more complex backend code.

Stateless JWTs vs. Session Tokens:

Choice: Stateless JWTs.

Tradeoff: JWTs allow the API to remain perfectly stateless and fast, as the server doesn't need to check the database on every request to verify login status. The tradeoff is that a compromised token cannot be instantly revoked without implementing a complex Redis blacklist. We mitigated this by setting a standard 24-hour expiration.