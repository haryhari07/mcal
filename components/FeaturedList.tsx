import React from 'react';
import Link from 'next/link';
import { FiArrowRight, FiDollarSign, FiHeart, FiGrid, FiPlusSquare } from 'react-icons/fi';
import { Calculator } from '../types';

interface FeaturedListProps {
  calculators: Calculator[];
  title?: string;
}

const FeaturedList: React.FC<FeaturedListProps> = ({ 
  calculators, 
  title = 'Popular Calculators' 
}) => {
  // Function to get the appropriate icon for each calculator based on category
  const getCalculatorIcon = (category: string) => {
    switch (category) {
      case 'financial':
        return <FiDollarSign className="w-5 h-5 text-primary" />;
      case 'fitness':
        return <FiHeart className="w-5 h-5 text-secondary" />;
      case 'math':
        return <FiPlusSquare className="w-5 h-5 text-primary" />;
      case 'other':
      default:
        return <FiGrid className="w-5 h-5 text-primary" />;
    }
  };

  return (
    <div>
      <h2 className="text-2xl font-semibold mb-6">{title}</h2>
      <ul className="space-y-4">
        {calculators.map((calculator) => (
          <li key={calculator.id}>
            <Link 
              href={`/calculator/${calculator.slug}`}
              className="group flex items-start p-4 rounded-lg border border-neutral-200 hover:border-primary hover:shadow-sm transition-all"
            >
              <div className="mr-4 mt-1">
                {getCalculatorIcon(calculator.category)}
              </div>
              <div className="flex-1">
                <h3 className="font-medium group-hover:text-primary transition-colors">
                  {calculator.title}
                </h3>
                <p className="text-neutral-600 text-sm mt-1">
                  {calculator.shortDescription}
                </p>
              </div>
              <div className="ml-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <FiArrowRight className="w-4 h-4 text-primary" />
              </div>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-6">
        <Link 
          href="/all-calculators"
          className="inline-flex items-center text-primary hover:text-primary-hover font-medium"
        >
          View all calculators
          <FiArrowRight className="ml-2 w-4 h-4" />
        </Link>
      </div>
    </div>
  );
};

export default FeaturedList;