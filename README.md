# AapniDukan - Full-Stack E-Commerce Platform

A modern, responsive, full-featured e-commerce website inspired by Indian shopping platforms like Flipkart, built with Next.js 14, Express.js, and PostgreSQL.

## Features

### Customer Features
- **Homepage** with hero banners, categories, deals of the day, trending products, best sellers
- **Product Listing** with filters (category, brand, price, rating, discount) and sorting
- **Product Details** with images, variants, reviews, related products
- **Shopping Cart** with quantity controls, save for later, price summary
- **Multi-step Checkout** (Login → Address → Summary → Payment → Confirmation)
- **Payment Options**: UPI, Credit/Debit Card, Net Banking, Cash on Delivery, Wallet
- **User Account** with orders, wishlist, addresses, notifications
- **Order Tracking** with real-time status updates
- **Search** with autocomplete suggestions
- **Wishlist** management

### Seller Features
- Seller registration and dashboard
- Product management (add, edit, delete)
- Order management
- Sales analytics

### Admin Features
- Dashboard with statistics and charts
- User management
- Seller management
- Product management
- Category & Brand management
- Order management
- Coupon management
- Banner management
- Review moderation

## Tech Stack

- **Frontend**: Next.js 14 (App Router), React 18, TypeScript
- **Styling**: Tailwind CSS
- **State Management**: Zustand with persistence
- **Backend**: Node.js + Express.js
- **Database**: PostgreSQL
- **Authentication**: JWT (Access + Refresh tokens)
- **API**: RESTful API
- **Payments**: Mock payment integration

## Project Structure

```
aapnidukan/
├── frontend/                 # Next.js 14 frontend
│   ├── src/
│   │   ├── app/             # App Router pages
│   │   ├── components/      # React components
│   │   ├── lib/             # Utilities (API client, helpers)
│   │   ├── store/           # Zustand stores
│   │   └── styles/          # Global styles
│   └── package.json
├── backend/                  # Express.js backend
│   ├── src/
│   │   ├── config/          # Configuration
│   │   ├── controllers/     # Route controllers
│   │   ├── db/              # Database (migrations, seed)
│   │   ├── middleware/      # Express middleware
│   │   ├── routes/          # API routes
│   │   ├── validators/      # Zod validation schemas
│   │   └── index.ts         # Entry point
│   └── package.json
├── shared/                   # Shared TypeScript types
│   └── src/index.ts
└── package.json              # Root workspace package.json
```

## Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- npm or yarn

### Database Setup

1. Create a PostgreSQL database:
```sql
CREATE DATABASE aapnidukan;
```

2. Update database credentials in `backend/.env`:
```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=aapnidukan
DB_USER=postgres
DB_PASSWORD=aapnidukan-local-dev-only
```

### Installation

1. Install dependencies:
```bash
# From root directory
npm install

# This will install dependencies for all workspaces
```

2. Run database migrations:
```bash
npm run db:migrate
```

3. Seed the database with sample data:
```bash
npm run db:seed
```

### Development

Start both frontend and backend:
```bash
npm run dev
```

Or start individually:
```bash
# Frontend only (http://localhost:3000)
npm run dev:frontend

# Backend only (http://localhost:5000)
npm run dev:backend
```

### Production Build

```bash
npm run build
```

## Environment Variables

### Backend (.env)
```env
PORT=5000
NODE_ENV=development
DB_HOST=localhost
DB_PORT=5432
DB_NAME=aapnidukan
DB_USER=postgres
DB_PASSWORD=aapnidukan-local-dev-only
JWT_SECRET=your-super-secret-jwt-key
JWT_REFRESH_SECRET=your-refresh-secret
CORS_ORIGIN=http://localhost:3000
```

### Frontend (.env.local)
```env
NEXT_PUBLIC_API_URL=http://localhost:5000
NEXT_PUBLIC_APP_NAME=AapniDukan
NEXT_PUBLIC_APP_TAGLINE=Har Zaroorat, Ek Dukan
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/verify-otp` - Verify OTP
- `POST /api/auth/reset-password` - Reset password
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update profile

### Products
- `GET /api/products` - List products with filters
- `GET /api/products/featured` - Get featured products
- `GET /api/products/deal-of-day` - Get deal of day products
- `GET /api/products/:id` - Get product details
- `GET /api/categories` - Get all categories
- `GET /api/categories/:slug` - Get category by slug
- `GET /api/brands` - Get all brands
- `GET /api/banners` - Get banners
- `GET /api/products/search/suggestions` - Search autocomplete

