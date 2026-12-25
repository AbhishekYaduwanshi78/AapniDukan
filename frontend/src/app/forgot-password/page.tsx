'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeftIcon, EnvelopeIcon, PhoneIcon } from '@heroicons/react/24/outline';
import { clsx } from 'clsx';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import toast from 'react-hot-toast';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedRedirect = searchParams.get('redirect') || '';
  const redirect = requestedRedirect.startsWith('/') && !requestedRedirect.startsWith('//') && !requestedRedirect.includes(String.fromCharCode(92)) ? requestedRedirect : '/login';

  const [step, setStep] = useState<'contact' | 'otp' | 'reset'>('contact');
  const [formData, setFormData] = useState({
    email: '',
    phone: '',
    otp: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [resetToken, setResetToken] = useState('');

  const validateContact = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.email && !formData.phone) {
      newErrors.contact = 'Email or phone is required';
    } else if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Invalid email address';
    } else if (formData.phone && !/^[6-9]\d{9}$/.test(formData.phone)) {
      newErrors.phone = 'Invalid phone number';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateOtp = () => {
    if (formData.otp.length !== 6) {
      setErrors({ otp: 'Please enter 6-digit OTP' });
      return false;
    }
    setErrors({});
    return true;
  };

  const validateReset = () => {
    const newErrors: Record<string, string> = {};
    if (formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    }
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateContact()) return;

    setLoading(true);
    try {
      await api.post('/auth/forgot-password', {
        email: formData.email || undefined,
        phone: formData.phone || undefined,
      });
      setStep('otp');
      toast.success('OTP sent successfully');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateOtp()) return;

    setLoading(true);
    try {
      const response = await api.post('/auth/verify-otp', {
        email: formData.email || undefined,
        phone: formData.phone || undefined,
        otp: formData.otp,
        purpose: 'reset',
      });
      setResetToken(response.data.data.resetToken);
      setStep('reset');
      toast.success('OTP verified successfully');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateReset()) return;

    setLoading(true);
    try {
      await api.post('/auth/reset-password', {
        token: resetToken,
        password: formData.password,
        confirmPassword: formData.confirmPassword,
      });
      toast.success('Password reset successfully! Redirecting to login...');
      setTimeout(() => router.push(`${redirect}?reset=success`), 1500);
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', {
        email: formData.email || undefined,
        phone: formData.phone || undefined,
      });
      toast.success('OTP resent');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to resend OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 mb-6">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-600 to-primary-800 flex items-center justify-center">
              <span className="text-white font-bold text-xl">AD</span>
            </div>
          </Link>
          <button
            onClick={() => router.push('/login')}
            className="absolute left-0 top-0 p-2 text-gray-400 hover:text-gray-600"
            aria-label="Back to login"
          >
            <ArrowLeftIcon className="h-5 w-5" />
          </button>
          <h1 className="text-2xl font-bold text-gray-900">Reset Password</h1>
          <p className="text-gray-500 mt-2">
            {step === 'contact' && 'Enter your email or phone to receive a reset OTP'}
            {step === 'otp' && 'Enter the 6-digit OTP sent to your email/phone'}
            {step === 'reset' && 'Enter your new password'}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-8">
          {step === 'contact' && (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label className="label">Email or Phone</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                    {formData.email ? <EnvelopeIcon className="h-5 w-5" /> : <PhoneIcon className="h-5 w-5" />}
                  </div>
                  <input
                    type={formData.email ? 'email' : 'tel'}
                    value={formData.email || formData.phone}
                    onChange={(e) => {
                      const value = e.currentTarget.value;
                      if (value.includes('@')) {
                        setFormData({ ...formData, email: value, phone: '' });
                      } else {
                        setFormData({ ...formData, phone: value.replace(/\D/g, '').slice(0, 10), email: '' });
                      }
                    }}
                    placeholder="Enter email or phone"
                    className={clsx('input pl-10', errors.contact || errors.email || errors.phone ? 'input-error' : '')}
                    required
                    autoComplete={formData.email ? 'email' : 'tel'}
                  />
                </div>
                {(errors.contact || errors.email || errors.phone) && (
                  <p className="mt-1.5 text-sm text-red-600">{errors.contact || errors.email || errors.phone}</p>
                )}
              </div>
              <Button type="submit" className="w-full py-3" disabled={loading}>
                {loading ? 'Sending...' : 'Send OTP'}
              </Button>
            </form>
          )}

          {step === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <p className="text-sm text-gray-500 text-center">
                OTP sent to {formData.email || formData.phone}
              </p>
              <div className="flex justify-center gap-3">
                {[...Array(6)].map((_, i) => (
                  <input
                    key={i}
                    type="text"
                    maxLength={1}
                    value={formData.otp[i] || ''}
                    onChange={(e) => {
                      const newOtp = formData.otp.slice(0, i) + e.currentTarget.value + formData.otp.slice(i + 1);
                      setFormData({ ...formData, otp: newOtp });
                      if (e.currentTarget.value && i < 5) {
                        (e.target.nextElementSibling as HTMLInputElement)?.focus();
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Backspace' && !e.currentTarget.value && i > 0) {
                        (e.currentTarget.previousElementSibling as HTMLInputElement)?.focus();
                      }
                    }}
                    className="w-10 h-12 text-center text-xl border border-gray-300 rounded-lg focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                    autoComplete="one-time-code"
                  />
                ))}
              </div>
              {errors.otp && <p className="text-center text-sm text-red-600">{errors.otp}</p>}
              <Button type="submit" className="w-full py-3" disabled={loading}>
                {loading ? 'Verifying...' : 'Verify OTP'}
              </Button>
              <Button variant="ghost" onClick={handleResendOtp} className="w-full text-sm" disabled={loading}>
                Resend OTP
              </Button>
            </form>
          )}

          {step === 'reset' && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <Input
                label="New Password"
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.currentTarget.value })}
                error={errors.password}
                placeholder="Enter new password"
                required
                autoComplete="new-password"
              />
              <Input
                label="Confirm Password"
                type="password"
                value={formData.confirmPassword}
                onChange={(e) => setFormData({ ...formData, confirmPassword: e.currentTarget.value })}
                error={errors.confirmPassword}
                placeholder="Confirm new password"
                required
                autoComplete="new-password"
              />
              <Button type="submit" className="w-full py-3" disabled={loading}>
                {loading ? 'Resetting...' : 'Reset Password'}
              </Button>
            </form>
          )}

          <p className="text-center text-sm text-gray-500 mt-6">
            <Link href="/login" className="text-primary-600 hover:underline">
              Back to Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}