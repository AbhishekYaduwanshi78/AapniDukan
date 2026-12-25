'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { TruckIcon, CreditCardIcon, ShieldCheckIcon, CheckCircleIcon, ChevronRightIcon, MapPinIcon, LockClosedIcon, ArrowRightIcon } from '@heroicons/react/24/outline';
import { clsx } from 'clsx';
import { formatPrice } from '@/lib/api';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { useCartStore } from '@/store/cartStore';
import { useAuthStore } from '@/store/authStore';
import toast from 'react-hot-toast';

const CHECKOUT_STEPS = [
  { id: 1, title: 'Login', description: 'Sign in or continue as guest', icon: '👤' },
  { id: 2, title: 'Address', description: 'Delivery address', icon: '📍' },
  { id: 3, title: 'Summary', description: 'Review your order', icon: '📋' },
  { id: 4, title: 'Payment', description: 'Choose payment method', icon: '💳' },
  { id: 5, title: 'Confirmation', description: 'Order confirmed', icon: '✅' },
];

const PAYMENT_METHODS = [
  { id: 'upi', label: 'UPI', description: 'Pay via UPI apps (GPay, PhonePe, Paytm)', icon: '📱' },
  { id: 'card', label: 'Credit/Debit Card', description: 'Visa, Mastercard, RuPay, Amex', icon: '💳' },
  { id: 'netbanking', label: 'Net Banking', description: 'Pay directly from your bank account', icon: '🏦' },
  { id: 'cod', label: 'Cash on Delivery', description: 'Pay when you receive the order', icon: '💵' },
  { id: 'wallet', label: 'AapniDukan Wallet', description: 'Use your wallet balance', icon: '👛' },
];

