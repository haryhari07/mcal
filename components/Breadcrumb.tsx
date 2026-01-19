import React from 'react';
import Link from 'next/link';
import { FiHome, FiChevronRight } from 'react-icons/fi';

export interface BreadcrumbItem {
  label: string;
  href?: string;
  isActive?: boolean;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
  className?: string;
}

const Breadcrumb: React.FC<BreadcrumbProps> = ({ items, className = '' }) => {
  return (
    <nav 
      className={`flex items-center space-x-2 text-sm bg-gray-50 px-4 py-3 rounded-lg border border-gray-200 mb-6 ${className}`}
      aria-label="Breadcrumb"
    >
      {/* Home icon */}
      <Link 
        href="/" 
        className="flex items-center text-gray-700 hover:text-blue-600 transition-colors duration-200 font-medium"
        aria-label="Home"
      >
        <FiHome className="w-4 h-4 mr-1" />
        <span>Home</span>
      </Link>

      {items.map((item, index) => (
        <React.Fragment key={index}>
          {/* Separator */}
          <FiChevronRight className="w-4 h-4 text-gray-500" />
          
          {/* Breadcrumb item */}
          {item.href && !item.isActive ? (
            <Link 
              href={item.href}
              className="text-gray-700 hover:text-blue-600 transition-colors duration-200 truncate max-w-xs font-medium"
              title={item.label}
            >
              {item.label}
            </Link>
          ) : (
            <span 
              className={`truncate max-w-xs font-semibold ${
                item.isActive 
                  ? 'text-blue-600' 
                  : 'text-gray-800'
              }`}
              title={item.label}
            >
              {item.label}
            </span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
};

export default Breadcrumb;