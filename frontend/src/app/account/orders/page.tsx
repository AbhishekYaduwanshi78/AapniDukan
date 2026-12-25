'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ChevronLeftIcon, ChevronRightIcon, ChevronDownIcon, ChevronUpIcon, XMarkIcon, ArrowPathIcon as RotateCcwIcon } from '@heroicons/react/24/outline';
import { clsx } from 'clsx';
import { formatPrice, formatDate, formatDateTime } from '@/lib/api';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import toast from 'react-hot-toast';

const statusOrder = ['placed', 'confirmed', 'packed', 'shipped', 'out_for_delivery', 'delivered'];

export default function OrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalOrders, setTotalOrders] = useState(0);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancellingOrder, setCancellingOrder] = useState<string>('');
  const [cancelReason, setCancelReason] = useState('');

  useEffect(() => {
    fetchOrders();
  }, [currentPage, statusFilter]);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: '10',
      });
      if (statusFilter) params.append('status', statusFilter);

      const response = await api.get(`/orders?${params.toString()}`);
      setOrders(response.data.data.orders);
      setTotalOrders(response.data.meta.total);
      setTotalPages(response.data.meta.totalPages);
    } catch (error) {
      console.error('Failed to fetch orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!cancellingOrder || !cancelReason.trim()) return;

    try {
      await api.post(`/orders/${cancellingOrder}/cancel`, { reason: cancelReason });
      toast.success('Order cancelled successfully');
      setShowCancelModal(false);
      setCancellingOrder('');
      setCancelReason('');
      fetchOrders();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to cancel order');
    }
  };

  const canCancel = (status: string) => ['placed', 'confirmed'].includes(status);

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'primary' | 'success' | 'warning' | 'danger' | 'gray'> = {
      placed: 'primary',
      confirmed: 'primary',
      packed: 'warning',
      shipped: 'warning',
      out_for_delivery: 'warning',
      delivered: 'success',
      cancelled: 'danger',
      returned: 'danger',
      refunded: 'gray',
    };
    return variants[status] || 'gray';
  };

  const formatStatus = (status: string) => {
    return status.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  };

  return (
    <>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">My Orders</h1>
            <p className="text-gray-500 mt-1">Track and manage your orders</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700">Filter by status:</label>
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={() => { setStatusFilter(''); setCurrentPage(1); }}
                className={clsx(
                  'px-3 py-1.5 text-sm rounded-lg border transition-colors',
                  !statusFilter
                    ? 'bg-primary-600 border-primary-600 text-white'
                    : 'bg-white border-gray-300 text-gray-700 hover:border-primary-300'
                )}
              >
                All
              </button>
              {[
                { value: 'placed', label: 'Placed' },
                { value: 'confirmed', label: 'Confirmed' },
                { value: 'packed', label: 'Packed' },
                { value: 'shipped', label: 'Shipped' },
                { value: 'out_for_delivery', label: 'Out for Delivery' },
                { value: 'delivered', label: 'Delivered' },
                { value: 'cancelled', label: 'Cancelled' },
              ].map((status) => (
                <button
                  key={status.value}
                  onClick={() => { setStatusFilter(status.value); setCurrentPage(1); }}
                  className={clsx(
                    'px-3 py-1.5 text-sm rounded-lg border transition-colors',
                    statusFilter === status.value
                      ? 'bg-primary-600 border-primary-600 text-white'
                      : 'bg-white border-gray-300 text-gray-700 hover:border-primary-300'
                  )}
                >
                  {status.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="bg-white rounded-xl border border-gray-200 p-6 animate-pulse">
                <div className="flex gap-4">
                  <div className="w-20 h-20 bg-gray-200 rounded-lg" />
                  <div className="flex-1 space-y-3">
                    <div className="h-4 w-1/4 bg-gray-200 rounded" />
                    <div className="h-3 w-1/3 bg-gray-200 rounded" />
                    <div className="h-3 w-1/2 bg-gray-200 rounded" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : orders.length > 0 ? (
          <div>
          <div className="space-y-4">
            {orders.map((order) => (
              <div key={order.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <div className="p-4 border-b border-gray-200 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <span className="text-sm text-gray-500">Order ID:</span>
                    <span className="font-mono text-gray-900">{order.order_number}</span>
                    <Badge variant={getStatusBadge(order.status)} className="text-sm">
                      {formatStatus(order.status)}
                    </Badge>
                    {order.payment_status !== 'paid' && (
                      <Badge variant="warning">{order.payment_status.charAt(0).toUpperCase() + order.payment_status.slice(1)}</Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-4 text-sm text-gray-500">
                    <span>{formatDateTime(order.created_at)}</span>
                    <span className="font-medium text-gray-900">{formatPrice(order.total)}</span>
                  </div>
                </div>

                <div className="p-4">
                  <div className="space-y-3">
                    {order.items?.map((item: any) => (
                      <div key={item.id} className="flex gap-4">
                        <div className="relative w-16 h-16 flex-shrink-0 rounded-lg overflow-hidden bg-gray-100">
                          <Image
                            src={item.variant?.images?.[0] || 'https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=400'}
                            alt={item.product_name}
                            fill
                            className="object-cover"
                            sizes="64px"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <Link href={`/product/${item.variant?.product_slug || '#'}`} className="font-medium text-gray-900 hover:text-primary-600 line-clamp-1 block">
                            {item.product_name}
                          </Link>
                          <p className="text-sm text-gray-500">{item.variant_name}</p>
                          <p className="text-sm text-gray-500">Qty: {item.quantity} × {formatPrice(item.price)}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-medium text-gray-900">{formatPrice(item.total)}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 pt-4 border-t border-gray-200 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-4 text-sm text-gray-500">
                      <span>Subtotal: {formatPrice(order.subtotal)}</span>
                      {order.discount > 0 && <span className="text-green-600">Discount: -{formatPrice(order.discount)}</span>}
                      {order.coupon_discount > 0 && <span className="text-green-600">Coupon: -{formatPrice(order.coupon_discount)}</span>}
                      <span>Shipping: {order.shipping_charges === 0 ? 'FREE' : formatPrice(order.shipping_charges)}</span>
                      <span>GST: {formatPrice(order.tax)}</span>
                    </div>
                    <div className="flex items-center gap-3 flex-wrap">
                      <Link
                        href={`/account/orders/${order.id}`}
                        className="text-primary-600 hover:underline text-sm font-medium"
                      >
                        View Details
                      </Link>
                      {canCancel(order.status) && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => { setCancellingOrder(order.id); setShowCancelModal(true); }}
                        >
                          <RotateCcwIcon className="h-4 w-4" />
                          Cancel
                        </Button>
                      )}
                      {order.status === 'delivered' && (
                        <Button variant="outline" size="sm">
                          <RotateCcwIcon className="h-4 w-4" />
                          Return
                        </Button>
                      )}
                      <Button variant="outline" size="sm">
                        <RotateCcwIcon className="h-4 w-4" />
                        Buy Again
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <nav className="flex items-center justify-center gap-2 p-4" aria-label="Pagination">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                aria-label="Previous page"
              >
                <ChevronLeftIcon className="h-4 w-4" />
              </Button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                let pageNum: number;
                if (totalPages <= 5) {
                  pageNum = i + 1;
                } else if (currentPage <= 3) {
                  pageNum = i + 1;
                } else if (currentPage >= totalPages - 2) {
                  pageNum = totalPages - 4 + i;
                } else {
                  pageNum = currentPage - 2 + i;
                }
                return (
                  <Button
                    key={pageNum}
                    variant={currentPage === pageNum ? 'primary' : 'outline'}
                    size="sm"
                    onClick={() => setCurrentPage(pageNum)}
                    aria-label={`Page ${pageNum}`}
                    aria-current={currentPage === pageNum ? 'page' : undefined}
                  >
                    {pageNum}
                  </Button>
                );
              })}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                aria-label="Next page"
              >
                <ChevronRightIcon className="h-4 w-4" />
              </Button>
            </nav>
          )}
          </div>
        ) : (
          <div className="text-center py-12 text-gray-600">No orders to display.</div>
        )}
      </div>

      <Modal isOpen={showCancelModal} onClose={() => { setShowCancelModal(false); setCancellingOrder(''); setCancelReason(''); }} title="Cancel Order" size="md">
        <div className="space-y-4">
          <p className="text-gray-600">Are you sure you want to cancel this order? This action cannot be undone.</p>
          <div>
            <label className="label">Reason for Cancellation</label>
            <textarea
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              rows={4}
              className="input min-h-[100px] resize-y"
              placeholder="Please let us know why you're cancelling..."
              required
            />
          </div>
          <div className="flex gap-3 pt-4">
            <Button variant="outline" className="flex-1" onClick={() => { setShowCancelModal(false); setCancellingOrder(''); setCancelReason(''); }}>
              Keep Order
            </Button>
            <Button variant="danger" className="flex-1" onClick={handleCancelOrder}>
              Cancel Order
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}