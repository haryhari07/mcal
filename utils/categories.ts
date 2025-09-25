import { Calculator, CategoryInfo } from '../types';

// Category data with icons and descriptions
export const categories: CategoryInfo[] = [
  {
    id: 'financial',
    title: 'Financial',
    icon: 'dollar-sign',
    description: 'Money, investment, and financial planning calculators',
    calculatorCount: 0, // Will be updated dynamically
  },
  {
    id: 'fitness',
    title: 'Fitness & Health',
    icon: 'heart',
    description: 'Health, fitness, and wellness calculators',
    calculatorCount: 0,
  },
  {
    id: 'math',
    title: 'Math',
    icon: 'calculator',
    description: 'Mathematical and scientific calculators',
    calculatorCount: 0,
  },
  {
    id: 'other',
    title: 'Other',
    icon: 'grid',
    description: 'Utility, conversion, and miscellaneous calculators',
    calculatorCount: 0,
  },
];

/**
 * Get category information with updated calculator counts
 */
export const getCategoriesWithCounts = (
  calculators: Calculator[]
): CategoryInfo[] => {
  // Create a map of category counts
  const categoryCounts: Record<string, number> = {};
  calculators.forEach((calc) => {
    categoryCounts[calc.category] = (categoryCounts[calc.category] || 0) + 1;
  });

  // Update category info with counts
  return categories.map((category) => ({
    ...category,
    calculatorCount: categoryCounts[category.id] || 0,
  }));
};

/**
 * Get top calculators for each category
 */
export const getTopCalculatorsByCategory = (
  calculators: Calculator[],
  categoryId: string,
  limit: number = 3
): Calculator[] => {
  return calculators
    .filter((calc) => calc.category === categoryId)
    .sort((a, b) => b.popularityScore - a.popularityScore)
    .slice(0, limit);
};