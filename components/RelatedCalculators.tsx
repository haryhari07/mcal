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
    .filter(calc => calc.slug !== currentCalculatorId)
    .filter(calc => {
      // Get the current calculator
      const currentCalculator = calculators.find(c => c.slug === currentCalculatorId);
      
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
      <div className="space-y-3">
        {relatedCalculators.map(calculator => (
          <Link 
            key={calculator.id}
            href={`/calculator/${calculator.slug}`} 
            className="block p-3 rounded-lg border border-neutral-200 hover:border-primary hover:bg-primary/5 transition-colors"
          >
            <div className="font-medium text-neutral-900">{calculator.title}</div>
            <div className="text-sm text-neutral-600">{calculator.shortDescription}</div>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default RelatedCalculators;