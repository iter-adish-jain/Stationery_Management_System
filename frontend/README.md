# Antigravity Stationery Management System (Frontend)

Welcome to the frontend application for the College/University **Stationery Management System**. This application is built using **ReactJS (React 19)**, **Vite**, **Axios**, and **Lucide React** icons. It features a modern, responsive user interface designed for student stationery request fulfillment and administrator inventory management.

---

## 🛠️ Tech Stack & Architecture

- **Framework:** ReactJS (Functional Components + Hooks)
- **Routing:** React Router DOM v6
- **State Management:** React Context API (`AuthContext`)
- **HTTP Client:** Axios (configured with interceptors)
- **Styling:** Vanilla CSS Custom Variables (Dark-themed, fully responsive)
- **Icons:** Lucide React

---

## 🚀 Getting Started

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) installed (v18+ recommended).

### Installation
1. Navigate to the `frontend` folder:
   ```bash
   cd frontend
   ```
2. Install the dependencies:
   ```bash
   npm install
   ```

### Running Locally (Development Mode)
To start the Vite development server:
```bash
npm run dev
```
By default, the application will run at [http://localhost:5173](http://localhost:5173).

---

## ⚙️ Backend Services Configuration

The frontend integrates directly with the pre-existing backend microservices through the **API Gateway**.

* **Base API URL:** `http://localhost:8082`
* **Required Backend Services:**
  1. **Service Registry (Eureka):** Discovery server running on port `8761`.
  2. **Config Server:** Centralized configuration service.
  3. **API Gateway:** Routes all requests downstream on port `8082`.
  4. **Auth Service:** Authenticates and registers users.
  5. **Inventory Service:** Manages stationery items.
  6. **Request Service:** Handles student requests and deducts inventory on approvals.

---

## 🔑 Authentication & Authorization Flow

### 1. Registration
- Students and Administrators register with their **Name**, **Email**, **Role**, and **Password**.
- Email validation is enforced (matching standard email syntax).
- Role options are: `STUDENT` or `ADMIN`.

### 2. Login & Token Storage
- Upon successful login, the backend returns a JSON payload containing:
  ```json
  {
    "token": "eyJhbG...",
    "role": "STUDENT"
  }
  ```
- The frontend stores the `token` and `role` directly in `localStorage` under keys `token` and `role`.
- In `AuthContext`, the JWT token is parsed client-side using a pure JavaScript Base64 decode function to extract claims, such as:
  - `userId` (the student's database identifier)
  - `sub` (user's email address)
  - `exp` (token expiration time)

### 3. API Interceptor & Protected Routes
- **Request Interceptor:** Axios automatically adds the `Authorization: Bearer <JWT_TOKEN>` header to all outgoing requests if a token exists in `localStorage`.
- **Response Interceptor:** If the backend returns a `401 Unauthorized` status code, the frontend clears the stored credentials and redirects the user to `/login`.
- **Protected Routes:** The `<ProtectedRoute>` component restricts page access. Trying to access `/admin/*` without an `ADMIN` role or `/student/*` without a `STUDENT` role redirects the user to `/unauthorized`.

---

## 👥 Roles & Features

### 👨‍💼 ADMIN (Administrator)
- **Admin Dashboard:** View real-time analytics (Total Items, Low Stock Warnings, Pending Requests, Approved Requests) alongside recent action feeds.
- **Inventory Management:** 
  - Paginated list of stationery items (20 per page).
  - Sort items by Name, Category, or Quantity.
  - Interactive overlay Modal to **Add** or **Edit** stationery items with input validation.
  - Low-stock badge warnings for items where `availableQuantity <= minimumQuantity`.
  - **Delete** stationery items.
- **Request Management:** View all students' requests, and **Approve** or **Reject** them. Approvals invoke the backend `deduct` service to subtract stock automatically.

### 🧑‍🎓 STUDENT (Student)
- **Student Dashboard:** View request history summary metrics (total, pending, approved, and rejected requests) and check the status of recent submissions.
- **Stationery Catalog:** 
  - Browse available stationery items in a modern grid view.
  - Filter items by Category (e.g. `PAPER`, `PEN`, `PENCIL`, `NOTEBOOK`, `FILE`, `MARKER`, `OTHER`).
  - View real-time stock availability.
- **Bulk Request Cart:** Add multiple stationery items to a floating cart, adjust quantities (within available stock limits), and submit them together in a single bulk request transaction.
- **My Requests:** View all personal requests and filter them by status (`PENDING`, `APPROVED`, `REJECTED`).

---

## 📦 Building for Production

To compile and optimize the application for production deployment:
```bash
npm run build
```
This builds static assets into the `dist/` folder which can be served by Nginx, Apache, or static hosting providers.
