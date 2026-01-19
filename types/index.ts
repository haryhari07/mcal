export interface Calculator {
  id: number;
  slug: string;
  title: string;
  category: 'financial' | 'fitness' | 'health' | 'math' | 'other';
  shortDescription: string;
  popularityScore: number;
  tags: string[];
}

export interface CategoryInfo {
  id: string;
  title: string;
  icon: string;
  description: string;
  calculatorCount: number;
}

export interface SearchResult {
  item: Calculator;
  refIndex: number;
  score: number;
}