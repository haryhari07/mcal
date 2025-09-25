import React from 'react';
import Link from 'next/link';
import { FiDollarSign, FiHeart, FiGrid, FiPlusSquare } from 'react-icons/fi';
import { CategoryInfo } from '../types';

interface CategoryGridProps {
  categories: CategoryInfo[];
}

const CategoryGrid: React.FC<CategoryGridProps> = ({ categories }) => {
  // Function to get the appropriate icon for each category
  const getCategoryIcon = (iconName: string) => {
    switch (iconName) {
      case 'dollar-sign':
        return <FiDollarSign className="w-8 h-8 text-primary" />;
      case 'heart':
        return <FiHeart className="w-8 h-8 text-secondary" />;
      case 'calculator':
        return <FiPlusSquare className="w-8 h-8 text-primary" />;
      case 'grid':
      default:
        return <FiGrid className="w-8 h-8 text-primary" />;
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {categories.map((category) => (
        <Link
          href={`/category/${category.id}`}
          key={category.id}
          className="group"
        >
          <div 
            className="bg-white rounded-lg p-6 border border-neutral-200 transition-all duration-300 h-full
                      group-hover:shadow-md group-hover:translate-y-[-4px] group-hover:border-primary"
            role="link"
            aria-label={`${category.title} category with ${category.calculatorCount} calculators`}
          >
            <div className="flex flex-col h-full">
              <div className="mb-4">{getCategoryIcon(category.icon)}</div>
              <h3 className="text-xl font-semibold mb-2 group-hover:text-primary transition-colors">
                {category.title}
              </h3>
              <p className="text-neutral-600 mb-4 text-sm">{category.description}</p>
              <div className="mt-auto text-sm font-medium text-neutral-500">
                {category.calculatorCount} calculators
              </div>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
};

export default CategoryGrid;