### Cart
- `GET /api/cart` - Get user cart
- `POST /api/cart` - Add to cart
- `PUT /api/cart/:id` - Update cart item
- `DELETE /api/cart/:id` - Remove from cart
- `DELETE /api/cart` - Clear cart

### Wishlist
- `GET /api/wishlist` - Get wishlist
- `POST /api/wishlist` - Add to wishlist
- `DELETE /api/wishlist/:id` - Remove from wishlist
- `POST /api/wishlist/:id/move-to-cart` - Move to cart

### Orders
- `POST /api/orders` - Create order
- `GET /api/orders` - Get user orders
- `GET /api/orders/:id` - Get order details
- `POST /api/orders/:id/cancel` - Cancel order
- `GET /api/orders/:id/tracking` - Get order tracking
- `POST /api/orders/:orderId/returns` - Create return request

### Payments
- `POST /api/payments/process` - Process payment
- `GET /api/payments/:orderId` - Get payment status
- `POST /api/payments/callback` - Payment callback
- `POST /api/payments/:id/refund` - Initiate refund

### Addresses
- `GET /api/addresses` - Get addresses
- `POST /api/addresses` - Add address
- `PUT /api/addresses/:id` - Update address
- `DELETE /api/addresses/:id` - Delete address
- `PUT /api/addresses/:id/default` - Set default address

### Admin
- `GET /api/admin/dashboard` - Dashboard stats
- `GET /api/admin/users` - List users
- `PUT /api/admin/users/:id` - Update user
- `GET /api/admin/sellers` - List sellers
- `PUT /api/admin/sellers/:id/status` - Update seller status
- `GET /api/admin/products` - List products (admin)
- `PUT /api/admin/products/:id` - Update product status
- `GET /api/admin/orders` - List orders (admin)
- `PUT /api/admin/orders/:id/status` - Update order status
- `GET/POST/PUT/DELETE /api/admin/coupons` - Coupon management
- `GET/POST/PUT/DELETE /api/admin/banners` - Banner management
- `GET/PUT /api/admin/reviews` - Review management
- `GET/POST/PUT/DELETE /api/admin/categories` - Category management
- `GET/POST/PUT/DELETE /api/admin/brands` - Brand management

### Seller
- `GET /api/seller/profile` - Get seller profile
- `PUT /api/seller/profile` - Update seller profile
- `GET /api/seller/products` - List seller products
- `POST /api/seller/products` - Create product
- `PUT /api/seller/products/:id` - Update product
- `DELETE /api/seller/products/:id` - Delete product
- `GET /api/seller/orders` - List seller orders
- `PUT /api/seller/orders/:id/status` - Update order status
- `GET /api/seller/stats` - Get seller stats

## Database Schema

The application uses the following main tables:
- `users` - Customer, seller, and admin accounts
- `sellers` - Seller profiles
- `categories` - Product categories (hierarchical)
- `brands` - Product brands
- `products` - Products
- `product_variants` - Product variants (size, color, etc.)
- `product_images` - Product images
- `product_reviews` - Product reviews and ratings
- `cart_items` - Shopping cart items
- `wishlist_items` - Wishlist items
- `addresses` - User addresses
- `orders` - Orders
- `order_items` - Order line items
- `order_tracking` - Order status history
- `payments` - Payment records
- `coupons` - Discount coupons
- `notifications` - User notifications
- `banners` - Promotional banners

## License

MIT License - feel free to use this for your own projects!

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

## Support

For support, email support@aapnidukan.com

## Security and local configuration

Copy each .env.example to the corresponding local .env (backend) or .env.local (frontend). The included development values and seeded accounts are for local demonstrations only; replace all secrets, passwords and demo accounts before production use. Never commit real environment files or credentials.


## Project status

AapniDukan is a personal learning and demonstration project for full-stack e-commerce development. It is not a production-ready commerce service. The sample accounts and development-only credentials are for a local demo. Use your own secure credentials and test all functionality before deployment. Third-party dependencies and externally hosted assets are subject to their own licenses and terms.


### Local demo security

Only use fictional data on this local demo. Production backend startup is intentionally disabled until real verification and payment gateways are implemented. Local OTP logging is opt-in (DEMO_LOG_OTP=true); no real OTP delivery occurs. Docker ports bind to loopback by default. Mock payments do not transfer money.

The legacy lint toolchain has been replaced with TypeScript typechecking (npm run lint); the development launcher uses Node directly. Build the shared workspace before checking the backend.
