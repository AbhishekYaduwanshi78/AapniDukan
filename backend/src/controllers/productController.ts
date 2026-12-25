import { Request, Response } from 'express';
import { randomUUID as uuidv4 } from 'node:crypto';
import { pool } from '../db/pool';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

export const getProducts = asyncHandler(async (req: Request, res: Response) => {
  const {
    page = 1,
    limit = 20,
    sortBy = 'relevance',
    category,
    brand,
    minPrice,
    maxPrice,
    rating,
    discount,
    inStock,
    search,
  } = req.query;

  const offset = (Number(page) - 1) * Number(limit);
  const conditions: string[] = ['p.status = \'active\'', 'pv.is_active = TRUE'];
  const params: any[] = [];
  let paramCount = 1;

  if (category) {
    conditions.push(`p.category_id = $${paramCount++}`);
    params.push(category);
  }

  if (brand) {
    conditions.push(`p.brand_id = $${paramCount++}`);
    params.push(brand);
  }

  if (minPrice) {
    conditions.push(`pv.price >= $${paramCount++}`);
    params.push(Number(minPrice));
  }

  if (maxPrice) {
    conditions.push(`pv.price <= $${paramCount++}`);
    params.push(Number(maxPrice));
  }

  if (rating) {
    conditions.push(`(
      SELECT COALESCE(AVG(pr.rating), 0) FROM product_reviews pr 
      WHERE pr.product_id = p.id AND pr.status = 'approved'
    ) >= $${paramCount++}`);
    params.push(Number(rating));
  }

  if (discount) {
    conditions.push(`(
      SELECT MAX(CASE WHEN pv2.compare_at_price > 0 
        THEN ROUND(((pv2.compare_at_price - pv2.price) / pv2.compare_at_price) * 100) 
        ELSE 0 END)
      FROM product_variants pv2 WHERE pv2.product_id = p.id AND pv2.is_active = TRUE
    ) >= $${paramCount++}`);
    params.push(Number(discount));
  }

  if (inStock === 'true') {
    conditions.push(`pv.stock > 0`);
  }

  if (search) {
    conditions.push(`(p.name ILIKE $${paramCount} OR p.description ILIKE $${paramCount} OR b.name ILIKE $${paramCount})`);
    params.push(`%${search}%`);
    paramCount++;
  }

  let orderBy = 'p.created_at DESC';
  switch (sortBy) {
    case 'price_asc':
      orderBy = 'pv.price ASC';
      break;
    case 'price_desc':
      orderBy = 'pv.price DESC';
      break;
    case 'rating_desc':
      orderBy = 'avg_rating DESC NULLS LAST';
      break;
    case 'newest':
      orderBy = 'p.created_at DESC';
      break;
    default:
      orderBy = 'p.created_at DESC';
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countQuery = `
    SELECT COUNT(DISTINCT p.id) as total
    FROM products p
    LEFT JOIN product_variants pv ON pv.product_id = p.id AND pv.is_active = TRUE
    LEFT JOIN brands b ON b.id = p.brand_id
    ${whereClause}
  `;

  const countResult = await pool.query(countQuery, params);
  const total = parseInt(countResult.rows[0].total);

  const selectQuery = `
    SELECT DISTINCT ON (p.id) 
      p.id, p.name, p.slug, p.short_description, p.sku, p.is_featured, p.is_deal_of_day,
      p.category_id, p.brand_id,
      c.name as category_name, c.slug as category_slug,
      b.name as brand_name, b.slug as brand_slug,
      pv.id as variant_id, pv.price, pv.compare_at_price, pv.stock, pv.images, pv.attributes,
      COALESCE(AVG(pr.rating), 0) as avg_rating,
      COUNT(pr.id) as review_count
    FROM products p
    LEFT JOIN product_variants pv ON pv.product_id = p.id AND pv.is_active = TRUE
    LEFT JOIN categories c ON c.id = p.category_id
    LEFT JOIN brands b ON b.id = p.brand_id
    LEFT JOIN product_reviews pr ON pr.product_id = p.id AND pr.status = 'approved'
    ${whereClause}
    GROUP BY p.id, pv.id, c.name, c.slug, b.name, b.slug
    ORDER BY p.id, ${orderBy}
    LIMIT $${paramCount++} OFFSET $${paramCount++}
  `;

  params.push(Number(limit), offset);
  const result = await pool.query(selectQuery, params);

  const products = result.rows.map(row => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    shortDescription: row.short_description,
    sku: row.sku,
    isFeatured: row.is_featured,
    isDealOfDay: row.is_deal_of_day,
    category: { id: row.category_id, name: row.category_name, slug: row.category_slug },
    brand: row.brand_id ? { id: row.brand_id, name: row.brand_name, slug: row.brand_slug } : null,
    variant: {
      id: row.variant_id,
      price: parseFloat(row.price),
      compareAtPrice: row.compare_at_price ? parseFloat(row.compare_at_price) : null,
      stock: row.stock,
      images: row.images || [],
      attributes: row.attributes || {},
    },
    rating: parseFloat(row.avg_rating),
    reviewCount: parseInt(row.review_count),
    discountPercent: row.compare_at_price && row.price 
      ? Math.round(((parseFloat(row.compare_at_price) - parseFloat(row.price)) / parseFloat(row.compare_at_price)) * 100)
      : 0,
  }));

  res.json({
    success: true,
    data: { products },
    meta: {
      page: Number(page),
      limit: Number(limit),
      total,
      totalPages: Math.ceil(total / Number(limit)),
    },
  });
});

