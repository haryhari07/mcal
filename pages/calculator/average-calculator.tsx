import { useState, useRef } from 'react';
import { GetStaticProps } from 'next';
import { FiPrinter, FiSave, FiShare2, FiBookmark } from 'react-icons/fi';
import { useAuth } from '../../contexts/AuthContext';
import CalculatorLayout from '../../components/CalculatorLayout';
import { SavedCalculationsRef } from '../../components/SavedCalculations';
import { Calculator } from '../../types';
import calculatorsData from '../../data/calculators.json';

interface CalculatorProps {
  calculator: Calculator | null;
}

const AverageCalculator = ({ calculator }: CalculatorProps) => {
  const { user, isAuthenticated } = useAuth();
  
  const [value1, setValue1] = useState<number>(10);
  const [value2, setValue2] = useState<number>(5);
  const [result, setResult] = useState<number | null>(null);
  const [isCalculated, setIsCalculated] = useState<boolean>(false);

  const handleCalculate = () => {
    const calculatedResult = value1 + value2;
    setResult(calculatedResult);
    setIsCalculated(true);
  };

  const resultRef = useRef<HTMLDivElement>(null);
  const savedCalculationsRef = useRef<SavedCalculationsRef>(null);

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
        value1,
        value2,
        result,
        timestamp: new Date().toISOString(),
      };

      const savedCalculations = JSON.parse(localStorage.getItem('savedCalculations') || '[]');
      savedCalculations.push(calculationData);
      localStorage.setItem('savedCalculations', JSON.stringify(savedCalculations));
      
      alert('Calculation saved successfully!');
      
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
  
  const handleLoadSavedCalculation = (calculation: any) => {
    setValue1(calculation.value1 || 10);
    setValue2(calculation.value2 || 5);
    setResult(calculation.result);
    setIsCalculated(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <CalculatorLayout
      calculator={calculator}
      isCalculated={isCalculated}
      onSave={handleSave}
      onLoadSavedCalculation={handleLoadSavedCalculation}
      savedCalculationsRef={savedCalculationsRef}
    >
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

        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <label htmlFor="value1" className="block text-sm font-medium text-neutral-700 mb-1">
                Value 1
              </label>
              <input
                type="number"
                id="value1"
                value={value1}
                onChange={(e) => setValue1(parseFloat(e.target.value) || 0)}
                className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
              />
            </div>

            <div>
              <label htmlFor="value2" className="block text-sm font-medium text-neutral-700 mb-1">
                Value 2
              </label>
              <input
                type="number"
                id="value2"
                value={value2}
                onChange={(e) => setValue2(parseFloat(e.target.value) || 0)}
                className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
              />
            </div>
          </div>

          <div className="mb-6">
            <button
              onClick={handleCalculate}
              className="w-full btn-primary py-3"
            >
              Calculate
            </button>
          </div>

          {isCalculated && result !== null && (
            <div ref={resultRef} className="mt-8 p-6 bg-primary-light rounded-lg">
              <h3 className="text-xl font-semibold mb-2">Your Result</h3>
              <div className="text-3xl font-bold text-primary mb-2">
                Result: {result}
              </div>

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

      <div className="prose max-w-none">
        <h2>About This Calculator</h2>
        <p>
          {calculator?.shortDescription || 'Perform average calculator (mean, median, mode) calculations quickly and accurately.'}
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
    </CalculatorLayout>
  );
};

export const getStaticProps: GetStaticProps = async () => {
  const calculators = calculatorsData as Calculator[];
  const calculator = calculators.find(calc => calc.slug === 'average-calculator');

  return {
    props: {
      calculator: calculator || null,
    },
  };
};

export default AverageCalculator;
