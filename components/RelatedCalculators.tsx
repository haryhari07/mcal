import React from 'react';
import Link from 'next/link';
import { Calculator } from '../types';
import { FiArrowRight } from 'react-icons/fi';

interface RelatedCalculatorsProps {
  calculators: Calculator[];
  currentCalculatorId: string;
  className?: string;
}

const RelatedCalculators: React.FC<RelatedCalculatorsProps> = ({ 
  calculators, 
  currentCalculatorId,
  className = '' 
}) => {
  // Filter out the current calculator and limit to 5 related calculators
  const relatedCalculators = calculators
    .filter(calc => calc.id !== currentCalculatorId)
    .filter(calc => {
      // Get the current calculator
      const currentCalculator = calculators.find(c => c.id === currentCalculatorId);
      
      // If we can't find the current calculator, just return true (include all)
      if (!currentCalculator) return true;
      
      // Check if calculators share at least one tag or are in the same category
      return (
        calc.category === currentCalculator.category || 
        calc.tags.some(tag => currentCalculator.tags.includes(tag))
      );
    })
    .slice(0, 5);

  if (relatedCalculators.length === 0) {
    return null;
  }

  return (
    <div className={`${className}`}>
      <h3 className="text-lg font-semibold mb-3">Related Calculators</h3>
      <ul className="space-y-2">
        {relatedCalculators.map(calculator => (
          <li key={calculator.id} className="border-b border-gray-100 pb-2">
            <Link 
              href={`/calculator/${calculator.slug}`}
              className="flex items-center text-gray-700 hover:text-primary group"
            >
              <span className="flex-grow">{calculator.title}</span>
              <FiArrowRight className="ml-2 opacity-0 group-hover:opacity-100 transition-opacity" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default RelatedCalculators;