export const getProductById = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  const productResult = await pool.query(
    `SELECT 
      p.*, c.name as category_name, c.slug as category_slug,
      b.name as brand_name, b.slug as brand_slug, b.logo as brand_logo
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    LEFT JOIN brands b ON b.id = p.brand_id
    WHERE p.id = $1`,
    [id]
  );

  if (productResult.rows.length === 0) {
    throw new AppError('Product not found', 404);
  }

  const product = productResult.rows[0];

  const variantsResult = await pool.query(
    `SELECT * FROM product_variants WHERE product_id = $1 AND is_active = TRUE ORDER BY is_default DESC, price ASC`,
    [id]
  );

  const imagesResult = await pool.query(
    `SELECT * FROM product_images WHERE product_id = $1 ORDER BY is_primary DESC, sort_order ASC`,
    [id]
  );

  const reviewsResult = await pool.query(
    `SELECT pr.*, u.name as user_name, u.avatar as user_avatar
    FROM product_reviews pr
    JOIN users u ON u.id = pr.user_id
    WHERE pr.product_id = $1 AND pr.status = 'approved'
    ORDER BY pr.created_at DESC
    LIMIT 10`,
    [id]
  );

  const reviewStatsResult = await pool.query(
    `SELECT 
      COUNT(*) as total_reviews,
      COALESCE(AVG(rating), 0) as avg_rating,
      COUNT(CASE WHEN rating = 5 THEN 1 END) as five_star,
      COUNT(CASE WHEN rating = 4 THEN 1 END) as four_star,
      COUNT(CASE WHEN rating = 3 THEN 1 END) as three_star,
      COUNT(CASE WHEN rating = 2 THEN 1 END) as two_star,
      COUNT(CASE WHEN rating = 1 THEN 1 END) as one_star
    FROM product_reviews
    WHERE product_id = $1 AND status = 'approved'`,
    [id]
  );

  const relatedResult = await pool.query(
    `SELECT DISTINCT ON (p.id) p.id, p.name, p.slug, p.short_description, p.sku,
      pv.price, pv.compare_at_price, pv.images, pv.stock,
      c.name as category_name
    FROM products p
    LEFT JOIN product_variants pv ON pv.product_id = p.id AND pv.is_active = TRUE
    LEFT JOIN categories c ON c.id = p.category_id
    WHERE p.category_id = $1 AND p.id != $2 AND p.status = 'active'
    ORDER BY p.id, p.is_featured DESC, p.created_at DESC
    LIMIT 8`,
    [product.category_id, id]
  );

  res.json({
    success: true,
    data: {
      product: {
        ...product,
        variants: variantsResult.rows,
        images: imagesResult.rows,
        reviews: reviewsResult.rows,
        reviewStats: reviewStatsResult.rows[0],
        relatedProducts: relatedResult.rows,
      },
    },
  });
});

