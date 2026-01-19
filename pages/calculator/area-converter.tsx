import { useState, useEffect, useRef } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { GetStaticProps } from 'next';
import { FiPrinter, FiSave, FiShare2, FiBookmark } from 'react-icons/fi';
import { useAuth } from '../../contexts/AuthContext';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import Breadcrumb from '../../components/Breadcrumb';
import RelatedCalculators from '../../components/RelatedCalculators';
import SavedCalculations, { SavedCalculationsRef } from '../../components/SavedCalculations';
import { Calculator } from '../../types';
import calculatorsData from '../../data/calculators.json';
import { getCategoriesWithCounts } from '../../utils/categories';
import { getPopularCalculators } from '../../utils/search';
import { getCalculatorBreadcrumbs } from '../../utils/navigation';

interface CalculatorProps {
  calculator: Calculator;
  relatedCalculators: Calculator[];
  popularCalculators: Calculator[];
}

const AreaConverterCalculator = ({ calculator, relatedCalculators, popularCalculators }: CalculatorProps) => {
  // Auth and router hooks
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();
  
  // State for calculator inputs - area converter specific
  const [areaValue, setAreaValue] = useState<number>(0);
  const [fromUnit, setFromUnit] = useState<string>('square-meters');
  const [toUnit, setToUnit] = useState<string>('square-feet');
  const [result, setResult] = useState<number | null>(null);
  const [isCalculated, setIsCalculated] = useState<boolean>(false);

  // Area conversion factors to square meters
  const areaConversions: { [key: string]: number } = {
    'square-meters': 1,
    'square-feet': 10.7639,
    'square-inches': 1550.0031,
    'square-yards': 1.19599,
    'square-kilometers': 0.000001,
    'square-miles': 3.861e-7,
    'acres': 0.000247105,
    'hectares': 0.0001,
  };

  // Calculate function - area conversion logic
  const handleCalculate = () => {
    if (areaValue <= 0) {
      alert('Please enter a valid area value');
      return;
    }

    // Convert to square meters first, then to target unit
    const valueInSquareMeters = areaValue / areaConversions[fromUnit];
    const convertedValue = valueInSquareMeters * areaConversions[toUnit];
    
    setResult(convertedValue);
    setIsCalculated(true);
  };

  // Refs for the result section and saved calculations
  const resultRef = useRef<HTMLDivElement>(null);
  const savedCalculationsRef = useRef<SavedCalculationsRef>(null);

  // Handle print, save, and share actions
  const handlePrint = () => {
    window.print();
  };

  const handleSave = async () => {
    if (!isCalculated || result === null) {
      alert('Please calculate first');
      return;
    }

    if (!isAuthenticated) {
      alert('Please sign in to save calculations');
      return;
    }

    try {
      const calculationData = {
        type: calculator?.slug || 'calculator',
        areaValue,
        fromUnit,
        toUnit,
        result,
        timestamp: new Date().toISOString(),
      };

      // Save to localStorage for now
      const savedCalculations = JSON.parse(localStorage.getItem('savedCalculations') || '[]');
      savedCalculations.push(calculationData);
      localStorage.setItem('savedCalculations', JSON.stringify(savedCalculations));
      
      alert('Calculation saved successfully!');
      
      // Refresh saved calculations component
      if (savedCalculationsRef.current) {
        savedCalculationsRef.current.refresh();
      }
    } catch (error) {
      console.error('Error saving calculation:', error);
      alert('Failed to save calculation. Please try again.');
    }
  };

  const handleShare = () => {
    if (isCalculated && result !== null) {
      const url = new URL(window.location.href);
      url.searchParams.set('result', result.toString());
      
      navigator.clipboard.writeText(url.toString())
        .then(() => alert('Link copied to clipboard!'))
        .catch(() => alert('Failed to copy link'));
    }
  };
  
  // Handle loading a saved calculation
  const handleLoadSavedCalculation = (calculation: any) => {
    setAreaValue(calculation.areaValue || 0);
    setFromUnit(calculation.fromUnit || 'square-meters');
    setToUnit(calculation.toUnit || 'square-feet');
    setResult(calculation.result);
    setIsCalculated(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>{calculator?.title || 'Calculator'} - Modern Calculator</title>
        <meta name="description" content={calculator?.shortDescription || 'Free online calculator tool'} />
        <link rel="canonical" href={`https://calculatorhub.com/calculator/${calculator?.slug}`} />
      </Head>

      <Header calculators={calculatorsData as Calculator[]} />

      <main className="flex-grow pt-24 pb-16">
        <div className="container-custom">
          {/* Breadcrumb Navigation */}
          <Breadcrumb items={getCalculatorBreadcrumbs(calculator?.slug || 'calculator')} />

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Left Column - Calculator UI */}
            <div className="w-full lg:w-2/3">
              <h1 className="text-3xl md:text-4xl font-bold mb-6">{calculator?.title || 'Calculator'}</h1>

              {/* Calculator Card */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8 relative">
                <div className="absolute top-4 right-4">
                  <button 
                    onClick={handleSave}
                    className="text-neutral-400 hover:text-primary transition-colors"
                    aria-label="Save this calculation"
                  >
                    <FiBookmark className="w-5 h-5" />
                  </button>
                </div>

                {/* Calculator Form */}
                <div className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                    <div>
                      <label htmlFor="areaValue" className="block text-sm font-medium text-neutral-700 mb-1">
                        Area Value
                      </label>
                      <input
                        type="number"
                        id="areaValue"
                        value={areaValue}
                        onChange={(e) => setAreaValue(parseFloat(e.target.value) || 0)}
                        className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                        placeholder="Enter area value"
                      />
                    </div>

                    <div>
                      <label htmlFor="fromUnit" className="block text-sm font-medium text-neutral-700 mb-1">
                        From Unit
                      </label>
                      <select
                        id="fromUnit"
                        value={fromUnit}
                        onChange={(e) => setFromUnit(e.target.value)}
                        className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                      >
                        <option value="square-meters">Square Meters</option>
                        <option value="square-feet">Square Feet</option>
                        <option value="square-inches">Square Inches</option>
                        <option value="square-yards">Square Yards</option>
                        <option value="square-kilometers">Square Kilometers</option>
                        <option value="square-miles">Square Miles</option>
                        <option value="acres">Acres</option>
                        <option value="hectares">Hectares</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="toUnit" className="block text-sm font-medium text-neutral-700 mb-1">
                        To Unit
                      </label>
                      <select
                        id="toUnit"
                        value={toUnit}
                        onChange={(e) => setToUnit(e.target.value)}
                        className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                      >
                        <option value="square-meters">Square Meters</option>
                        <option value="square-feet">Square Feet</option>
                        <option value="square-inches">Square Inches</option>
                        <option value="square-yards">Square Yards</option>
                        <option value="square-kilometers">Square Kilometers</option>
                        <option value="square-miles">Square Miles</option>
                        <option value="acres">Acres</option>
                        <option value="hectares">Hectares</option>
                      </select>
                    </div>
                  </div>

                  {/* Calculate Button */}
                  <div className="mb-6">
                    <button
                      onClick={handleCalculate}
                      className="w-full btn-primary py-3"
                    >
                      Calculate
                    </button>
                  </div>

                  {/* Results Panel */}
                  {isCalculated && result !== null && (
                    <div ref={resultRef} className="mt-8 p-6 bg-primary-light rounded-lg">
                      <h3 className="text-xl font-semibold mb-2">Conversion Result</h3>
                      <div className="text-3xl font-bold text-primary mb-2">
                        {result.toLocaleString()} {toUnit.replace('-', ' ')}
                      </div>
                      <div className="text-lg text-neutral-600">
                        {areaValue.toLocaleString()} {fromUnit.replace('-', ' ')} = {result.toLocaleString()} {toUnit.replace('-', ' ')}
                      </div>

                      {/* Action Buttons */}
                      <div className="flex space-x-4 mt-4">
                        <button
                          onClick={handlePrint}
                          className="flex items-center text-sm text-neutral-600 hover:text-primary transition-colors"
                        >
                          <FiPrinter className="mr-1" /> Print
                        </button>
                        <button
                          onClick={handleSave}
                          className="flex items-center text-sm text-neutral-600 hover:text-primary transition-colors"
                        >
                          <FiSave className="mr-1" /> Save
                        </button>
                        <button
                          onClick={handleShare}
                          className="flex items-center text-sm text-neutral-600 hover:text-primary transition-colors"
                        >
                          <FiShare2 className="mr-1" /> Share
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Content Area */}
              <div className="prose max-w-none">
                <h2>About This Calculator</h2>
                <p>
                  {calculator?.shortDescription || 'Convert between square meters, square feet, acres, hectares, and other area units'}
                </p>

                <h2>How to Use</h2>
                <ol>
                  <li>Enter your values in the input fields above</li>
                  <li>Click the &quot;Calculate&quot; button</li>
                  <li>View your results in the results panel</li>
                  <li>Save, print, or share your calculation if needed</li>
                </ol>

                <h2>Features</h2>
                <ul>
                  <li>Easy-to-use interface</li>
                  <li>Instant calculations</li>
                  <li>Save calculations for later reference</li>
                  <li>Print and share functionality</li>
                  <li>Mobile-friendly design</li>
                </ul>
              </div>
            </div>

            {/* Right Sidebar */}
            <div className="w-full lg:w-1/3">
              <div className="sticky top-24">
                {/* Related Calculators */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                  <RelatedCalculators 
                    calculators={relatedCalculators} 
                    currentCalculatorId={calculator?.slug || 'calculator'} 
                  />
                </div>

                {/* Save Calculation */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold">Save Calculation</h3>
                    <button 
                      onClick={handleSave}
                      disabled={!isCalculated}
                      className={`flex items-center text-sm ${isCalculated ? 'text-primary hover:text-primary-dark' : 'text-neutral-400'}`}
                    >
                      <FiBookmark className="mr-1" /> Save
                    </button>
                  </div>
                  <p className="text-sm text-neutral-600 mt-2">
                    Save your calculation to access it later. Your data is stored locally on your device.
                  </p>
                </div>

                {/* Saved Calculations */}
                <SavedCalculations 
                  ref={savedCalculationsRef}
                  className="mb-6"
                  onLoad={handleLoadSavedCalculation}
                />

                {/* Ad Placeholder */}
                <div className="bg-neutral-100 rounded-lg p-6 border border-dashed border-neutral-300 flex items-center justify-center">
                  <p className="text-neutral-500 text-center">Advertisement Placeholder</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer 
        categories={getCategoriesWithCounts(calculatorsData as Calculator[])} 
        popularCalculators={popularCalculators.map(calc => ({ 
          title: calc.title, 
          slug: calc.slug 
        }))}
      />
    </div>
  );
};

export const getStaticProps: GetStaticProps = async () => {
  const calculators = calculatorsData as Calculator[];
  
  // Get the calculator data - replace 'area-converter' with actual slug
  const calculator = calculators.find(calc => calc.slug === 'area-converter');
  
  // Get related calculators from the same category
  const relatedCalculators = calculators
    .filter(calc => calc.category === calculator?.category && calc.slug !== calculator?.slug)
    .slice(0, 5);
  
  // Get popular calculators
  const popularCalculators = getPopularCalculators(calculators, 5);

  return {
    props: {
      calculator: calculator || null,
      relatedCalculators,
      popularCalculators,
    },
  };
};

export default AreaConverterCalculator;