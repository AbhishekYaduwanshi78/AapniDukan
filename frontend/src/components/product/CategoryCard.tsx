'use client';

import Link from 'next/link';
import Image from 'next/image';
import { clsx } from 'clsx';

interface CategoryCardProps {
  id: string;
  name: string;
  slug: string;
  image: string;
  productCount?: number;
  icon?: string;
}

export function CategoryCard({ id, name, slug, image, productCount, icon }: CategoryCardProps) {
  return (
    <Link
      href={`/category/${slug}`}
      className="card aspect-square flex flex-col items-center justify-center p-4 text-center group"
      aria-label={`Shop ${name}`}
    >
      <div className="relative w-20 h-20 mb-3 overflow-hidden rounded-full bg-gray-100 group-hover:scale-110 transition-transform duration-300">
        {icon ? (
          <span className="text-4xl flex items-center justify-center w-full h-full">{icon}</span>
        ) : (
          <Image
            src={image}
            alt={name}
            fill
            className="object-cover"
            sizes="80px"
          />
        )}
      </div>
      <h3 className="font-medium text-gray-900 group-hover:text-primary-600 transition-colors">
        {name}
      </h3>
      {productCount && (
        <p className="text-xs text-gray-500 mt-1">{productCount.toLocaleString()} products</p>
      )}
    </Link>
  );
}

export function CategoryCardSkeleton() {
  return (
    <div className="card aspect-square flex flex-col items-center justify-center p-4">
      <div className="w-20 h-20 rounded-full bg-gray-200 animate-pulse mb-3" />
      <div className="h-4 w-3/4 bg-gray-200 rounded animate-pulse" />
      <div className="h-3 w-1/2 bg-gray-200 rounded animate-pulse mt-1" />
    </div>
  );
}