export const getFeaturedProducts = asyncHandler(async (req: Request, res: Response) => {
  const { limit = 8 } = req.query;

  const result = await pool.query(
    `SELECT DISTINCT ON (p.id) 
      p.id, p.name, p.slug, p.short_description, p.sku, p.is_deal_of_day,
      pv.price, pv.compare_at_price, pv.images, pv.stock,
      c.name as category_name, b.name as brand_name
    FROM products p
    LEFT JOIN product_variants pv ON pv.product_id = p.id AND pv.is_active = TRUE
    LEFT JOIN categories c ON c.id = p.category_id
    LEFT JOIN brands b ON b.id = p.brand_id
    WHERE p.status = 'active' AND p.is_featured = TRUE
    ORDER BY p.id, p.is_deal_of_day DESC, p.created_at DESC
    LIMIT $1`,
    [Number(limit)]
  );

  const products = result.rows.map(row => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    shortDescription: row.short_description,
    sku: row.sku,
    isDealOfDay: row.is_deal_of_day,
    category: row.category_name,
    brand: row.brand_name,
    variant: {
      price: parseFloat(row.price),
      compareAtPrice: row.compare_at_price ? parseFloat(row.compare_at_price) : null,
      stock: row.stock,
      images: row.images || [],
    },
    discountPercent: row.compare_at_price && row.price 
      ? Math.round(((parseFloat(row.compare_at_price) - parseFloat(row.price)) / parseFloat(row.compare_at_price)) * 100)
      : 0,
  }));

  res.json({ success: true, data: { products } });
});

export const getDealOfDayProducts = asyncHandler(async (req: Request, res: Response) => {
  const { limit = 4 } = req.query;

  const result = await pool.query(
    `SELECT DISTINCT ON (p.id) 
      p.id, p.name, p.slug, p.short_description, p.sku,
      pv.price, pv.compare_at_price, pv.images, pv.stock,
      c.name as category_name, b.name as brand_name
    FROM products p
    LEFT JOIN product_variants pv ON pv.product_id = p.id AND pv.is_active = TRUE
    LEFT JOIN categories c ON c.id = p.category_id
    LEFT JOIN brands b ON b.id = p.brand_id
    WHERE p.status = 'active' AND p.is_deal_of_day = TRUE
    ORDER BY p.id, p.created_at DESC
    LIMIT $1`,
    [Number(limit)]
  );

  const products = result.rows.map(row => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    shortDescription: row.short_description,
    sku: row.sku,
    category: row.category_name,
    brand: row.brand_name,
    variant: {
      price: parseFloat(row.price),
      compareAtPrice: row.compare_at_price ? parseFloat(row.compare_at_price) : null,
      stock: row.stock,
      images: row.images || [],
    },
    discountPercent: row.compare_at_price && row.price 
      ? Math.round(((parseFloat(row.compare_at_price) - parseFloat(row.price)) / parseFloat(row.compare_at_price)) * 100)
      : 0,
  }));

  res.json({ success: true, data: { products } });
});

