# PixelMart — Backend API

A RESTful backend for PixelMart, a full-stack digital marketplace. Built with Node.js, Express 5, TypeScript, and MongoDB, providing authentication, role-based authorization, product management, order processing, payment integration, and AI-powered shopping assistance.

## Overview

PixelMart Backend powers the marketplace operations for three types of users:

- **Buyer:** Explore products, manage cart, purchase products, and submit reviews.
- **Seller:** Manage products and seller-related activities.
- **Admin:** Manage users, categories, seller applications, products, and marketplace operations.

The API follows a modular structure to keep business logic organized and maintainable.

## Features

### Authentication & Authorization
- Email and password authentication
- Google OAuth authentication
- Better Auth integration
- Session-based authentication
- Role-based access control
- Protected API routes
- Blocked-user verification

### User Management
- User profile management
- Profile image upload
- Seller profile management
- Store logo upload
- User blocking and unblocking

### Product Management
- Create and manage products
- Product image uploads
- Product approval workflow
- Product rejection with reason
- Public approved-product listing
- Product search, filtering, and sorting

### Seller Management
- Seller applications
- Application approval and rejection
- Seller-specific product management

### Shopping & Orders
- Shopping cart operations
- Order creation
- Product purchase processing
- Order management
- Purchase history

### Payment Integration
- Stripe payment integration
- Stripe webhook handling
- Payment status management
- Webhook-based payment processing

### Reviews
- Product reviews
- Buyer-based review management

### AI Shopping Assistant
- Google Gemini API integration
- AI-powered product recommendations
- Product-aware shopping assistance

### Security & Validation
- Zod request validation
- Authentication middleware
- Role-based authorization middleware
- Centralized error handling
- Environment variable validation
- Secure image upload handling

## Tech Stack

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express 5 | Backend framework |
| TypeScript | Type safety |
| MongoDB | Database |
| Better Auth | Authentication |
| Zod | Validation |
| Stripe | Payment processing |
| Cloudinary | Image storage |
| Google Gemini | AI integration |
| CORS | Cross-origin requests |

## Architecture

The backend uses a modular architecture.

```text
pixelmart-server/
├── src/
│   ├── config/
│   ├── middleware/
│   ├── modules/
│   │   ├── ai/
│   │   ├── cart/
│   │   ├── categories/
│   │   ├── orders/
│   │   ├── payments/
│   │   ├── products/
│   │   ├── reviews/
│   │   ├── seller-applications/
│   │   └── ...
│   ├── app.ts
│   ├── routes.ts
│   └── server.ts
├── .env
├── package.json
└── README.md
```

Each module separates responsibilities such as routes, controllers, services, and validation.

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/Amdad09/pixelmart-server.git
cd pixelmart-server
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root:

```env
NODE_ENV=development
PORT=5000

MONGODB_URI=your_mongodb_connection_string
DB_NAME=pixelmart

BETTER_AUTH_SECRET=your_auth_secret
BETTER_AUTH_URL=http://localhost:5000

CLIENT_URL=http://localhost:3000

GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret
STRIPE_CURRENCY=bdt

GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.1-flash-lite
```

Use the exact variable names and defaults defined in the current environment schema. Never commit real credentials to GitHub.

### 4. Run the development server

```bash
npm run dev
```

The API runs locally at:

```text
http://localhost:5000
```

## API Base URL

```text
/api
```

Main API areas include:

| Module | Responsibility |
|---|---|
| `/api/products` | Product operations |
| `/api/categories` | Category operations |
| `/api/users` | User and profile operations |
| `/api/cart` | Shopping cart |
| `/api/orders` | Order management |
| `/api/payments` | Payment processing |
| `/api/reviews` | Product reviews |
| `/api/ai` | AI shopping assistant |

Authentication endpoints are handled by Better Auth under `/api/auth`.

## Authentication Flow

PixelMart uses Better Auth for authentication.

The backend handles:
- User registration and login
- Google OAuth callbacks
- Session management
- User roles
- Authentication verification

Supported roles:

- `buyer`
- `seller`
- `admin`

Protected routes use authentication and role-verification middleware.

## Payment Flow

Stripe is used to process marketplace payments.

The backend handles payment creation and Stripe webhook events to update payment and order states.

Webhook endpoint:

```text
POST /api/payments/webhook
```

The webhook must receive the raw request body for Stripe signature verification.

## Image Uploads

Cloudinary is used for image storage.

Uploaded images support marketplace content such as:
- Product images
- Category images
- User profile images
- Seller store logos

## Deployment

Backend deployment: Render

Configure all required environment variables in the Render service dashboard.

Production URLs should be configured separately for the frontend and backend.

Google OAuth redirect URI:

```text
https://your-backend-domain.com/api/auth/callback/google
```

Stripe production webhook endpoint:

```text
https://your-backend-domain.com/api/payments/webhook
```

## Frontend Repository

[PixelMart Client](https://github.com/Amdad09/pixelmart-client)

## Developer

**Amdad**

- GitHub: [Amdad09](https://github.com/Amdad09)
- LinkedIn: [Connect on LinkedIn](https://www.linkedin.com/me/Amdadul09)

## License

This project is developed for educational and portfolio purposes.