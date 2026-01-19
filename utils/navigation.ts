import { BreadcrumbItem } from '../components/Breadcrumb';

// Category mapping for breadcrumbs
export const categoryMapping = {
  'financial': {
    id: 'financial-calculators',
    title: 'Financial Calculators',
    href: '/category/financial-calculators'
  },
  'fitness': {
    id: 'fitness-health-calculators', 
    title: 'Fitness & Health',
    href: '/category/fitness-health-calculators'
  },
  'health': {
    id: 'health-calculators',
    title: 'Health',
    href: '/category/health-calculators'
  },
  'math': {
    id: 'math-calculators',
    title: 'Math Calculators', 
    href: '/category/math-calculators'
  },
  'other': {
    id: 'other-calculators',
    title: 'Other Calculators',
    href: '/category/other-calculators'
  }
};

// Calculator titles mapping
export const calculatorTitles = {
  // Math Calculators
  'absolute-value-calculator': 'Absolute Value Calculator',
  'area-perimeter-calculator': 'Area & Perimeter Calculator',
  'average-calculator': 'Average Calculator',
  'basic-arithmetic-calculator': 'Basic Arithmetic Calculator',
  'circle-calculator': 'Circle Calculator',
  'coordinate-geometry-calculator': 'Coordinate Geometry Calculator',
  'correlation-regression-calculator': 'Correlation & Regression Calculator',
  'decimal-fraction-converter': 'Decimal to Fraction Converter',
  'exponent-power-calculator': 'Exponent & Power Calculator',
  'exponential-logarithmic-calculator': 'Exponential & Logarithmic Calculator',
  'expression-simplifier': 'Expression Simplifier',
  'factorial-calculator': 'Factorial Calculator',
  'fraction-calculator': 'Fraction Calculator',
  'inequality-solver': 'Inequality Solver',
  'integral-derivative-calculator': 'Integral & Derivative Calculator',
  'lcm-gcd-calculator': 'LCM & GCD Calculator',
  'limit-calculator': 'Limit Calculator',
  'linear-equation-solver': 'Linear Equation Solver',
  'matrix-calculator': 'Matrix Calculator',
  'matrix-advanced-calculator': 'Advanced Matrix Calculator',
  'modulo-calculator': 'Modulo Calculator',
  'number-base-converter': 'Number Base Converter',
  'percentage-calculator': 'Percentage Calculator',
  'percentage-difference-calculator': 'Percentage Difference Calculator',
  'permutation-combination-calculator': 'Permutation & Combination Calculator',
  'polygon-calculator': 'Polygon Calculator',
  'polynomial-calculator': 'Polynomial Calculator',
  'prime-number-checker': 'Prime Number Checker',
  'probability-calculator': 'Probability Calculator',
  'pythagorean-theorem-calculator': 'Pythagorean Theorem Calculator',
  'quadratic-equation-calculator': 'Quadratic Equation Calculator',
  'random-number-generator': 'Random Number Generator',
  'ratio-calculator': 'Ratio Calculator',
  'roman-numeral-converter': 'Roman Numeral Converter',
  'rounding-calculator': 'Rounding Calculator',
  'scientific-calculator': 'Scientific Calculator',
  'scientific-notation-converter': 'Scientific Notation Converter',
  'square-root-calculator': 'Square Root Calculator',
  'standard-deviation-calculator': 'Standard Deviation Calculator',
  'system-equations-solver': 'System of Equations Solver',
  'triangle-calculator': 'Triangle Calculator',
  'trigonometric-calculator': 'Trigonometric Calculator',
  'volume-surface-area-calculator': 'Volume & Surface Area Calculator',
  'z-score-calculator': 'Z-Score Calculator',

  // Financial Calculators
  'break-even-calculator': 'Break-Even Calculator',
  'cagr-calculator': 'CAGR Calculator',
  'compound-interest-calculator': 'Compound Interest Calculator',
  'emi-calculator': 'EMI Calculator',
  'fd-rd-calculator': 'FD/RD Calculator',
  'goal-planner-calculator': 'Goal Planner Calculator',
  'gst-calculator': 'GST Calculator',
  'income-tax-calculator': 'Income Tax Calculator',
  'inflation-adjusted-calculator': 'Inflation-Adjusted Returns Calculator',
  'inflation-calculator': 'Inflation Calculator',
  'invoice-calculator': 'Invoice Calculator',
  'loan-vs-investment-calculator': 'Loan vs Investment Calculator',
  'lump-sum-calculator': 'Lump Sum Calculator',
  'markup-calculator': 'Markup Calculator',
  'material-cost-calculator': 'Material Cost Calculator',
  'mortgage-calculator': 'Mortgage Calculator',
  'nps-calculator': 'NPS Calculator',
  'nps-pension-calculator': 'NPS Pension Calculator',
  'project-time-estimator': 'Project Time Estimator',
  'roi-calculator': 'ROI Calculator',
  'sip-calculator': 'SIP Calculator',
  'swp-calculator': 'SWP Calculator',
  'tax-calculator': 'Tax Calculator',

  // Fitness & Health Calculators
  'bmi-calculator': 'BMI Calculator',
  'bmr-calculator': 'BMR Calculator',
  'body-composition-progress-tracker': 'Body Composition Progress Tracker',
  'body-fat-percentage-calculator': 'Body Fat Percentage Calculator',
  'body-surface-area-calculator': 'Body Surface Area (BSA) Calculator',
  'body-temperature-pulse-tracker': 'Body Temperature & Pulse Tracker',
  'calorie-calculator': 'Calorie Calculator',
  'calorie-to-exercise-converter': 'Calorie-to-Exercise Converter',
  'child-growth-height-predictor': 'Child Growth & Height Predictor',
  'fiber-carb-calculator': 'Fiber & Carb Intake Calculator',
  'health-age-biological-age-calculator': 'Health Age / Biological Age Calculator',
  'ideal-weight-calculator': 'Ideal Weight Calculator',
  'keto-calculator': 'Keto Calculator',
  'lean-body-mass-calculator': 'Lean Body Mass Calculator',
  'macro-calculator': 'Macro Calculator',
  'meal-planner-calculator': 'Meal Planner Calculator',
  'pregnancy-ovulation-fertility-calculator': 'Pregnancy / Ovulation / Fertility Calculator',
  'protein-calculator': 'Protein Intake Calculator',
  'tdee-calculator': 'TDEE Calculator',
  'waist-to-height-ratio-calculator': 'Waist-to-Height Ratio Calculator',
  'waist-to-hip-ratio-calculator': 'Waist-to-Hip Ratio Calculator',
  'water-intake-calculator': 'Water Intake Calculator',

  // Health Calculators
  'blood-pressure-range-checker': 'Blood Pressure Range Checker',
  'heart-rate-zone-calculator': 'Heart Rate Zone Calculator',
  'life-expectancy-health-risk-calculator': 'Life Expectancy / Health Risk Calculator',
  'sleep-calculator': 'Sleep Calculator',
  'stress-level-recovery-calculator': 'Stress Level / Recovery Calculator',

  // Other Calculators
  'age-calculator': 'Age Calculator',
  'angle-converter': 'Angle Converter',
  'area-converter': 'Area Converter',
  'bill-splitter': 'Bill Splitter',
  'color-code-converter': 'Color Code Converter',
  'concrete-calculator': 'Concrete Calculator',
  'currency-converter': 'Currency Converter',
  'date-calculator': 'Date Calculator',
  'electrical-calculator': 'Electrical Calculator',
  'fluid-mechanics-calculator': 'Fluid Mechanics Calculator',
  'gas-mileage-calculator': 'Gas Mileage Calculator',
  'heat-transfer-calculator': 'Heat Transfer Calculator',
  'length-converter': 'Length Converter',
  'love-calculator': 'Love Calculator',
  'password-generator': 'Password Generator',
  'physics-calculator': 'Physics Calculator',
  'scientific-unit-converter': 'Scientific Unit Converter',
  'speed-converter': 'Speed & Velocity Converter',
  'square-footage-calculator': 'Square Footage Calculator',
  'temperature-converter': 'Temperature Converter',
  'time-calculator': 'Time Calculator',
  'time-date-calculator': 'Time & Date Calculator',
  'tip-calculator': 'Tip Calculator',
  'unit-converter': 'Unit Converter',
  'volume-converter': 'Volume Converter',
  'weight-converter': 'Weight Converter'
};

