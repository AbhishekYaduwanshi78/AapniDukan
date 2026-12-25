'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronLeftIcon, ChevronRightIcon, StarIcon, TruckIcon, ArrowPathIcon as RotateCcwIcon, ShieldCheckIcon, ChatBubbleLeftRightIcon, MapPinIcon, MinusIcon, PlusIcon, HeartIcon, ShoppingCartIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { clsx } from 'clsx';
import { api } from '@/lib/api';
import { formatPrice } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { ProductCard } from '@/components/product/ProductCard';
import { useCartStore } from '@/store/cartStore';
import { useWishlistStore } from '@/store/wishlistStore';
import { useAuthStore } from '@/store/authStore';
import toast from 'react-hot-toast';

export default function ProductPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params.slug as string;

  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState<any>(null);
  const [quantity, setQuantity] = useState(1);
  const [showImageModal, setShowImageModal] = useState(false);
  const [showPincodeModal, setShowPincodeModal] = useState(false);
  const [pincode, setPincode] = useState('');
  const [pincodeResult, setPincodeResult] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'description' | 'specs' | 'reviews'>('description');

  const { addToCart, items: cartItems } = useCartStore();
  const { addToWishlist, isInWishlist } = useWishlistStore();
  const { isAuthenticated } = useAuthStore();

  const inCart = cartItems.some(item => item.variant.id === selectedVariant?.id);
  const inWishlist = product && isInWishlist(product.id, selectedVariant?.id);

  useEffect(() => {
    fetchProduct();
  }, [slug]);

  const fetchProduct = async () => {
    try {
      const response = await api.get(`/products/${slug}`);
      setProduct(response.data.data.product);
      if (response.data.data.product.variants.length > 0) {
        setSelectedVariant(response.data.data.product.variants[0]);
      }
    } catch (error) {
      console.error('Failed to fetch product:', error);
      router.push('/404');
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = async () => {
    if (!selectedVariant) return;

    if (!isAuthenticated) {
      toast.error('Please login to add items to cart');
      return;
    }

    try {
      await addToCart(selectedVariant.id, quantity);
      toast.success('Added to cart!');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to add to cart');
    }
  };

  const handleBuyNow = async () => {
    if (!selectedVariant) return;

    if (!isAuthenticated) {
      toast.error('Please login to buy now');
      return;
    }

    try {
      await addToCart(selectedVariant.id, quantity);
      router.push('/checkout');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to add to cart');
    }
  };

  const handleToggleWishlist = async () => {
    if (!product) return;

    if (!isAuthenticated) {
      toast.error('Please login to add to wishlist');
      return;
    }

    try {
      await addToWishlist(product.id, selectedVariant?.id);
      toast.success(inWishlist ? 'Removed from wishlist' : 'Added to wishlist');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to update wishlist');
    }
  };

  const checkPincode = async () => {
    if (!pincode.match(/^\d{6}$/)) {
      toast.error('Please enter a valid 6-digit pincode');
      return;
    }

    try {
      const response = await api.get(`/pincode/check?pincode=${pincode}`);
      setPincodeResult(response.data.data);
    } catch (error) {
      toast.error('Failed to check delivery');
    }
  };

  const images = product?.images?.length > 0 
    ? product.images.map((img: any) => img.url) 
    : product?.variant?.images || ['https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=400'];

  const hasDiscount = product?.variant?.compareAtPrice && product.variant.compareAtPrice > product.variant.price;
  const discountPercent = hasDiscount 
    ? Math.round(((product.variant.compareAtPrice - product.variant.price) / product.variant.compareAtPrice) * 100)
    : product?.discountPercent || 0;

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-2 gap-8">
          <div className="aspect-square bg-gray-200 animate-pulse rounded-2xl" />
          <div className="space-y-4">
            <div className="h-4 w-1/4 bg-gray-200 animate-pulse rounded" />
            <div className="h-8 w-3/4 bg-gray-200 animate-pulse rounded" />
            <div className="h-6 w-1/2 bg-gray-200 animate-pulse rounded" />
            <div className="h-4 w-1/3 bg-gray-200 animate-pulse rounded" />
            <div className="h-12 w-full bg-gray-200 animate-pulse rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">Product not found</h1>
        <Link href="/" className="text-primary-600 hover:underline">Go back home</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-100" aria-label="Breadcrumb">
        <div className="container mx-auto px-4 py-3">
          <ol className="flex items-center gap-2 text-sm text-gray-500 flex-wrap">
            <li><Link href="/" className="hover:text-primary-600">Home</Link></li>
            <li className="text-gray-300">/</li>
            <li><Link href="/categories" className="hover:text-primary-600">Categories</Link></li>
            <li className="text-gray-300">/</li>
            <li><Link href={`/category/${product.category.slug}`} className="hover:text-primary-600">{product.category.name}</Link></li>
            <li className="text-gray-300">/</li>
            <li className="text-gray-900 font-medium truncate max-w-[200px]">{product.name}</li>
          </ol>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-2 gap-8 mb-8">
          <div className="space-y-4">
            <div className="relative aspect-square rounded-2xl overflow-hidden bg-gray-100">
              <Image
                src={images[selectedImage]}
                alt={product.name}
                fill
                className="object-cover"
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
              {hasDiscount && (
                <Badge variant="danger" className="absolute top-4 left-4 text-lg px-3 py-1">
                  {discountPercent}% OFF
                </Badge>
              )}
              {product.isDealOfDay && (
                <Badge variant="danger" className="absolute top-4 right-4 flex items-center gap-1">
                  <span className="text-lg">⚡</span>
                  Deal of the Day
                </Badge>
              )}
            </div>
            <div className="flex gap-2 overflow-x-auto pb-2">
              {images.map((img: string, index: number) => (
                <button
                  key={index}
                  onClick={() => setSelectedImage(index)}
                  className={clsx(
                    'relative w-20 h-20 flex-shrink-0 rounded-lg overflow-hidden border-2 transition-colors',
                    selectedImage === index ? 'border-primary-600' : 'border-transparent hover:border-gray-300'
                  )}
                  aria-label={`View image ${index + 1}`}
                  aria-current={selectedImage === index ? 'true' : 'false'}
                >
                  <Image src={img} alt={`${product.name} ${index + 1}`} fill className="object-cover" sizes="80px" />
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <p className="text-sm text-gray-500 mb-1">{product.brand}</p>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900">{product.name}</h1>
              <div className="flex items-center gap-4 mt-3">
                <div className="flex items-center gap-1">
                  <StarIcon className="h-5 w-5 text-yellow-500 fill-current" />
                  <span className="font-medium">{product.rating.toFixed(1)}</span>
                  <span className="text-gray-500">({product.reviewCount} reviews)</span>
                </div>
              </div>
            </div>

            <div className="flex items-baseline gap-3 flex-wrap">
              <span className="text-3xl font-bold text-gray-900">{formatPrice(product.variant.price)}</span>
              {hasDiscount && (
                <span className="text-xl text-gray-400 line-through">{formatPrice(product.variant.compareAtPrice)}</span>
              )}
              {hasDiscount && (
                <Badge variant="danger" className="text-base px-3 py-1">{discountPercent}% OFF</Badge>
              )}
            </div>

            <div className="flex items-center gap-4 text-sm text-gray-600 border-t border-b border-gray-200 py-4">
              <div className="flex items-center gap-2">
                <TruckIcon className="h-5 w-5 text-primary-600" />
                <span>Free delivery over ₹500</span>
              </div>
              <div className="flex items-center gap-2">
                <RotateCcwIcon className="h-5 w-5 text-primary-600" />
                <span>30-day easy returns</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheckIcon className="h-5 w-5 text-primary-600" />
                <span>Authentic products</span>
              </div>
            </div>

            <div className="space-y-3">
              <label className="label">Select Variant</label>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((variant: any) => (
                  <button
                    key={variant.id}
                    onClick={() => {
                      setSelectedVariant(variant);
                      setQuantity(1);
                    }}
                    className={clsx(
                      'px-4 py-2 rounded-lg border text-sm font-medium transition-all',
                      selectedVariant?.id === variant.id
                        ? 'border-primary-600 bg-primary-50 text-primary-700'
                        : 'border-gray-300 bg-white text-gray-700 hover:border-primary-300'
                    )}
                    disabled={variant.stock === 0}
                  >
                    {variant.name} {variant.attributes && Object.values(variant.attributes).join(', ')}
                    {variant.stock === 0 && <span className="ml-2 text-red-500">(Out of stock)</span>}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-4">
              <label className="label mb-0">Quantity</label>
              <div className="flex items-center border border-gray-300 rounded-lg">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-l-lg transition-colors"
                  disabled={quantity <= 1}
                  aria-label="Decrease quantity"
                >
                  <MinusIcon className="h-5 w-5" />
                </button>
                <input
                  type="number"
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Math.min(selectedVariant?.stock || 99, parseInt(e.target.value) || 1)))}
                  className="w-16 text-center border-x border-gray-300 focus:outline-none"
                  min="1"
                  max={selectedVariant?.stock || 99}
                />
                <button
                  onClick={() => setQuantity(Math.min(selectedVariant?.stock || 99, quantity + 1))}
                  className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-r-lg transition-colors"
                  disabled={quantity >= (selectedVariant?.stock || 99)}
                  aria-label="Increase quantity"
                >
                  <PlusIcon className="h-5 w-5" />
                </button>
              </div>
              <span className="text-sm text-gray-500">Available: {selectedVariant?.stock || 0}</span>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-gray-200">
              <Button
                variant={inCart ? 'secondary' : 'primary'}
                className="flex-1"
                onClick={handleAddToCart}
                disabled={!selectedVariant || selectedVariant.stock === 0 || inCart}
              >
                {inCart ? (
                  <>
                    <ShoppingCartIcon className="h-5 w-5" />
                    Added to Cart
                  </>
                ) : selectedVariant?.stock === 0 ? (
                  'Out of Stock'
                ) : (
                  <>
                    <ShoppingCartIcon className="h-5 w-5" />
                    Add to Cart
                  </>
                )}
              </Button>
              <Button variant="primary" className="flex-1" onClick={handleBuyNow} disabled={!selectedVariant || selectedVariant.stock === 0}>
                <ShoppingCartIcon className="h-5 w-5" />
                Buy Now
              </Button>
            </div>

            <div className="flex items-center gap-4">
              <button
                onClick={handleToggleWishlist}
                className={clsx(
                  'p-3 rounded-lg border transition-colors',
                  inWishlist
                    ? 'border-red-500 bg-red-50 text-red-600'
                    : 'border-gray-300 hover:border-primary-300 hover:bg-primary-50 text-gray-600'
                )}
                aria-label={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
              >
                <HeartIcon className={clsx('h-6 w-6', inWishlist ? 'fill-current' : '')} />
              </button>
              <button
                onClick={() => setShowPincodeModal(true)}
                className="flex items-center gap-2 p-3 rounded-lg border border-gray-300 hover:bg-gray-50 text-gray-600 transition-colors"
              >
                <MapPinIcon className="h-5 w-5" />
                <span>Check delivery</span>
              </button>
              <button className="flex items-center gap-2 p-3 rounded-lg border border-gray-300 hover:bg-gray-50 text-gray-600 transition-colors">
                <ChatBubbleLeftRightIcon className="h-5 w-5" />
                <span>Share</span>
              </button>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-200 pt-8">
          <div className="border-b border-gray-200 mb-8">
            <nav className="flex gap-8" aria-label="Product tabs">
              {[
                { id: 'description', label: 'Description', icon: '📝' },
                { id: 'specs', label: 'Specifications', icon: '⚙️' },
                { id: 'reviews', label: `Reviews (${product.reviewCount})`, icon: '⭐' },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={clsx(
                    'py-4 px-1 border-b-2 font-medium text-sm transition-colors',
                    activeTab === tab.id
                      ? 'border-primary-600 text-primary-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>

          {activeTab === 'description' && (
            <div className="prose max-w-none text-gray-700">
              <p className="whitespace-pre-wrap">{product.description}</p>
            </div>
          )}

          {activeTab === 'specs' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {product.variant?.attributes && Object.entries(product.variant.attributes).map(([key, value]) => (
                <div key={key} className="bg-white p-4 rounded-lg border border-gray-200">
                  <dt className="font-medium text-gray-900">{key}</dt>
                  <dd className="text-gray-600 mt-1">{value as string}</dd>
                </div>
              ))}
              {Object.keys(product.variant?.attributes || {}).length === 0 && (
                <p className="text-gray-500 col-span-2">No specifications available</p>
              )}
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="space-y-6">
              {product.reviews?.length > 0 ? (
                product.reviews.map((review: any) => (
                  <div key={review.id} className="bg-white p-6 rounded-lg border border-gray-200">
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-600 font-medium">
                        {review.user_name?.charAt(0) || 'U'}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium text-gray-900">{review.user_name}</p>
                            <p className="text-sm text-gray-500">{new Date(review.created_at).toLocaleDateString('en-IN')}</p>
                          </div>
                          <div className="flex items-center gap-1">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <StarIcon
                                key={i}
                                className={clsx('h-4 w-4', i < review.rating ? 'text-yellow-500 fill-current' : 'text-gray-300')}
                              />
                            ))}
                          </div>
                        </div>
                        {review.title && <p className="font-medium text-gray-900 mt-2">{review.title}</p>}
                        {review.comment && <p className="text-gray-600 mt-1">{review.comment}</p>}
                        {review.is_verified_purchase && (
                          <Badge variant="success" className="mt-2 text-xs">Verified Purchase</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-12">
                  <StarIcon className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No reviews yet</h3>
                  <p className="text-gray-500">Be the first to review this product!</p>
                </div>
              )}
            </div>
          )}

          {product.relatedProducts?.length > 0 && (
            <div className="mt-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">You May Also Like</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {product.relatedProducts.map((related: any) => (
                  <ProductCard
                    key={related.id}
                    id={related.id}
                    name={related.name}
                    slug={related.slug}
                    brand={related.brand}
                    price={related.variant.price}
                    compareAtPrice={related.variant.compareAtPrice}
                    discountPercent={related.discountPercent}
                    rating={related.rating}
                    reviewCount={related.reviewCount}
                    image={related.variant.images[0] || 'https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=400'}
                    isFeatured={related.isFeatured}
                    isDealOfDay={related.isDealOfDay}
                    variantId={related.variant.id}
                    stock={related.variant.stock}
                    shortDescription={related.shortDescription}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <Modal isOpen={showImageModal} onClose={() => setShowImageModal(false)} size="xl" showCloseButton>
        <div className="relative aspect-square rounded-xl overflow-hidden">
          <Image
            src={images[selectedImage]}
            alt={product.name}
            fill
            className="object-cover"
            sizes="80vw"
          />
          <button
            onClick={() => setSelectedImage((prev) => (prev - 1 + images.length) % images.length)}
            className="absolute left-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/90 text-gray-700 hover:bg-white shadow-lg"
          >
            <ChevronLeftIcon className="h-6 w-6" />
          </button>
          <button
            onClick={() => setSelectedImage((prev) => (prev + 1) % images.length)}
            className="absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/90 text-gray-700 hover:bg-white shadow-lg"
          >
            <ChevronRightIcon className="h-6 w-6" />
          </button>
        </div>
      </Modal>

      <Modal isOpen={showPincodeModal} onClose={() => { setShowPincodeModal(false); setPincode(''); setPincodeResult(null); }} title="Check Delivery">
        <div className="space-y-4">
          <p className="text-gray-600">Enter your pincode to check delivery availability and estimated delivery time.</p>
          <Input
            label="Pincode"
            type="text"
            value={pincode}
            onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="Enter 6-digit pincode"
            maxLength={6}
          />
          <Button className="w-full" onClick={checkPincode} disabled={!pincode.match(/^\d{6}$/)}>
            Check
          </Button>
          {pincodeResult && (
            <div className={clsx('p-4 rounded-lg', pincodeResult.serviceable ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200')}>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xl">{pincodeResult.serviceable ? '✅' : '❌'}</span>
                <span className="font-medium">{pincodeResult.serviceable ? 'Delivery Available' : 'Delivery Not Available'}</span>
              </div>
              {pincodeResult.serviceable && (
                <div className="space-y-1 text-sm text-gray-700">
                  <p>Estimated delivery: {pincodeResult.estimatedDays} - {pincodeResult.estimatedDays + 2} business days</p>
                  <p className={pincodeResult.codAvailable ? 'text-green-600' : 'text-gray-500'}>
                    {pincodeResult.codAvailable ? '💵 Cash on Delivery available' : '💳 Prepaid orders only'}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}