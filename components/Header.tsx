import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/router';
import { FiSearch, FiUser, FiMenu, FiX } from 'react-icons/fi';
import { searchCalculators } from '../utils/search';
import { Calculator } from '../types';
import Fuse from 'fuse.js';

interface HeaderProps {
  searchIndex?: Fuse<Calculator>;
  calculators: Calculator[];
}

const Header: React.FC<HeaderProps> = ({ searchIndex, calculators }) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Calculator[]>([]);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  // Handle scroll event for sticky header
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Handle click outside search results
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Handle search input
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);

    if (query.trim() && searchIndex) {
      const results = searchCalculators(searchIndex, query);
      setSearchResults(results.map(result => result.item).slice(0, 5));
    } else {
      setSearchResults([]);
    }
  };

  // Handle search submission
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim() && searchResults.length > 0) {
      router.push(`/calculator/${searchResults[0].slug}`);
      setSearchQuery('');
      setSearchResults([]);
      setIsSearchFocused(false);
    }
  };

  // Handle search result click
  const handleResultClick = (slug: string) => {
    router.push(`/calculator/${slug}`);
    setSearchQuery('');
    setSearchResults([]);
    setIsSearchFocused(false);
  };

  return (
    <header 
      className={`fixed top-0 left-0 right-0 bg-white z-50 transition-all duration-300 ${isScrolled ? 'header-scroll' : ''}`}
    >
      <div className="container-custom py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-2">
            <div className="relative w-8 h-8">
              <svg viewBox="0 0 24 24" className="w-full h-full text-primary">
                <rect x="3" y="3" width="18" height="18" rx="2" className="fill-primary-light" />
                <path d="M7 8h10M7 12h10M7 16h5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>
            <span className="text-xl font-bold text-neutral-800">Calculator Hub</span>
          </Link>

          {/* Desktop Search */}
          <div 
            ref={searchRef}
            className="relative hidden md:block w-full max-w-xl mx-4"
          >
            <form onSubmit={handleSearchSubmit}>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search calculators — e.g., BMI, mortgage, fraction"
                  className="w-full py-2 pl-10 pr-4 border border-neutral-300 rounded-full focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                  value={searchQuery}
                  onChange={handleSearchChange}
                  onFocus={() => setIsSearchFocused(true)}
                  aria-label="Search calculators"
                />
                <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-neutral-500" />
              </div>
            </form>

            {/* Search Results Dropdown */}
            {isSearchFocused && searchResults.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-md shadow-lg border border-neutral-200 z-10">
                <ul>
                  {searchResults.map((result) => (
                    <li key={result.id}>
                      <button
                        onClick={() => handleResultClick(result.slug)}
                        className="w-full text-left px-4 py-2 hover:bg-neutral-100 transition-colors"
                      >
                        <div className="font-medium">{result.title}</div>
                        <div className="text-sm text-neutral-600">{result.shortDescription}</div>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Right Side - Sign In & Menu */}
          <div className="flex items-center space-x-4">
            <Link href="/signin" className="hidden md:block text-sm font-medium hover:text-primary-hover transition-colors">
              Sign in
            </Link>
            <button 
              className="p-2 rounded-full hover:bg-neutral-100 md:hidden"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label="Toggle menu"
            >
              {isMobileMenuOpen ? <FiX /> : <FiMenu />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden mt-4 pb-4">
            <div className="mb-4">
              <input
                type="text"
                placeholder="Search calculators"
                className="w-full py-2 pl-10 pr-4 border border-neutral-300 rounded-full focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                value={searchQuery}
                onChange={handleSearchChange}
                onFocus={() => setIsSearchFocused(true)}
              />
              <FiSearch className="absolute left-7 top-[4.5rem] transform -translate-y-1/2 text-neutral-500" />

              {/* Mobile Search Results */}
              {isSearchFocused && searchResults.length > 0 && (
                <div className="mt-1 bg-white rounded-md shadow-lg border border-neutral-200">
                  <ul>
                    {searchResults.map((result) => (
                      <li key={result.id}>
                        <button
                          onClick={() => handleResultClick(result.slug)}
                          className="w-full text-left px-4 py-2 hover:bg-neutral-100 transition-colors"
                        >
                          <div className="font-medium">{result.title}</div>
                          <div className="text-sm text-neutral-600">{result.shortDescription}</div>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <nav>
              <ul className="space-y-2">
                <li>
                  <Link href="/all-calculators" className="block px-4 py-2 hover:bg-neutral-100 rounded">
                    All Calculators
                  </Link>
                </li>
                <li>
                  <Link href="/category/financial" className="block px-4 py-2 hover:bg-neutral-100 rounded">
                    Financial
                  </Link>
                </li>
                <li>
                  <Link href="/category/fitness" className="block px-4 py-2 hover:bg-neutral-100 rounded">
                    Fitness & Health
                  </Link>
                </li>
                <li>
                  <Link href="/category/math" className="block px-4 py-2 hover:bg-neutral-100 rounded">
                    Math
                  </Link>
                </li>
                <li>
                  <Link href="/category/other" className="block px-4 py-2 hover:bg-neutral-100 rounded">
                    Other
                  </Link>
                </li>
                <li>
                  <Link href="/signin" className="block px-4 py-2 hover:bg-neutral-100 rounded">
                    Sign in
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;