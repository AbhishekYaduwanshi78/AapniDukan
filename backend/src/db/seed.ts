import { pool } from './pool';
import bcrypt from 'bcryptjs';
import { randomUUID as uuidv4 } from 'node:crypto';

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Hash password
    const passwordHash = await bcrypt.hash('password123', 10);
    const adminPasswordHash = await bcrypt.hash('admin123', 10);

    // Insert Users
    const users = [
      {
        id: uuidv4(),
        email: 'admin@aapnidukan.com',
        phone: '9876543210',
        name: 'Admin User',
        passwordHash: adminPasswordHash,
        role: 'admin',
        isVerified: true,
      },
      {
        id: uuidv4(),
        email: 'seller@aapnidukan.com',
        phone: '9876543211',
        name: 'Seller User',
        passwordHash,
        role: 'seller',
        isVerified: true,
      },
      {
        id: uuidv4(),
        email: 'user@aapnidukan.com',
        phone: '9876543212',
        name: 'Test User',
        passwordHash,
        role: 'user',
        isVerified: true,
      },
    ];

    for (const user of users) {
      await client.query(
        `INSERT INTO users (id, email, phone, name, password_hash, role, is_verified) 
         VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (email) DO NOTHING`,
        [user.id, user.email, user.phone, user.name, user.passwordHash, user.role, user.isVerified]
      );
    }

    // Insert Categories
    const categories = [
      { id: uuidv4(), name: 'Mobiles & Tablets', slug: 'mobiles-tablets', level: 0, sortOrder: 1 },
      { id: uuidv4(), name: 'Electronics', slug: 'electronics', level: 0, sortOrder: 2 },
      { id: uuidv4(), name: 'Laptops & Computers', slug: 'laptops-computers', level: 0, sortOrder: 3 },
      { id: uuidv4(), name: 'Fashion', slug: 'fashion', level: 0, sortOrder: 4 },
      { id: uuidv4(), name: "Men's Clothing", slug: 'mens-clothing', level: 0, sortOrder: 5 },
      { id: uuidv4(), name: "Women's Clothing", slug: 'womens-clothing', level: 0, sortOrder: 6 },
      { id: uuidv4(), name: 'Shoes & Footwear', slug: 'shoes-footwear', level: 0, sortOrder: 7 },
      { id: uuidv4(), name: 'Beauty & Personal Care', slug: 'beauty-personal-care', level: 0, sortOrder: 8 },
      { id: uuidv4(), name: 'Home & Kitchen', slug: 'home-kitchen', level: 0, sortOrder: 9 },
      { id: uuidv4(), name: 'Grocery', slug: 'grocery', level: 0, sortOrder: 10 },
      { id: uuidv4(), name: 'Furniture', slug: 'furniture', level: 0, sortOrder: 11 },
      { id: uuidv4(), name: 'Books', slug: 'books', level: 0, sortOrder: 12 },
      { id: uuidv4(), name: 'Toys & Games', slug: 'toys-games', level: 0, sortOrder: 13 },
      { id: uuidv4(), name: 'Sports & Fitness', slug: 'sports-fitness', level: 0, sortOrder: 14 },
      { id: uuidv4(), name: 'Accessories', slug: 'accessories', level: 0, sortOrder: 15 },
      { id: uuidv4(), name: 'Offers & Deals', slug: 'offers-deals', level: 0, sortOrder: 16 },
    ];

    for (const cat of categories) {
      await client.query(
        `INSERT INTO categories (id, name, slug, level, sort_order) 
         VALUES ($1, $2, $3, $4, $5) ON CONFLICT (slug) DO NOTHING`,
        [cat.id, cat.name, cat.slug, cat.level, cat.sortOrder]
      );
    }

    // Insert Brands
    const brands = [
      { id: uuidv4(), name: 'Apple', slug: 'apple' },
      { id: uuidv4(), name: 'Samsung', slug: 'samsung' },
      { id: uuidv4(), name: 'OnePlus', slug: 'oneplus' },
      { id: uuidv4(), name: 'Xiaomi', slug: 'xiaomi' },
      { id: uuidv4(), name: 'Sony', slug: 'sony' },
      { id: uuidv4(), name: 'LG', slug: 'lg' },
      { id: uuidv4(), name: 'Dell', slug: 'dell' },
      { id: uuidv4(), name: 'HP', slug: 'hp' },
      { id: uuidv4(), name: 'Lenovo', slug: 'lenovo' },
      { id: uuidv4(), name: 'ASUS', slug: 'asus' },
      { id: uuidv4(), name: 'Nike', slug: 'nike' },
      { id: uuidv4(), name: 'Adidas', slug: 'adidas' },
      { id: uuidv4(), name: 'Puma', slug: 'puma' },
      { id: uuidv4(), name: 'Levi\'s', slug: 'levis' },
      { id: uuidv4(), name: 'Zara', slug: 'zara' },
      { id: uuidv4(), name: 'H&M', slug: 'hm' },
      { id: uuidv4(), name: 'Lakmé', slug: 'lakme' },
      { id: uuidv4(), name: 'Maybelline', slug: 'maybelline' },
      { id: uuidv4(), name: 'Philips', slug: 'philips' },
      { id: uuidv4(), name: 'Bosch', slug: 'bosch' },
    ];

    for (const brand of brands) {
      await client.query(
        `INSERT INTO brands (id, name, slug) VALUES ($1, $2, $3) ON CONFLICT (slug) DO NOTHING`,
        [brand.id, brand.name, brand.slug]
      );
    }

    // Insert Seller
    const sellerId = uuidv4();
    await client.query(
      `INSERT INTO sellers (id, user_id, business_name, business_email, business_phone, status, commission_rate)
       VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (user_id) DO NOTHING`,
      [sellerId, users[1].id, 'AapniDukan Official Store', 'seller@aapnidukan.com', '9876543211', 'approved', 10.00]
    );

    // Insert Sample Products
    const sampleProducts = [
      {
        id: uuidv4(),
        name: 'iPhone 15 Pro Max 256GB Natural Titanium',
        slug: 'iphone-15-pro-max-256gb-natural-titanium',
        description: 'The iPhone 15 Pro Max features a 6.7-inch Super Retina XDR display, A17 Pro chip, and a pro camera system with 48MP main camera. Made with titanium design.',
        shortDescription: 'Latest iPhone with A17 Pro chip and titanium design',
        sku: 'IP15PM-256-NT',
        categoryId: categories[0].id,
        brandId: brands[0].id,
        price: 159900,
        compareAtPrice: 169900,
        stock: 50,
        images: [
          'https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=800',
          'https://images.unsplash.com/photo-1695048133088-3a8c2c1c8b5c?w=800',
        ],
        isFeatured: true,
        isDealOfDay: true,
      },
      {
        id: uuidv4(),
        name: 'Samsung Galaxy S24 Ultra 512GB Titanium Gray',
        slug: 'samsung-galaxy-s24-ultra-512gb-titanium-gray',
        description: 'Galaxy S24 Ultra with 6.8-inch Dynamic AMOLED 2X display, Snapdragon 8 Gen 3, 200MP camera, and built-in S Pen.',
        shortDescription: 'Flagship Samsung with 200MP camera and S Pen',
        sku: 'SGS24U-512-TG',
        categoryId: categories[0].id,
        brandId: brands[1].id,
        price: 139999,
        compareAtPrice: 149999,
        stock: 30,
        images: [
          'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=800',
          'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=800',
        ],
        isFeatured: true,
      },
      {
        id: uuidv4(),
        name: 'OnePlus 12 16GB/512GB Flowy Emerald',
        slug: 'oneplus-12-16gb-512gb-flowy-emerald',
        description: 'OnePlus 12 with 6.82-inch LTPO AMOLED, Snapdragon 8 Gen 3, 50MP triple camera with Hasselblad, 100W SUPERVOOC charging.',
        shortDescription: 'Fast charging flagship with Hasselblad camera',
        sku: 'OP12-16-512-FE',
        categoryId: categories[0].id,
        brandId: brands[2].id,
        price: 69999,
        compareAtPrice: 74999,
        stock: 40,
        images: [
          'https://images.unsplash.com/photo-1598300042247-d088f8ab3a91?w=800',
        ],
        isFeatured: true,
      },
      {
        id: uuidv4(),
        name: 'MacBook Pro 16" M3 Max 36GB/1TB Space Black',
        slug: 'macbook-pro-16-m3-max-36gb-1tb-space-black',
        description: 'MacBook Pro 16-inch with M3 Max chip, 36GB unified memory, 1TB SSD, Liquid Retina XDR display, up to 22 hours battery life.',
        shortDescription: 'Most powerful MacBook Pro with M3 Max',
        sku: 'MBP16-M3M-36-1TB-SB',
        categoryId: categories[2].id,
        brandId: brands[0].id,
        price: 349900,
        compareAtPrice: 369900,
        stock: 15,
        images: [
          'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800',
        ],
        isFeatured: true,
      },
      {
        id: uuidv4(),
        name: 'Dell XPS 15 9530 Intel i7/32GB/1TB RTX 4070',
        slug: 'dell-xps-15-9530-i7-32gb-1tb-rtx4070',
        description: 'Dell XPS 15 with 13th Gen Intel Core i7, 32GB RAM, 1TB SSD, NVIDIA RTX 4070, 15.6" 3.5K OLED touch display.',
        shortDescription: 'Premium creator laptop with RTX 4070',
        sku: 'DXPS15-I7-32-1TB-4070',
        categoryId: categories[2].id,
        brandId: brands[6].id,
        price: 229990,
        compareAtPrice: 249990,
        stock: 20,
        images: [
          'https://images.unsplash.com/photo-1593642702821-c8da6771f0c6?w=800',
        ],
        isFeatured: true,
      },
      {
        id: uuidv4(),
        name: 'Sony WH-1000XM5 Wireless Noise Cancelling Headphones',
        slug: 'sony-wh-1000xm5-wireless-noise-cancelling-headphones',
        description: 'Industry-leading noise cancellation, 30-hour battery life, multipoint connection, speak-to-chat, and premium comfort.',
        shortDescription: 'Best-in-class noise cancelling headphones',
        sku: 'SONY-WH1000XM5-BLK',
        categoryId: categories[1].id,
        brandId: brands[4].id,
        price: 29990,
        compareAtPrice: 34990,
        stock: 100,
        images: [
          'https://images.unsplash.com/photo-1583394838336-acd977736f90?w=800',
        ],
        isFeatured: true,
      },
      {
        id: uuidv4(),
        name: 'Nike Air Max 270 React Men\'s Running Shoes',
        slug: 'nike-air-max-270-react-mens-running-shoes',
        description: 'Nike Air Max 270 React with Max Air unit, React foam midsole, breathable mesh upper, and durable rubber outsole.',
        shortDescription: 'Comfortable running shoes with Max Air cushioning',
        sku: 'NIKE-AM270R-M-BLK-10',
        categoryId: categories[6].id,
        brandId: brands[10].id,
        price: 12995,
        compareAtPrice: 14995,
        stock: 75,
        images: [
          'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800',
        ],
        isFeatured: false,
      },
      {
        id: uuidv4(),
        name: 'Levi\'s 511 Slim Fit Men\'s Jeans',
        slug: 'levis-511-slim-fit-mens-jeans',
        description: 'Classic 511 slim fit jeans with stretch comfort, zip fly, 5-pocket styling, and signature Levi\'s leather patch.',
        shortDescription: 'Iconic slim fit jeans with stretch comfort',
        sku: 'LEV-511-SLIM-BLU-32',
        categoryId: categories[4].id,
        brandId: brands[13].id,
        price: 2499,
        compareAtPrice: 3499,
        stock: 200,
        images: [
          'https://images.unsplash.com/photo-1542272604-787c3835535d?w=800',
        ],
        isFeatured: false,
      },
      {
        id: uuidv4(),
        name: 'Lakmé Absolute Matte Melt Liquid Lip Color',
        slug: 'lakme-absolute-matte-melt-liquid-lip-color',
        description: 'Lightweight matte liquid lipstick with intense color payoff, 16-hour wear, and comfortable non-drying formula.',
        shortDescription: 'Long-lasting matte liquid lipstick',
        sku: 'LAKME-MML-RED-01',
        categoryId: categories[7].id,
        brandId: brands[16].id,
        price: 625,
        compareAtPrice: 850,
        stock: 150,
        images: [
          'https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=800',
        ],
        isFeatured: false,
      },
      {
        id: uuidv4(),
        name: 'Philips Air Fryer HD9252/90 1400W 4.1L',
        slug: 'philips-air-fryer-hd9252-90-1400w-4-1l',
        description: 'Philips Air Fryer with Rapid Air technology, 4.1L capacity, 1400W power, touch panel, and dishwasher-safe parts.',
        shortDescription: 'Healthy cooking with 90% less fat',
        sku: 'PHIL-AF-HD9252-BLK',
        categoryId: categories[8].id,
        brandId: brands[18].id,
        price: 8999,
        compareAtPrice: 12999,
        stock: 40,
        images: [
          'https://images.unsplash.com/photo-1584269247416-217755068f99?w=800',
        ],
        isFeatured: true,
        isDealOfDay: true,
      },
      {
        id: uuidv4(),
        name: 'Bosch 7kg Fully Automatic Front Load Washing Machine',
        slug: 'bosch-7kg-fully-automatic-front-load-washing-machine',
        description: 'Bosch 7kg front load washing machine with EcoSilence Drive, VarioDrum, ActiveWater Plus, and 15 wash programs.',
        shortDescription: 'Energy-efficient front load washing machine',
        sku: 'BOSCH-WF-7KG-WHT',
        categoryId: categories[8].id,
        brandId: brands[19].id,
        price: 32990,
        compareAtPrice: 37990,
        stock: 25,
        images: [
          'https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?w=800',
        ],
        isFeatured: false,
      },
      {
        id: uuidv4(),
        name: 'Adidas Ultraboost 22 Running Shoes',
        slug: 'adidas-ultraboost-22-running-shoes',
        description: 'Adidas Ultraboost 22 with Boost midsole, Continental rubber outsole, Primeknit upper, and LEP 2.0 system.',
        shortDescription: 'Responsive running shoes with Boost technology',
        sku: 'ADIDAS-UB22-BLK-9',
        categoryId: categories[6].id,
        brandId: brands[11].id,
        price: 17999,
        compareAtPrice: 19999,
        stock: 60,
        images: [
          'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=800',
        ],
        isFeatured: false,
      },
    ];

    for (const product of sampleProducts) {
      await client.query(
        `INSERT INTO products (id, seller_id, category_id, brand_id, name, slug, description, short_description, sku, status, is_featured, is_deal_of_day)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'active', $10, $11) ON CONFLICT (slug) DO NOTHING`,
        [product.id, sellerId, product.categoryId, product.brandId, product.name, product.slug, product.description, product.shortDescription, product.sku, product.isFeatured, product.isDealOfDay]
      );

      // Insert product variant
      const variantId = uuidv4();
      await client.query(
        `INSERT INTO product_variants (id, product_id, sku, name, price, compare_at_price, stock, is_default, is_active, images)
         VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE, TRUE, $8)`,
        [variantId, product.id, product.sku, 'Default', product.price, product.compareAtPrice, product.stock, product.images]
      );

      // Insert product images
      for (let i = 0; i < product.images.length; i++) {
        await client.query(
          `INSERT INTO product_images (product_id, variant_id, url, sort_order, is_primary) VALUES ($1, $2, $3, $4, $5)`,
          [product.id, variantId, product.images[i], i, i === 0]
        );
      }
    }

    // Insert Banners
    const banners = [
      {
        id: uuidv4(),
        title: 'AapniDukan Grand Sale',
        subtitle: 'Up to 70% off on all categories',
        image: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=1920',
        mobileImage: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=800',
        link: '/categories/offers-deals',
        linkType: 'category',
        position: 'hero',
        sortOrder: 1,
      },
      {
        id: uuidv4(),
        title: 'New Arrivals: iPhone 15 Series',
        subtitle: 'Starting from ₹79,900',
        image: 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=1920',
        mobileImage: 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=800',
        link: '/products/iphone-15-pro-max-256gb-natural-titanium',
        linkType: 'product',
        position: 'hero',
        sortOrder: 2,
      },
      {
        id: uuidv4(),
        title: 'Electronics Mega Sale',
        subtitle: 'Up to 50% off on TVs, Audio & more',
        image: 'https://images.unsplash.com/photo-1550009158-9cb5b8f6b401?w=1920',
        mobileImage: 'https://images.unsplash.com/photo-1550009158-9cb5b8f6b401?w=800',
        link: '/categories/electronics',
        linkType: 'category',
        position: 'category',
        sortOrder: 1,
      },
    ];

    for (const banner of banners) {
      await client.query(
        `INSERT INTO banners (id, title, subtitle, image, mobile_image, link, link_type, position, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) ON CONFLICT (id) DO NOTHING`,
        [banner.id, banner.title, banner.subtitle, banner.image, banner.mobileImage, banner.link, banner.linkType, banner.position, banner.sortOrder]
      );
    }

    // Insert Coupons
    const coupons = [
      {
        id: uuidv4(),
        code: 'WELCOME10',
        name: 'Welcome Discount',
        description: '10% off on first order',
        type: 'percentage',
        value: 10,
        minOrderAmount: 500,
        maxDiscount: 1000,
        startDate: new Date(),
        endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      },
      {
        id: uuidv4(),
        code: 'SAVE500',
        name: 'Flat ₹500 Off',
        description: 'Flat ₹500 off on orders above ₹3000',
        type: 'fixed',
        value: 500,
        minOrderAmount: 3000,
        startDate: new Date(),
        endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      },
      {
        id: uuidv4(),
        code: 'FESTIVE20',
        name: 'Festive Offer',
        description: '20% off up to ₹2000',
        type: 'percentage',
        value: 20,
        minOrderAmount: 1000,
        maxDiscount: 2000,
        startDate: new Date(),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    ];

    for (const coupon of coupons) {
      await client.query(
        `INSERT INTO coupons (id, code, name, description, type, value, min_order_amount, max_discount, start_date, end_date)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) ON CONFLICT (code) DO NOTHING`,
        [coupon.id, coupon.code, coupon.name, coupon.description, coupon.type, coupon.value, coupon.minOrderAmount, coupon.maxDiscount, coupon.startDate, coupon.endDate]
      );
    }

    await client.query('COMMIT');
    console.log('Database seeded successfully!');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Seeding failed:', error);
    throw error;
  } finally {
    client.release();
  }
}

seed().catch(console.error);