// Calculator to category mapping
export const calculatorCategories = {
  // Math Calculators
  'absolute-value-calculator': 'math',
  'area-perimeter-calculator': 'math',
  'average-calculator': 'math',
  'basic-arithmetic-calculator': 'math',
  'circle-calculator': 'math',
  'coordinate-geometry-calculator': 'math',
  'correlation-regression-calculator': 'math',
  'decimal-fraction-converter': 'math',
  'exponent-power-calculator': 'math',
  'exponential-logarithmic-calculator': 'math',
  'expression-simplifier': 'math',
  'factorial-calculator': 'math',
  'fraction-calculator': 'math',
  'inequality-solver': 'math',
  'integral-derivative-calculator': 'math',
  'lcm-gcd-calculator': 'math',
  'limit-calculator': 'math',
  'linear-equation-solver': 'math',
  'matrix-calculator': 'math',
  'matrix-advanced-calculator': 'math',
  'modulo-calculator': 'math',
  'number-base-converter': 'math',
  'percentage-calculator': 'math',
  'percentage-difference-calculator': 'math',
  'permutation-combination-calculator': 'math',
  'polygon-calculator': 'math',
  'polynomial-calculator': 'math',
  'prime-number-checker': 'math',
  'probability-calculator': 'math',
  'pythagorean-theorem-calculator': 'math',
  'quadratic-equation-calculator': 'math',
  'random-number-generator': 'math',
  'ratio-calculator': 'math',
  'roman-numeral-converter': 'math',
  'rounding-calculator': 'math',
  'scientific-calculator': 'math',
  'scientific-notation-converter': 'math',
  'square-root-calculator': 'math',
  'standard-deviation-calculator': 'math',
  'system-equations-solver': 'math',
  'triangle-calculator': 'math',
  'trigonometric-calculator': 'math',
  'volume-surface-area-calculator': 'math',
  'z-score-calculator': 'math',

  // Financial Calculators
  'break-even-calculator': 'financial',
  'cagr-calculator': 'financial',
  'compound-interest-calculator': 'financial',
  'emi-calculator': 'financial',
  'fd-rd-calculator': 'financial',
  'goal-planner-calculator': 'financial',
  'gst-calculator': 'financial',
  'income-tax-calculator': 'financial',
  'inflation-adjusted-calculator': 'financial',
  'inflation-calculator': 'financial',
  'invoice-calculator': 'financial',
  'loan-vs-investment-calculator': 'financial',
  'lump-sum-calculator': 'financial',
  'markup-calculator': 'financial',
  'material-cost-calculator': 'financial',
  'mortgage-calculator': 'financial',
  'nps-calculator': 'financial',
  'nps-pension-calculator': 'financial',
  'project-time-estimator': 'financial',
  'roi-calculator': 'financial',
  'sip-calculator': 'financial',
  'swp-calculator': 'financial',
  'tax-calculator': 'financial',

  // Fitness & Health Calculators
  'bmi-calculator': 'fitness',
  'bmr-calculator': 'fitness',
  'body-composition-progress-tracker': 'fitness',
  'body-fat-percentage-calculator': 'fitness',
  'body-surface-area-calculator': 'fitness',
  'body-temperature-pulse-tracker': 'fitness',
  'calorie-calculator': 'fitness',
  'calorie-to-exercise-converter': 'fitness',
  'child-growth-height-predictor': 'fitness',
  'fiber-carb-calculator': 'fitness',
  'health-age-biological-age-calculator': 'fitness',
  'ideal-weight-calculator': 'fitness',
  'keto-calculator': 'fitness',
  'lean-body-mass-calculator': 'fitness',
  'macro-calculator': 'fitness',
  'meal-planner-calculator': 'fitness',
  'pregnancy-ovulation-fertility-calculator': 'fitness',
  'protein-calculator': 'fitness',
  'tdee-calculator': 'fitness',
  'waist-to-height-ratio-calculator': 'fitness',
  'waist-to-hip-ratio-calculator': 'fitness',
  'water-intake-calculator': 'fitness',

  // Health Calculators
  'blood-pressure-range-checker': 'health',
  'heart-rate-zone-calculator': 'health',
  'life-expectancy-health-risk-calculator': 'health',
  'sleep-calculator': 'health',
  'stress-level-recovery-calculator': 'health',

  // Other Calculators
  'age-calculator': 'other',
  'angle-converter': 'other',
  'area-converter': 'other',
  'bill-splitter': 'other',
  'color-code-converter': 'other',
  'concrete-calculator': 'other',
  'currency-converter': 'other',
  'date-calculator': 'other',
  'electrical-calculator': 'other',
  'fluid-mechanics-calculator': 'other',
  'gas-mileage-calculator': 'other',
  'heat-transfer-calculator': 'other',
  'length-converter': 'other',
  'love-calculator': 'other',
  'password-generator': 'other',
  'physics-calculator': 'other',
  'scientific-unit-converter': 'other',
  'speed-converter': 'other',
  'square-footage-calculator': 'other',
  'temperature-converter': 'other',
  'time-calculator': 'other',
  'time-date-calculator': 'other',
  'tip-calculator': 'other',
  'unit-converter': 'other',
  'volume-converter': 'other',
  'weight-converter': 'other'
};

