'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ChevronLeftIcon, TruckIcon, MapPinIcon, CreditCardIcon, ShieldCheckIcon, RotateCcwIcon, XMarkIcon, ClockIcon, CheckCircleIcon } from '@heroicons/react/24/outline';
import { clsx } from 'clsx';
import { formatPrice, formatDate, formatDateTime } from '@/lib/api';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { AccountLayout } from '../../layout';
import toast from 'react-hot-toast';

const statusOrder = ['placed', 'confirmed', 'packed', 'shipped', 'out_for_delivery', 'delivered'];

export default function OrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [trackingData, setTrackingData] = useState<any>(null);

  useEffect(() => {
    fetchOrder();
  }, [id]);

  const fetchOrder = async () => {
    try {
      const [orderRes, trackingRes] = await Promise.all([
        api.get(`/orders/${id}`),
        api.get(`/orders/${id}/tracking`),
      ]);
      setOrder(orderRes.data.data.order);
      setTrackingData(trackingData.data.data);
    } catch (error) {
      console.error('Failed to fetch order:', error);
      router.push('/account/orders');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!cancelReason.trim()) return;

    try {
      await api.post(`/orders/${id}/cancel`, { reason: cancelReason });
      toast.success('Order cancelled successfully');
      setShowCancelModal(false);
      setCancelReason('');
      fetchOrder();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to cancel order');
    }
  };

  const canCancel = order?.status && ['placed', 'confirmed'].includes(order.status);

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

  if (loading) {
    return (
      <AccountLayout>
        <div className="space-y-6 animate-pulse">
          <div className="h-8 w-1/4 bg-gray-200 rounded" />
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex gap-4">
              <div className="w-20 h-20 bg-gray-200 rounded-lg" />
              <div className="flex-1 space-y-3">
                <div className="h-4 w-1/4 bg-gray-200 rounded" />
                <div className="h-3 w-1/3 bg-gray-200 rounded" />
              </div>
            </div>
          </div>
        </div>
      </AccountLayout>
    );
  }

  if (!order) {
    return (
      <AccountLayout>
        <div className="text-center py-12">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Order not found</h1>
          <Link href="/account/orders">
            <Button>Back to Orders</Button>
          </Link>
        </div>
      </AccountLayout>
    );
  }

  const currentStatusIndex = statusOrder.indexOf(order.status);
  const paymentMethod = order.payment?.method ? order.payment.method.charAt(0).toUpperCase() + order.payment.method.slice(1) : 'N/A';

  return (
    <AccountLayout>
      <div className="space-y-6">
        <Link
          href="/account/orders"
          className="inline-flex items-center gap-2 text-primary-600 hover:underline text-sm font-medium"
        >
          <ChevronLeftIcon className="h-4 w-4" />
          Back to Orders
        </Link>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Order #{order.order_number}</h1>
              <p className="text-gray-500 mt-1">Placed on {formatDateTime(order.created_at)}</p>
            </div>
            <div className="flex items-center gap-4">
              <Badge variant={getStatusBadge(order.status)} className="text-lg px-4 py-2">
                {formatStatus(order.status)}
              </Badge>
              {order.payment_status !== 'paid' && (
                <Badge variant="warning">{order.payment_status.charAt(0).toUpperCase() + order.payment_status.slice(1)}</Badge>
              )}
            </div>
          </div>

          <div className="border-t border-gray-200 pt-6 mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Order Timeline</h3>
            <div className="relative">
              <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gray-200" />
              <div className="space-y-6">
                {statusOrder.map((status, index) => {
                  const tracking = order.tracking?.find((t: any) => t.status === status);
                  const isCompleted = index <= currentStatusIndex;
                  const isCurrent = index === currentStatusIndex;

                  return (
                    <div key={status} className="relative flex items-start gap-4">
                      <div className={clsx(
                        'w-4 h-4 rounded-full flex-shrink-0 border-2 relative z-10',
                        isCompleted ? 'bg-primary-600 border-primary-600' : 'bg-white border-gray-300'
                      )}>
                        {isCompleted && <CheckCircleIcon className="w-3 h-3 text-white mx-auto my-0.5" />}
                      </div>
                      <div className="flex-1 pt-1">
                        <div className={clsx('font-medium', isCurrent ? 'text-gray-900' : 'text-gray-700')}>
                          {formatStatus(status)}
                        </div>
                        <div className="text-sm text-gray-500 mt-1">
                          {tracking?.description || (isCompleted ? 'Completed' : 'Pending')}
                        </div>
                        {tracking?.timestamp && (
                          <div className="text-xs text-gray-400 mt-1">
                            {formatDateTime(tracking.timestamp)}
                          </div>
                        )}
                        {tracking?.location && (
                          <div className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                            <MapPinIcon className="h-3 w-3" />
                            {tracking.location}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4">Order Items</h2>
              <div className="space-y-4">
                {order.items?.map((item: any) => (
                  <div key={item.id} className="flex gap-4 p-4 bg-gray-50 rounded-lg">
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
            </div>

            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4">Delivery Address</h2>
              <address className="text-gray-700 not-italic space-y-1">
                <p className="font-medium">{order.shipping_address?.name}</p>
                <p>{order.shipping_address?.phone}</p>
                <p>{order.shipping_address?.address_line1}</p>
                {order.shipping_address?.address_line2 && <p>{order.shipping_address?.address_line2}</p>}
                <p>{order.shipping_address?.city}, {order.shipping_address?.state} - {order.shipping_address?.pincode}</p>
                {order.shipping_address?.landmark && <p>Landmark: {order.shipping_address?.landmark}</p>}
              </address>
            </div>
          </div>

          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white rounded-xl border border-gray-200 p-6 sticky top-24">
              <h2 className="text-lg font-bold text-gray-900 mb-4">Price Details</h2>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Price ({order.items?.reduce((sum: number, i: any) => sum + i.quantity, 0)} items)</span>
                  <span className="font-medium text-gray-900">{formatPrice(order.subtotal)}</span>
                </div>
                {order.discount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Discount</span>
                    <span className="font-medium">-{formatPrice(order.discount)}</span>
                  </div>
                )}
                {order.coupon_discount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Coupon ({order.coupon_code})</span>
                    <span className="font-medium">-{formatPrice(order.coupon_discount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-600">Delivery Charges</span>
                  <span className="font-medium text-gray-900">{order.shipping_charges === 0 ? 'FREE' : formatPrice(order.shipping_charges)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">GST (18%)</span>
                  <span className="font-medium text-gray-900">{formatPrice(order.tax)}</span>
                </div>
                <div className="border-t border-gray-200 pt-3">
                  <div className="flex justify-between text-lg font-bold">
                    <span>Total Amount</span>
                    <span className="text-primary-600">{formatPrice(order.total)}</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-gray-200 space-y-3">
                <h3 className="font-medium text-gray-900">Payment Method</h3>
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <div className="w-10 h-10 rounded-lg bg-primary-100 flex items-center justify-center">
                    {paymentMethod === 'Cod' ? '💵' : paymentMethod === 'Upi' ? '📱' : '💳'}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{paymentMethod}</p>
                    <p className="text-sm text-gray-500">{order.payment_status === 'paid' ? 'Paid' : 'Pending'}</p>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-gray-200 space-y-3">
                <h3 className="font-medium text-gray-900">Order Summary</h3>
                <div className="space-y-2 text-sm text-gray-600">
                  <div className="flex justify-between">
                    <span>Order Date</span>
                    <span className="font-medium text-gray-900">{formatDateTime(order.created_at)}</span>
                  </div>
                  {order.estimated_delivery_date && (
                    <div className="flex justify-between">
                      <span>Estimated Delivery</span>
                      <span className="font-medium text-gray-900">{formatDate(order.estimated_delivery_date)}</span>
                    </div>
                  )}
                  {order.delivered_at && (
                    <div className="flex justify-between">
                      <span>Delivered On</span>
                      <span className="font-medium text-gray-900">{formatDateTime(order.delivered_at)}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-3">
                {canCancel && (
                  <Button variant="outline" className="w-full" onClick={() => setShowCancelModal(true)}>
                    <RotateCcwIcon className="h-4 w-4" />
                    Cancel Order
                  </Button>
                )}
                {order.status === 'delivered' && (
                  <Button variant="outline" className="w-full">
                    <RotateCcwIcon className="h-4 w-4" />
                    Return/Replace
                  </Button>
                )}
                <Button variant="primary" className="w-full" onClick={() => router.push(`/account/orders?reorder=${order.id}`)}>
                  Buy Again
                </Button>
                <Button variant="secondary" className="w-full" onClick={() => router.push('/account/orders')}>
                  Back to Orders
                </Button>
              </div>
            </div>
          </div>
        </div>

        <Modal isOpen={showCancelModal} onClose={() => { setShowCancelModal(false); setCancelReason(''); }} title="Cancel Order" size="md">
          <div className="space-y-4">
            <p className="text-gray-600">Are you sure you want to cancel order <span className="font-mono text-gray-900">#{order.order_number}</span>? This action cannot be undone.</p>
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
              <Button variant="outline" className="flex-1" onClick={() => { setShowCancelModal(false); setCancelReason(''); }}>
                Keep Order
              </Button>
              <Button variant="danger" className="flex-1" onClick={handleCancelOrder}>
                Cancel Order
              </Button>
            </div>
          </div>
        </Modal>
      </AccountLayout>
    );
  );
}