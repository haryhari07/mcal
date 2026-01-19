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
import { feetInchesToCm, cmToFeetInches, lbsToKg, kgToLbs } from '../../utils/unitConversions';
import { getCalculatorBreadcrumbs } from '../../utils/navigation';

interface TDEECalculatorProps {
  calculator: Calculator;
  relatedCalculators: Calculator[];
  popularCalculators: Calculator[];
}

// Activity level multipliers
const activityLevels = {
  sedentary: { multiplier: 1.2, label: 'Sedentary', description: 'Little or no exercise' },
  light: { multiplier: 1.375, label: 'Lightly Active', description: 'Light exercise/sports 1-3 days/week' },
  moderate: { multiplier: 1.55, label: 'Moderately Active', description: 'Moderate exercise/sports 3-5 days/week' },
  very: { multiplier: 1.725, label: 'Very Active', description: 'Hard exercise/sports 6-7 days a week' },
  extra: { multiplier: 1.9, label: 'Extra Active', description: 'Very hard exercise/sports & physical job' }
};

// BMR calculation functions
const calculateBMR = (weight: number, height: number, age: number, gender: 'male' | 'female', formula: string): number => {
  switch (formula) {
    case 'harris-benedict':
      if (gender === 'male') {
        return 88.362 + (13.397 * weight) + (4.799 * height) - (5.677 * age);
      } else {
        return 447.593 + (9.247 * weight) + (3.098 * height) - (4.330 * age);
      }
    case 'mifflin-st-jeor':
      if (gender === 'male') {
        return (10 * weight) + (6.25 * height) - (5 * age) + 5;
      } else {
        return (10 * weight) + (6.25 * height) - (5 * age) - 161;
      }
    case 'katch-mcardle':
      // Requires body fat percentage - using average estimates
      const avgBodyFat = gender === 'male' ? 15 : 25;
      const leanBodyMass = weight * (1 - avgBodyFat / 100);
      return 370 + (21.6 * leanBodyMass);
    default:
      return calculateBMR(weight, height, age, gender, 'mifflin-st-jeor');
  }
};

