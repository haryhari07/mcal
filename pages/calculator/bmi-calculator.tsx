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
import BMIChart from '../../components/BMIChart';
import BMIFormula from '../../components/BMIFormula';
import BMITable from '../../components/BMITable';
import BMIFAQ from '../../components/BMIFAQ';
import RelatedCalculators from '../../components/RelatedCalculators';
import SavedCalculations, { SavedCalculationsRef } from '../../components/SavedCalculations';
import { Calculator } from '../../types';
import calculatorsData from '../../data/calculators.json';
import { getCategoriesWithCounts } from '../../utils/categories';
import { getPopularCalculators } from '../../utils/search';
import { calculateBMI, getBMICategory, feetInchesToCm, cmToFeetInches, lbsToKg, kgToLbs } from '../../utils/unitConversions';
import { getCalculatorBreadcrumbs } from '../../utils/navigation';

interface BMICalculatorProps {
  calculator: Calculator;
  relatedCalculators: Calculator[];
  popularCalculators: Calculator[];
}

const BMICalculator = ({ calculator, relatedCalculators, popularCalculators }: BMICalculatorProps) => {
  // Auth and router hooks
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();
  
  // State for calculator inputs
  const [unit, setUnit] = useState<'us' | 'metric' | 'other'>('us');
  const [age, setAge] = useState<number>(30);
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [heightFt, setHeightFt] = useState<number>(5);
  const [heightIn, setHeightIn] = useState<number>(10);
  const [heightCm, setHeightCm] = useState<number>(178);
  const [weightLbs, setWeightLbs] = useState<number>(160);
  const [weightKg, setWeightKg] = useState<number>(72.5);
  const [bmi, setBmi] = useState<number | null>(null);
  const [bmiCategory, setBmiCategory] = useState<string>('');
  const [isCalculated, setIsCalculated] = useState<boolean>(false);

  // Handle unit change
  const handleUnitChange = (newUnit: 'us' | 'metric' | 'other') => {
    if (newUnit === unit) return;
    
    // Convert values when switching units
    if (newUnit === 'us' && unit === 'metric') {
      // Convert from metric to US
      const { feet, inches } = cmToFeetInches(heightCm);
      setHeightFt(feet);
      setHeightIn(inches);
      setWeightLbs(kgToLbs(weightKg));
    } else if (newUnit === 'metric' && unit === 'us') {
      // Convert from US to metric
      setHeightCm(feetInchesToCm(heightFt, heightIn));
      setWeightKg(lbsToKg(weightLbs));
    }
    
    setUnit(newUnit);
  };

  // Calculate BMI
  const handleCalculateBMI = () => {
    let calculatedBMI: number;
    
    if (unit === 'us') {
      // Convert to metric and calculate
      const heightInCm = feetInchesToCm(heightFt, heightIn);
      const weightInKg = lbsToKg(weightLbs);
      calculatedBMI = calculateBMI(weightInKg, heightInCm);
    } else {
      // Already in metric
      calculatedBMI = calculateBMI(weightKg, heightCm);
    }
    
    setBmi(calculatedBMI);
    setBmiCategory(getBMICategory(calculatedBMI));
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
    if (!isCalculated || !bmi) {
      alert('Please calculate your BMI first');
      return;
    }

    // Get token from localStorage first
    const token = localStorage.getItem('authToken');
    
    // Check if user is authenticated - check both context and token
    if (!isAuthenticated || !user || !token) {
      // Redirect to login page
      router.push('/signin?redirect=' + encodeURIComponent(router.asPath));
      return;
    }

    try {
      const calculationData = {
        date: new Date().toISOString(),
        bmi,
        category: bmiCategory,
        unit,
        height: unit === 'us' ? { feet: heightFt, inches: heightIn } : { cm: heightCm },
        weight: unit === 'us' ? { lbs: weightLbs } : { kg: weightKg },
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
          calculatorType: 'bmi',
          calculationData,
          title: `BMI: ${bmi.toFixed(1)} (${bmiCategory})`
        })
      });

      const result = await response.json();

      if (response.ok) {
        alert('Calculation saved successfully!');
        // Refresh the saved calculations list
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
      alert('Failed to save calculation. Please try again.');
    }
  };

  const handleShare = () => {
    // Create shareable URL with query parameters
    if (isCalculated && bmi) {
      const url = new URL(window.location.href);
      url.searchParams.set('bmi', bmi.toString());
      url.searchParams.set('category', bmiCategory);
      
      // Copy to clipboard
      navigator.clipboard.writeText(url.toString())
        .then(() => alert('Link copied to clipboard!'))
        .catch(() => alert('Failed to copy link'));
    }
  };
  
  // Handle loading a saved calculation
  const handleLoadSavedCalculation = (calculation: any) => {
    // Set the unit first
    setUnit(calculation.unit);
    
    // Set height and weight based on unit
    if (calculation.unit === 'us') {
      setHeightFt(calculation.height.feet || 0);
      setHeightIn(calculation.height.inches || 0);
      setWeightLbs(calculation.weight.lbs || 0);
    } else {
      setHeightCm(calculation.height.cm || 0);
      setWeightKg(calculation.weight.kg || 0);
    }
    
    // Set other values
    setAge(calculation.age || 0);
    setGender(calculation.gender || 'male');
    
    // Calculate BMI
    setBmi(calculation.bmi);
    setBmiCategory(calculation.category);
    setIsCalculated(true);
    
    // Scroll to calculator
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>BMI Calculator - Modern Calculator</title>
        <meta name="description" content="Calculate your Body Mass Index (BMI) using our free online calculator. Learn what BMI means for your health." />
        <link rel="canonical" href="https://calculatorhub.com/calculator/bmi-calculator" />
      </Head>

      <Header calculators={calculatorsData as Calculator[]} />

      <main className="flex-grow pt-24 pb-16">
        <div className="container-custom">
          {/* Breadcrumb Navigation */}
          <Breadcrumb items={getCalculatorBreadcrumbs('bmi-calculator')} />

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Left Column - Calculator UI */}
            <div className="w-full lg:w-2/3">
              <h1 className="text-3xl md:text-4xl font-bold mb-6">BMI Calculator</h1>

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
                    <button
                      className={`px-4 py-3 text-sm font-medium ${unit === 'other' ? 'text-primary border-b-2 border-primary' : 'text-neutral-600 hover:text-primary'}`}
                      onClick={() => handleUnitChange('other')}
                    >
                      Other Units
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

                    {/* Weight Input */}
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-neutral-700 mb-1">
                        Weight
                      </label>
                      {unit === 'us' ? (
                        <div className="flex items-center">
                          <input
                            type="number"
                            value={weightLbs}
                            onChange={(e) => setWeightLbs(parseInt(e.target.value) || 0)}
                            min="50"
                            max="500"
                            className="w-full p-2 border border-neutral-300 rounded-l focus:ring-2 focus:ring-primary focus:border-primary"
                          />
                          <span className="bg-neutral-100 px-3 py-2 border border-l-0 border-neutral-300 rounded-r">
                            lbs
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-center">
                          <input
                            type="number"
                            value={weightKg}
                            onChange={(e) => setWeightKg(parseFloat(e.target.value) || 0)}
                            min="20"
                            max="250"
                            step="0.1"
                            className="w-full p-2 border border-neutral-300 rounded-l focus:ring-2 focus:ring-primary focus:border-primary"
                          />
                          <span className="bg-neutral-100 px-3 py-2 border border-l-0 border-neutral-300 rounded-r">
                            kg
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Calculate Button */}
                  <div className="mt-6 sticky bottom-0 bg-white py-4">
                    <button
                      onClick={handleCalculateBMI}
                      className="w-full btn-primary py-3"
                    >
                      Calculate BMI
                    </button>
                  </div>

                  {/* Results Panel */}
                  {isCalculated && bmi !== null && (
                    <div ref={resultRef} className="mt-8 p-6 bg-primary-light rounded-lg">
                      <h3 className="text-xl font-semibold mb-2">Your Result</h3>
                      <div className="text-3xl font-bold text-primary mb-2">
                        BMI = {bmi} kg/m² <span className="text-xl">({bmiCategory})</span>
                      </div>

                      {/* BMI Chart */}
                      <div className="mt-4">
                        <BMIChart bmi={bmi} className="w-full" />
                      </div>

                      <div className="flex flex-wrap text-xs text-neutral-600 justify-between mb-4">
                        <span>Underweight</span>
                        <span>Normal</span>
                        <span>Overweight</span>
                        <span>Obese</span>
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
                <h2>What is BMI?</h2>
                <p>
                  Body Mass Index (BMI) is a numerical value of your weight in relation to your height. 
                  It is a widely used method to gauge whether a person has a healthy body weight for their height. 
                  The formula for BMI was developed by Belgian mathematician Adolphe Quetelet in the 1830s.
                </p>

                <h2>BMI Calculation Formula</h2>
                <BMIFormula unit={unit} className="my-4" />
                <p>For those using imperial units (pounds and inches):</p>
                <div className="bg-neutral-100 p-4 rounded-lg text-center my-4">
                  <p className="font-medium">BMI = 703 × weight(lb) / height(in)²</p>
                </div>

                <h2>BMI Categories</h2>
                <BMITable className="my-4" />
                <p>According to the World Health Organization (WHO), BMI values are classified into different categories that indicate potential health risks.</p>

                <h2>BMI Chart</h2>
                <div className="bg-white p-4 border border-neutral-200 rounded-lg my-4">
                  <BMIChart bmi={isCalculated ? bmi : null} className="max-w-xl" />
                  <p className="text-gray-600 mt-4">
                    The BMI chart above shows the different weight categories based on BMI values. The marker shows your current BMI if you&apos;ve calculated it.
                  </p>
                </div>

                <h2>Limitations of BMI</h2>
                <p>
                  While BMI is a useful tool for assessing weight status in large populations, it has several limitations:
                </p>
                <ul>
                  <li>It doesn&apos;t distinguish between muscle and fat mass</li>
                  <li>It doesn&apos;t account for body fat distribution</li>
                  <li>It may not be accurate for athletes, elderly people, or pregnant women</li>
                  <li>It doesn&apos;t consider ethnic and racial differences in body composition</li>
                </ul>

                <h2>Frequently Asked Questions</h2>
                <BMIFAQ className="my-4" />

                <h2>References</h2>
                <ol>
                  <li>World Health Organization. (2000). Obesity: preventing and managing the global epidemic.</li>
                  <li>Centers for Disease Control and Prevention. About Adult BMI.</li>
                  <li>National Institute of Health. Clinical Guidelines on the Identification, Evaluation, and Treatment of Overweight and Obesity in Adults.</li>
                </ol>
              </div>
            </div>

            {/* Right Sidebar */}
            <div className="w-full lg:w-1/3">
              <div className="sticky top-24">
                {/* Related Calculators */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                  <RelatedCalculators 
                    calculators={relatedCalculators} 
                    currentCalculatorId="bmi-calculator" 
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

                {/* Units Note */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                  <h3 className="text-lg font-semibold mb-2">About Units</h3>
                  <p className="text-sm text-neutral-600">
                    This calculator supports both US units (feet, inches, pounds) and metric units (centimeters, kilograms). 
                    Select your preferred unit system using the tabs above the calculator.
                  </p>
                </div>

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
  // Type assertion to ensure calculatorsData is treated as Calculator[]
  const calculators = calculatorsData as Calculator[];
  
  // Get the BMI calculator data
  const calculator = calculators.find(calc => calc.slug === 'bmi-calculator');
  
  // Get related calculators (other fitness calculators)
  const relatedCalculators = calculators
    .filter(calc => calc.category === 'fitness' && calc.slug !== 'bmi-calculator')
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

export default BMICalculator;
