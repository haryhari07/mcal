import { useState, useRef } from 'react';
import Head from 'next/head';
import { GetStaticProps } from 'next';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import Breadcrumb from '../../components/Breadcrumb';
import RelatedCalculators from '../../components/RelatedCalculators';
import SavedCalculations from '../../components/SavedCalculations';
import { Calculator } from '../../types';
import calculatorsData from '../../data/calculators.json';
import { getCategoriesWithCounts } from '../../utils/categories';
import { getPopularCalculators } from '../../utils/search';
import { getCalculatorBreadcrumbs } from '../../utils/navigation';
import { FiPrinter, FiSave, FiShare2, FiBookmark } from 'react-icons/fi';

interface PregnancyCalculatorProps {
  calculator: Calculator;
  relatedCalculators: Calculator[];
  popularCalculators: Calculator[];
}

const PregnancyCalculator = ({ calculator, relatedCalculators, popularCalculators }: PregnancyCalculatorProps) => {
  const [lastPeriodDate, setLastPeriodDate] = useState<string>('');
  const [isCalculated, setIsCalculated] = useState<boolean>(false);
  const [dueDate, setDueDate] = useState<string>('');
  const [currentWeek, setCurrentWeek] = useState<number>(0);
  const [trimester, setTrimester] = useState<string>('');
  
  const savedCalculationsRef = useRef<any>(null);

  const handleCalculate = () => {
    if (!lastPeriodDate) {
      alert('Please enter your last menstrual period date');
      return;
    }
    
    const lmpDate = new Date(lastPeriodDate);
    const today = new Date();
    
    // Calculate due date (280 days from LMP)
    const dueDateCalc = new Date(lmpDate);
    dueDateCalc.setDate(dueDateCalc.getDate() + 280);
    setDueDate(dueDateCalc.toLocaleDateString());
    
    // Calculate current week of pregnancy
    const daysDiff = Math.floor((today.getTime() - lmpDate.getTime()) / (1000 * 60 * 60 * 24));
    const weeks = Math.floor(daysDiff / 7);
    setCurrentWeek(weeks);
    
    // Determine trimester
    if (weeks <= 12) {
      setTrimester('First Trimester (1-12 weeks)');
    } else if (weeks <= 27) {
      setTrimester('Second Trimester (13-27 weeks)');
    } else if (weeks <= 40) {
      setTrimester('Third Trimester (28-40 weeks)');
    } else {
      setTrimester('Post-term');
    }
    
    setIsCalculated(true);
  };

  const handleSave = () => {
    if (!isCalculated) return;
    
    try {
      const calculation = {
        id: Date.now().toString(),
        name: `Pregnancy Calculation - ${lastPeriodDate}`,
        lastPeriodDate,
        dueDate,
        currentWeek,
        trimester,
        savedAt: new Date().toISOString()
      };

      const existingSaved = localStorage.getItem('savedPregnancyCalculations');
      let savedCalculations = [];
      
      if (existingSaved) {
        try {
          savedCalculations = JSON.parse(existingSaved);
        } catch (error) {
          console.error('Error parsing existing saved calculations:', error);
          savedCalculations = [];
        }
      }
      
      savedCalculations.unshift(calculation);
      if (savedCalculations.length > 20) {
        savedCalculations = savedCalculations.slice(0, 20);
      }

      localStorage.setItem('savedPregnancyCalculations', JSON.stringify(savedCalculations));
      alert('Calculation saved successfully!');
    } catch (error) {
      console.error('Error saving calculation:', error);
      alert('Failed to save calculation. Please try again.');
    }
  };

  const handleLoadSavedCalculation = (calculation: any) => {
    setLastPeriodDate(calculation.lastPeriodDate);
    setDueDate(calculation.dueDate);
    setCurrentWeek(calculation.currentWeek);
    setTrimester(calculation.trimester);
    setIsCalculated(true);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleShare = () => {
    if (navigator.share && isCalculated) {
      navigator.share({
        title: 'Pregnancy Calculator Results',
        text: `Due Date: ${dueDate}, Current Week: ${currentWeek}, Trimester: ${trimester}`,
        url: window.location.href,
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert('Link copied to clipboard!');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Head>
        <title>{calculator.title} | Calculator</title>
        <meta name="description" content={calculator.shortDescription} />
      </Head>

      <Header calculators={calculatorsData as Calculator[]} />

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-7xl mx-auto">
          <Breadcrumb items={getCalculatorBreadcrumbs('pregnancy-ovulation-fertility-calculator')} />
          
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Main Calculator Content */}
            <div className="lg:col-span-3">
              <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
                <div className="text-center mb-8">
                  <h1 className="text-3xl font-bold text-gray-900 mb-4">{calculator.title}</h1>
                  <p className="text-lg text-gray-600">{calculator.shortDescription}</p>
                </div>

                <div className="max-w-2xl mx-auto">
                  <div className="mb-6">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Last Menstrual Period Date
                    </label>
                    <input
                      type="date"
                      value={lastPeriodDate}
                      onChange={(e) => setLastPeriodDate(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div className="mb-6">
                    <button
                      onClick={handleCalculate}
                      className="w-full bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 transition-colors"
                    >
                      Calculate
                    </button>
                  </div>

                  {isCalculated && (
                    <div className="mt-8 p-6 bg-blue-50 rounded-lg">
                      <h3 className="text-xl font-semibold mb-4">Pregnancy Results</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="bg-white p-4 rounded-lg shadow-sm">
                          <h4 className="font-semibold text-gray-800">Due Date</h4>
                          <p className="text-lg text-blue-600 font-medium">{dueDate}</p>
                        </div>
                        <div className="bg-white p-4 rounded-lg shadow-sm">
                          <h4 className="font-semibold text-gray-800">Current Week</h4>
                          <p className="text-lg text-blue-600 font-medium">Week {currentWeek}</p>
                        </div>
                        <div className="bg-white p-4 rounded-lg shadow-sm md:col-span-2">
                          <h4 className="font-semibold text-gray-800">Trimester</h4>
                          <p className="text-lg text-blue-600 font-medium">{trimester}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex space-x-4 mt-4">
                    <button
                      onClick={handlePrint}
                      className="flex items-center text-sm text-neutral-600 hover:text-primary transition-colors"
                    >
                      <FiPrinter className="mr-1" />
                      Print
                    </button>
                    <button
                      onClick={handleSave}
                      disabled={!isCalculated}
                      className={`flex items-center text-sm transition-colors ${
                        isCalculated ? 'text-neutral-600 hover:text-primary' : 'text-neutral-400'
                      }`}
                    >
                      <FiSave className="mr-1" />
                      Save
                    </button>
                    <button
                      onClick={handleShare}
                      className="flex items-center text-sm text-neutral-600 hover:text-primary transition-colors"
                    >
                      <FiShare2 className="mr-1" />
                      Share
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Sidebar */}
            <div className="lg:col-span-1">
              <div className="sticky top-24 space-y-6">
                {/* Related Calculators */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6">
                  <RelatedCalculators 
                    currentCalculatorId="pregnancy-ovulation-fertility-calculator"
                    calculators={relatedCalculators}
                  />
                </div>

                {/* Save Calculation */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6">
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
                  calculatorType="pregnancy"
                  onLoad={handleLoadSavedCalculation}
                />

                {/* Units Note */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6">
                  <h3 className="text-lg font-semibold mb-3">Important Notes</h3>
                  <div className="text-sm text-neutral-600 space-y-2">
                    <p>• This calculator estimates pregnancy dates based on your last menstrual period</p>
                    <p>• Pregnancy duration is typically 280 days (40 weeks) from LMP</p>
                    <p>• Consult your healthcare provider for accurate medical advice</p>
                  </div>
                </div>

                {/* Advertisement Placeholder */}
                <div className="bg-neutral-100 rounded-lg border border-neutral-200 p-8 text-center">
                  <div className="text-neutral-500 text-sm">Advertisement</div>
                  <div className="text-neutral-400 text-xs mt-1">300x250</div>
                </div>
              </div>
            </div>
          </div>
        </div>
        </main>

        <Footer 
          categories={getCategoriesWithCounts(calculatorsData as Calculator[])} 
          popularCalculators={popularCalculators.map(calc => ({ title: calc.title, slug: calc.slug }))}
        />
      </div>
    );
  };

export const getStaticProps: GetStaticProps = async () => {
  const calculator = calculatorsData.find(calc => calc.slug === 'pregnancy-ovulation-fertility-calculator');
  
  if (!calculator) {
    return { notFound: true };
  }

  const relatedCalculatorSlugs = [
    'bmi-calculator', 'calorie-calculator', 'body-fat-percentage-calculator',
    'ideal-weight-calculator', 'water-intake-calculator'
  ];
  
  const relatedCalculators = calculatorsData.filter(calc => 
    relatedCalculatorSlugs.includes(calc.slug)
  ).slice(0, 6);

  const popularCalculators = getPopularCalculators(calculatorsData as Calculator[], 6);

  return {
    props: {
      calculator,
      relatedCalculators,
      popularCalculators
    }
  };
};

export default PregnancyCalculator;