export default function CheckoutPage() {
  const router = useRouter();
  const { items, fetchCart, getSubtotal, getDiscount, getTotal, clearCart } = useCartStore();
  const { isAuthenticated, user, checkAuth } = useAuthStore();

  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [addresses, setAddresses] = useState<any[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [editingAddress, setEditingAddress] = useState<any>(null);
  const [addressForm, setAddressForm] = useState({
    type: 'shipping',
    name: '',
    phone: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    pincode: '',
    country: 'India',
    landmark: '',
    isDefault: false,
  });
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<'upi' | 'card' | 'netbanking' | 'cod' | 'wallet'>('upi');
  const [couponCode, setCouponCode] = useState('');
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponValid, setCouponValid] = useState(false);
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [orderId, setOrderId] = useState<string>('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const subtotal = getSubtotal();
  const discount = getDiscount();
  const total = getTotal() - couponDiscount;
  const shipping = subtotal >= 500 ? 0 : 40;
  const tax = Math.round((subtotal - discount - couponDiscount) * 0.18);

  useEffect(() => {
    fetchCart();
    checkAuth();
  }, [fetchCart, checkAuth]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchAddresses();
    }
  }, [isAuthenticated]);

  const fetchAddresses = async () => {
    try {
      const response = await api.get('/addresses');
      setAddresses(response.data.data.addresses);
      const defaultAddr = response.data.data.addresses.find((a: any) => a.is_default);
      if (defaultAddr) setSelectedAddressId(defaultAddr.id);
    } catch (error) {
      console.error('Failed to fetch addresses:', error);
    }
  };

  const handleAddressSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingAddress) {
        await api.put(`/addresses/${editingAddress.id}`, addressForm);
        toast.success('Address updated');
      } else {
        const response = await api.post('/addresses', addressForm);
        toast.success('Address added');
        setSelectedAddressId(response.data.data.address.id);
      }
      setShowAddressModal(false);
      setEditingAddress(null);
      resetAddressForm();
      fetchAddresses();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to save address');
    }
  };

  const handleEditAddress = (address: any) => {
    setEditingAddress(address);
    setAddressForm({
      type: address.type,
      name: address.name,
      phone: address.phone,
      addressLine1: address.address_line1,
      addressLine2: address.address_line2 || '',
      city: address.city,
      state: address.state,
      pincode: address.pincode,
      country: address.country,
      landmark: address.landmark || '',
      isDefault: address.is_default,
    });
    setShowAddressModal(true);
  };

  const handleDeleteAddress = async (id: string) => {
    if (confirm('Are you sure you want to delete this address?')) {
      try {
        await api.delete(`/addresses/${id}`);
        toast.success('Address deleted');
        fetchAddresses();
        if (selectedAddressId === id) setSelectedAddressId('');
      } catch (error: any) {
        toast.error(error.response?.data?.error || 'Failed to delete address');
      }
    }
  };

  const resetAddressForm = () => {
    setAddressForm({
      type: 'shipping',
      name: '',
      phone: '',
      addressLine1: '',
      addressLine2: '',
      city: '',
      state: '',
      pincode: '',
      country: 'India',
      landmark: '',
      isDefault: false,
    });
  };

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    setApplyingCoupon(true);
    try {
      const response = await api.post('/payments/validate-coupon', { code: couponCode, subtotal: subtotal - discount });
      setCouponDiscount(response.data.data.discount);
      setCouponValid(true);
      toast.success('Coupon applied!');
    } catch (error: any) {
      setCouponDiscount(0);
      setCouponValid(false);
      toast.error(error.response?.data?.error || 'Invalid coupon');
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setCouponCode('');
    setCouponDiscount(0);
    setCouponValid(false);
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      toast.error('Please select a delivery address');
      setCurrentStep(2);
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/orders', {
        addressId: selectedAddressId,
        paymentMethod: selectedPaymentMethod,
        couponCode: couponValid ? couponCode : undefined,
      });

      setOrderId(response.data.data.order.id);

      if (selectedPaymentMethod === 'cod') {
        await clearCart();
        setCurrentStep(5);
        setShowSuccessModal(true);
      } else {
        setCurrentStep(4);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to place order');
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = async () => {
    if (!orderId) return;

    setLoading(true);
    try {
      const paymentData: any = { orderId, method: selectedPaymentMethod };
      
      if (selectedPaymentMethod === 'upi') {
        const upiId = prompt('Enter your UPI ID:');
        if (!upiId) { setLoading(false); return; }
        paymentData.upiId = upiId;
      }

      const response = await api.post('/payments/process', paymentData);
      
      if (response.data.data.payment.status === 'paid') {
        await clearCart();
        setCurrentStep(5);
        setShowSuccessModal(true);
      } else {
        toast.error('Payment failed. Please try again.');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Payment failed');
    } finally {
      setLoading(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Cart is Empty</h1>
          <p className="text-gray-500 mb-6">Add some products to your cart before checking out.</p>
          <Link href="/">
            <Button>Continue Shopping</Button>
          </Link>
        </div>
      </div>
    );
  }

  const canProceed = {
    1: isAuthenticated || true,
    2: selectedAddressId !== '',
    3: true,
    4: true,
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <div className="flex items-center justify-between">
            {CHECKOUT_STEPS.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <div className={clsx(
                  'flex items-center justify-center w-10 h-10 rounded-full text-sm font-medium transition-all',
                  currentStep >= step.id
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-200 text-gray-500'
                )}>
                  {currentStep > step.id ? <CheckCircleIcon className="h-5 w-5" /> : step.icon}
                </div>
                {index < CHECKOUT_STEPS.length - 1 && (
                  <div className={clsx(
                    'w-24 h-0.5 mx-2',
                    currentStep > step.id ? 'bg-primary-600' : 'bg-gray-200'
                  )} />
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-between mt-4 text-xs text-gray-500">
            {CHECKOUT_STEPS.map(step => (
              <div key={step.id} className={clsx('w-24 text-center', currentStep === step.id ? 'font-medium text-primary-600' : '')}>
                {step.title}
              </div>
            ))}
          </div>
        </div>

        {currentStep === 1 && !isAuthenticated && (
          <div className="max-w-md mx-auto bg-white rounded-xl border border-gray-200 p-8">
            <h2 className="text-xl font-bold text-gray-900 mb-2">Sign in to Continue</h2>
            <p className="text-gray-500 mb-6">Or continue as guest</p>
            <div className="space-y-3">
              <Link href="/login?redirect=/checkout">
                <Button variant="primary" className="w-full">Sign In</Button>
              </Link>
              <Link href="/register?redirect=/checkout">
                <Button variant="outline" className="w-full">Create Account</Button>
              </Link>
              <Button variant="secondary" className="w-full" onClick={() => setCurrentStep(2)}>
                Continue as Guest
              </Button>
            </div>
          </div>
        )}

        {currentStep === 2 && (
          <div className="max-w-3xl mx-auto">
            <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <MapPinIcon className="h-5 w-5 text-primary-600" />
                Delivery Address
              </h2>

              {addresses.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-gray-500 mb-4">No saved addresses found</p>
                  <Button onClick={() => { setEditingAddress(null); resetAddressForm(); setShowAddressModal(true); }}>
                    Add New Address
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {addresses.map((address) => (
                    <label
                      key={address.id}
                      className={clsx(
                        'block p-4 border rounded-lg cursor-pointer transition-colors',
                        selectedAddressId === address.id
                          ? 'border-primary-600 bg-primary-50'
                          : 'border-gray-200 hover:border-gray-300'
                      )}
                    >
                      <input
                        type="radio"
                        name="address"
                        value={address.id}
                        checked={selectedAddressId === address.id}
                        onChange={() => setSelectedAddressId(address.id)}
                        className="sr-only"
                      />
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-gray-900">{address.name}</span>
                            {address.is_default && <Badge variant="primary" size="sm">Default</Badge>}
                          </div>
                          <p className="text-sm text-gray-600 mt-1">{address.phone}</p>
                          <p className="text-sm text-gray-600 mt-1">
                            {address.address_line1}{address.address_line2 && `, ${address.address_line2}`}
                            <br />
                            {address.city}, {address.state} - {address.pincode}
                            {address.landmark && ` (${address.landmark})`}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button variant="outline" size="sm" onClick={(e) => { e.preventDefault(); handleEditAddress(address); }}>
                            Edit
                          </Button>
                          {addresses.length > 1 && (
                            <Button variant="ghost" size="sm" onClick={(e) => { e.preventDefault(); handleDeleteAddress(address.id); }}>
                              Delete
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  <Button variant="outline" className="w-full mt-2" onClick={() => { setEditingAddress(null); resetAddressForm(); setShowAddressModal(true); }}>
                    + Add New Address
                  </Button>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setCurrentStep(1)}>Back</Button>
              <Button onClick={() => setCurrentStep(3)} disabled={!selectedAddressId}>
                Continue
                <ArrowRightIcon className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {currentStep === 3 && (
          <div className="max-w-3xl mx-auto">
            <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <TruckIcon className="h-5 w-5 text-primary-600" />
                Order Summary
              </h2>
              <div className="space-y-3 max-h-64 overflow-y-auto pr-2">
                {items.map((item) => (
                  <div key={item.cartItemId} className="flex gap-3">
                    <div className="relative w-16 h-16 flex-shrink-0 rounded-lg overflow-hidden bg-gray-100">
                      <Image
                        src={item.variant.images[0] || 'https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=400'}
                        alt={item.product.name}
                        fill
                        className="object-cover"
                        sizes="64px"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <Link href={`/product/${item.product.slug}`} className="font-medium text-gray-900 hover:text-primary-600 text-sm line-clamp-1 block">
                        {item.product.name}
                      </Link>
                      <p className="text-xs text-gray-500">{item.variant.name}</p>
                      <p className="text-sm text-gray-500">Qty: {item.quantity}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium text-gray-900">{formatPrice(item.variant.price * item.quantity)}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="border-t border-gray-200 pt-4 space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-gray-600">Subtotal</span><span>{formatPrice(subtotal)}</span></div>
                {discount > 0 && <div className="flex justify-between text-green-600"><span>Discount</span><span>-{formatPrice(discount)}</span></div>}
                {couponDiscount > 0 && <div className="flex justify-between text-green-600"><span>Coupon ({couponCode})</span><span>-{formatPrice(couponDiscount)}</span></div>}
                <div className="flex justify-between"><span className="text-gray-600">Delivery</span><span>{shipping === 0 ? 'FREE' : formatPrice(shipping)}</span></div>
                <div className="flex justify-between"><span className="text-gray-600">GST (18%)</span><span>{formatPrice(tax)}</span></div>
                <div className="border-t border-gray-200 pt-2 flex justify-between text-lg font-bold">
                  <span>Total</span><span className="text-primary-600">{formatPrice(total)}</span>
                </div>
              </div>

              <div className="mt-4">
                <label className="label">Coupon Code</label>
                <div className="flex gap-2">
                  <Input
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="Enter coupon code"
                    disabled={couponValid}
                  />
                  {couponValid ? (
                    <Button variant="outline" onClick={handleRemoveCoupon} className="whitespace-nowrap">Remove</Button>
                  ) : (
                    <Button onClick={handleApplyCoupon} disabled={applyingCoupon || !couponCode.trim()} className="whitespace-nowrap">
                      {applyingCoupon ? 'Applying...' : 'Apply'}
                    </Button>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setCurrentStep(2)}>Back</Button>
              <Button onClick={() => setCurrentStep(4)}>
                Continue
                <ArrowRightIcon className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {currentStep === 4 && (
          <div className="max-w-3xl mx-auto">
            <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <CreditCardIcon className="h-5 w-5 text-primary-600" />
                Payment Method
              </h2>

              <div className="grid gap-3">
                {PAYMENT_METHODS.map((method) => (
                  <label
                    key={method.id}
                    className={clsx(
                      'p-4 border rounded-lg cursor-pointer transition-all flex items-center gap-4',
                      selectedPaymentMethod === method.id
                        ? 'border-primary-600 bg-primary-50 ring-2 ring-primary-600/20'
                        : 'border-gray-200 hover:border-gray-300'
                    )}
                  >
                    <input
                      type="radio"
                      name="payment"
                      value={method.id}
                      checked={selectedPaymentMethod === method.id}
                      onChange={() => setSelectedPaymentMethod(method.id as any)}
                      className="sr-only"
                    />
                    <span className="text-2xl">{method.icon}</span>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">{method.label}</p>
                      <p className="text-sm text-gray-500">{method.description}</p>
                    </div>
                    {method.id === 'cod' && total > 50000 && (
                      <Badge variant="danger" className="ml-4">Not Available</Badge>
                    )}
                  </label>
                ))}
              </div>

              {selectedPaymentMethod === 'cod' && total > 50000 && (
                <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-800 text-sm">
                  Cash on Delivery is not available for orders above ₹50,000. Please choose another payment method.
                </div>
              )}

              <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-2 text-sm text-gray-700 mb-2">
                  <ShieldCheckIcon className="h-5 w-5 text-green-600" />
                  <span>Your payment is secure and encrypted</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-700">
                  <LockClosedIcon className="h-5 w-5 text-green-600" />
                  <span>We don't store your card details</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setCurrentStep(3)}>Back</Button>
              <Button onClick={selectedPaymentMethod === 'cod' ? handlePlaceOrder : handlePayment} disabled={loading || (selectedPaymentMethod === 'cod' && total > 50000)}>
                {loading ? 'Processing...' : selectedPaymentMethod === 'cod' ? 'Place Order' : 'Pay Now'}
                <ArrowRightIcon className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {currentStep === 5 && (
          <div className="max-w-md mx-auto text-center">
            <div className="bg-white rounded-xl border border-gray-200 p-8">
              <div className="w-20 h-20 mx-auto mb-6 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircleIcon className="h-10 w-10 text-green-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Order Placed Successfully!</h2>
              <p className="text-gray-500 mb-6">Your order has been confirmed and will be processed shortly.</p>
              <div className="bg-gray-50 rounded-lg p-4 mb-6 text-left">
                <p className="text-sm text-gray-600"><span className="font-medium text-gray-900">Order ID:</span> {orderId}</p>
                <p className="text-sm text-gray-600"><span className="font-medium text-gray-900">Amount Paid:</span> {formatPrice(total)}</p>
                <p className="text-sm text-gray-600"><span className="font-medium text-gray-900">Payment:</span> {PAYMENT_METHODS.find(m => m.id === selectedPaymentMethod)?.label}</p>
              </div>
              <div className="flex gap-3">
                <Button variant="outline" className="flex-1" onClick={() => router.push('/account/orders')}>
                  View Orders
                </Button>
                <Button className="flex-1" onClick={() => router.push('/')}>
                  Continue Shopping
                </Button>
              </div>
            </div>
          </div>
        )}

        <Modal isOpen={showAddressModal} onClose={() => { setShowAddressModal(false); setEditingAddress(null); resetAddressForm(); }} title={editingAddress ? 'Edit Address' : 'Add New Address'} size="lg">
          <form onSubmit={handleAddressSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Input label="Full Name" value={addressForm.name} onChange={(e) => setAddressForm({...addressForm, name: e.target.value})} required />
              <Input label="Phone" type="tel" value={addressForm.phone} onChange={(e) => setAddressForm({...addressForm, phone: e.target.value})} required />
            </div>
            <Input label="Address Line 1" value={addressForm.addressLine1} onChange={(e) => setAddressForm({...addressForm, addressLine1: e.target.value})} required />
            <Input label="Address Line 2 (Optional)" value={addressForm.addressLine2} onChange={(e) => setAddressForm({...addressForm, addressLine2: e.target.value})} />
            <div className="grid grid-cols-3 gap-4">
              <Input label="City" value={addressForm.city} onChange={(e) => setAddressForm({...addressForm, city: e.target.value})} required />
              <Input label="State" value={addressForm.state} onChange={(e) => setAddressForm({...addressForm, state: e.target.value})} required />
              <Input label="Pincode" value={addressForm.pincode} onChange={(e) => setAddressForm({...addressForm, pincode: e.target.value.replace(/\D/g, '').slice(0, 6)})} required />
            </div>
            <Input label="Landmark (Optional)" value={addressForm.landmark} onChange={(e) => setAddressForm({...addressForm, landmark: e.target.value})} />
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={addressForm.isDefault} onChange={(e) => setAddressForm({...addressForm, isDefault: e.target.checked})} className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500" />
              <span className="text-sm text-gray-700">Set as default address</span>
            </label>
            <div className="flex gap-3 pt-4">
              <Button variant="outline" type="button" onClick={() => { setShowAddressModal(false); setEditingAddress(null); resetAddressForm(); }} className="flex-1">Cancel</Button>
              <Button type="submit" className="flex-1">{editingAddress ? 'Update' : 'Save'}</Button>
            </div>
          </form>
        </Modal>

        <Modal isOpen={showSuccessModal} onClose={() => { setShowSuccessModal(false); router.push('/account/orders'); }} title="Order Confirmed!" showCloseButton={false}>
          <div className="text-center">
            <div className="w-20 h-20 mx-auto mb-4 bg-green-100 rounded-full flex items-center justify-center">
              <CheckCircleIcon className="h-10 w-10 text-green-600" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Order placed successfully!</h3>
            <p className="text-gray-500 mb-4">Order ID: <span className="font-mono text-gray-900">{orderId}</span></p>
            <p className="text-gray-500 mb-6">You will receive a confirmation SMS and email shortly.</p>
            <Button className="w-full" onClick={() => { setShowSuccessModal(false); router.push('/account/orders'); }}>
              View My Orders
            </Button>
          </div>
        </Modal>
      </div>
    </div>
  );
}