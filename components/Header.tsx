import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/router';
import { FiSearch, FiUser, FiMenu, FiX, FiLogOut, FiSettings } from 'react-icons/fi';
import { searchCalculators } from '../utils/search';
import { Calculator } from '../types';
import { useAuth } from '../contexts/AuthContext';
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
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const userDropdownRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const { user, logout } = useAuth();

  // Handle scroll event for sticky header
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Handle click outside search results and user dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsSearchFocused(false);
      }
      if (userDropdownRef.current && !userDropdownRef.current.contains(event.target as Node)) {
        setIsUserDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Handle logout
  const handleLogout = () => {
    logout();
    setIsUserDropdownOpen(false);
    router.push('/');
  };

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
          <Link href="/" className="flex items-center space-x-3 group">
            <div className="relative w-10 h-10 transition-transform duration-300 group-hover:scale-110">
              <svg viewBox="0 0 32 32" className="w-full h-full">
                <defs>
                   <linearGradient id="logoGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                     <stop offset="0%" style={{stopColor: '#3B82F6', stopOpacity: 1}} />
                     <stop offset="50%" style={{stopColor: '#1D4ED8', stopOpacity: 1}} />
                     <stop offset="100%" style={{stopColor: '#1E40AF', stopOpacity: 1}} />
                   </linearGradient>
                   <linearGradient id="screenGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                     <stop offset="0%" style={{stopColor: '#DBEAFE', stopOpacity: 1}} />
                     <stop offset="100%" style={{stopColor: '#BFDBFE', stopOpacity: 1}} />
                   </linearGradient>
                   <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
                     <feDropShadow dx="1" dy="2" stdDeviation="1" floodColor="#1E40AF" floodOpacity="0.3"/>
                   </filter>
                 </defs>
                 
                 {/* Calculator body with shadow */}
                 <rect x="3" y="3" width="26" height="26" rx="7" fill="url(#logoGradient)" filter="url(#shadow)" />
                 
                 {/* Inner border for depth */}
                 <rect x="4" y="4" width="24" height="24" rx="6" fill="none" stroke="#FFFFFF" strokeWidth="0.5" opacity="0.3" />
                 
                 {/* Screen with gradient */}
                 <rect x="6" y="6" width="20" height="7" rx="2.5" fill="url(#screenGradient)" />
                 <rect x="7" y="7" width="18" height="5" rx="1.5" fill="#FFFFFF" opacity="0.9" />
                 
                 {/* Digital display text */}
                 <text x="16" y="11" textAnchor="middle" fontFamily="monospace" fontSize="3" fill="#1E40AF" fontWeight="bold">123</text>
                 
                 {/* Button grid with better definition */}
                 {/* Row 1 */}
                 <circle cx="8.5" cy="17" r="1.8" fill="#FFFFFF" opacity="0.95" />
                 <circle cx="8.5" cy="17" r="1.3" fill="none" stroke="#3B82F6" strokeWidth="0.3" />
                 <text x="8.5" y="17.5" textAnchor="middle" fontFamily="sans-serif" fontSize="1.5" fill="#1E40AF" fontWeight="bold">C</text>
                 
                 <circle cx="13" cy="17" r="1.8" fill="#FFFFFF" opacity="0.95" />
                 <circle cx="13" cy="17" r="1.3" fill="none" stroke="#3B82F6" strokeWidth="0.3" />
                 <text x="13" y="17.5" textAnchor="middle" fontFamily="sans-serif" fontSize="1.5" fill="#1E40AF" fontWeight="bold">÷</text>
                 
                 <circle cx="17.5" cy="17" r="1.8" fill="#FFFFFF" opacity="0.95" />
                 <circle cx="17.5" cy="17" r="1.3" fill="none" stroke="#3B82F6" strokeWidth="0.3" />
                 <text x="17.5" y="17.5" textAnchor="middle" fontFamily="sans-serif" fontSize="1.5" fill="#1E40AF" fontWeight="bold">×</text>
                 
                 <circle cx="22" cy="17" r="1.8" fill="#FFFFFF" opacity="0.95" />
                 <circle cx="22" cy="17" r="1.3" fill="none" stroke="#3B82F6" strokeWidth="0.3" />
                 <text x="22" y="17.5" textAnchor="middle" fontFamily="sans-serif" fontSize="1.5" fill="#1E40AF" fontWeight="bold">-</text>
                 
                 {/* Row 2 */}
                 <circle cx="8.5" cy="21" r="1.8" fill="#FFFFFF" opacity="0.95" />
                 <circle cx="8.5" cy="21" r="1.3" fill="none" stroke="#3B82F6" strokeWidth="0.3" />
                 <text x="8.5" y="21.5" textAnchor="middle" fontFamily="sans-serif" fontSize="1.5" fill="#1E40AF" fontWeight="bold">7</text>
                 
                 <circle cx="13" cy="21" r="1.8" fill="#FFFFFF" opacity="0.95" />
                 <circle cx="13" cy="21" r="1.3" fill="none" stroke="#3B82F6" strokeWidth="0.3" />
                 <text x="13" y="21.5" textAnchor="middle" fontFamily="sans-serif" fontSize="1.5" fill="#1E40AF" fontWeight="bold">8</text>
                 
                 <circle cx="17.5" cy="21" r="1.8" fill="#FFFFFF" opacity="0.95" />
                 <circle cx="17.5" cy="21" r="1.3" fill="none" stroke="#3B82F6" strokeWidth="0.3" />
                 <text x="17.5" y="21.5" textAnchor="middle" fontFamily="sans-serif" fontSize="1.5" fill="#1E40AF" fontWeight="bold">9</text>
                 
                 <rect x="20.2" y="19.2" width="3.6" height="7.6" rx="1.8" fill="#FFFFFF" opacity="0.95" />
                 <rect x="20.5" y="19.5" width="3" height="7" rx="1.5" fill="none" stroke="#3B82F6" strokeWidth="0.3" />
                 <text x="22" y="23.5" textAnchor="middle" fontFamily="sans-serif" fontSize="1.5" fill="#1E40AF" fontWeight="bold">+</text>
                 
                 {/* Row 3 */}
                 <circle cx="8.5" cy="25" r="1.8" fill="#FFFFFF" opacity="0.95" />
                 <circle cx="8.5" cy="25" r="1.3" fill="none" stroke="#3B82F6" strokeWidth="0.3" />
                 <text x="8.5" y="25.5" textAnchor="middle" fontFamily="sans-serif" fontSize="1.5" fill="#1E40AF" fontWeight="bold">4</text>
                 
                 <circle cx="13" cy="25" r="1.8" fill="#FFFFFF" opacity="0.95" />
                 <circle cx="13" cy="25" r="1.3" fill="none" stroke="#3B82F6" strokeWidth="0.3" />
                 <text x="13" y="25.5" textAnchor="middle" fontFamily="sans-serif" fontSize="1.5" fill="#1E40AF" fontWeight="bold">5</text>
                 
                 <circle cx="17.5" cy="25" r="1.8" fill="#FFFFFF" opacity="0.95" />
                 <circle cx="17.5" cy="25" r="1.3" fill="none" stroke="#3B82F6" strokeWidth="0.3" />
                 <text x="17.5" y="25.5" textAnchor="middle" fontFamily="sans-serif" fontSize="1.5" fill="#1E40AF" fontWeight="bold">6</text>
              </svg>
            </div>
            <div className="flex flex-col">
               <span className="text-xl font-bold bg-gradient-to-r from-blue-600 via-blue-700 to-blue-800 bg-clip-text text-transparent">
                 Modern Calculator
               </span>
               <span className="text-xs text-neutral-500 font-medium tracking-wide">
                 Smart Tools for Everyone
               </span>
             </div>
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

          {/* Right Side - User Menu & Mobile Toggle */}
          <div className="flex items-center space-x-4">
            {/* Desktop User Menu */}
            {user ? (
              <div className="hidden md:block relative" ref={userDropdownRef}>
                <button
                  onClick={() => setIsUserDropdownOpen(!isUserDropdownOpen)}
                  className="flex items-center space-x-2 text-sm font-medium hover:text-primary-hover transition-colors"
                >
                  <Image
                    src={user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=3b82f6&color=fff&size=200`}
                    alt={user.name}
                    width={32}
                    height={32}
                    className="rounded-full"
                  />
                  <span>{user.name}</span>
                </button>

                {/* User Dropdown */}
                {isUserDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg border border-neutral-200 py-1 z-50">
                    <div className="px-4 py-2 border-b border-neutral-100">
                      <p className="text-sm font-medium text-neutral-900">{user.name}</p>
                      <p className="text-xs text-neutral-600">{user.email}</p>
                    </div>
                    <Link
                      href="/profile"
                      className="flex items-center px-4 py-2 text-sm text-neutral-700 hover:bg-neutral-100"
                      onClick={() => setIsUserDropdownOpen(false)}
                    >
                      <FiSettings className="mr-2" />
                      Profile Settings
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="flex items-center w-full px-4 py-2 text-sm text-neutral-700 hover:bg-neutral-100"
                    >
                      <FiLogOut className="mr-2" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="hidden md:flex items-center space-x-3">
                <Link href="/signin" className="text-sm font-medium hover:text-primary-hover transition-colors">
                  Sign in
                </Link>
                <Link href="/signup" className="bg-primary text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-primary-hover transition-colors">
                  Sign up
                </Link>
              </div>
            )}

            {/* Mobile Menu Toggle */}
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
                {/* Mobile User Section */}
                {user ? (
                  <>
                    <li className="border-t border-neutral-200 pt-2">
                      <div className="flex items-center px-4 py-2">
                        <Image
                          src={user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=3b82f6&color=fff&size=200`}
                          alt={user.name}
                          width={32}
                          height={32}
                          className="rounded-full mr-3"
                        />
                        <div>
                          <p className="text-sm font-medium text-neutral-900">{user.name}</p>
                          <p className="text-xs text-neutral-600">{user.email}</p>
                        </div>
                      </div>
                    </li>
                    <li>
                      <Link 
                        href="/profile" 
                        className="flex items-center px-4 py-2 hover:bg-neutral-100 rounded"
                        onClick={() => setIsMobileMenuOpen(false)}
                      >
                        <FiSettings className="mr-2" />
                        Profile Settings
                      </Link>
                    </li>
                    <li>
                      <button
                        onClick={() => {
                          handleLogout();
                          setIsMobileMenuOpen(false);
                        }}
                        className="flex items-center w-full px-4 py-2 hover:bg-neutral-100 rounded text-left"
                      >
                        <FiLogOut className="mr-2" />
                        Sign Out
                      </button>
                    </li>
                  </>
                ) : (
                  <>
                    <li className="border-t border-neutral-200 pt-2">
                      <Link href="/signin" className="block px-4 py-2 hover:bg-neutral-100 rounded">
                        Sign in
                      </Link>
                    </li>
                    <li>
                      <Link href="/signup" className="block px-4 py-2 bg-primary text-white hover:bg-primary-hover rounded mx-4">
                        Sign up
                      </Link>
                    </li>
                  </>
                )}
              </ul>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;