/**
 * Generate breadcrumb items for a calculator page
 */
export function getCalculatorBreadcrumbs(calculatorSlug: string): BreadcrumbItem[] {
  const category = calculatorCategories[calculatorSlug as keyof typeof calculatorCategories];
  const calculatorTitle = calculatorTitles[calculatorSlug as keyof typeof calculatorTitles];
  
  if (!category || !calculatorTitle) {
    return [
      { label: calculatorTitle || 'Calculator', isActive: true }
    ];
  }

  const categoryInfo = categoryMapping[category as keyof typeof categoryMapping];
  
  return [
    {
      label: categoryInfo.title,
      href: categoryInfo.href
    },
    {
      label: calculatorTitle,
      isActive: true
    }
  ];
}

/**
 * Generate breadcrumb items for a category page
 */
export function getCategoryBreadcrumbs(categorySlug: string): BreadcrumbItem[] {
  const categoryKey = Object.keys(categoryMapping).find(key => 
    categoryMapping[key as keyof typeof categoryMapping].id === categorySlug
  );
  
  if (!categoryKey) {
    return [{ label: 'Category', isActive: true }];
  }

  const categoryInfo = categoryMapping[categoryKey as keyof typeof categoryMapping];
  
  return [
    {
      label: categoryInfo.title,
      isActive: true
    }
  ];
}

/**
 * Generate breadcrumb items for any page based on route
 */
export function getBreadcrumbsFromRoute(route: string): BreadcrumbItem[] {
  // Remove leading slash and split by '/'
  const segments = route.replace(/^\//, '').split('/').filter(Boolean);
  
  if (segments.length === 0) {
    return []; // Home page, no breadcrumbs needed
  }
  
  if (segments[0] === 'calculator' && segments[1]) {
    return getCalculatorBreadcrumbs(segments[1]);
  }
  
  if (segments[0] === 'category' && segments[1]) {
    return getCategoryBreadcrumbs(segments[1]);
  }
  
  // Default fallback
  return [
    {
      label: segments[segments.length - 1].replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
      isActive: true
    }
  ];
}