import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authenticateToken, authorizeRoles, AuthRequest } from '../middleware/auth';
import { validate, validateQuery } from '../middleware/validate';
import { asyncHandler } from '../middleware/errorHandler';
import * as authController from '../controllers/authController';
import * as productController from '../controllers/productController';
import * as cartController from '../controllers/cartController';
import * as wishlistController from '../controllers/wishlistController';
import * as orderController from '../controllers/orderController';
import * as paymentController from '../controllers/paymentController';
import * as addressController from '../controllers/addressController';
import * as notificationController from '../controllers/notificationController';
import * as adminController from '../controllers/adminController';
import * as sellerController from '../controllers/sellerController';
import { registerSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema, verifyOtpSchema, refreshTokenSchema, changePasswordSchema, updateProfileSchema } from '../validators/auth';
import { productFiltersSchema } from '../validators/product';
import { addToCartSchema, updateCartItemSchema, checkoutSchema, addressSchema, updateAddressSchema, orderFiltersSchema } from '../validators/order';

const router = Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, standardHeaders: true, legacyHeaders: false, message: {success: false, error: 'Too many authentication requests; try again later'} });

// Auth routes
router.post('/auth/register', authLimiter, validate(registerSchema), asyncHandler(authController.register));
router.post('/auth/login', authLimiter, validate(loginSchema), asyncHandler(authController.login));
router.post('/auth/logout', asyncHandler(authController.logout));
router.post('/auth/refresh', validate(refreshTokenSchema), asyncHandler(authController.refreshAccessToken));
router.post('/auth/forgot-password', authLimiter, validate(forgotPasswordSchema), asyncHandler(authController.forgotPassword));
router.post('/auth/verify-otp', authLimiter, validate(verifyOtpSchema), asyncHandler(authController.verifyOtp));
router.post('/auth/reset-password', authLimiter, validate(resetPasswordSchema), asyncHandler(authController.resetPassword));
router.post('/auth/send-otp', authLimiter, validate(forgotPasswordSchema), asyncHandler(authController.sendOtp));
router.post('/auth/verify-contact', authenticateToken, asyncHandler(authController.verifyEmailPhone));
router.post('/auth/change-password', authenticateToken, validate(changePasswordSchema), asyncHandler(authController.changePassword));
router.get('/auth/profile', authenticateToken, asyncHandler(authController.getProfile));
router.put('/auth/profile', authenticateToken, validate(updateProfileSchema), asyncHandler(authController.updateProfile));

// Product routes
router.get('/products', validateQuery(productFiltersSchema), asyncHandler(productController.getProducts));
router.get('/products/featured', asyncHandler(productController.getFeaturedProducts));
router.get('/products/deal-of-day', asyncHandler(productController.getDealOfDayProducts));
router.get('/products/search/suggestions', asyncHandler(productController.searchSuggestions));
router.get('/products/:id', asyncHandler(productController.getProductById));

// Category routes
router.get('/categories', asyncHandler(productController.getCategories));
router.get('/categories/:slug', asyncHandler(productController.getCategoryBySlug));

// Brand routes
router.get('/brands', asyncHandler(productController.getBrands));

// Banner routes
router.get('/banners', asyncHandler(productController.getBanners));

// Pincode check
router.get('/pincode/check', asyncHandler(productController.checkPincode));

// Cart routes (authenticated)
router.get('/cart', authenticateToken, asyncHandler(cartController.getCart));
router.post('/cart', authenticateToken, validate(addToCartSchema), asyncHandler(cartController.addToCart));
router.put('/cart/:cartItemId', authenticateToken, validate(updateCartItemSchema), asyncHandler(cartController.updateCartItem));
router.delete('/cart/:cartItemId', authenticateToken, asyncHandler(cartController.removeFromCart));
router.delete('/cart', authenticateToken, asyncHandler(cartController.clearCart));
router.post('/cart/:cartItemId/move-to-wishlist', authenticateToken, asyncHandler(cartController.moveToWishlist));

