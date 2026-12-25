'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  BoltIcon,
  FireIcon,
  ArrowTrendingUpIcon,
  TrophyIcon,
  SparklesIcon
} from '@heroicons/react/24/outline';
import { clsx } from 'clsx';
import { api } from '@/lib/api';
import { ProductCard, ProductCardSkeleton } from '@/components/product/ProductCard';
import { CategoryCard, CategoryCardSkeleton } from '@/components/product/CategoryCard';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { BannerSkeleton, CategorySkeleton, PageSkeleton, ProductListSkeleton } from '@/components/ui/Skeleton';

const categories = [
  { name: 'Mobiles & Tablets', slug: 'mobiles-tablets', icon: '📱', image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=200' },
  { name: 'Electronics', slug: 'electronics', icon: '💻', image: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?w=200' },
  { name: 'Laptops & Computers', slug: 'laptops-computers', icon: '🖥️', image: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=200' },
  { name: 'Fashion', slug: 'fashion', icon: '👗', image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=200' },
  { name: "Men's Clothing", slug: 'mens-clothing', icon: '👔', image: 'https://images.unsplash.com/photo-1593032465175-481ac7f401a0?w=200' },
  { name: "Women's Clothing", slug: 'womens-clothing', icon: '👚', image: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=200' },
  { name: 'Shoes & Footwear', slug: 'shoes-footwear', icon: '👟', image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=200' },
  { name: 'Beauty & Personal Care', slug: 'beauty-personal-care', icon: '💄', image: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=200' },
  { name: 'Home & Kitchen', slug: 'home-kitchen', icon: '🏠', image: 'https://images.unsplash.com/photo-1584269247416-217755068f99?w=200' },
  { name: 'Grocery', slug: 'grocery', icon: '🛒', image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=200' },
  { name: 'Furniture', slug: 'furniture', icon: '🛋️', image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=200' },
  { name: 'Books', slug: 'books', icon: '📚', image: 'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?w=200' },
  { name: 'Toys & Games', slug: 'toys-games', icon: '🧸', image: 'https://images.unsplash.com/photo-1558618047-3c8c76ca7d13?w=200' },
  { name: 'Sports & Fitness', slug: 'sports-fitness', icon: '⚽', image: 'https://images.unsplash.com/photo-1517649763962-0c623066013b?w=200' },
  { name: 'Accessories', slug: 'accessories', icon: '⌚', image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200' },
  { name: 'Offers & Deals', slug: 'offers-deals', icon: '🔥', image: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=200' },
];

const banners = [
  {
    id: 1,
    title: 'AapniDukan Grand Sale',
    subtitle: 'Up to 70% off on all categories',
    image: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=1920',
    link: '/category/offers-deals',
  },
  {
    id: 2,
    title: 'New Arrivals: Latest Smartphones',
    subtitle: 'Starting from ₹7,999',
    image: 'https://images.unsplash.com/photo-1598300042247-d088f8ab3a91?w=1920',
    link: '/category/mobiles-tablets',
  },
  {
    id: 3,
    title: 'Electronics Mega Sale',
    subtitle: 'Up to 50% off on TVs, Audio & more',
    image: 'https://images.unsplash.com/photo-1550009158-9cb5b8f6b401?w=1920',
    link: '/category/electronics',
  },
];

export default function HomePage() {
  const [featuredProducts, setFeaturedProducts] = useState<any[]>([]);
  const [dealOfDayProducts, setDealOfDayProducts] = useState<any[]>([]);
  const [bestSellers, setBestSellers] = useState<any[]>([]);
  const [trendingProducts, setTrendingProducts] = useState<any[]>([]);
  const [recommendedProducts, setRecommendedProducts] = useState<any[]>([]);
  const [loadedBanners, setLoadedBanners] = useState<(typeof banners)[number][]>([]);
  const [loading, setLoading] = useState(true);
  const [currentBanner, setCurrentBanner] = useState(0);

  useEffect(() => { void fetchData(); }, []);
  useEffect(() => {
    if(loadedBanners.length<2)return;
    const interval = setInterval(() => setCurrentBanner((prev) => (prev + 1) % loadedBanners.length), 5000);
    return () => clearInterval(interval);
  }, [loadedBanners.length]);

  const fetchData = async () => {
    try {
      const [featuredRes, dealRes, bestRes, trendingRes, recRes, bannersRes] = await Promise.all([
        api.get('/products/featured', { params: { limit: 8 } }),
        api.get('/products/deal-of-day', { params: { limit: 4 } }),
        api.get('/products', { params: { sortBy: 'rating_desc', limit: 8 } }),
        api.get('/products', { params: { sortBy: 'newest', limit: 8 } }),
        api.get('/products', { params: { limit: 8 } }),
        api.get('/banners', { params: { position: 'hero' } }),
      ]);

      setFeaturedProducts(featuredRes.data.data.products);
      setDealOfDayProducts(dealRes.data.data.products);
      setBestSellers(bestRes.data.data.products);
      setTrendingProducts(trendingRes.data.data.products);
      setRecommendedProducts(recRes.data.data.products);
      setLoadedBanners(bannersRes.data.data.banners.length > 0 ? bannersRes.data.data.banners : banners);
      setLoading(false);
    } catch (error) {
      console.error('Failed to fetch home data:', error);
      setLoadedBanners(banners);
      setLoading(false);
    }
  };

  const ProductSection = ({ title, icon: Icon, products, href, showViewAll = true, skeletonCount = 4 }: {title:string;icon:React.ElementType;products:any[];href:string;showViewAll?:boolean;skeletonCount?:number}) => {
    if (loading) {
      return (
        <section className="py-8" aria-labelledby={title.toLowerCase().replace(/\s+/g, '-')}>
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <Icon className="h-6 w-6 text-primary-600" />
                <h2 className="text-xl font-bold text-gray-900">{title}</h2>
              </div>
              <div className="h-6 w-32 bg-gray-200 animate-pulse rounded" />
            </div>
            <ProductListSkeleton count={skeletonCount} />
          </div>
        </section>
      );
    }

    return (
      <section className="py-8" aria-labelledby={title.toLowerCase().replace(/\s+/g, '-')}>
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Icon className="h-6 w-6 text-primary-600" />
              <h2 className="text-xl font-bold text-gray-900">{title}</h2>
            </div>
            {showViewAll && (
              <Link href={href} className="text-primary-600 hover:text-primary-700 text-sm font-medium flex items-center gap-1">
                View All
                <ChevronRightIcon className="h-4 w-4" />
              </Link>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {products.slice(0, 8).map((product: any) => {
    console.log("PRODUCT DATA:", product);
    console.log("PRODUCT NAME:", product.name);

    return (
              <ProductCard
                key={product.id}
                id={product.id}
                name={typeof product.name === 'string' ? product.name : product.name?.name ?? 'Unnamed Product'}
                slug={product.slug}
                brand={typeof product.brand === 'string' ? product.brand : product.brand?.name ?? 'Unknown Brand'}
                price={product.variant.price}
                compareAtPrice={product.variant.compareAtPrice}
                discountPercent={product.discountPercent}
                rating={product.rating}
                reviewCount={product.reviewCount}
                image={product.variant.images[0] || 'https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=400'}
                isFeatured={product.isFeatured}
                isDealOfDay={product.isDealOfDay}
                variantId={product.variant.id}
                stock={product.variant.stock}
                shortDescription={product.shortDescription}
              />
    );
})}
          </div>
        </div>
      </section>
    );
  };

  return (
    <div className="animate-fade-in">
      {!loading && loadedBanners.length > 0 && (
        <section className="relative" aria-label="Hero banner carousel">
          <div className="container mx-auto px-4">
            <div className="relative rounded-2xl overflow-hidden aspect-[16/5] md:aspect-[21/5]">
              {loadedBanners.map((banner, index) => (
                <div
                  key={banner.id}
                  className={clsx('absolute inset-0 transition-opacity duration-500', currentBanner === index ? 'opacity-100' : 'opacity-0 pointer-events-none')}
                >
                  <Link href={banner.link} className="block w-full h-full">
                    <Image
                      src={banner.image}
                      alt={banner.title}
                      fill
                      className="object-cover"
                      priority={index === 0}
                      sizes="100vw"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/30 to-transparent flex items-center px-8">
                      <div className="max-w-2xl animate-slide-up">
                        <Badge variant="primary" className="mb-3 text-sm">Hot Deal</Badge>
                        <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-3">{banner.title}</h1>
                        <p className="text-lg md:text-xl text-white/90 mb-6">{banner.subtitle}</p>
                        <Link
                          href={banner.link}
                          className="inline-flex items-center gap-2 bg-white text-primary-600 font-semibold px-6 py-3 rounded-lg hover:bg-gray-100 transition-colors"
                        >
                          Shop Now
                          <ChevronRightIcon className="h-5 w-5" />
                        </Link>
                      </div>
                    </div>
                  </Link>
                </div>
              ))}
              <button
                onClick={() => setCurrentBanner((prev) => (prev - 1 + loadedBanners.length) % loadedBanners.length)}
                className="absolute left-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/90 text-gray-700 hover:bg-white shadow-lg transition-colors z-10"
                aria-label="Previous banner"
              >
                <ChevronLeftIcon className="h-6 w-6" />
              </button>
              <button
                onClick={() => setCurrentBanner((prev) => (prev + 1) % loadedBanners.length)}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/90 text-gray-700 hover:bg-white shadow-lg transition-colors z-10"
                aria-label="Next banner"
              >
                <ChevronRightIcon className="h-6 w-6" />
              </button>
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                {loadedBanners.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentBanner(index)}
                    className={clsx('w-2 h-2 rounded-full transition-all', currentBanner === index ? 'bg-white w-6' : 'bg-white/50 hover:bg-white/75')}
                    aria-label={`Go to banner ${index + 1}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {loading && <BannerSkeleton />}

      <section className="py-8 bg-white" aria-label="Top categories">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <SparklesIcon className="h-6 w-6 text-primary-600" />
              <h2 className="text-xl font-bold text-gray-900">Top Categories</h2>
            </div>
            <Link href="/categories" className="text-primary-600 hover:text-primary-700 text-sm font-medium flex items-center gap-1">
              View All
              <ChevronRightIcon className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-4">
            {loading ? (
              Array.from({ length: 8 }).map((_, i) => <CategoryCardSkeleton key={i} />)
            ) : (
              categories.map((cat) => (
                <CategoryCard key={cat.slug} id={cat.slug} {...cat} />
              ))
            )}
          </div>
        </div>
      </section>

      <ProductSection
        title="Deals of the Day"
        icon={FireIcon}
        products={dealOfDayProducts}
        href="/category/offers-deals"
        skeletonCount={4}
      />

      <section className="py-8 bg-gray-50" aria-label="Discount banners">
        <div className="container mx-auto px-4 grid grid-cols-1 md:grid-cols-2 gap-6">
          <Link href="/category/electronics" className="relative rounded-2xl overflow-hidden aspect-[16/9] group">
            <Image
              src="https://images.unsplash.com/photo-1550009158-9cb5b8f6b401?w=800"
              alt="Electronics Sale"
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/60 to-black/30 flex items-center px-6">
              <div>
                <Badge variant="primary" className="mb-2">Up to 50% OFF</Badge>
                <h3 className="text-2xl font-bold text-white mb-2">Electronics Sale</h3>
                <p className="text-white/90 mb-4">TVs, Audio, Wearables & more</p>
                <Button variant="outline" className="bg-white border-white text-white hover:bg-white/90">Shop Now</Button>
              </div>
            </div>
          </Link>
          <Link href="/category/fashion" className="relative rounded-2xl overflow-hidden aspect-[16/9] group">
            <Image
              src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=800"
              alt="Fashion Sale"
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/60 to-black/30 flex items-center px-6">
              <div>
                <Badge variant="primary" className="mb-2">Up to 70% OFF</Badge>
                <h3 className="text-2xl font-bold text-white mb-2">Fashion Sale</h3>
                <p className="text-white/90 mb-4">Clothing, Footwear, Accessories</p>
                <Button variant="outline" className="bg-white border-white text-white hover:bg-white/90">Shop Now</Button>
              </div>
            </div>
          </Link>
        </div>
      </section>

      <ProductSection
        title="Trending Products"
        icon={ArrowTrendingUpIcon}
        products={trendingProducts}
        href="/category/trending"
        skeletonCount={4}
      />

      <ProductSection
        title="Best Sellers"
        icon={TrophyIcon}
        products={bestSellers}
        href="/category/best-sellers"
        skeletonCount={4}
      />

      <ProductSection
        title="Recommended For You"
        icon={SparklesIcon}
        products={recommendedProducts}
        href="/recommendations"
        skeletonCount={4}
      />

      <section className="py-16 bg-primary-600 text-white" aria-label="Newsletter signup">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Stay Updated with AapniDukan</h2>
          <p className="text-white/80 mb-8 max-w-2xl mx-auto">Subscribe to our newsletter for exclusive deals, new arrivals, and special offers.</p>
          <form className="max-w-md mx-auto flex gap-2" onSubmit={(e) => { e.preventDefault(); alert('Thanks for subscribing!'); }}>
            <input
              type="email"
              placeholder="Enter your email"
              className="flex-1 px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder:text-white/60 focus:outline-none focus:ring-2 focus:ring-white/50"
              required
            />
            <Button variant="secondary" className="bg-white text-primary-600 hover:bg-gray-100 whitespace-nowrap">
              Subscribe
            </Button>
          </form>
        </div>
      </section>
    </div>
  );
}