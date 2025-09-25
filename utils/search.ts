import Fuse from 'fuse.js';
import { Calculator, SearchResult } from '../types';

// Configure Fuse.js options
const fuseOptions = {
  keys: ['title', 'shortDescription', 'tags'],
  threshold: 0.3, // Lower threshold means more strict matching
  includeScore: true,
  includeMatches: true,
};

/**
 * Initialize Fuse.js search with calculator data
 */
export const initializeSearch = (calculators: Calculator[]) => {
  return new Fuse(calculators, fuseOptions);
};

/**
 * Search calculators using Fuse.js
 */
export const searchCalculators = (
  fuse: Fuse<Calculator>,
  query: string
): SearchResult[] => {
  if (!query.trim()) return [];
  return fuse.search(query) as unknown as SearchResult[];
};

/**
 * Get calculators by category
 */
export const getCalculatorsByCategory = (
  calculators: Calculator[],
  category: string
): Calculator[] => {
  return calculators.filter((calc) => calc.category === category);
};

/**
 * Get popular calculators sorted by popularity score
 */
export const getPopularCalculators = (
  calculators: Calculator[],
  limit: number = 5
): Calculator[] => {
  return [...calculators]
    .sort((a, b) => b.popularityScore - a.popularityScore)
    .slice(0, limit);
};