// Wishlist routes (authenticated)
router.get('/wishlist', authenticateToken, asyncHandler(wishlistController.getWishlist));
router.post('/wishlist', authenticateToken, asyncHandler(wishlistController.addToWishlist));
router.delete('/wishlist/:wishlistItemId', authenticateToken, asyncHandler(wishlistController.removeFromWishlist));
router.post('/wishlist/:wishlistItemId/move-to-cart', authenticateToken, asyncHandler(wishlistController.moveToCart));
router.delete('/wishlist', authenticateToken, asyncHandler(wishlistController.clearWishlist));

// Order routes (authenticated)
router.post('/orders', authenticateToken, validate(checkoutSchema), asyncHandler(orderController.createOrder));
router.get('/orders', authenticateToken, validateQuery(orderFiltersSchema), asyncHandler(orderController.getOrders));
router.get('/orders/:id', authenticateToken, asyncHandler(orderController.getOrderById));
router.post('/orders/:id/cancel', authenticateToken, asyncHandler(orderController.cancelOrder));
router.get('/orders/:id/tracking', authenticateToken, asyncHandler(orderController.getOrderTracking));
router.post('/orders/:orderId/returns', authenticateToken, asyncHandler(orderController.createReturn));

// Payment routes (authenticated)
router.post('/payments/process', authenticateToken, asyncHandler(paymentController.processPayment));
router.get('/payments/:orderId', authenticateToken, asyncHandler(paymentController.getPaymentStatus));
// No externally callable mock payment callback.
router.post('/payments/:paymentId/refund', authenticateToken, authorizeRoles('admin'), asyncHandler(paymentController.initiateRefund));

// Address routes (authenticated)
router.get('/addresses', authenticateToken, asyncHandler(addressController.getAddresses));
router.get('/addresses/:id', authenticateToken, asyncHandler(addressController.getAddressById));
router.post('/addresses', authenticateToken, validate(addressSchema), asyncHandler(addressController.createAddress));
router.put('/addresses/:id', authenticateToken, validate(updateAddressSchema), asyncHandler(addressController.updateAddress));
router.delete('/addresses/:id', authenticateToken, asyncHandler(addressController.deleteAddress));
router.put('/addresses/:id/default', authenticateToken, asyncHandler(addressController.setDefaultAddress));

// Notification routes (authenticated)
router.get('/notifications', authenticateToken, asyncHandler(notificationController.getNotifications));
router.get('/notifications/unread-count', authenticateToken, asyncHandler(notificationController.getUnreadCount));
router.put('/notifications/:id/read', authenticateToken, asyncHandler(notificationController.markAsRead));
router.put('/notifications/read-all', authenticateToken, asyncHandler(notificationController.markAllAsRead));
router.delete('/notifications/:id', authenticateToken, asyncHandler(notificationController.deleteNotification));

// Seller routes (seller role)
router.get('/seller/profile', authenticateToken, authorizeRoles('seller', 'admin'), asyncHandler(sellerController.getSellerProfile));
router.put('/seller/profile', authenticateToken, authorizeRoles('seller', 'admin'), asyncHandler(sellerController.updateSellerProfile));
router.get('/seller/products', authenticateToken, authorizeRoles('seller', 'admin'), asyncHandler(sellerController.getSellerProducts));
router.post('/seller/products', authenticateToken, authorizeRoles('seller', 'admin'), asyncHandler(sellerController.createSellerProduct));
router.put('/seller/products/:id', authenticateToken, authorizeRoles('seller', 'admin'), asyncHandler(sellerController.updateSellerProduct));
router.delete('/seller/products/:id', authenticateToken, authorizeRoles('seller', 'admin'), asyncHandler(sellerController.deleteSellerProduct));
router.get('/seller/orders', authenticateToken, authorizeRoles('seller', 'admin'), asyncHandler(sellerController.getSellerOrders));
router.put('/seller/orders/:id/status', authenticateToken, authorizeRoles('seller', 'admin'), asyncHandler(sellerController.updateSellerOrderStatus));
router.get('/seller/stats', authenticateToken, authorizeRoles('seller', 'admin'), asyncHandler(sellerController.getSellerStats));