const TDEECalculator = ({ calculator, relatedCalculators, popularCalculators }: TDEECalculatorProps) => {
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
  const [weightLbs, setWeightLbs] = useState<number>(160);
  const [weightKg, setWeightKg] = useState<number>(72.5);
  const [activityLevel, setActivityLevel] = useState<string>('moderate');
  const [formula, setFormula] = useState<string>('mifflin-st-jeor');
  const [bmr, setBmr] = useState<number | null>(null);
  const [tdee, setTdee] = useState<number | null>(null);
  const [isCalculated, setIsCalculated] = useState<boolean>(false);

  // Handle unit change
  const handleUnitChange = (newUnit: 'us' | 'metric') => {
    if (newUnit === unit) return;
    
    if (newUnit === 'us' && unit === 'metric') {
      const { feet, inches } = cmToFeetInches(heightCm);
      setHeightFt(feet);
      setHeightIn(inches);
      setWeightLbs(kgToLbs(weightKg));
    } else if (newUnit === 'metric' && unit === 'us') {
      setHeightCm(feetInchesToCm(heightFt, heightIn));
      setWeightKg(lbsToKg(weightLbs));
    }
    
    setUnit(newUnit);
  };

  // Calculate TDEE
  const handleCalculateTDEE = () => {
    let weightInKg: number;
    let heightInCm: number;
    
    if (unit === 'us') {
      heightInCm = feetInchesToCm(heightFt, heightIn);
      weightInKg = lbsToKg(weightLbs);
    } else {
      heightInCm = heightCm;
      weightInKg = weightKg;
    }
    
    const calculatedBMR = calculateBMR(weightInKg, heightInCm, age, gender, formula);
    const calculatedTDEE = calculatedBMR * activityLevels[activityLevel as keyof typeof activityLevels].multiplier;
    
    setBmr(calculatedBMR);
    setTdee(calculatedTDEE);
    setIsCalculated(true);
  };

  // Refs for the result section and saved calculations
  const resultRef = useRef<HTMLDivElement>(null);
  const savedCalculationsRef = useRef<SavedCalculationsRef>(null);

  // Handle save action
  const handleSave = async () => {
    if (!isCalculated || !tdee || !bmr) {
      alert('Please calculate your TDEE first');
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
        bmr,
        tdee,
        activityLevel,
        formula,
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
          calculatorType: 'tdee',
          calculationData,
          title: `TDEE: ${tdee.toFixed(0)} calories/day`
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
      alert('Failed to save calculation. Please try again.');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleShare = () => {
    if (isCalculated && tdee) {
      const url = new URL(window.location.href);
      url.searchParams.set('tdee', tdee.toString());
      url.searchParams.set('bmr', bmr?.toString() || '');
      
      navigator.clipboard.writeText(url.toString())
        .then(() => alert('Link copied to clipboard!'))
        .catch(() => alert('Failed to copy link'));
    }
  };

  const handleLoadSavedCalculation = (calculation: any) => {
    setUnit(calculation.unit);
    
    if (calculation.unit === 'us') {
      setHeightFt(calculation.height.feet || 0);
      setHeightIn(calculation.height.inches || 0);
      setWeightLbs(calculation.weight.lbs || 0);
    } else {
      setHeightCm(calculation.height.cm || 0);
      setWeightKg(calculation.weight.kg || 0);
    }
    
    setAge(calculation.age || 0);
    setGender(calculation.gender || 'male');
    setActivityLevel(calculation.activityLevel || 'moderate');
    setFormula(calculation.formula || 'mifflin-st-jeor');
    setBmr(calculation.bmr);
    setTdee(calculation.tdee);
    setIsCalculated(true);
    
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>TDEE Calculator - Total Daily Energy Expenditure Calculator</title>
        <meta name="description" content="Calculate your Total Daily Energy Expenditure (TDEE) - total calories burned in a day based on activity level. Free online TDEE calculator." />
        <link rel="canonical" href="https://calculatorhub.com/calculator/tdee-calculator" />
      </Head>

      <Header calculators={calculatorsData as Calculator[]} />

      <main className="flex-grow pt-24 pb-16">
        <div className="container-custom">
          <Breadcrumb items={getCalculatorBreadcrumbs('tdee-calculator')} />

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Left Column - Calculator UI */}
            <div className="w-full lg:w-2/3">
              <h1 className="text-3xl md:text-4xl font-bold mb-6">TDEE Calculator</h1>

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
                        min="10"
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
                        <div className="flex gap-2">
                          <div className="flex-1">
                            <input
                              type="number"
                              value={heightFt}
                              onChange={(e) => setHeightFt(parseInt(e.target.value) || 0)}
                              min="3"
                              max="8"
                              className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                              placeholder="Feet"
                            />
                          </div>
                          <div className="flex-1">
                            <input
                              type="number"
                              value={heightIn}
                              onChange={(e) => setHeightIn(parseInt(e.target.value) || 0)}
                              min="0"
                              max="11"
                              className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                              placeholder="Inches"
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="md:col-span-2">
                        <label htmlFor="height-cm" className="block text-sm font-medium text-neutral-700 mb-1">
                          Height (cm)
                        </label>
                        <input
                          type="number"
                          id="height-cm"
                          value={heightCm}
                          onChange={(e) => setHeightCm(parseFloat(e.target.value) || 0)}
                          min="100"
                          max="250"
                          className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                        />
                      </div>
                    )}

                    {/* Weight Input */}
                    <div className="md:col-span-2">
                      <label htmlFor="weight" className="block text-sm font-medium text-neutral-700 mb-1">
                        Weight ({unit === 'us' ? 'lbs' : 'kg'})
                      </label>
                      <input
                        type="number"
                        id="weight"
                        value={unit === 'us' ? weightLbs : weightKg}
                        onChange={(e) => {
                          const value = parseFloat(e.target.value) || 0;
                          if (unit === 'us') {
                            setWeightLbs(value);
                          } else {
                            setWeightKg(value);
                          }
                        }}
                        min="30"
                        max="500"
                        step="0.1"
                        className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                      />
                    </div>

                    {/* Activity Level */}
                    <div className="md:col-span-2">
                      <label htmlFor="activity" className="block text-sm font-medium text-neutral-700 mb-1">
                        Activity Level
                      </label>
                      <select
                        id="activity"
                        value={activityLevel}
                        onChange={(e) => setActivityLevel(e.target.value)}
                        className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                      >
                        {Object.entries(activityLevels).map(([key, level]) => (
                          <option key={key} value={key}>
                            {level.label} - {level.description}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Formula Selection */}
                    <div className="md:col-span-2">
                      <label htmlFor="formula" className="block text-sm font-medium text-neutral-700 mb-1">
                        Formula
                      </label>
                      <select
                        id="formula"
                        value={formula}
                        onChange={(e) => setFormula(e.target.value)}
                        className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                      >
                        <option value="mifflin-st-jeor">Mifflin-St Jeor (Most Accurate)</option>
                        <option value="harris-benedict">Harris-Benedict (Revised)</option>
                        <option value="katch-mcardle">Katch-McArdle (Lean Body Mass)</option>
                      </select>
                    </div>
                  </div>

                  {/* Calculate Button */}
                  <button
                    onClick={handleCalculateTDEE}
                    className="w-full bg-primary text-white py-3 px-6 rounded-lg font-medium hover:bg-primary-dark transition-colors"
                  >
                    Calculate TDEE
                  </button>
                </div>
              </div>

              {/* Results */}
              {isCalculated && tdee && bmr && (
                <div ref={resultRef} className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8">
                  <div className="p-6">
                    <h2 className="text-2xl font-bold mb-4">Your TDEE Results</h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="bg-primary/10 rounded-lg p-4">
                        <h3 className="text-lg font-semibold mb-2">Total Daily Energy Expenditure</h3>
                        <p className="text-3xl font-bold text-primary">{tdee.toFixed(0)} calories/day</p>
                        <p className="text-sm text-neutral-600 mt-1">Total calories burned per day</p>
                      </div>

                      <div className="bg-neutral-50 rounded-lg p-4">
                        <h3 className="text-lg font-semibold mb-2">Basal Metabolic Rate</h3>
                        <p className="text-2xl font-bold text-neutral-700">{bmr.toFixed(0)} calories/day</p>
                        <p className="text-sm text-neutral-600 mt-1">Calories burned at rest</p>
                      </div>
                    </div>

                    <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="bg-green-50 rounded-lg p-4">
                        <h3 className="font-semibold text-green-900 mb-1">Weight Loss</h3>
                        <p className="text-lg font-bold text-green-700">{(tdee - 500).toFixed(0)} cal/day</p>
                        <p className="text-sm text-green-600">-1 lb per week</p>
                      </div>

                      <div className="bg-blue-50 rounded-lg p-4">
                        <h3 className="font-semibold text-blue-900 mb-1">Maintenance</h3>
                        <p className="text-lg font-bold text-blue-700">{tdee.toFixed(0)} cal/day</p>
                        <p className="text-sm text-blue-600">Maintain current weight</p>
                      </div>

                      <div className="bg-orange-50 rounded-lg p-4">
                        <h3 className="font-semibold text-orange-900 mb-1">Weight Gain</h3>
                        <p className="text-lg font-bold text-orange-700">{(tdee + 500).toFixed(0)} cal/day</p>
                        <p className="text-sm text-orange-600">+1 lb per week</p>
                      </div>
                    </div>

                    <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                      <h3 className="font-semibold text-blue-900 mb-2">Activity Level: {activityLevels[activityLevel as keyof typeof activityLevels].label}</h3>
                      <p className="text-blue-800 text-sm">
                        {activityLevels[activityLevel as keyof typeof activityLevels].description}
                      </p>
                      <p className="text-blue-800 text-sm mt-1">
                        Multiplier: {activityLevels[activityLevel as keyof typeof activityLevels].multiplier}x BMR
                      </p>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex space-x-4 mt-4">
                      <button
                        onClick={() => window.print()}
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
                </div>
              )}

              {/* Information Section */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8">
                <div className="p-6">
                  <h2 className="text-2xl font-bold mb-4">About TDEE Calculator</h2>
                  
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-lg font-semibold mb-2">What is TDEE?</h3>
                      <p className="text-neutral-700">
                        Total Daily Energy Expenditure (TDEE) is the total number of calories you burn in a day, including your Basal Metabolic Rate (BMR) plus calories burned through physical activity, exercise, and daily movements.
                      </p>
                    </div>

                    <div>
                      <h3 className="text-lg font-semibold mb-2">How TDEE is Calculated</h3>
                      <p className="text-neutral-700">
                        TDEE = BMR × Activity Factor. Your BMR is calculated using proven formulas, then multiplied by an activity factor based on your exercise and daily activity level.
                      </p>
                    </div>

                    <div>
                      <h3 className="text-lg font-semibold mb-2">Activity Level Guidelines</h3>
                      <ul className="list-disc list-inside text-neutral-700 space-y-1">
                        <li><strong>Sedentary:</strong> Desk job, little to no exercise</li>
                        <li><strong>Lightly Active:</strong> Light exercise 1-3 days per week</li>
                        <li><strong>Moderately Active:</strong> Moderate exercise 3-5 days per week</li>
                        <li><strong>Very Active:</strong> Hard exercise 6-7 days per week</li>
                        <li><strong>Extra Active:</strong> Very hard exercise + physical job</li>
                      </ul>
                    </div>

                    <div>
                      <h3 className="text-lg font-semibold mb-2">Using Your TDEE</h3>
                      <p className="text-neutral-700">
                        Your TDEE represents your maintenance calories. To lose weight, eat below this number. To gain weight, eat above it. A deficit or surplus of 500 calories per day typically results in 1 pound of weight change per week.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Sidebar */}
            <div className="w-full lg:w-1/3">
              <div className="sticky top-24">
                {/* Related Calculators */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                  <RelatedCalculators 
                    calculators={relatedCalculators} 
                    currentCalculatorId="tdee-calculator" 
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
        popularCalculators={popularCalculators.map(calc => ({ title: calc.title, slug: calc.slug }))}
      />
    </div>
  );
};

export const getStaticProps: GetStaticProps = async () => {
  const calculator = calculatorsData.find(calc => calc.slug === 'tdee-calculator');
  
  if (!calculator) {
    return {
      notFound: true,
    };
  }

  const relatedCalculators = calculatorsData
    .filter(calc => calc.category === 'fitness' && calc.slug !== 'tdee-calculator')
    .slice(0, 6);

  const popularCalculators = getPopularCalculators(calculatorsData as Calculator[]);

  return {
    props: {
      calculator,
      relatedCalculators,
      popularCalculators,
    },
  };
};

export default TDEECalculator;
