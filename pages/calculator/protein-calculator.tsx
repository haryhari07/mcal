import { useState, useEffect, useRef, useCallback } from 'react';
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
import { lbsToKg, kgToLbs } from '../../utils/unitConversions';
import { getCalculatorBreadcrumbs } from '../../utils/navigation';

interface ProteinCalculatorProps {
  calculator: Calculator;
  relatedCalculators: Calculator[];
  popularCalculators: Calculator[];
}

// Protein requirements based on goals and activity
const proteinRequirements = {
  sedentary: { min: 0.8, max: 1.0, label: 'Sedentary Adult' },
  active: { min: 1.2, max: 1.4, label: 'Active Adult' },
  endurance: { min: 1.2, max: 1.6, label: 'Endurance Athlete' },
  strength: { min: 1.6, max: 2.2, label: 'Strength Training' },
  muscle_gain: { min: 1.8, max: 2.5, label: 'Muscle Gain' },
  fat_loss: { min: 2.0, max: 2.8, label: 'Fat Loss' },
  elderly: { min: 1.2, max: 1.6, label: 'Elderly (65+)' }
};

const ProteinCalculator = ({ calculator, relatedCalculators, popularCalculators }: ProteinCalculatorProps) => {
  // Auth and router hooks
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();
  
  // State for calculator inputs
  const [unit, setUnit] = useState<'us' | 'metric'>('us');
  const [weightLbs, setWeightLbs] = useState<number>(160);
  const [weightKg, setWeightKg] = useState<number>(72.5);
  const [goal, setGoal] = useState<string>('active');
  const [age, setAge] = useState<number>(30);
  const [activityLevel, setActivityLevel] = useState<string>('moderate');
  const [proteinResults, setProteinResults] = useState<any>(null);
  const [isCalculated, setIsCalculated] = useState<boolean>(false);

  // Handle unit change
  const handleUnitChange = (newUnit: 'us' | 'metric') => {
    if (newUnit === unit) return;
    
    if (newUnit === 'us' && unit === 'metric') {
      setWeightLbs(kgToLbs(weightKg));
    } else if (newUnit === 'metric' && unit === 'us') {
      setWeightKg(lbsToKg(weightLbs));
    }
    
    setUnit(newUnit);
  };

  // Calculate protein requirements
  const calculateProtein = useCallback(() => {
    let weightInKg: number;
    
    if (unit === 'us') {
      weightInKg = lbsToKg(weightLbs);
    } else {
      weightInKg = weightKg;
    }

    const requirement = proteinRequirements[goal as keyof typeof proteinRequirements];
    
    // Adjust for age (elderly need more protein)
    let ageMultiplier = 1;
    if (age >= 65) {
      ageMultiplier = 1.2;
    }

    const minProtein = requirement.min * weightInKg * ageMultiplier;
    const maxProtein = requirement.max * weightInKg * ageMultiplier;
    const recommendedProtein = (minProtein + maxProtein) / 2;

    // Calculate protein per meal (assuming 3-4 meals)
    const proteinPerMeal3 = recommendedProtein / 3;
    const proteinPerMeal4 = recommendedProtein / 4;

    // Calculate calories from protein (4 calories per gram)
    const proteinCalories = recommendedProtein * 4;

    const results = {
      weightKg: weightInKg,
      weightLbs: unit === 'us' ? weightLbs : kgToLbs(weightKg),
      goal: requirement.label,
      minProtein,
      maxProtein,
      recommendedProtein,
      proteinPerMeal3,
      proteinPerMeal4,
      proteinCalories,
      requirement: requirement.min + '-' + requirement.max + ' g/kg'
    };

    setProteinResults(results);
    setIsCalculated(true);
  }, [weightLbs, weightKg, goal, age, unit]);

  // Auto-calculate on input change
  useEffect(() => {
    if ((unit === 'us' && weightLbs > 0) || (unit === 'metric' && weightKg > 0)) {
      calculateProtein();
    }
  }, [calculateProtein, unit, weightLbs, weightKg]);

  // Refs for the result section and saved calculations
  const resultRef = useRef<HTMLDivElement>(null);
  const savedCalculationsRef = useRef<SavedCalculationsRef>(null);

  // Handle save action
  const handleSave = async () => {
    if (!isCalculated || !proteinResults) {
      alert('Please calculate your protein needs first');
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
        proteinResults,
        goal,
        age,
        unit,
        weight: unit === 'us' ? { lbs: weightLbs } : { kg: weightKg }
      };

      const response = await fetch('/api/calculations/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          calculatorType: 'protein',
          calculationData,
          title: `Protein: ${proteinResults.recommendedProtein.toFixed(0)}g/day (${proteinResults.goal})`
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
    if (isCalculated && proteinResults) {
      const url = new URL(window.location.href);
      url.searchParams.set('weight', unit === 'us' ? weightLbs.toString() : weightKg.toString());
      url.searchParams.set('unit', unit);
      url.searchParams.set('goal', goal);
      
      navigator.clipboard.writeText(url.toString())
        .then(() => alert('Link copied to clipboard!'))
        .catch(() => alert('Failed to copy link'));
    }
  };

  const handleLoadSavedCalculation = (calculation: any) => {
    setUnit(calculation.unit);
    
    if (calculation.unit === 'us') {
      setWeightLbs(calculation.weight.lbs || 0);
    } else {
      setWeightKg(calculation.weight.kg || 0);
    }
    
    setAge(calculation.age || 30);
    setGoal(calculation.goal || 'active');
    setProteinResults(calculation.proteinResults);
    setIsCalculated(true);
    
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>Protein Calculator - Daily Protein Intake Calculator</title>
        <meta name="description" content="Calculate your daily protein requirements based on your goals, weight, and activity level. Free protein intake calculator for muscle gain, fat loss, and maintenance." />
        <link rel="canonical" href="https://calculatorhub.com/calculator/protein-calculator" />
      </Head>

      <Header calculators={calculatorsData as Calculator[]} />

      <main className="flex-grow pt-24 pb-16">
        <div className="container-custom">
          <Breadcrumb items={getCalculatorBreadcrumbs('protein-calculator')} />

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Left Column - Calculator UI */}
            <div className="w-full lg:w-2/3">
              <h1 className="text-3xl md:text-4xl font-bold mb-6">Protein Calculator</h1>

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
                    {/* Weight Input */}
                    <div>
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

                    {/* Goal Selection */}
                    <div className="md:col-span-2">
                      <label htmlFor="goal" className="block text-sm font-medium text-neutral-700 mb-1">
                        Goal / Activity Level
                      </label>
                      <select
                        id="goal"
                        value={goal}
                        onChange={(e) => setGoal(e.target.value)}
                        className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                      >
                        {Object.entries(proteinRequirements).map(([key, req]) => (
                          <option key={key} value={key}>
                            {req.label} ({req.min}-{req.max} g/kg)
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Results */}
              {isCalculated && proteinResults && (
                <div ref={resultRef} className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8">
                  <div className="p-6">
                    <h2 className="text-2xl font-bold mb-4">Your Protein Requirements</h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                      <div className="bg-primary/10 rounded-lg p-4">
                        <h3 className="text-lg font-semibold mb-2">Recommended Daily Protein</h3>
                        <p className="text-3xl font-bold text-primary">{proteinResults.recommendedProtein.toFixed(0)}g</p>
                        <p className="text-sm text-neutral-600 mt-1">Per day</p>
                      </div>

                      <div className="bg-neutral-50 rounded-lg p-4">
                        <h3 className="text-lg font-semibold mb-2">Protein Range</h3>
                        <p className="text-xl font-bold text-neutral-700">
                          {proteinResults.minProtein.toFixed(0)} - {proteinResults.maxProtein.toFixed(0)}g
                        </p>
                        <p className="text-sm text-neutral-600 mt-1">Min - Max daily</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                      <div className="bg-blue-50 rounded-lg p-4">
                        <h3 className="text-lg font-semibold mb-2 text-blue-900">Per Meal (3 meals)</h3>
                        <p className="text-2xl font-bold text-blue-700">{proteinResults.proteinPerMeal3.toFixed(0)}g</p>
                        <p className="text-sm text-blue-600">Protein per meal</p>
                      </div>

                      <div className="bg-green-50 rounded-lg p-4">
                        <h3 className="text-lg font-semibold mb-2 text-green-900">Per Meal (4 meals)</h3>
                        <p className="text-2xl font-bold text-green-700">{proteinResults.proteinPerMeal4.toFixed(0)}g</p>
                        <p className="text-sm text-green-600">Protein per meal</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                      <div className="bg-orange-50 rounded-lg p-4">
                        <h3 className="text-lg font-semibold mb-2 text-orange-900">Protein Calories</h3>
                        <p className="text-xl font-bold text-orange-700">{proteinResults.proteinCalories.toFixed(0)} cal</p>
                        <p className="text-sm text-orange-600">From protein daily</p>
                      </div>

                      <div className="bg-purple-50 rounded-lg p-4">
                        <h3 className="text-lg font-semibold mb-2 text-purple-900">Requirement</h3>
                        <p className="text-xl font-bold text-purple-700">{proteinResults.requirement}</p>
                        <p className="text-sm text-purple-600">Per kg body weight</p>
                      </div>
                    </div>

                    <div className="p-4 bg-blue-50 rounded-lg mb-4">
                      <h3 className="font-semibold text-blue-900 mb-2">Goal: {proteinResults.goal}</h3>
                      <p className="text-blue-800 text-sm">
                        Based on your weight of {proteinResults.weightKg.toFixed(1)}kg ({proteinResults.weightLbs.toFixed(1)}lbs) 
                        and your goal of {proteinResults.goal.toLowerCase()}, you should consume {proteinResults.recommendedProtein.toFixed(0)}g of protein daily.
                      </p>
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
                </div>
              )}

              {/* Information Section */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8">
                <div className="p-6">
                  <h2 className="text-2xl font-bold mb-4">About Protein Requirements</h2>
                  
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-lg font-semibold mb-2">Why Protein Matters</h3>
                      <p className="text-neutral-700">
                        Protein is essential for building and repairing tissues, making enzymes and hormones, and supporting immune function. Your protein needs vary based on your activity level, goals, and life stage.
                      </p>
                    </div>

                    <div>
                      <h3 className="text-lg font-semibold mb-2">Protein Requirements by Goal</h3>
                      <ul className="list-disc list-inside text-neutral-700 space-y-1">
                        <li><strong>Sedentary Adults:</strong> 0.8-1.0 g/kg - Minimum for basic health</li>
                        <li><strong>Active Adults:</strong> 1.2-1.4 g/kg - Regular exercise and activity</li>
                        <li><strong>Strength Training:</strong> 1.6-2.2 g/kg - Building and maintaining muscle</li>
                        <li><strong>Muscle Gain:</strong> 1.8-2.5 g/kg - Maximizing muscle protein synthesis</li>
                        <li><strong>Fat Loss:</strong> 2.0-2.8 g/kg - Preserving muscle during calorie deficit</li>
                        <li><strong>Elderly (65+):</strong> 1.2-1.6 g/kg - Preventing age-related muscle loss</li>
                      </ul>
                    </div>

                    <div>
                      <h3 className="text-lg font-semibold mb-2">High-Quality Protein Sources</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <h4 className="font-semibold mb-1">Animal Sources</h4>
                          <ul className="text-sm text-neutral-700 space-y-1">
                            <li>• Chicken breast (31g per 100g)</li>
                            <li>• Lean beef (26g per 100g)</li>
                            <li>• Fish (20-25g per 100g)</li>
                            <li>• Eggs (13g per 100g)</li>
                            <li>• Greek yogurt (10g per 100g)</li>
                          </ul>
                        </div>
                        <div>
                          <h4 className="font-semibold mb-1">Plant Sources</h4>
                          <ul className="text-sm text-neutral-700 space-y-1">
                            <li>• Lentils (9g per 100g cooked)</li>
                            <li>• Quinoa (4.4g per 100g cooked)</li>
                            <li>• Tofu (8g per 100g)</li>
                            <li>• Almonds (21g per 100g)</li>
                            <li>• Protein powder (20-30g per scoop)</li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-lg font-semibold mb-2">Timing and Distribution</h3>
                      <p className="text-neutral-700">
                        For optimal muscle protein synthesis, aim to distribute your protein intake evenly throughout the day. 
                        Consuming 20-40g of protein per meal can maximize the muscle-building response.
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
                    currentCalculatorId="protein-calculator" 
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
                  calculatorType="protein"
                  onLoad={handleLoadSavedCalculation}
                />

                {/* Units Note */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                  <h3 className="text-lg font-semibold mb-2">Units Note</h3>
                  <p className="text-sm text-neutral-600">
                    This calculator supports both US (pounds) and metric (kilograms) units. 
                    Protein requirements are calculated based on scientific recommendations for different goals and activity levels.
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
  const calculator = calculatorsData.find(calc => calc.slug === 'protein-calculator');
  
  if (!calculator) {
    return {
      notFound: true,
    };
  }

  const relatedCalculators = calculatorsData
    .filter(calc => calc.category === 'fitness' && calc.slug !== 'protein-calculator')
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

export default ProteinCalculator;