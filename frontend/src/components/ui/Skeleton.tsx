'use client';

import { clsx } from 'clsx';

interface SkeletonProps {
  className?: string;
  variant?: 'text' | 'circular' | 'rectangular';
  width?: string | number;
  height?: string | number;
}

export function Skeleton({ className, variant = 'text', width, height }: SkeletonProps) {
  const variantClasses = {
    text: 'h-4 rounded',
    circular: 'rounded-full',
    rectangular: 'rounded-lg',
  };

  return (
    <div
      className={clsx(
        'animate-pulse bg-gray-200',
        variantClasses[variant],
        width && `w-[${typeof width === 'number' ? `${width}px` : width}]`,
        height && `h-[${typeof height === 'number' ? `${height}px` : height}]`,
        className
      )}
      aria-hidden="true"
    />
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="card group flex flex-col h-full">
      <div className="aspect-square w-full">
        <Skeleton variant="rectangular" className="w-full h-full" />
      </div>
      <div className="p-4 flex flex-col flex-1">
        <Skeleton variant="text" className="w-3/4 mb-2" />
        <Skeleton variant="text" className="w-1/2 mb-3" />
        <div className="flex items-center gap-2 mb-3">
          <Skeleton variant="text" className="w-20 h-5" />
          <Skeleton variant="text" className="w-16 h-5" />
        </div>
        <div className="flex items-center gap-2 mt-auto">
          <Skeleton variant="rectangular" className="w-24 h-10" />
          <Skeleton variant="rectangular" className="flex-1 h-10" />
        </div>
      </div>
    </div>
  );
}

export function ProductListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function CategorySkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card aspect-square flex flex-col items-center justify-center p-4">
          <Skeleton variant="circular" className="w-16 h-16 mb-3" />
          <Skeleton variant="text" className="w-3/4" />
        </div>
      ))}
    </div>
  );
}

export function BannerSkeleton() {
  return (
    <div className="rounded-2xl overflow-hidden aspect-[16/5] w-full">
      <Skeleton variant="rectangular" className="w-full h-full" />
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="space-y-8 animate-pulse">
      <BannerSkeleton />
      <CategorySkeleton />
      <div>
        <div className="flex items-center justify-between mb-4">
          <Skeleton variant="text" className="w-48 h-8" />
          <Skeleton variant="text" className="w-32 h-8" />
        </div>
        <ProductListSkeleton />
      </div>
      <div>
        <div className="flex items-center justify-between mb-4">
          <Skeleton variant="text" className="w-48 h-8" />
          <Skeleton variant="text" className="w-32 h-8" />
        </div>
        <ProductListSkeleton />
      </div>
    </div>
  );
}