export const getCategories = asyncHandler(async (req: Request, res: Response) => {
  const result = await pool.query(
    `SELECT id, name, slug, image, parent_id, level, sort_order
     FROM categories
     WHERE is_active = TRUE
     ORDER BY level, sort_order, name`
  );

  const categories = result.rows;
  const categoryMap = new Map(categories.map(c => [c.id, { ...c, children: [] }]));

  const rootCategories: any[] = [];
  for (const cat of categories) {
    const catWithChildren = categoryMap.get(cat.id)!;
    if (cat.parent_id && categoryMap.has(cat.parent_id)) {
      categoryMap.get(cat.parent_id)!.children.push(catWithChildren);
    } else {
      rootCategories.push(catWithChildren);
    }
  }

  res.json({ success: true, data: { categories: rootCategories } });
});

export const getCategoryBySlug = asyncHandler(async (req: Request, res: Response) => {
  const { slug } = req.params;

  const result = await pool.query('SELECT * FROM categories WHERE slug = $1 AND is_active = TRUE', [slug]);
  
  if (result.rows.length === 0) {
    throw new AppError('Category not found', 404);
  }

  const category = result.rows[0];

  const childrenResult = await pool.query(
    'SELECT id, name, slug, image FROM categories WHERE parent_id = $1 AND is_active = TRUE ORDER BY sort_order',
    [category.id]
  );

  res.json({ success: true, data: { category: { ...category, children: childrenResult.rows } } });
});

export const getBrands = asyncHandler(async (req: Request, res: Response) => {
  const result = await pool.query(
    'SELECT id, name, slug, logo FROM brands WHERE is_active = TRUE ORDER BY name'
  );
  res.json({ success: true, data: { brands: result.rows } });
});

export const searchSuggestions = asyncHandler(async (req: Request, res: Response) => {
  const { q } = req.query;

  if (!q || (q as string).length < 2) {
    return res.json({ success: true, data: { suggestions: [] } });
  }

  const result = await pool.query(
    `SELECT DISTINCT name FROM products 
     WHERE status = 'active' AND name ILIKE $1 
     ORDER BY is_featured DESC, created_at DESC 
     LIMIT 10`,
    [`%${q}%`]
  );

  const brandResult = await pool.query(
    `SELECT name FROM brands WHERE is_active = TRUE AND name ILIKE $1 LIMIT 5`,
    [`%${q}%`]
  );

  const categoryResult = await pool.query(
    `SELECT name FROM categories WHERE is_active = TRUE AND name ILIKE $1 LIMIT 5`,
    [`%${q}%`]
  );

  const suggestions = [
    ...result.rows.map(r => ({ type: 'product', value: r.name })),
    ...brandResult.rows.map(r => ({ type: 'brand', value: r.name })),
    ...categoryResult.rows.map(r => ({ type: 'category', value: r.name })),
  ].slice(0, 10);

  res.json({ success: true, data: { suggestions } });
});

export const getBanners = asyncHandler(async (req: Request, res: Response) => {
  const { position } = req.query;

  let query = 'SELECT * FROM banners WHERE is_active = TRUE AND (start_date IS NULL OR start_date <= NOW()) AND (end_date IS NULL OR end_date >= NOW())';
  const params: any[] = [];

  if (position) {
    query += ' AND position = $1';
    params.push(position);
  }

  query += ' ORDER BY sort_order, created_at DESC';

  const result = await pool.query(query, params);
  res.json({ success: true, data: { banners: result.rows } });
});

export const checkPincode = asyncHandler(async (req: Request, res: Response) => {
  const { pincode } = req.query;

  if (!pincode || !(pincode as string).match(/^\d{6}$/)) {
    throw new AppError('Invalid pincode', 400);
  }

  const result = await pool.query(
    `SELECT COUNT(*) as count FROM addresses WHERE pincode = $1`,
    [pincode]
  );

  const serviceable = parseInt(result.rows[0].count) > 0 || Math.random() > 0.3;

  res.json({
    success: true,
    data: {
      pincode,
      serviceable,
      estimatedDays: serviceable ? Math.floor(Math.random() * 5) + 1 : null,
      codAvailable: serviceable && Math.random() > 0.2,
    },
  });
});