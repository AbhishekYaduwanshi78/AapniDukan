'use client';

import Link from 'next/link';


const footerLinks = {
  about: [
    { label: 'About AapniDukan', href: '/about' },
    { label: 'Contact Us', href: '/contact' },
    { label: 'Careers', href: '/careers' },
    { label: 'Press & Media', href: '/press' },
    { label: 'Corporate Information', href: '/corporate' },
  ],
  help: [
    { label: 'Help Center', href: '/help' },
    { label: 'Track Order', href: '/track-order' },
    { label: 'Cancellation & Returns', href: '/returns' },
    { label: 'Shipping Policy', href: '/shipping' },
    { label: 'FAQs', href: '/faqs' },
  ],
  policy: [
    { label: 'Terms & Conditions', href: '/terms' },
    { label: 'Privacy Policy', href: '/privacy' },
    { label: 'Return Policy', href: '/return-policy' },
    { label: 'Cancellation Policy', href: '/cancellation-policy' },
    { label: 'Grievance Redressal', href: '/grievance' },
  ],
  social: [
    { label: 'Facebook', href: 'https://facebook.com', icon: 'f' },
{ label: 'Twitter', href: 'https://twitter.com', icon: '𝕏' },
{ label: 'Instagram', href: 'https://instagram.com', icon: '◎' },
{ label: 'YouTube', href: 'https://youtube.com', icon: '▶' },
  ],
};

const paymentMethods = [
  { label: 'UPI', icon: '📱' },
  { label: 'Credit/Debit Cards', icon: '💳' },
  { label: 'Net Banking', icon: '🏦' },
  { label: 'Cash on Delivery', icon: '💵' },
  { label: 'Wallet', icon: '👛' },
];

export function Footer() {
  return (
    <footer className="bg-gray-50 border-t border-gray-200" role="contentinfo">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-8 mb-12">
          <div className="col-span-2 lg:col-span-1">
            <Link href="/" className="flex items-center gap-2 mb-4" aria-label="AapniDukan Home">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-600 to-primary-800 flex items-center justify-center">
                <span className="text-white font-bold text-xl">AD</span>
              </div>
            </Link>
            <p className="text-gray-600 text-sm mb-4">
              India&apos;s trusted online shopping destination. Quality products, great prices, delivered to your doorstep.
            </p>
            <div className="flex gap-4">
              {footerLinks.social.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gray-400 hover:text-primary-600 transition-colors"
                  aria-label={social.label}
                >
                  <span className="h-6 w-6 inline-flex items-center justify-center">{social.icon}</span>
                </a>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-gray-900 mb-4">About Us</h3>
            <ul className="space-y-2">
              {footerLinks.about.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="text-gray-600 hover:text-primary-600 text-sm transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-gray-900 mb-4">Help & Support</h3>
            <ul className="space-y-2">
              {footerLinks.help.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="text-gray-600 hover:text-primary-600 text-sm transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-gray-900 mb-4">Policies</h3>
            <ul className="space-y-2">
              {footerLinks.policy.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="text-gray-600 hover:text-primary-600 text-sm transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-gray-900 mb-4">Payment Methods</h3>
            <ul className="space-y-2">
              {paymentMethods.map((method) => (
                <li key={method.label} className="flex items-center gap-2 text-gray-600 text-sm">
                  <span>{method.icon}</span>
                  <span>{method.label}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-200 pt-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-gray-500 text-sm">
              © {new Date().getFullYear()} AapniDukan. All rights reserved.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4 text-sm text-gray-500">
              <span>Made with ❤️ in India</span>
              <span>|</span>
              <span>Secure & Trusted</span>
              <span>|</span>
              <span>ISO 27001 Certified</span>
            </div>

            <div className="flex items-center gap-4">
              <img
                src="https://img.icons8.com/color/48/000000/visa.png"
                alt="Visa"
                className="h-6 w-auto opacity-70"
              />
              <img
                src="https://img.icons8.com/color/48/000000/mastercard.png"
                alt="Mastercard"
                className="h-6 w-auto opacity-70"
              />
              <img
                src="https://img.icons8.com/color/48/000000/rupay.png"
                alt="RuPay"
                className="h-6 w-auto opacity-70"
              />
              <img
                src="https://img.icons8.com/color/48/000000/upi.png"
                alt="UPI"
                className="h-6 w-auto opacity-70"
              />
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}