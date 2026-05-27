
# MediGo - Backend API 💊

**"Your Trusted Online Medicine Shop Backend"**

[![API Server](https://img.shields.io/badge/API_Server-vercel.app-000?style=for-the-badge&logo=vercel)](https://medigo-server-1.vercel.app)
[![Frontend](https://img.shields.io/badge/Frontend-medigo1.vercel.app-000?style=for-the-badge&logo=vercel)](https://medigo1.vercel.app)

---

## 📋 API Overview

This is the backend API for MediGo, an e-commerce platform for OTC medicines. Built with Node.js, Express, and MongoDB, featuring **Better Auth** for secure authentication.

### Base URL
```
https://medigo-server-1.vercel.app/api
```

### Local Development
```
http://localhost:5000/api
```

---

## 🛠️ Tech Stack

| Category | Technology |
|----------|------------|
| Runtime | Node.js |
| Framework | Express.js |
| Database | MongoDB with Mongoose |
| Authentication | Better Auth |
| Password Hashing | bcryptjs |
| Validation | Zod |
| Deployment | Vercel |

---

## 🗄️ Database Schema

### Users Collection
```javascript
{
  name: String,
  email: String (unique),
  password: String (hashed),
  role: ['customer', 'seller', 'admin'],
  isBanned: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

### Categories Collection
```javascript
{
  name: String,
  description: String,
  createdAt: Date
}
```

### Medicines Collection
```javascript
{
  name: String,
  category: ObjectId (ref: Category),
  price: Number,
  stock: Number,
  manufacturer: String,
  sellerId: ObjectId (ref: User),
  createdAt: Date,
  updatedAt: Date
}
```

### Orders Collection
```javascript
{
  orderId: String (unique),
  customerId: ObjectId (ref: User),
  items: [{
    medicineId: ObjectId,
    quantity: Number,
    price: Number
  }],
  totalAmount: Number,
  status: ['placed', 'processing', 'shipped', 'delivered', 'cancelled'],
  shippingAddress: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    phone: String
  },
  createdAt: Date,
  updatedAt: Date
}
```

### Reviews Collection
```javascript
{
  medicineId: ObjectId (ref: Medicine),
  customerId: ObjectId (ref: User),
  rating: Number (1-5),
  comment: String,
  createdAt: Date
}
```

---

## 🔌 API Endpoints

### Authentication (Better Auth)

| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| POST | `/api/auth/register` | Register new user | Public |
| POST | `/api/auth/login` | Login with email/password | Public |
| POST | `/api/auth/logout` | Logout user | Private |
| GET | `/api/auth/session` | Get current session | Private |

### Users

| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| GET | `/api/users/profile` | Get user profile | Private |
| PUT | `/api/users/profile` | Update profile | Private |

### Medicines (Public Access)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/medicines` | Get all medicines (with filters) |
| GET | `/api/medicines/:id` | Get single medicine |
| GET | `/api/categories` | Get all categories |
| GET | `/api/medicines/category/:categoryId` | Get medicines by category |

### Orders

| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| POST | `/api/orders` | Create new order | Customer only |
| GET | `/api/orders` | Get user's orders | Customer/Seller/Admin |
| GET | `/api/orders/:id` | Get order details | Owner only |
| PATCH | `/api/orders/:id/cancel` | Cancel order | Customer only |

### Seller Management

| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| POST | `/api/seller/medicines` | Add new medicine | Seller only |
| PUT | `/api/seller/medicines/:id` | Update medicine | Owner seller |
| DELETE | `/api/seller/medicines/:id` | Delete medicine | Owner seller |
| GET | `/api/seller/medicines` | Get seller's medicines | Seller only |
| GET | `/api/seller/orders` | Get orders for seller's medicines | Seller only |
| PATCH | `/api/seller/orders/:id/status` | Update order status | Seller only |

### Admin Management

| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| GET | `/api/admin/users` | Get all users | Admin only |
| PATCH | `/api/admin/users/:id/ban` | Ban/unban user | Admin only |
| DELETE | `/api/admin/users/:id` | Delete user | Admin only |
| GET | `/api/admin/orders` | Get all orders | Admin only |
| GET | `/api/admin/medicines` | Get all medicines | Admin only |
| DELETE | `/api/admin/medicines/:id` | Delete any medicine | Admin only |
| POST | `/api/admin/categories` | Create category | Admin only |
| PUT | `/api/admin/categories/:id` | Update category | Admin only |
| DELETE | `/api/admin/categories/:id` | Delete category | Admin only |

### Reviews

| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| POST | `/api/reviews` | Add review for medicine | Customer only |
| GET | `/api/reviews/medicine/:medicineId` | Get reviews for medicine | Public |
| PUT | `/api/reviews/:id` | Update review | Owner only |
| DELETE | `/api/reviews/:id` | Delete review | Owner/Admin |

---

## 🔐 Authentication with Better Auth

Better Auth provides session-based authentication with enhanced security features.

### Register Request
```json
POST /api/auth/register
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "securepassword",
  "role": "customer"  // customer, seller, or admin
}
```

### Login Request
```json
POST /api/auth/login
{
  "email": "john@example.com",
  "password": "securepassword"
}
```

### Login Response
```json
{
  "success": true,
  "user": {
    "id": "user_id",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "customer"
  },
  "session": {
    "id": "session_id",
    "expiresAt": "2024-12-31T23:59:59.999Z"
  }
}
```

### Session Check
```http
GET /api/auth/session
Cookie: better-auth-session=session_token
```

---

## 📁 Project Structure

```
MediGo-server-side/
├── src/
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── medicine.controller.js
│   │   ├── order.controller.js
│   │   ├── seller.controller.js
│   │   ├── admin.controller.js
│   │   └── review.controller.js
│   ├── models/
│   │   ├── User.model.js
│   │   ├── Medicine.model.js
│   │   ├── Order.model.js
│   │   ├── Category.model.js
│   │   └── Review.model.js
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── medicine.routes.js
│   │   ├── order.routes.js
│   │   ├── seller.routes.js
│   │   ├── admin.routes.js
│   │   └── review.routes.js
│   ├── middleware/
│   │   ├── auth.middleware.js
│   │   ├── role.middleware.js
│   │   └── error.middleware.js
│   ├── utils/
│   │   ├── better-auth.config.js
│   │   └── db.js
│   └── server.js
├── .env
├── .gitignore
├── package.json
└── vercel.json
```

---

## 🚀 Local Setup

### Prerequisites
- Node.js (v16 or higher)
- MongoDB Atlas account or local MongoDB
- Git

### Installation Steps

```bash
# 1. Clone the repository
git clone https://github.com/tanvirislamakash2002/MediGo-server-side.git
cd MediGo-server-side

# 2. Install dependencies
npm install

# 3. Create .env file
cat > .env << EOF
PORT=5000
MONGODB_URI=your_mongodb_connection_string
BETTER_AUTH_SECRET=your_secret_key_here
BETTER_AUTH_URL=http://localhost:5000
CLIENT_URL=http://localhost:5173
EOF

# 4. Start development server
npm run dev

# For production build
npm start
```

### Environment Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `PORT` | Server port | `5000` |
| `MONGODB_URI` | MongoDB connection string | `mongodb+srv://...` |
| `BETTER_AUTH_SECRET` | Secret for session encryption | `random_string_32_chars+` |
| `BETTER_AUTH_URL` | Backend URL | `http://localhost:5000` |
| `CLIENT_URL` | Frontend URL (CORS) | `http://localhost:5173` |

---

## 📦 Available Scripts

```bash
npm run dev      # Start development server with hot reload
npm start        # Start production server
npm run build    # Build for production (if using TypeScript)
```

---

## 🔄 API Flow Examples

### Customer Creates Order
```
1. POST /api/auth/login (authenticate)
2. GET /api/medicines (browse products)
3. POST /api/orders (create order with items)
4. GET /api/orders/:id (track order)
```

### Seller Adds Medicine
```
1. POST /api/auth/login (as seller)
2. POST /api/seller/medicines (add new medicine)
3. GET /api/seller/medicines (view inventory)
4. PUT /api/seller/medicines/:id (update stock)
```

### Admin Manages Users
```
1. POST /api/auth/login (as admin)
2. GET /api/admin/users (view all users)
3. PATCH /api/admin/users/:id/ban (ban user)
```

---

## 🧪 Testing with cURL

### Register a new user
```bash
curl -X POST https://medigo-server-1.vercel.app/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"password123","role":"customer"}'
```

### Login
```bash
curl -X POST https://medigo-server-1.vercel.app/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}' \
  -c cookies.txt
```

### Get all medicines
```bash
curl -X GET https://medigo-server-1.vercel.app/api/medicines
```

### Create order (authenticated)
```bash
curl -X POST https://medigo-server-1.vercel.app/api/orders \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{"items":[{"medicineId":"medicine_id","quantity":2}],"shippingAddress":{"street":"123 Main St","city":"Dhaka","zipCode":"1200","phone":"01712345678"}}'
```

---

## 📊 Status Codes

| Code | Description |
|------|-------------|
| 200 | Success |
| 201 | Created successfully |
| 400 | Bad request (validation error) |
| 401 | Unauthorized (not logged in) |
| 403 | Forbidden (insufficient permissions) |
| 404 | Resource not found |
| 500 | Internal server error |

---

## 🌐 Deployment

The API is deployed on **Vercel** with automatic deployments from the main branch.

### Deployment Configuration (`vercel.json`)
```json
{
  "version": 2,
  "builds": [
    {
      "src": "src/server.js",
      "use": "@vercel/node"
    }
  ],
  "routes": [
    {
      "src": "/api/(.*)",
      "dest": "src/server.js"
    }
  ]
}
```

---

## 👨‍💻 Author

**Tanvir Islam Akash**

- GitHub: [@tanvirislamakash2002](https://github.com/tanvirislamakash2002)
- Frontend Repo: [MediGo-client-side](https://github.com/tanvirislamakash2002/MediGo-client-side)
- Backend Repo: [MediGo-server-side](https://github.com/tanvirislamakash2002/MediGo-server-side)

---

## 📄 License

This project is for educational purposes as part of a course submission.

---

## ⚠️ Disclaimer

This is a demo API for educational purposes only. Not intended for production medical transactions.

