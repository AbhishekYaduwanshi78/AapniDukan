'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { EyeIcon, EyeSlashIcon, EnvelopeIcon, PhoneIcon, LockClosedIcon } from '@heroicons/react/24/outline';
import { clsx } from 'clsx';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAuthStore } from '@/store/authStore';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedRedirect = searchParams.get('redirect') || '';
  const redirect = requestedRedirect.startsWith('/') && !requestedRedirect.startsWith('//') && !requestedRedirect.includes(String.fromCharCode(92)) ? requestedRedirect : '/';
  const { setAuth } = useAuthStore();

  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    name: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    
    if (isLogin) {
      if (!formData.email && !formData.phone) {
        newErrors.contact = 'Email or phone is required';
      } else if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
        newErrors.email = 'Invalid email address';
      } else if (formData.phone && !/^[6-9]\d{9}$/.test(formData.phone)) {
        newErrors.phone = 'Invalid phone number';
      }
      if (!formData.password) {
        newErrors.password = 'Password is required';
      }
    } else {
      if (!formData.name.trim()) {
        newErrors.name = 'Name is required';
      }
      if (!formData.email && !formData.phone) {
        newErrors.contact = 'Email or phone is required';
      } else if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
        newErrors.email = 'Invalid email address';
      } else if (formData.phone && !/^[6-9]\d{9}$/.test(formData.phone)) {
        newErrors.phone = 'Invalid phone number';
      }
      if (formData.password.length < 8) {
        newErrors.password = 'Password must be at least 8 characters';
      }
      if (formData.password !== formData.confirmPassword) {
        newErrors.confirmPassword = 'Passwords do not match';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setLoading(true);
    try {
      if (isLogin) {
        const response = await api.post('/auth/login', {
          email: formData.email || undefined,
          phone: formData.phone || undefined,
          password: formData.password,
        });
        setAuth(response.data.data.user);
        toast.success('Welcome back!');
        router.push(redirect);
      } else {
        const response = await api.post('/auth/register', {
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          password: formData.password,
          confirmPassword: formData.confirmPassword,
        });
        setOtpSent(true);
        toast.success('Local demo code is available in the server terminal');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (otp.length !== 6) {
      toast.error('Please enter 6-digit OTP');
      return;
    }

    setOtpLoading(true);
    try {
      await api.post('/auth/verify-otp', {
        email: formData.email,
        phone: formData.phone,
        otp,
        purpose: 'registration',
      });
      
      const response = await api.post('/auth/login', {
        email: formData.email,
        phone: formData.phone,
        password: formData.password,
      });
      
      setAuth(response.data.data.user);
      toast.success('Account verified successfully!');
      router.push(redirect);
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Invalid OTP');
    } finally {
      setOtpLoading(false);
    }
  };

  const handleResendOtp = async () => {
    try {
      await api.post('/auth/send-otp', {
        email: formData.email,
        phone: formData.phone,
      });
      toast.success('OTP resent');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to resend OTP');
    }
  };

  const handleSocialLogin = (provider: string) => {
    toast(`${provider} login coming soon`);
  };

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setErrors({});
    setOtpSent(false);
    setOtp('');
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
          <h1 className="text-2xl font-bold text-gray-900">
            {isLogin ? 'Welcome Back' : 'Create Account'}
          </h1>
          <p className="text-gray-500 mt-2">
            {isLogin ? 'Sign in to your AapniDukan account' : 'Join millions of happy shoppers'}
          </p>
        </div>

        {otpSent && !isLogin ? (
          <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
            <div className="w-16 h-16 mx-auto mb-4 bg-primary-100 rounded-full flex items-center justify-center">
              <span className="text-2xl">📱</span>
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Verify Your Account</h2>
            <p className="text-gray-500 mb-6">
              For this local demo, find the verification code in the backend terminal.
            </p>
            <div className="flex justify-center gap-3 mb-6">
              {[...Array(6)].map((_, i) => (
                <input
                  key={i}
                  type="text"
                  maxLength={1}
                  value={otp[i] || ''}
                  onChange={(e) => {
                    const newOtp = otp.slice(0, i) + e.currentTarget.value + otp.slice(i + 1);
                    setOtp(newOtp);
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
            <Button className="w-full mb-4" onClick={handleVerifyOtp} disabled={otpLoading || otp.length !== 6}>
              {otpLoading ? 'Verifying...' : 'Verify OTP'}
            </Button>
            <Button variant="ghost" onClick={handleResendOtp} className="w-full text-sm">
              Resend OTP
            </Button>
            <Button variant="ghost" onClick={() => { setOtpSent(false); setOtp(''); }} className="w-full text-sm mt-2">
              Back to Registration
            </Button>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-200 p-8">
            <form onSubmit={handleSubmit} className="space-y-4">
              {!isLogin && (
                <Input
                  label="Full Name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.currentTarget.value })}
                  error={errors.name}
                  placeholder="Enter your name"
                  required
                  autoComplete="name"
                />
              )}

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
                    className={clsx(
                      'input pl-10',
                      errors.contact || errors.email || errors.phone ? 'input-error' : ''
                    )}
                    required
                    autoComplete={formData.email ? 'email' : 'tel'}
                  />
                </div>
                {(errors.contact || errors.email || errors.phone) && (
                  <p className="mt-1.5 text-sm text-red-600">{errors.contact || errors.email || errors.phone}</p>
                )}
              </div>

              <div>
                <label className="label flex items-center justify-between">
                  Password
                  {!isLogin && (
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="text-xs text-primary-600 hover:underline"
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  )}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                    <LockClosedIcon className="h-5 w-5" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.currentTarget.value })}
                    placeholder="Enter password"
                    className={clsx('input pl-10', errors.password ? 'input-error' : '')}
                    required
                    autoComplete={isLogin ? 'current-password' : 'new-password'}
                  />
                  {!isLogin && (
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                    >
                      {showPassword ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                    </button>
                  )}
                </div>
                {errors.password && <p className="mt-1.5 text-sm text-red-600">{errors.password}</p>}
              </div>

              {!isLogin && (
                <Input
                  label="Confirm Password"
                  type={showPassword ? 'text' : 'password'}
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.currentTarget.value })}
                  error={errors.confirmPassword}
                  placeholder="Confirm password"
                  required
                  autoComplete="new-password"
                />
              )}

              <Button type="submit" className="w-full py-3" disabled={loading}>
                {loading ? 'Please wait...' : isLogin ? 'Sign In' : 'Create Account'}
              </Button>
            </form>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500">Or continue with</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Button variant="outline" onClick={() => handleSocialLogin('Google')} disabled={loading}>
                <svg className="h-5 w-5 mr-2" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Google
              </Button>
              <Button variant="outline" onClick={() => handleSocialLogin('Phone')} disabled={loading}>
                <PhoneIcon className="h-5 w-5 mr-2" />
                Phone OTP
              </Button>
            </div>

            <p className="text-center text-sm text-gray-500 mt-6">
              {isLogin ? "Don't have an account? " : 'Already have an account? '}
              <button
                type="button"
                onClick={toggleMode}
                className="text-primary-600 hover:underline font-medium"
              >
                {isLogin ? 'Sign Up' : 'Sign In'}
              </button>
            </p>

            {isLogin && (
              <p className="text-center text-sm text-gray-500 mt-4">
                <Link href="/forgot-password" className="text-primary-600 hover:underline">
                  Forgot Password?
                </Link>
              </p>
            )}

            <p className="text-center text-xs text-gray-400 mt-6">
              By continuing, you agree to our{' '}
              <Link href="/terms" className="underline hover:text-primary-600">Terms of Service</Link>
              {' '}and{' '}
              <Link href="/privacy" className="underline hover:text-primary-600">Privacy Policy</Link>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}