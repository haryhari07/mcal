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
import { getCalculatorBreadcrumbs } from '../../utils/navigation';

interface FiberCarbCalculatorProps {
  calculator: Calculator;
  relatedCalculators: Calculator[];
  popularCalculators: Calculator[];
}

// Fiber recommendations by age and gender (grams per day)
const fiberRecommendations = {
  male: {
    '19-30': 38,
    '31-50': 38,
    '51+': 30
  },
  female: {
    '19-30': 25,
    '31-50': 25,
    '51+': 21
  }
};

// Carb recommendations based on activity level (g/kg body weight)
const carbRecommendations = {
  sedentary: { min: 3, max: 5, label: 'Sedentary (Light Activity)' },
  moderate: { min: 5, max: 7, label: 'Moderate Activity (1 hour/day)' },
  active: { min: 6, max: 10, label: 'Active (1-3 hours/day)' },
  very_active: { min: 8, max: 12, label: 'Very Active (4+ hours/day)' },
  endurance: { min: 10, max: 12, label: 'Endurance Training' }
};

const FiberCarbCalculator = ({ calculator, relatedCalculators, popularCalculators }: FiberCarbCalculatorProps) => {
  // Auth and router hooks
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();
  
  // State for calculator inputs
  const [age, setAge] = useState<number>(30);
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [weight, setWeight] = useState<number>(70);
  const [unit, setUnit] = useState<'kg' | 'lbs'>('kg');
  const [activityLevel, setActivityLevel] = useState<string>('moderate');
  const [dietGoal, setDietGoal] = useState<string>('maintenance');
  const [results, setResults] = useState<any>(null);
  const [isCalculated, setIsCalculated] = useState<boolean>(false);

  // Calculate fiber and carb requirements
  const calculateRequirements = useCallback(() => {
    // Convert weight to kg if needed
    const getWeightInKg = () => {
      return unit === 'lbs' ? weight * 0.453592 : weight;
    };

    // Get age group for fiber recommendations
    const getAgeGroup = (age: number): string => {
      if (age >= 19 && age <= 30) return '19-30';
      if (age >= 31 && age <= 50) return '31-50';
      return '51+';
    };

    const weightKg = getWeightInKg();
    const ageGroup = getAgeGroup(age);
    
    // Fiber recommendation
    const fiberRecommendation = fiberRecommendations[gender][ageGroup as keyof typeof fiberRecommendations.male];
    
    // Carb recommendation based on activity
    const carbRec = carbRecommendations[activityLevel as keyof typeof carbRecommendations];
    const minCarbs = carbRec.min * weightKg;
    const maxCarbs = carbRec.max * weightKg;
    const recommendedCarbs = (minCarbs + maxCarbs) / 2;
    
    // Adjust carbs based on diet goal
    let adjustedCarbs = recommendedCarbs;
    let carbAdjustment = '';
    
    switch (dietGoal) {
      case 'weight_loss':
        adjustedCarbs = recommendedCarbs * 0.7; // Reduce by 30%
        carbAdjustment = 'Reduced for weight loss';
        break;
      case 'muscle_gain':
        adjustedCarbs = recommendedCarbs * 1.2; // Increase by 20%
        carbAdjustment = 'Increased for muscle gain';
        break;
      case 'keto':
        adjustedCarbs = Math.min(50, recommendedCarbs * 0.1); // Very low carb
        carbAdjustment = 'Ketogenic diet level';
        break;
      case 'low_carb':
        adjustedCarbs = Math.min(150, recommendedCarbs * 0.4); // Low carb
        carbAdjustment = 'Low-carb diet level';
        break;
      default:
        carbAdjustment = 'Maintenance level';
    }

    // Calculate calories from carbs (4 calories per gram)
    const carbCalories = adjustedCarbs * 4;
    
    // Calculate fiber per meal (assuming 3 meals)
    const fiberPerMeal = fiberRecommendation / 3;
    
    // Calculate net carbs (total carbs - fiber)
    const netCarbs = Math.max(0, adjustedCarbs - fiberRecommendation);

    const calculationResults = {
      weightKg,
      weightLbs: unit === 'lbs' ? weight : weightKg * 2.20462,
      ageGroup,
      activityLevel: carbRec.label,
      dietGoal,
      fiberRecommendation,
      fiberPerMeal,
      minCarbs,
      maxCarbs,
      recommendedCarbs,
      adjustedCarbs,
      carbAdjustment,
      carbCalories,
      netCarbs,
      carbRange: `${carbRec.min}-${carbRec.max} g/kg`
    };

    setResults(calculationResults);
    setIsCalculated(true);
  }, [weight, age, gender, unit, activityLevel, dietGoal]);

  // Auto-calculate on input change
  useEffect(() => {
    if (weight > 0 && age > 0) {
      calculateRequirements();
    }
  }, [calculateRequirements, weight, age]);

  // Refs for the result section and saved calculations
  const resultRef = useRef<HTMLDivElement>(null);
  const savedCalculationsRef = useRef<SavedCalculationsRef>(null);

  // Handle save action
  const handleSave = async () => {
    if (!isCalculated || !results) {
      alert('Please calculate your fiber and carb needs first');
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
        results,
        age,
        gender,
        weight,
        unit,
        activityLevel,
        dietGoal
      };

      const response = await fetch('/api/calculations/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          calculatorType: 'fiber-carb',
          calculationData,
          title: `Fiber: ${results.fiberRecommendation}g, Carbs: ${results.adjustedCarbs.toFixed(0)}g`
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

  const handleShare = () => {
    if (isCalculated && results) {
      const url = new URL(window.location.href);
      url.searchParams.set('weight', weight.toString());
      url.searchParams.set('unit', unit);
      url.searchParams.set('age', age.toString());
      url.searchParams.set('gender', gender);
      url.searchParams.set('activity', activityLevel);
      url.searchParams.set('goal', dietGoal);
      
      navigator.clipboard.writeText(url.toString())
        .then(() => alert('Link copied to clipboard!'))
        .catch(() => alert('Failed to copy link'));
    }
  };

  const handlePrint = () => {
    if (resultRef.current) {
      const printContent = resultRef.current.innerHTML;
      const originalContent = document.body.innerHTML;
      
      document.body.innerHTML = `
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <h1 style="text-align: center; margin-bottom: 30px;">Fiber & Carb Calculator Results</h1>
          ${printContent}
        </div>
      `;
      
      window.print();
      document.body.innerHTML = originalContent;
      window.location.reload();
    }
  };

  const handleLoadSavedCalculation = (calculation: any) => {
    setAge(calculation.age || 30);
    setGender(calculation.gender || 'male');
    setWeight(calculation.weight || 70);
    setUnit(calculation.unit || 'kg');
    setActivityLevel(calculation.activityLevel || 'moderate');
    setDietGoal(calculation.dietGoal || 'maintenance');
    setResults(calculation.results);
    setIsCalculated(true);
    
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>Fiber & Carb Calculator - Daily Fiber and Carbohydrate Intake Calculator</title>
        <meta name="description" content="Calculate your daily fiber and carbohydrate requirements based on your age, weight, activity level, and diet goals. Free nutrition calculator." />
        <link rel="canonical" href="https://calculatorhub.com/calculator/fiber-carb-calculator" />
      </Head>

      <Header calculators={calculatorsData as Calculator[]} />

      <main className="flex-grow pt-24 pb-16">
        <div className="container-custom">
          <Breadcrumb items={getCalculatorBreadcrumbs('fiber-carb-calculator')} />

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Left Column - Calculator UI */}
            <div className="w-full lg:w-2/3">
              <h1 className="text-3xl md:text-4xl font-bold mb-6">Fiber & Carb Calculator</h1>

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
                        min="18"
                        max="120"
                        className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                      />
                    </div>

                    {/* Gender Selection */}
                    <div>
                      <label htmlFor="gender" className="block text-sm font-medium text-neutral-700 mb-1">
                        Gender
                      </label>
                      <select
                        id="gender"
                        value={gender}
                        onChange={(e) => setGender(e.target.value as 'male' | 'female')}
                        className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                      >
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                      </select>
                    </div>

                    {/* Weight Input */}
                    <div>
                      <label htmlFor="weight" className="block text-sm font-medium text-neutral-700 mb-1">
                        Weight
                      </label>
                      <div className="flex">
                        <input
                          type="number"
                          id="weight"
                          value={weight}
                          onChange={(e) => setWeight(parseFloat(e.target.value) || 0)}
                          min="30"
                          max="500"
                          step="0.1"
                          className="flex-1 p-2 border border-neutral-300 rounded-l focus:ring-2 focus:ring-primary focus:border-primary"
                        />
                        <select
                          value={unit}
                          onChange={(e) => setUnit(e.target.value as 'kg' | 'lbs')}
                          className="p-2 border border-l-0 border-neutral-300 rounded-r focus:ring-2 focus:ring-primary focus:border-primary bg-white"
                        >
                          <option value="kg">kg</option>
                          <option value="lbs">lbs</option>
                        </select>
                      </div>
                    </div>

                    {/* Activity Level */}
                    <div>
                      <label htmlFor="activity" className="block text-sm font-medium text-neutral-700 mb-1">
                        Activity Level
                      </label>
                      <select
                        id="activity"
                        value={activityLevel}
                        onChange={(e) => setActivityLevel(e.target.value)}
                        className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                      >
                        {Object.entries(carbRecommendations).map(([key, rec]) => (
                          <option key={key} value={key}>
                            {rec.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Diet Goal */}
                    <div className="md:col-span-2">
                      <label htmlFor="goal" className="block text-sm font-medium text-neutral-700 mb-1">
                        Diet Goal
                      </label>
                      <select
                        id="goal"
                        value={dietGoal}
                        onChange={(e) => setDietGoal(e.target.value)}
                        className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                      >
                        <option value="maintenance">Maintenance</option>
                        <option value="weight_loss">Weight Loss</option>
                        <option value="muscle_gain">Muscle Gain</option>
                        <option value="low_carb">Low-Carb Diet</option>
                        <option value="keto">Ketogenic Diet</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Results */}
              {isCalculated && results && (
                <div ref={resultRef} className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8">
                  <div className="p-6">
                    <h2 className="text-2xl font-bold mb-4">Your Daily Requirements</h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                      <div className="bg-green-50 rounded-lg p-4">
                        <h3 className="text-lg font-semibold mb-2 text-green-900">Daily Fiber</h3>
                        <p className="text-3xl font-bold text-green-700">{results.fiberRecommendation}g</p>
                        <p className="text-sm text-green-600 mt-1">Recommended daily intake</p>
                      </div>

                      <div className="bg-blue-50 rounded-lg p-4">
                        <h3 className="text-lg font-semibold mb-2 text-blue-900">Daily Carbohydrates</h3>
                        <p className="text-3xl font-bold text-blue-700">{results.adjustedCarbs.toFixed(0)}g</p>
                        <p className="text-sm text-blue-600 mt-1">{results.carbAdjustment}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                      <div className="bg-orange-50 rounded-lg p-4">
                        <h3 className="text-lg font-semibold mb-2 text-orange-900">Fiber Per Meal</h3>
                        <p className="text-2xl font-bold text-orange-700">{results.fiberPerMeal.toFixed(1)}g</p>
                        <p className="text-sm text-orange-600">Based on 3 meals/day</p>
                      </div>

                      <div className="bg-purple-50 rounded-lg p-4">
                        <h3 className="text-lg font-semibold mb-2 text-purple-900">Net Carbs</h3>
                        <p className="text-2xl font-bold text-purple-700">{results.netCarbs.toFixed(0)}g</p>
                        <p className="text-sm text-purple-600">Total carbs minus fiber</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                      <div className="bg-red-50 rounded-lg p-4">
                        <h3 className="text-lg font-semibold mb-2 text-red-900">Carb Calories</h3>
                        <p className="text-xl font-bold text-red-700">{results.carbCalories.toFixed(0)} cal</p>
                        <p className="text-sm text-red-600">From carbohydrates</p>
                      </div>

                      <div className="bg-yellow-50 rounded-lg p-4">
                        <h3 className="text-lg font-semibold mb-2 text-yellow-900">Carb Range</h3>
                        <p className="text-xl font-bold text-yellow-700">{results.minCarbs.toFixed(0)}-{results.maxCarbs.toFixed(0)}g</p>
                        <p className="text-sm text-yellow-600">Based on activity level</p>
                      </div>
                    </div>

                    <div className="p-4 bg-neutral-50 rounded-lg">
                      <h3 className="font-semibold text-neutral-900 mb-2">Summary</h3>
                      <p className="text-neutral-800 text-sm">
                        Based on your profile ({gender}, {age} years, {results.weightKg.toFixed(1)}kg), you should consume:
                      </p>
                      <ul className="text-neutral-700 text-sm mt-2 space-y-1">
                        <li>• <strong>{results.fiberRecommendation}g fiber daily</strong> (recommended for {gender}s aged {results.ageGroup})</li>
                        <li>• <strong>{results.adjustedCarbs.toFixed(0)}g carbohydrates daily</strong> ({results.carbAdjustment.toLowerCase()})</li>
                        <li>• Activity level: {results.activityLevel}</li>
                        <li>• Diet goal: {dietGoal.replace('_', ' ')}</li>
                      </ul>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex justify-center gap-4 mt-6 pt-6 border-t border-neutral-200">
                      <button
                        onClick={handlePrint}
                        className="flex items-center gap-2 px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-lg transition-colors"
                      >
                        <FiPrinter className="w-4 h-4" />
                        Print
                      </button>
                      <button
                        onClick={handleSave}
                        className="flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary-dark text-white rounded-lg transition-colors"
                      >
                        <FiSave className="w-4 h-4" />
                        Save
                      </button>
                      <button
                        onClick={handleShare}
                        className="flex items-center gap-2 px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-lg transition-colors"
                      >
                        <FiShare2 className="w-4 h-4" />
                        Share
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Information Section */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8">
                <div className="p-6">
                  <h2 className="text-2xl font-bold mb-4">About Fiber & Carbohydrates</h2>
                  
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-lg font-semibold mb-2">Why Fiber Matters</h3>
                      <p className="text-neutral-700">
                        Fiber is essential for digestive health, blood sugar control, and heart health. It helps you feel full, 
                        supports healthy gut bacteria, and can help lower cholesterol levels.
                      </p>
                    </div>

                    <div>
                      <h3 className="text-lg font-semibold mb-2">Types of Fiber</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <h4 className="font-semibold mb-1">Soluble Fiber</h4>
                          <ul className="text-sm text-neutral-700 space-y-1">
                            <li>• Oats and oat bran</li>
                            <li>• Beans and legumes</li>
                            <li>• Apples and citrus fruits</li>
                            <li>• Carrots and sweet potatoes</li>
                          </ul>
                        </div>
                        <div>
                          <h4 className="font-semibold mb-1">Insoluble Fiber</h4>
                          <ul className="text-sm text-neutral-700 space-y-1">
                            <li>• Whole wheat and bran</li>
                            <li>• Brown rice and quinoa</li>
                            <li>• Vegetables (broccoli, cauliflower)</li>
                            <li>• Nuts and seeds</li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-lg font-semibold mb-2">Carbohydrate Guidelines</h3>
                      <ul className="list-disc list-inside text-neutral-700 space-y-1">
                        <li><strong>Sedentary:</strong> 3-5 g/kg body weight - Basic energy needs</li>
                        <li><strong>Moderate Activity:</strong> 5-7 g/kg - Regular exercise routine</li>
                        <li><strong>Active:</strong> 6-10 g/kg - Daily training or sports</li>
                        <li><strong>Very Active:</strong> 8-12 g/kg - Intense training programs</li>
                        <li><strong>Endurance:</strong> 10-12 g/kg - Marathon/triathlon training</li>
                      </ul>
                    </div>

                    <div>
                      <h3 className="text-lg font-semibold mb-2">High-Fiber Foods</h3>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <h4 className="font-semibold mb-1">Fruits (per 100g)</h4>
                          <ul className="text-sm text-neutral-700 space-y-1">
                            <li>• Raspberries (6.5g)</li>
                            <li>• Pears (3.1g)</li>
                            <li>• Apples (2.4g)</li>
                            <li>• Bananas (2.6g)</li>
                          </ul>
                        </div>
                        <div>
                          <h4 className="font-semibold mb-1">Vegetables (per 100g)</h4>
                          <ul className="text-sm text-neutral-700 space-y-1">
                            <li>• Artichokes (8.6g)</li>
                            <li>• Broccoli (2.6g)</li>
                            <li>• Brussels sprouts (3.8g)</li>
                            <li>• Carrots (2.8g)</li>
                          </ul>
                        </div>
                        <div>
                          <h4 className="font-semibold mb-1">Grains & Legumes</h4>
                          <ul className="text-sm text-neutral-700 space-y-1">
                            <li>• Black beans (8.7g/100g)</li>
                            <li>• Quinoa (2.8g/100g)</li>
                            <li>• Oats (10.6g/100g)</li>
                            <li>• Chia seeds (34.4g/100g)</li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-lg font-semibold mb-2">Tips for Increasing Fiber</h3>
                      <ul className="list-disc list-inside text-neutral-700 space-y-1">
                        <li>Gradually increase fiber intake to avoid digestive discomfort</li>
                        <li>Drink plenty of water when increasing fiber consumption</li>
                        <li>Choose whole grains over refined grains</li>
                        <li>Eat fruits and vegetables with their skins when possible</li>
                        <li>Add beans, lentils, and legumes to meals</li>
                      </ul>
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
                    currentCalculatorId="fiber-carb-calculator" 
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
                  calculatorType="fiber-carb"
                  onLoad={handleLoadSavedCalculation}
                />

                {/* Nutrition Note */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                  <h3 className="text-lg font-semibold mb-2">About Fiber & Carbs</h3>
                  <p className="text-sm text-neutral-600">
                    This calculator provides personalized fiber and carbohydrate recommendations based on your age, gender, weight, and activity level. 
                    Adjust your diet goals to see how your carb needs change.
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
  const calculator = calculatorsData.find(calc => calc.slug === 'fiber-carb-calculator');
  
  if (!calculator) {
    return {
      notFound: true,
    };
  }

  const relatedCalculators = calculatorsData
    .filter(calc => calc.category === 'fitness' && calc.slug !== 'fiber-carb-calculator')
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

export default FiberCarbCalculator;
