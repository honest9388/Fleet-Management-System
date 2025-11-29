_Setup Instructions_

1. Install Requirements

Node.js (v18+)

MySQL Server (Workbench / XAMPP / Laragon)

2. Import Database

Open MySQL Workbench

Go to Server > Data Import

Select database/fleet_db.sql

Import into a new schema named fleet_db

3. Configure Environment

Create a file:

backend/.env


Paste:

PORT=4000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=fleet_db
DB_USER=root
DB_PASSWORD=
JWT_SECRET=supersecretjwtkey
UPLOAD_DIR=uploads

4. Install Dependencies
cd backend
npm install

cd ../frontend
npm install

5. Start Backend
cd backend
npm run dev


Backend runs on:
>> http://localhost:4000

6. Start Frontend
cd frontend
npm run dev