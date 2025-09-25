import { useState, useEffect } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { GetStaticProps } from 'next';
import { FiHome, FiChevronRight, FiPrinter, FiSave, FiShare2, FiBookmark, FiPlus, FiMinus, FiDivide, FiX, FiTarget } from 'react-icons/fi';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import RelatedCalculators from '../../components/RelatedCalculators';
import FractionChart from '../../components/FractionChart';
import { Calculator } from '../../types';
import calculatorsData from '../../data/calculators.json';
import { getCategoriesWithCounts } from '../../utils/categories';
import { getPopularCalculators } from '../../utils/search';

interface FractionCalculatorProps {
  calculators: Calculator[];
  relatedCalculators: Calculator[];
  categories: any[];
  popularCalculators: Calculator[];
}

const FractionCalculator: React.FC<FractionCalculatorProps> = ({ 
  calculators,
  relatedCalculators,
  categories,
  popularCalculators
}) => {
  // State for calculator inputs
  const [numerator1, setNumerator1] = useState<number>(1);
  const [denominator1, setDenominator1] = useState<number>(2);
  const [numerator2, setNumerator2] = useState<number>(1);
  const [denominator2, setDenominator2] = useState<number>(3);
  const [operation, setOperation] = useState<string>('add');
  
  // State for calculation results
  const [resultNumerator, setResultNumerator] = useState<number>(0);
  const [resultDenominator, setResultDenominator] = useState<number>(1);
  const [simplifiedNumerator, setSimplifiedNumerator] = useState<number>(0);
  const [simplifiedDenominator, setSimplifiedDenominator] = useState<number>(1);
  const [decimalResult, setDecimalResult] = useState<number>(0);
  const [showingResult, setShowingResult] = useState<boolean>(false);

  // Helper function to find GCD (Greatest Common Divisor)
  const findGCD = (a: number, b: number): number => {
    return b === 0 ? a : findGCD(b, a % b);
  };

  // Helper function to find LCM (Least Common Multiple)
  const findLCM = (a: number, b: number): number => {
    return (a * b) / findGCD(a, b);
  };

  // Helper function to simplify fractions
  const simplifyFraction = (numerator: number, denominator: number) => {
    if (numerator === 0) return { numerator: 0, denominator: 1 };
    
    const gcd = Math.abs(findGCD(numerator, denominator));
    return {
      numerator: numerator / gcd,
      denominator: denominator / gcd
    };
  };

  // Calculate the result based on inputs
  const calculateResult = () => {
    if (denominator1 === 0 || denominator2 === 0) {
      alert("Denominator cannot be zero");
      return;
    }

    let num = 0;
    let denom = 1;

    switch (operation) {
      case 'add':
        // a/b + c/d = (ad + bc)/bd
        denom = denominator1 * denominator2;
        num = (numerator1 * denominator2) + (numerator2 * denominator1);
        break;
      case 'subtract':
        // a/b - c/d = (ad - bc)/bd
        denom = denominator1 * denominator2;
        num = (numerator1 * denominator2) - (numerator2 * denominator1);
        break;
      case 'multiply':
        // a/b * c/d = ac/bd
        num = numerator1 * numerator2;
        denom = denominator1 * denominator2;
        break;
      case 'divide':
        // a/b ÷ c/d = ad/bc
        if (numerator2 === 0) {
          alert("Cannot divide by zero");
          return;
        }
        num = numerator1 * denominator2;
        denom = denominator1 * numerator2;
        break;
    }

    // Set the raw result
    setResultNumerator(num);
    setResultDenominator(denom);

    // Calculate simplified fraction
    const simplified = simplifyFraction(num, denom);
    setSimplifiedNumerator(simplified.numerator);
    setSimplifiedDenominator(simplified.denominator);

    // Calculate decimal result
    setDecimalResult(num / denom);
    
    // Show results
    setShowingResult(true);
  };

  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    calculateResult();
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Head>
        <title>Fraction Calculator - Calculate and Simplify Fractions</title>
        <meta name="description" content="Use our free fraction calculator to add, subtract, multiply and divide fractions. Get step-by-step solutions and simplified results." />
        <link rel="icon" href="/favicon.svg" />
      </Head>

      <Header />

      <main className="flex-grow container mx-auto px-4 py-8">
        {/* Breadcrumb */}
        <nav className="flex mb-8 text-sm">
          <Link href="/" className="flex items-center text-gray-500 hover:text-blue-600">
            <FiHome className="mr-1" />
            Home
          </Link>
          <FiChevronRight className="mx-2 text-gray-400" />
          <Link href="/#calculators" className="text-gray-500 hover:text-blue-600">
            Calculators
          </Link>
          <FiChevronRight className="mx-2 text-gray-400" />
          <span className="text-gray-900 font-medium">Fraction Calculator</span>
        </nav>

        {/* Calculator Title */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Fraction Calculator</h1>
          <p className="text-lg text-gray-600">
            Perform basic operations with fractions and get simplified results.
          </p>
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* Main Content Area - 2/3 width on large screens */}
          <div className="w-full lg:w-2/3">
            <div className="bg-white rounded-lg shadow-md p-6 mb-8">
              <h2 className="text-xl font-semibold mb-4">Fraction Operations</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                {/* First Fraction */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    First Fraction
                  </label>
                  <div className="flex items-center">
                    <input
                      type="number"
                      value={numerator1}
                      onChange={(e) => setNumerator1(parseInt(e.target.value) || 0)}
                      className="w-full p-2 border border-gray-300 rounded-l focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Numerator"
                    />
                    <div className="px-2 py-2 bg-gray-100 border-t border-b border-gray-300">
                      /
                    </div>
                    <input
                      type="number"
                      value={denominator1}
                      onChange={(e) => setDenominator1(parseInt(e.target.value) || 1)}
                      className="w-full p-2 border border-gray-300 rounded-r focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Denominator"
                      min="1"
                    />
                  </div>
                </div>

                {/* Second Fraction */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Second Fraction
                  </label>
                  <div className="flex items-center">
                    <input
                      type="number"
                      value={numerator2}
                      onChange={(e) => setNumerator2(parseInt(e.target.value) || 0)}
                      className="w-full p-2 border border-gray-300 rounded-l focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Numerator"
                    />
                    <div className="px-2 py-2 bg-gray-100 border-t border-b border-gray-300">
                      /
                    </div>
                    <input
                      type="number"
                      value={denominator2}
                      onChange={(e) => setDenominator2(parseInt(e.target.value) || 1)}
                      className="w-full p-2 border border-gray-300 rounded-r focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Denominator"
                      min="1"
                    />
                  </div>
                </div>
              </div>

              <h2 className="text-xl font-semibold mb-4">Operation</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <button
                  onClick={() => setOperation('add')}
                  className={`py-2 px-4 rounded-md ${
                    operation === 'add' 
                      ? 'bg-blue-600 text-white' 
                      : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                  }`}
                >
                  Addition (+)
                </button>
                <button
                  onClick={() => setOperation('subtract')}
                  className={`py-2 px-4 rounded-md ${
                    operation === 'subtract' 
                      ? 'bg-blue-600 text-white' 
                      : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                  }`}
                >
                  Subtraction (-)
                </button>
                <button
                  onClick={() => setOperation('multiply')}
                  className={`py-2 px-4 rounded-md ${
                    operation === 'multiply' 
                      ? 'bg-blue-600 text-white' 
                      : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                  }`}
                >
                  Multiplication (×)
                </button>
                <button
                  onClick={() => setOperation('divide')}
                  className={`py-2 px-4 rounded-md ${
                    operation === 'divide' 
                      ? 'bg-blue-600 text-white' 
                      : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                  }`}
                >
                  Division (÷)
                </button>
              </div>

              <button
                onClick={calculateResult}
                className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-md shadow-sm"
              >
                Calculate
              </button>
            </div>

            {/* Results Section */}
            {showingResult && (
              <div className="bg-white rounded-lg shadow-md p-6 mb-8">
                <h2 className="text-xl font-semibold mb-4 flex items-center">
                  <FiTarget className="mr-2" /> Fraction Result
                </h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  {/* Result Fraction */}
                  <div className="bg-blue-50 p-4 rounded-md">
                    <h3 className="text-sm font-medium text-blue-700 mb-1">Result as Fraction</h3>
                    <div className="text-2xl font-bold text-blue-700">
                      {resultNumerator}/{resultDenominator}
                    </div>
                    <p className="text-xs text-blue-600 mt-1">
                      Simplified: {simplifiedNumerator}/{simplifiedDenominator}
                    </p>
                  </div>
                  
                  {/* Decimal Result */}
                  <div className="bg-gray-50 p-4 rounded-md">
                    <h3 className="text-sm font-medium text-gray-500 mb-1">Result as Decimal</h3>
                    <div className="text-2xl font-bold">
                      {(simplifiedNumerator / simplifiedDenominator).toFixed(4)}
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Rounded to 4 decimal places
                    </p>
                  </div>
                </div>

                {/* Fraction Chart */}
                <div className="mt-6">
                  <h3 className="text-lg font-medium mb-4">Fraction Visualization</h3>
                  <FractionChart 
                    numerator1={numerator1}
                    denominator1={denominator1}
                    numerator2={numerator2}
                    denominator2={denominator2}
                    resultNumerator={simplifiedNumerator}
                    resultDenominator={simplifiedDenominator}
                    operation={operation}
                  />
                </div>

                {/* Action Buttons */}
                <div className="flex space-x-4 mt-6">
                  <button className="flex items-center text-sm text-gray-600 hover:text-blue-600 transition-colors">
                    <FiPrinter className="mr-1" /> Print
                  </button>
                  <button className="flex items-center text-sm text-gray-600 hover:text-blue-600 transition-colors">
                    <FiSave className="mr-1" /> Save
                  </button>
                  <button className="flex items-center text-sm text-gray-600 hover:text-blue-600 transition-colors">
                    <FiShare2 className="mr-1" /> Share
                  </button>
                </div>
              </div>
            )}

            {/* Educational Content */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold mb-4">Understanding Fractions</h2>
              
              <div className="space-y-4">
                <p>
                  A fraction represents a part of a whole. It consists of a numerator (the number above the line) 
                  and a denominator (the number below the line). The denominator represents the total number of 
                  equal parts that make up the whole, while the numerator represents how many of those parts are being considered.
                </p>
                
                <h3 className="text-lg font-medium mt-4">Basic Fraction Operations</h3>
                
                <div className="space-y-2">
                  <p><strong>Addition:</strong> To add fractions with the same denominator, add the numerators and keep the denominator the same. To add fractions with different denominators, find a common denominator first.</p>
                  <p><strong>Subtraction:</strong> To subtract fractions with the same denominator, subtract the numerators and keep the denominator the same. For different denominators, find a common denominator first.</p>
                  <p><strong>Multiplication:</strong> Multiply the numerators together and the denominators together.</p>
                  <p><strong>Division:</strong> To divide fractions, multiply the first fraction by the reciprocal of the second fraction (flip the numerator and denominator of the second fraction).</p>
                </div>
                
                <h3 className="text-lg font-medium mt-4">Simplifying Fractions</h3>
                
                <p>
                  A fraction is in its simplest form when the numerator and denominator have no common factors other than 1. 
                  To simplify a fraction, divide both the numerator and denominator by their greatest common divisor (GCD).
                </p>
              </div>
            </div>
          </div>

          {/* Right Sidebar - 1/3 width on large screens */}
          <div className="w-full lg:w-1/3">
            <div className="sticky top-24">
              {/* Related Calculators */}
              <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6 mb-6">
                <RelatedCalculators 
                  calculators={relatedCalculators} 
                  currentCalculatorId="fraction-calculator" 
                />
              </div>

              {/* Save Calculation */}
              <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6 mb-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">Save Calculation</h3>
                  <button 
                    className="flex items-center text-sm text-blue-600 hover:text-blue-800"
                  >
                    <FiBookmark className="mr-1" /> Save
                  </button>
                </div>
                <p className="text-sm text-gray-600 mt-2">
                  Save your calculation to access it later or track your progress over time.
                </p>
              </div>

              {/* Advertisement */}
              <div className="bg-gradient-to-r from-blue-500 to-blue-700 rounded-lg shadow-md p-6 mb-6 text-white">
                <h3 className="text-lg font-semibold mb-2">Math Learning Resources</h3>
                <p className="text-sm mb-4">
                  Improve your fraction skills with our interactive math tutorials and practice exercises.
                </p>
                <button className="bg-white text-blue-600 hover:bg-gray-100 font-medium py-2 px-4 rounded-md text-sm">
                  Learn More
                </button>
              </div>

              {/* Fraction Tips */}
              <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
                <h3 className="text-lg font-semibold mb-4">Fraction Tips</h3>
                
                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium">Finding Common Denominators</h4>
                    <p className="text-sm text-gray-600 mt-1">
                      The easiest way to find a common denominator is to multiply the denominators together, but the least common multiple (LCM) is more efficient.
                    </p>
                  </div>
                  
                  <div>
                    <h4 className="font-medium">Mixed Numbers</h4>
                    <p className="text-sm text-gray-600 mt-1">
                      A mixed number consists of a whole number and a fraction. To convert a mixed number to an improper fraction, multiply the whole number by the denominator, add the numerator, and keep the same denominator.
                    </p>
                  </div>
                  
                  <div>
                    <h4 className="font-medium">Reciprocals</h4>
                    <p className="text-sm text-gray-600 mt-1">
                      The reciprocal of a fraction is found by swapping the numerator and denominator. For example, the reciprocal of 3/4 is 4/3.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer categories={categories} popularCalculators={popularCalculators} />
    </div>
  );
};

export const getStaticProps: GetStaticProps = async () => {
  const calculators = calculatorsData;
  const categories = getCategoriesWithCounts(calculators);
  const popularCalculators = getPopularCalculators(calculators);
  
  // Get related calculators (math calculators)
  const relatedCalculators = calculators.filter(calc => 
    calc.category === 'Math' || calc.category === 'Finance'
  ).slice(0, 6);

  return {
    props: {
      calculators,
      relatedCalculators,
      categories,
      popularCalculators
    },
    revalidate: 3600 // Revalidate the data once per hour
  };
};

export default FractionCalculator;