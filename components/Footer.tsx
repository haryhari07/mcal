import React from 'react';
import Link from 'next/link';
import { FiTwitter, FiFacebook, FiInstagram, FiGithub } from 'react-icons/fi';
import { CategoryInfo } from '../types';

interface FooterProps {
  categories: CategoryInfo[];
  popularCalculators: Array<{ title: string; slug: string }>;
}

const Footer: React.FC<FooterProps> = ({ categories = [], popularCalculators = [] }) => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-neutral-800 text-white pt-12 pb-6">
      <div className="container-custom">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Categories Column */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Categories</h3>
            <ul className="space-y-2">
              {categories && categories.length > 0 && categories.map((category) => (
                <li key={category.id}>
                  <Link 
                    href={`/category/${category.id}`}
                    className="text-neutral-300 hover:text-white transition-colors"
                  >
                    {category.title}
                  </Link>
                </li>
              ))}
              <li>
                <Link 
                  href="/all-calculators"
                  className="text-neutral-300 hover:text-white transition-colors"
                >
                  All Calculators
                </Link>
              </li>
            </ul>
          </div>

          {/* Popular Calculators Column */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Popular Calculators</h3>
            <ul className="space-y-2">
              {popularCalculators && popularCalculators.length > 0 && popularCalculators.map((calc) => (
                <li key={calc.slug}>
                  <Link 
                    href={`/calculator/${calc.slug}`}
                    className="text-neutral-300 hover:text-white transition-colors"
                  >
                    {calc.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company Column */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Company</h3>
            <ul className="space-y-2">
              <li>
                <Link 
                  href="/about"
                  className="text-neutral-300 hover:text-white transition-colors"
                >
                  About
                </Link>
              </li>
              <li>
                <Link 
                  href="/sitemap"
                  className="text-neutral-300 hover:text-white transition-colors"
                >
                  Sitemap
                </Link>
              </li>
              <li>
                <Link 
                  href="/terms"
                  className="text-neutral-300 hover:text-white transition-colors"
                >
                  Terms of Use
                </Link>
              </li>
              <li>
                <Link 
                  href="/privacy"
                  className="text-neutral-300 hover:text-white transition-colors"
                >
                  Privacy Policy
                </Link>
              </li>
            </ul>
          </div>

          {/* Newsletter Column */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Stay Updated</h3>
            <p className="text-neutral-300 mb-4 text-sm">
              Subscribe to our newsletter for updates on new calculators and features.
            </p>
            <form className="mb-4">
              <div className="flex">
                <input
                  type="email"
                  placeholder="Your email address"
                  className="px-4 py-2 rounded-l text-neutral-800 w-full focus:outline-none focus:ring-2 focus:ring-primary"
                  aria-label="Email for newsletter"
                />
                <button
                  type="submit"
                  className="bg-primary hover:bg-primary-hover px-4 py-2 rounded-r font-medium transition-colors"
                  aria-label="Subscribe to newsletter"
                >
                  Subscribe
                </button>
              </div>
            </form>
            <div className="flex space-x-4 mt-6">
              <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" aria-label="Twitter">
                <FiTwitter className="w-5 h-5 text-neutral-300 hover:text-white transition-colors" />
              </a>
              <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" aria-label="Facebook">
                <FiFacebook className="w-5 h-5 text-neutral-300 hover:text-white transition-colors" />
              </a>
              <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                <FiInstagram className="w-5 h-5 text-neutral-300 hover:text-white transition-colors" />
              </a>
              <a href="https://github.com" target="_blank" rel="noopener noreferrer" aria-label="GitHub">
                <FiGithub className="w-5 h-5 text-neutral-300 hover:text-white transition-colors" />
              </a>
            </div>
          </div>
        </div>

        <div className="border-t border-neutral-700 mt-8 pt-6 text-neutral-400 text-sm">
          <p>© {currentYear} Modern Calculator. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;