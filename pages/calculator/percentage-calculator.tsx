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

const PercentageCalculator = ({ calculator, relatedCalculators, popularCalculators }: CalculatorProps) => {
  // Auth and router hooks
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();
  
  // State for calculator inputs - customize these based on calculator type
  const [calculationType, setCalculationType] = useState<string>('percentage-of');
  const [value, setValue] = useState<number>(0);
  const [percentage, setPercentage] = useState<number>(0);
  const [total, setTotal] = useState<number>(0);
  const [result, setResult] = useState<number | null>(null);
  const [isCalculated, setIsCalculated] = useState<boolean>(false);

  // Calculate function - customize this based on calculator logic
  const handleCalculate = () => {
    let calculatedResult: number;
    
    switch (calculationType) {
      case 'percentage-of':
        // Calculate X% of Y
        calculatedResult = (percentage / 100) * value;
        break;
      case 'what-percentage':
        // What percentage is X of Y
        calculatedResult = total > 0 ? (value / total) * 100 : 0;
        break;
      case 'percentage-increase':
        // Percentage increase from X to Y
        calculatedResult = value > 0 ? ((total - value) / value) * 100 : 0;
        break;
      case 'percentage-decrease':
        // Percentage decrease from X to Y
        calculatedResult = value > 0 ? ((value - total) / value) * 100 : 0;
        break;
      default:
        calculatedResult = 0;
    }
    
    setResult(calculatedResult);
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
        calculationType,
        value,
        percentage,
        total,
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
    setCalculationType(calculation.calculationType || 'percentage-of');
    setValue(calculation.value || 0);
    setPercentage(calculation.percentage || 0);
    setTotal(calculation.total || 0);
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
                  {/* Calculation Type Selection */}
                  <div className="mb-6">
                    <label htmlFor="calculationType" className="block text-sm font-medium text-neutral-700 mb-2">
                      Calculation Type
                    </label>
                    <select
                      id="calculationType"
                      value={calculationType}
                      onChange={(e) => setCalculationType(e.target.value)}
                      className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                    >
                      <option value="percentage-of">What is X% of Y?</option>
                      <option value="what-percentage">What percentage is X of Y?</option>
                      <option value="percentage-increase">Percentage increase from X to Y</option>
                      <option value="percentage-decrease">Percentage decrease from X to Y</option>
                    </select>
                  </div>

                  {/* Dynamic Input Fields */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    {calculationType === 'percentage-of' && (
                      <>
                        <div>
                          <label htmlFor="percentage" className="block text-sm font-medium text-neutral-700 mb-1">
                            Percentage (%)
                          </label>
                          <input
                            type="number"
                            id="percentage"
                            value={percentage}
                            onChange={(e) => setPercentage(parseFloat(e.target.value) || 0)}
                            className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                            placeholder="Enter percentage"
                          />
                        </div>
                        <div>
                          <label htmlFor="value" className="block text-sm font-medium text-neutral-700 mb-1">
                            Value
                          </label>
                          <input
                            type="number"
                            id="value"
                            value={value}
                            onChange={(e) => setValue(parseFloat(e.target.value) || 0)}
                            className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                            placeholder="Enter value"
                          />
                        </div>
                      </>
                    )}

                    {calculationType === 'what-percentage' && (
                      <>
                        <div>
                          <label htmlFor="value" className="block text-sm font-medium text-neutral-700 mb-1">
                            Part Value
                          </label>
                          <input
                            type="number"
                            id="value"
                            value={value}
                            onChange={(e) => setValue(parseFloat(e.target.value) || 0)}
                            className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                            placeholder="Enter part value"
                          />
                        </div>
                        <div>
                          <label htmlFor="total" className="block text-sm font-medium text-neutral-700 mb-1">
                            Total Value
                          </label>
                          <input
                            type="number"
                            id="total"
                            value={total}
                            onChange={(e) => setTotal(parseFloat(e.target.value) || 0)}
                            className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                            placeholder="Enter total value"
                          />
                        </div>
                      </>
                    )}

                    {(calculationType === 'percentage-increase' || calculationType === 'percentage-decrease') && (
                      <>
                        <div>
                          <label htmlFor="value" className="block text-sm font-medium text-neutral-700 mb-1">
                            Original Value
                          </label>
                          <input
                            type="number"
                            id="value"
                            value={value}
                            onChange={(e) => setValue(parseFloat(e.target.value) || 0)}
                            className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                            placeholder="Enter original value"
                          />
                        </div>
                        <div>
                          <label htmlFor="total" className="block text-sm font-medium text-neutral-700 mb-1">
                            New Value
                          </label>
                          <input
                            type="number"
                            id="total"
                            value={total}
                            onChange={(e) => setTotal(parseFloat(e.target.value) || 0)}
                            className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                            placeholder="Enter new value"
                          />
                        </div>
                      </>
                    )}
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
                      <h3 className="text-xl font-semibold mb-2">Calculation Result</h3>
                      <div className="text-3xl font-bold text-primary mb-2">
                        {calculationType === 'percentage-of' && `${result.toLocaleString()}`}
                        {calculationType === 'what-percentage' && `${result.toFixed(2)}%`}
                        {calculationType === 'percentage-increase' && `${result.toFixed(2)}%`}
                        {calculationType === 'percentage-decrease' && `${result.toFixed(2)}%`}
                      </div>
                      <div className="text-lg text-neutral-600">
                        {calculationType === 'percentage-of' && `${percentage}% of ${value.toLocaleString()} = ${result.toLocaleString()}`}
                        {calculationType === 'what-percentage' && `${value.toLocaleString()} is ${result.toFixed(2)}% of ${total.toLocaleString()}`}
                        {calculationType === 'percentage-increase' && `Increase from ${value.toLocaleString()} to ${total.toLocaleString()} is ${result.toFixed(2)}%`}
                        {calculationType === 'percentage-decrease' && `Decrease from ${value.toLocaleString()} to ${total.toLocaleString()} is ${result.toFixed(2)}%`}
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
                  {calculator?.shortDescription || 'Perform percentage calculator calculations quickly and accurately.'}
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
  
  // Get the calculator data - replace 'percentage-calculator' with actual slug
  const calculator = calculators.find(calc => calc.slug === 'percentage-calculator');
  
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

export default PercentageCalculator;
