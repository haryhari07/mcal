import { useState, useEffect, useRef } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { GetStaticProps } from 'next';
import { FiPrinter, FiSave, FiShare2, FiBookmark, FiDownload } from 'react-icons/fi';
import { useAuth } from '../../contexts/AuthContext';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import Breadcrumb from '../../components/Breadcrumb';

import SavedCalculations, { SavedCalculationsRef } from '../../components/SavedCalculations';
import { Calculator } from '../../types';
import calculatorsData from '../../data/calculators.json';
import { getCategoriesWithCounts } from '../../utils/categories';
import { getPopularCalculators } from '../../utils/search';
import { getCalculatorBreadcrumbs } from '../../utils/navigation';

interface IdealWeightCalculatorProps {
  calculator: Calculator;
  relatedCalculators: Calculator[];
  popularCalculators: Calculator[];
  categories: any[];
}

const IdealWeightCalculator = ({ calculator, relatedCalculators, popularCalculators, categories }: IdealWeightCalculatorProps) => {
  // Auth and router hooks
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();
  
  // State for calculator inputs
  const [unit, setUnit] = useState<'us' | 'metric'>('us');
  const [age, setAge] = useState<number>(30);
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [heightFt, setHeightFt] = useState<number>(5);
  const [heightIn, setHeightIn] = useState<number>(10);
  const [heightCm, setHeightCm] = useState<number>(178);
  const [frameSize, setFrameSize] = useState<'small' | 'medium' | 'large'>('medium');
  const [idealWeights, setIdealWeights] = useState<{[key: string]: number} | null>(null);
  const [isCalculated, setIsCalculated] = useState<boolean>(false);

  // Saved calculations ref
  const savedCalculationsRef = useRef<SavedCalculationsRef>(null);

  // Handle unit change
  const handleUnitChange = (newUnit: 'us' | 'metric') => {
    if (newUnit === unit) return;
    
    if (newUnit === 'metric') {
      // Convert US to metric
      setHeightCm(Math.round((heightFt * 12 + heightIn) * 2.54));
    } else {
      // Convert metric to US
      const totalInches = Math.round(heightCm / 2.54);
      setHeightFt(Math.floor(totalInches / 12));
      setHeightIn(totalInches % 12);
    }
    
    setUnit(newUnit);
  };

  // Calculate ideal weight using multiple formulas
  const calculateIdealWeight = () => {
    let heightInCm = unit === 'metric' ? heightCm : (heightFt * 12 + heightIn) * 2.54;
    let heightInInches = heightInCm / 2.54;
    
    const results: {[key: string]: number} = {};

    // Robinson Formula (1983)
    if (gender === 'male') {
      results.robinson = 52 + 1.9 * (heightInCm - 152.4) / 2.54;
    } else {
      results.robinson = 49 + 1.7 * (heightInCm - 152.4) / 2.54;
    }

    // Miller Formula (1983)
    if (gender === 'male') {
      results.miller = 56.2 + 1.41 * (heightInCm - 152.4) / 2.54;
    } else {
      results.miller = 53.1 + 1.36 * (heightInCm - 152.4) / 2.54;
    }

    // Devine Formula (1974)
    if (gender === 'male') {
      results.devine = 50 + 2.3 * (heightInInches - 60);
    } else {
      results.devine = 45.5 + 2.3 * (heightInInches - 60);
    }

    // Hamwi Formula (1964)
    if (gender === 'male') {
      results.hamwi = 48 + 2.7 * (heightInInches - 60);
    } else {
      results.hamwi = 45.5 + 2.2 * (heightInInches - 60);
    }

    // Healthy BMI Range (18.5-24.9)
    const heightInM = heightInCm / 100;
    results.bmiMin = 18.5 * heightInM * heightInM;
    results.bmiMax = 24.9 * heightInM * heightInM;

    // Adjust for frame size
    const frameAdjustment = frameSize === 'small' ? 0.9 : frameSize === 'large' ? 1.1 : 1.0;
    Object.keys(results).forEach(key => {
      if (key !== 'bmiMin' && key !== 'bmiMax') {
        results[key] *= frameAdjustment;
      }
    });

    // Convert to appropriate units
    if (unit === 'us') {
      Object.keys(results).forEach(key => {
        results[key] = results[key] * 2.20462; // Convert kg to lbs
      });
    }

    setIdealWeights(results);
    setIsCalculated(true);
  };

  // Handle print, share, and export actions
  const handlePrint = () => {
    window.print();
  };

  const handleShare = () => {
    if (isCalculated && idealWeights) {
      const url = new URL(window.location.href);
      url.searchParams.set('robinson', idealWeights.robinson.toString());
      url.searchParams.set('unit', unit);
      
      navigator.clipboard.writeText(url.toString())
        .then(() => alert('Link copied to clipboard!'))
        .catch(() => alert('Failed to copy link'));
    }
  };

  const exportToCSV = () => {
    if (!idealWeights) {
      alert('Please calculate your ideal weight first');
      return;
    }

    const csvContent = [
      'Calculation Details',
      ['Date', new Date().toLocaleDateString()].join(','),
      ['Gender', gender].join(','),
      ['Age', age].join(','),
      ['Height', unit === 'us' ? `${heightFt}ft ${heightIn}in` : `${heightCm}cm`].join(','),
      ['Frame Size', frameSize].join(','),
      '',
      'Ideal Weight Results',
      ['Robinson Formula', Math.round(idealWeights.robinson), unit === 'us' ? 'lbs' : 'kg'].join(','),
      ['Miller Formula', Math.round(idealWeights.miller), unit === 'us' ? 'lbs' : 'kg'].join(','),
      ['Devine Formula', Math.round(idealWeights.devine), unit === 'us' ? 'lbs' : 'kg'].join(','),
      ['Hamwi Formula', Math.round(idealWeights.hamwi), unit === 'us' ? 'lbs' : 'kg'].join(','),
      ['BMI Range Min', Math.round(idealWeights.bmiMin), unit === 'us' ? 'lbs' : 'kg'].join(','),
      ['BMI Range Max', Math.round(idealWeights.bmiMax), unit === 'us' ? 'lbs' : 'kg'].join(',')
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ideal-weight-calculation-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  // Handle loading a saved calculation
  const handleLoadSavedCalculation = (calculationData: any) => {
    try {
      setUnit(calculationData.unit);
      setAge(calculationData.age);
      setGender(calculationData.gender);
      setFrameSize(calculationData.frameSize);
      
      if (calculationData.unit === 'us') {
        setHeightFt(calculationData.height.feet);
        setHeightIn(calculationData.height.inches);
        setHeightCm(Math.round((calculationData.height.feet * 12 + calculationData.height.inches) * 2.54));
      } else {
        setHeightCm(calculationData.height.cm);
        const totalInches = Math.round(calculationData.height.cm / 2.54);
        setHeightFt(Math.floor(totalInches / 12));
        setHeightIn(totalInches % 12);
      }
      
      setIdealWeights(calculationData.idealWeights);
      setIsCalculated(true);
    } catch (error) {
      console.error('Error loading saved calculation:', error);
      alert('Failed to load saved calculation');
    }
  };

  // Save calculation
  const handleSave = async () => {
    if (!idealWeights) {
      alert('Please calculate your ideal weight first');
      return;
    }

    const token = localStorage.getItem('authToken');
    
    if (!isAuthenticated || !user || !token) {
      router.push('/signin?redirect=' + encodeURIComponent(router.asPath));
      return;
    }

    try {
      const calculationData = {
        date: new Date().toISOString(),
        idealWeights,
        unit,
        height: unit === 'us' ? { feet: heightFt, inches: heightIn } : { cm: heightCm },
        frameSize,
        gender,
        age
      };

      const response = await fetch('/api/calculations/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          calculatorType: 'ideal-weight',
          calculationData,
          title: `Ideal Weight: ${Math.round(idealWeights.robinson)}${unit === 'us' ? 'lbs' : 'kg'} (Robinson)`
        })
      });

      const result = await response.json();

      if (response.ok) {
        alert('Calculation saved successfully!');
        if (savedCalculationsRef.current) {
          savedCalculationsRef.current.refresh();
        }
      } else {
        if (response.status === 401) {
          router.push('/signin?redirect=' + encodeURIComponent(router.asPath));
        } else {
          alert(result.error || 'Failed to save calculation');
        }
      }
    } catch (error) {
      console.error('Error saving calculation:', error);
      alert('Failed to save calculation');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>Ideal Weight Calculator - Modern Calculator</title>
        <meta name="description" content="Calculate your ideal weight using multiple scientific formulas. Get personalized weight recommendations based on height, gender, and frame size." />
        <link rel="canonical" href="https://calculatorhub.com/calculator/ideal-weight-calculator" />
      </Head>

      <Header calculators={calculatorsData as Calculator[]} />

      <main className="flex-grow pt-24 pb-16">
        <div className="container-custom">
          <Breadcrumb items={getCalculatorBreadcrumbs('ideal-weight-calculator')} />

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Left Column - Calculator UI */}
            <div className="w-full lg:w-2/3">
              <h1 className="text-3xl md:text-4xl font-bold mb-6">Ideal Weight Calculator</h1>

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

                {/* Unit Tabs */}
                <div className="border-b border-neutral-200">
                  <div className="flex">
                    <button
                      className={`px-4 py-3 text-sm font-medium ${unit === 'us' ? 'text-primary border-b-2 border-primary' : 'text-neutral-600 hover:text-primary'}`}
                      onClick={() => handleUnitChange('us')}
                    >
                      US Units
                    </button>
                    <button
                      className={`px-4 py-3 text-sm font-medium ${unit === 'metric' ? 'text-primary border-b-2 border-primary' : 'text-neutral-600 hover:text-primary'}`}
                      onClick={() => handleUnitChange('metric')}
                    >
                      Metric Units
                    </button>
                  </div>
                </div>

                {/* Calculator Form */}
                <div className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    {/* Age Input */}
                    <div>
                      <label htmlFor="age" className="block text-sm font-medium text-neutral-700 mb-1">
                        Age
                      </label>
                      <input
                        type="number"
                        id="age"
                        value={age}
                        onChange={(e) => setAge(parseInt(e.target.value) || 0)}
                        min="2"
                        max="120"
                        className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                      />
                    </div>

                    {/* Gender Toggle */}
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-1">
                        Gender
                      </label>
                      <div className="flex border border-neutral-300 rounded overflow-hidden">
                        <button
                          type="button"
                          className={`flex-1 py-2 px-4 text-center ${gender === 'male' ? 'bg-primary text-white' : 'bg-white text-neutral-700 hover:bg-neutral-100'}`}
                          onClick={() => setGender('male')}
                        >
                          Male
                        </button>
                        <button
                          type="button"
                          className={`flex-1 py-2 px-4 text-center ${gender === 'female' ? 'bg-primary text-white' : 'bg-white text-neutral-700 hover:bg-neutral-100'}`}
                          onClick={() => setGender('female')}
                        >
                          Female
                        </button>
                      </div>
                    </div>

                    {/* Height Input */}
                    {unit === 'us' ? (
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-neutral-700 mb-1">
                          Height
                        </label>
                        <div className="flex space-x-4">
                          <div className="flex-1">
                            <div className="flex items-center">
                              <input
                                type="number"
                                value={heightFt}
                                onChange={(e) => setHeightFt(parseInt(e.target.value) || 0)}
                                min="1"
                                max="8"
                                className="w-full p-2 border border-neutral-300 rounded-l focus:ring-2 focus:ring-primary focus:border-primary"
                              />
                              <span className="bg-neutral-100 px-3 py-2 border border-l-0 border-neutral-300 rounded-r">
                                ft
                              </span>
                            </div>
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center">
                              <input
                                type="number"
                                value={heightIn}
                                onChange={(e) => setHeightIn(parseInt(e.target.value) || 0)}
                                min="0"
                                max="11"
                                className="w-full p-2 border border-neutral-300 rounded-l focus:ring-2 focus:ring-primary focus:border-primary"
                              />
                              <span className="bg-neutral-100 px-3 py-2 border border-l-0 border-neutral-300 rounded-r">
                                in
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="md:col-span-2">
                        <label htmlFor="height-cm" className="block text-sm font-medium text-neutral-700 mb-1">
                          Height
                        </label>
                        <div className="flex items-center">
                          <input
                            type="number"
                            id="height-cm"
                            value={heightCm}
                            onChange={(e) => setHeightCm(parseInt(e.target.value) || 0)}
                            min="50"
                            max="250"
                            className="w-full p-2 border border-neutral-300 rounded-l focus:ring-2 focus:ring-primary focus:border-primary"
                          />
                          <span className="bg-neutral-100 px-3 py-2 border border-l-0 border-neutral-300 rounded-r">
                            cm
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Frame Size */}
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-neutral-700 mb-1">
                        Frame Size
                      </label>
                      <div className="flex border border-neutral-300 rounded overflow-hidden">
                        <button
                          type="button"
                          className={`flex-1 py-2 px-4 text-center ${frameSize === 'small' ? 'bg-primary text-white' : 'bg-white text-neutral-700 hover:bg-neutral-100'}`}
                          onClick={() => setFrameSize('small')}
                        >
                          Small
                        </button>
                        <button
                          type="button"
                          className={`flex-1 py-2 px-4 text-center ${frameSize === 'medium' ? 'bg-primary text-white' : 'bg-white text-neutral-700 hover:bg-neutral-100'}`}
                          onClick={() => setFrameSize('medium')}
                        >
                          Medium
                        </button>
                        <button
                          type="button"
                          className={`flex-1 py-2 px-4 text-center ${frameSize === 'large' ? 'bg-primary text-white' : 'bg-white text-neutral-700 hover:bg-neutral-100'}`}
                          onClick={() => setFrameSize('large')}
                        >
                          Large
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Calculate Button */}
                  <button
                    onClick={calculateIdealWeight}
                    className="w-full bg-primary text-white py-3 px-6 rounded-lg font-medium hover:bg-primary-dark transition-colors"
                  >
                    Calculate Ideal Weight
                  </button>

                  {/* Results */}
                  {isCalculated && idealWeights && (
                    <div className="mt-6 p-4 bg-neutral-50 rounded-lg">
                      <h3 className="text-lg font-semibold mb-4">Your Ideal Weight Results</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-3 bg-white rounded border">
                          <p className="text-sm text-neutral-600">Robinson Formula</p>
                          <p className="text-xl font-bold text-primary">
                            {Math.round(idealWeights.robinson)} {unit === 'us' ? 'lbs' : 'kg'}
                          </p>
                        </div>
                        <div className="p-3 bg-white rounded border">
                          <p className="text-sm text-neutral-600">Miller Formula</p>
                          <p className="text-xl font-bold text-primary">
                            {Math.round(idealWeights.miller)} {unit === 'us' ? 'lbs' : 'kg'}
                          </p>
                        </div>
                        <div className="p-3 bg-white rounded border">
                          <p className="text-sm text-neutral-600">Devine Formula</p>
                          <p className="text-xl font-bold text-primary">
                            {Math.round(idealWeights.devine)} {unit === 'us' ? 'lbs' : 'kg'}
                          </p>
                        </div>
                        <div className="p-3 bg-white rounded border">
                          <p className="text-sm text-neutral-600">Hamwi Formula</p>
                          <p className="text-xl font-bold text-primary">
                            {Math.round(idealWeights.hamwi)} {unit === 'us' ? 'lbs' : 'kg'}
                          </p>
                        </div>
                        <div className="p-3 bg-white rounded border md:col-span-2">
                          <p className="text-sm text-neutral-600">Healthy BMI Range (18.5-24.9)</p>
                          <p className="text-xl font-bold text-primary">
                            {Math.round(idealWeights.bmiMin)} - {Math.round(idealWeights.bmiMax)} {unit === 'us' ? 'lbs' : 'kg'}
                          </p>
                        </div>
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
                          onClick={exportToCSV}
                          className="flex items-center text-sm text-neutral-600 hover:text-primary transition-colors"
                        >
                          <FiDownload className="mr-1" /> Export CSV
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

              {/* Information Section */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8">
                <div className="p-6">
                  <h2 className="text-2xl font-bold mb-4">About Ideal Weight Calculation</h2>
                  <div className="prose max-w-none">
                    <p className="mb-4">
                      Ideal weight calculators provide estimates of healthy weight ranges based on height, gender, and frame size. 
                      This calculator uses multiple scientifically-backed formulas to give you a comprehensive view of your ideal weight range.
                    </p>
                    
                    <h3 className="text-lg font-semibold mb-2">Formulas Used</h3>
                    <ul className="list-disc pl-5 space-y-2 mb-4">
                      <li><strong>Robinson Formula (1983):</strong> Most commonly used in medical settings</li>
                      <li><strong>Miller Formula (1983):</strong> Similar to Robinson but with slight adjustments</li>
                      <li><strong>Devine Formula (1974):</strong> Originally developed for drug dosage calculations</li>
                      <li><strong>Hamwi Formula (1964):</strong> Quick estimation method used by dietitians</li>
                      <li><strong>BMI Range:</strong> Based on healthy BMI range of 18.5-24.9</li>
                    </ul>

                    <h3 className="text-lg font-semibold mb-2">Frame Size Guide</h3>
                    <ul className="list-disc pl-5 space-y-1 text-sm mb-4">
                      <li><strong>Small Frame:</strong> Narrow shoulders, small wrist circumference</li>
                      <li><strong>Medium Frame:</strong> Average build, proportional measurements</li>
                      <li><strong>Large Frame:</strong> Broad shoulders, larger bone structure</li>
                    </ul>

                    <div className="bg-yellow-50 border border-yellow-200 rounded p-4">
                      <p className="text-sm text-yellow-800">
                        <strong>Note:</strong> These calculations provide estimates only. Individual factors like muscle mass, 
                        bone density, and overall health should be considered. Consult with a healthcare professional for 
                        personalized weight management advice.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column - Sidebar */}
            <div className="w-full lg:w-1/3">
              <div className="sticky top-24 space-y-6">
                {/* Related Calculators */}
                <div className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6">
                  <h3 className="text-lg font-semibold text-neutral-900 mb-4">Related Calculators</h3>
                  <div className="space-y-3">
                    <Link href="/calculator/bmi-calculator" className="block text-primary hover:text-primary-dark transition-colors">
                      BMI Calculator
                    </Link>
                    <Link href="/calculator/body-fat-percentage-calculator" className="block text-primary hover:text-primary-dark transition-colors">
                      Body Fat Percentage Calculator
                    </Link>
                    <Link href="/calculator/calorie-calculator" className="block text-primary hover:text-primary-dark transition-colors">
                      Calorie Calculator
                    </Link>
                    <Link href="/calculator/macro-calculator" className="block text-primary hover:text-primary-dark transition-colors">
                      Macro Calculator
                    </Link>
                  </div>
                </div>

                {/* Save Calculation */}
                <div className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6">
                  <h3 className="text-lg font-semibold text-neutral-900 mb-4">Save Calculation</h3>
                  <p className="text-sm text-neutral-600 mb-4">
                    Save your ideal weight calculation to track your progress over time.
                  </p>
                  <button
                    onClick={handleSave}
                    className="w-full bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary-dark transition-colors flex items-center justify-center"
                  >
                    <FiBookmark className="mr-2" />
                    Save Calculation
                  </button>
                </div>

                {/* Saved Calculations */}
                <SavedCalculations 
                  ref={savedCalculationsRef}
                  calculatorType="ideal-weight"
                  onLoad={handleLoadSavedCalculation}
                />

                {/* About Units */}
                <div className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6">
                  <h3 className="text-lg font-semibold text-neutral-900 mb-4">About Units</h3>
                  <div className="space-y-3 text-sm text-neutral-600">
                    <div>
                      <strong>US Units:</strong> Height in feet and inches, weight in pounds (lbs)
                    </div>
                    <div>
                      <strong>Metric Units:</strong> Height in centimeters (cm), weight in kilograms (kg)
                    </div>
                    <div>
                      <strong>Frame Size:</strong> Determined by wrist circumference relative to height
                    </div>
                  </div>
                </div>

                {/* Advertisement Placeholder */}
                <div className="bg-neutral-100 rounded-lg border border-neutral-200 p-6 text-center">
                  <div className="text-neutral-500 text-sm">Advertisement</div>
                  <div className="mt-2 h-32 bg-neutral-200 rounded flex items-center justify-center">
                    <span className="text-neutral-400 text-xs">Ad Space</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer 
        categories={categories} 
        popularCalculators={popularCalculators.map(calc => ({ title: calc.title, slug: calc.slug }))}
      />
    </div>
  );
};

export const getStaticProps: GetStaticProps = async () => {
  const calculator = calculatorsData.find(calc => calc.slug === 'ideal-weight-calculator');
  
  if (!calculator) {
    return {
      notFound: true,
    };
  }

  const relatedCalculators = calculatorsData
    .filter(calc => 
      calc.category === calculator.category && 
      calc.slug !== calculator.slug
    )
    .slice(0, 5);

  const popularCalculators = getPopularCalculators(calculatorsData as Calculator[], 5);
  const categories = getCategoriesWithCounts(calculatorsData as Calculator[]);

  return {
    props: {
      calculator,
      relatedCalculators,
      popularCalculators,
      categories,
    },
  };
};

export default IdealWeightCalculator;