// Admin routes (admin role)
router.get('/admin/dashboard', authenticateToken, authorizeRoles('admin'), asyncHandler(adminController.getDashboardStats));
router.get('/admin/users', authenticateToken, authorizeRoles('admin'), asyncHandler(adminController.getUsers));
router.put('/admin/users/:id', authenticateToken, authorizeRoles('admin'), asyncHandler(adminController.updateUser));
router.get('/admin/sellers', authenticateToken, authorizeRoles('admin'), asyncHandler(adminController.getSellers));
router.put('/admin/sellers/:id/status', authenticateToken, authorizeRoles('admin'), asyncHandler(adminController.updateSellerStatus));
router.get('/admin/products', authenticateToken, authorizeRoles('admin'), asyncHandler(adminController.getProductsAdmin));
router.put('/admin/products/:id', authenticateToken, authorizeRoles('admin'), asyncHandler(adminController.updateProductStatus));
router.get('/admin/orders', authenticateToken, authorizeRoles('admin'), asyncHandler(adminController.getOrdersAdmin));
router.put('/admin/orders/:id/status', authenticateToken, authorizeRoles('admin'), asyncHandler(adminController.updateOrderStatus));
router.get('/admin/coupons', authenticateToken, authorizeRoles('admin'), asyncHandler(adminController.getCoupons));
router.post('/admin/coupons', authenticateToken, authorizeRoles('admin'), asyncHandler(adminController.createCoupon));
router.put('/admin/coupons/:id', authenticateToken, authorizeRoles('admin'), asyncHandler(adminController.updateCoupon));
router.delete('/admin/coupons/:id', authenticateToken, authorizeRoles('admin'), asyncHandler(adminController.deleteCoupon));
router.get('/admin/banners', authenticateToken, authorizeRoles('admin'), asyncHandler(adminController.getBannersAdmin));
router.post('/admin/banners', authenticateToken, authorizeRoles('admin'), asyncHandler(adminController.createBanner));
router.put('/admin/banners/:id', authenticateToken, authorizeRoles('admin'), asyncHandler(adminController.updateBanner));
router.delete('/admin/banners/:id', authenticateToken, authorizeRoles('admin'), asyncHandler(adminController.deleteBanner));
router.get('/admin/reviews', authenticateToken, authorizeRoles('admin'), asyncHandler(adminController.getReviewsAdmin));
router.put('/admin/reviews/:id/status', authenticateToken, authorizeRoles('admin'), asyncHandler(adminController.updateReviewStatus));
router.get('/admin/categories', authenticateToken, authorizeRoles('admin'), asyncHandler(adminController.getCategoriesAdmin));
router.post('/admin/categories', authenticateToken, authorizeRoles('admin'), asyncHandler(adminController.createCategory));
router.put('/admin/categories/:id', authenticateToken, authorizeRoles('admin'), asyncHandler(adminController.updateCategory));
router.delete('/admin/categories/:id', authenticateToken, authorizeRoles('admin'), asyncHandler(adminController.deleteCategory));
router.get('/admin/brands', authenticateToken, authorizeRoles('admin'), asyncHandler(adminController.getBrandsAdmin));
router.post('/admin/brands', authenticateToken, authorizeRoles('admin'), asyncHandler(adminController.createBrand));
router.put('/admin/brands/:id', authenticateToken, authorizeRoles('admin'), asyncHandler(adminController.updateBrand));
router.delete('/admin/brands/:id', authenticateToken, authorizeRoles('admin'), asyncHandler(adminController.deleteBrand));

export default router;