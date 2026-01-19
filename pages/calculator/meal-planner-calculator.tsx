import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { GetStaticProps } from 'next';
import { FiPrinter, FiSave, FiShare2, FiBookmark, FiPlus, FiMinus } from 'react-icons/fi';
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

interface MealPlannerCalculatorProps {
  calculator: Calculator;
  relatedCalculators: Calculator[];
  popularCalculators: Calculator[];
}

// Meal distribution presets
const mealDistributions = {
  '3_meals': {
    name: '3 Meals',
    meals: [
      { name: 'Breakfast', percentage: 30 },
      { name: 'Lunch', percentage: 40 },
      { name: 'Dinner', percentage: 30 }
    ]
  },
  '4_meals': {
    name: '3 Meals + 1 Snack',
    meals: [
      { name: 'Breakfast', percentage: 25 },
      { name: 'Lunch', percentage: 35 },
      { name: 'Snack', percentage: 15 },
      { name: 'Dinner', percentage: 25 }
    ]
  },
  '5_meals': {
    name: '3 Meals + 2 Snacks',
    meals: [
      { name: 'Breakfast', percentage: 25 },
      { name: 'Morning Snack', percentage: 10 },
      { name: 'Lunch', percentage: 30 },
      { name: 'Afternoon Snack', percentage: 10 },
      { name: 'Dinner', percentage: 25 }
    ]
  },
  '6_meals': {
    name: '6 Small Meals',
    meals: [
      { name: 'Meal 1', percentage: 20 },
      { name: 'Meal 2', percentage: 15 },
      { name: 'Meal 3', percentage: 20 },
      { name: 'Meal 4', percentage: 15 },
      { name: 'Meal 5', percentage: 20 },
      { name: 'Meal 6', percentage: 10 }
    ]
  }
};

// Macro distribution presets
const macroPresets = {
  balanced: { protein: 25, carbs: 45, fat: 30, name: 'Balanced' },
  high_protein: { protein: 35, carbs: 35, fat: 30, name: 'High Protein' },
  low_carb: { protein: 30, carbs: 20, fat: 50, name: 'Low Carb' },
  keto: { protein: 25, carbs: 5, fat: 70, name: 'Ketogenic' },
  endurance: { protein: 15, carbs: 65, fat: 20, name: 'Endurance' },
  cutting: { protein: 40, carbs: 30, fat: 30, name: 'Cutting' }
};

const MealPlannerCalculator = ({ calculator, relatedCalculators, popularCalculators }: MealPlannerCalculatorProps) => {
  // Auth and router hooks
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();
  
  // State for calculator inputs
  const [unit, setUnit] = useState<'us' | 'metric'>('us');
  const [weightLbs, setWeightLbs] = useState<number>(160);
  const [weightKg, setWeightKg] = useState<number>(72.5);
  const [height, setHeight] = useState<number>(170);
  const [heightFeet, setHeightFeet] = useState<number>(5);
  const [heightInches, setHeightInches] = useState<number>(7);
  const [age, setAge] = useState<number>(30);
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [activityLevel, setActivityLevel] = useState<string>('moderate');
  const [goal, setGoal] = useState<string>('maintenance');
  const [mealDistribution, setMealDistribution] = useState<string>('4_meals');
  const [macroPreset, setMacroPreset] = useState<string>('balanced');
  const [customMacros, setCustomMacros] = useState({ protein: 25, carbs: 45, fat: 30 });
  const [useCustomMacros, setUseCustomMacros] = useState<boolean>(false);
  const [results, setResults] = useState<any>(null);
  const [isCalculated, setIsCalculated] = useState<boolean>(false);

  // Activity multipliers for TDEE calculation
  const activityMultipliers = useMemo(() => ({
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    very_active: 1.9
  }), []);

  // Handle unit change
  const handleUnitChange = (newUnit: 'us' | 'metric') => {
    if (newUnit === unit) return;
    
    if (newUnit === 'us' && unit === 'metric') {
      setWeightLbs(kgToLbs(weightKg));
      const totalInches = height / 2.54;
      setHeightFeet(Math.floor(totalInches / 12));
      setHeightInches(Math.round(totalInches % 12));
    } else if (newUnit === 'metric' && unit === 'us') {
      setWeightKg(lbsToKg(weightLbs));
      setHeight(Math.round((heightFeet * 12 + heightInches) * 2.54));
    }
    
    setUnit(newUnit);
  };

  // Calculate BMR using Mifflin-St Jeor equation
  const calculateBMR = useCallback((weightKg: number, heightCm: number, age: number, gender: string): number => {
    if (gender === 'male') {
      return 10 * weightKg + 6.25 * heightCm - 5 * age + 5;
    } else {
      return 10 * weightKg + 6.25 * heightCm - 5 * age - 161;
    }
  }, []);

  // Calculate meal plan
  const calculateMealPlan = useCallback(() => {
    let weightInKg: number;
    let heightInCm: number;
    
    if (unit === 'us') {
      weightInKg = lbsToKg(weightLbs);
      heightInCm = (heightFeet * 12 + heightInches) * 2.54;
    } else {
      weightInKg = weightKg;
      heightInCm = height;
    }

    // Calculate BMR and TDEE
    const bmr = calculateBMR(weightInKg, heightInCm, age, gender);
    const tdee = bmr * activityMultipliers[activityLevel as keyof typeof activityMultipliers];

    // Adjust calories based on goal
    let targetCalories = tdee;
    let calorieAdjustment = '';
    
    switch (goal) {
      case 'weight_loss':
        targetCalories = tdee * 0.8; // 20% deficit
        calorieAdjustment = '20% deficit for weight loss';
        break;
      case 'aggressive_loss':
        targetCalories = tdee * 0.75; // 25% deficit
        calorieAdjustment = '25% deficit for aggressive weight loss';
        break;
      case 'muscle_gain':
        targetCalories = tdee * 1.1; // 10% surplus
        calorieAdjustment = '10% surplus for muscle gain';
        break;
      case 'lean_bulk':
        targetCalories = tdee * 1.05; // 5% surplus
        calorieAdjustment = '5% surplus for lean muscle gain';
        break;
      default:
        calorieAdjustment = 'Maintenance calories';
    }

    // Get macro distribution
    const macros = useCustomMacros ? customMacros : macroPresets[macroPreset as keyof typeof macroPresets];
    
    // Calculate macro grams
    const proteinCalories = (targetCalories * macros.protein) / 100;
    const carbCalories = (targetCalories * macros.carbs) / 100;
    const fatCalories = (targetCalories * macros.fat) / 100;
    
    const proteinGrams = proteinCalories / 4;
    const carbGrams = carbCalories / 4;
    const fatGrams = fatCalories / 9;

    // Calculate meal breakdown
    const distribution = mealDistributions[mealDistribution as keyof typeof mealDistributions];
    const mealBreakdown = distribution.meals.map(meal => ({
      name: meal.name,
      percentage: meal.percentage,
      calories: (targetCalories * meal.percentage) / 100,
      protein: (proteinGrams * meal.percentage) / 100,
      carbs: (carbGrams * meal.percentage) / 100,
      fat: (fatGrams * meal.percentage) / 100
    }));

    const calculationResults = {
      weightKg: weightInKg,
      weightLbs: unit === 'us' ? weightLbs : kgToLbs(weightKg),
      heightCm: heightInCm,
      heightFt: unit === 'us' ? `${heightFeet}'${heightInches}"` : `${(heightInCm / 30.48).toFixed(1)} ft`,
      bmr,
      tdee,
      targetCalories,
      calorieAdjustment,
      macros,
      proteinGrams,
      carbGrams,
      fatGrams,
      mealBreakdown,
      distributionName: distribution.name,
      macroPresetName: useCustomMacros ? 'Custom' : macroPresets[macroPreset as keyof typeof macroPresets].name
    };

    setResults(calculationResults);
    setIsCalculated(true);
  }, [weightLbs, weightKg, height, heightFeet, heightInches, age, gender, activityLevel, goal, macroPreset, customMacros, useCustomMacros, mealDistribution, unit, calculateBMR, activityMultipliers]);

  // Auto-calculate on input change
  useEffect(() => {
    if ((unit === 'us' && weightLbs > 0 && heightFeet > 0) || (unit === 'metric' && weightKg > 0 && height > 0)) {
      calculateMealPlan();
    }
  }, [calculateMealPlan, unit, weightLbs, weightKg, heightFeet, height]);

  // Refs for the result section and saved calculations
  const resultRef = useRef<HTMLDivElement>(null);
  const savedCalculationsRef = useRef<SavedCalculationsRef>(null);

  // Handle save action
  const handleSave = async () => {
    if (!isCalculated || !results) {
      alert('Please calculate your meal plan first');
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
        activityLevel,
        goal,
        mealDistribution,
        macroPreset,
        customMacros,
        useCustomMacros,
        unit,
        weight: unit === 'us' ? { lbs: weightLbs } : { kg: weightKg },
        height: unit === 'us' ? { feet: heightFeet, inches: heightInches } : { cm: height }
      };

      const response = await fetch('/api/calculations/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          calculatorType: 'meal-planner',
          calculationData,
          title: `Meal Plan: ${results.targetCalories.toFixed(0)} cal/day (${results.distributionName})`
        })
      });

      const result = await response.json();

      if (response.ok) {
        alert('Meal plan saved successfully!');
        if (savedCalculationsRef.current) {
          savedCalculationsRef.current.refresh();
        }
      } else {
        if (response.status === 401) {
          router.push('/signin?redirect=' + encodeURIComponent(router.asPath));
        } else {
          alert(result.error || 'Failed to save meal plan');
        }
      }
    } catch (error) {
      console.error('Error saving meal plan:', error);
      alert('Failed to save meal plan. Please try again.');
    }
  };

  const handleShare = () => {
    if (isCalculated && results) {
      const url = new URL(window.location.href);
      url.searchParams.set('weight', unit === 'us' ? weightLbs.toString() : weightKg.toString());
      url.searchParams.set('height', unit === 'us' ? `${heightFeet}-${heightInches}` : height.toString());
      url.searchParams.set('unit', unit);
      url.searchParams.set('age', age.toString());
      url.searchParams.set('gender', gender);
      url.searchParams.set('activity', activityLevel);
      url.searchParams.set('goal', goal);
      
      navigator.clipboard.writeText(url.toString())
        .then(() => alert('Link copied to clipboard!'))
        .catch(() => alert('Failed to copy link'));
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleLoadSavedCalculation = (calculation: any) => {
    setUnit(calculation.unit);
    
    if (calculation.unit === 'us') {
      setWeightLbs(calculation.weight.lbs || 0);
      setHeightFeet(calculation.height.feet || 0);
      setHeightInches(calculation.height.inches || 0);
    } else {
      setWeightKg(calculation.weight.kg || 0);
      setHeight(calculation.height.cm || 0);
    }
    
    setAge(calculation.age || 30);
    setGender(calculation.gender || 'male');
    setActivityLevel(calculation.activityLevel || 'moderate');
    setGoal(calculation.goal || 'maintenance');
    setMealDistribution(calculation.mealDistribution || '4_meals');
    setMacroPreset(calculation.macroPreset || 'balanced');
    setCustomMacros(calculation.customMacros || { protein: 25, carbs: 45, fat: 30 });
    setUseCustomMacros(calculation.useCustomMacros || false);
    setResults(calculation.results);
    setIsCalculated(true);
    
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>Meal Planner Calculator - Nutrition Goal & Meal Planning Calculator</title>
        <meta name="description" content="Plan your meals to meet calorie and macro goals. Calculate daily nutrition needs and distribute them across meals. Free meal planning calculator." />
        <link rel="canonical" href="https://calculatorhub.com/calculator/meal-planner-calculator" />
      </Head>

      <Header calculators={calculatorsData as Calculator[]} />

      <main className="flex-grow pt-24 pb-16">
        <div className="container-custom">
          <Breadcrumb items={getCalculatorBreadcrumbs('meal-planner-calculator')} />

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Left Column - Calculator UI */}
            <div className="w-full lg:w-2/3">
              <h1 className="text-3xl md:text-4xl font-bold mb-6">Meal Planner Calculator</h1>

              {/* Calculator Card */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8 relative">
                <div className="absolute top-4 right-4">
                  <button 
                    onClick={handleSave}
                    className="text-neutral-400 hover:text-primary transition-colors"
                    aria-label="Save this meal plan"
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

                    {/* Height Input */}
                    <div>
                      <label htmlFor="height" className="block text-sm font-medium text-neutral-700 mb-1">
                        Height {unit === 'us' ? '(ft/in)' : '(cm)'}
                      </label>
                      {unit === 'us' ? (
                        <div className="flex gap-2">
                          <input
                            type="number"
                            value={heightFeet}
                            onChange={(e) => setHeightFeet(parseInt(e.target.value) || 0)}
                            min="3"
                            max="8"
                            className="flex-1 p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                            placeholder="ft"
                          />
                          <input
                            type="number"
                            value={heightInches}
                            onChange={(e) => setHeightInches(parseInt(e.target.value) || 0)}
                            min="0"
                            max="11"
                            className="flex-1 p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                            placeholder="in"
                          />
                        </div>
                      ) : (
                        <input
                          type="number"
                          id="height"
                          value={height}
                          onChange={(e) => setHeight(parseInt(e.target.value) || 0)}
                          min="100"
                          max="250"
                          className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                        />
                      )}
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
                        <option value="sedentary">Sedentary (little/no exercise)</option>
                        <option value="light">Light (light exercise 1-3 days/week)</option>
                        <option value="moderate">Moderate (moderate exercise 3-5 days/week)</option>
                        <option value="active">Active (hard exercise 6-7 days/week)</option>
                        <option value="very_active">Very Active (very hard exercise, physical job)</option>
                      </select>
                    </div>

                    {/* Goal Selection */}
                    <div>
                      <label htmlFor="goal" className="block text-sm font-medium text-neutral-700 mb-1">
                        Goal
                      </label>
                      <select
                        id="goal"
                        value={goal}
                        onChange={(e) => setGoal(e.target.value)}
                        className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                      >
                        <option value="maintenance">Maintenance</option>
                        <option value="weight_loss">Weight Loss (20% deficit)</option>
                        <option value="aggressive_loss">Aggressive Loss (25% deficit)</option>
                        <option value="muscle_gain">Muscle Gain (10% surplus)</option>
                        <option value="lean_bulk">Lean Bulk (5% surplus)</option>
                      </select>
                    </div>

                    {/* Meal Distribution */}
                    <div>
                      <label htmlFor="meals" className="block text-sm font-medium text-neutral-700 mb-1">
                        Meal Distribution
                      </label>
                      <select
                        id="meals"
                        value={mealDistribution}
                        onChange={(e) => setMealDistribution(e.target.value)}
                        className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                      >
                        {Object.entries(mealDistributions).map(([key, dist]) => (
                          <option key={key} value={key}>
                            {dist.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Macro Preset */}
                    <div>
                      <label htmlFor="macros" className="block text-sm font-medium text-neutral-700 mb-1">
                        Macro Distribution
                      </label>
                      <select
                        id="macros"
                        value={useCustomMacros ? 'custom' : macroPreset}
                        onChange={(e) => {
                          if (e.target.value === 'custom') {
                            setUseCustomMacros(true);
                          } else {
                            setUseCustomMacros(false);
                            setMacroPreset(e.target.value);
                          }
                        }}
                        className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                      >
                        {Object.entries(macroPresets).map(([key, preset]) => (
                          <option key={key} value={key}>
                            {preset.name} ({preset.protein}P/{preset.carbs}C/{preset.fat}F)
                          </option>
                        ))}
                        <option value="custom">Custom</option>
                      </select>
                    </div>
                  </div>

                  {/* Custom Macros */}
                  {useCustomMacros && (
                    <div className="mb-6 p-4 bg-neutral-50 rounded-lg">
                      <h3 className="text-lg font-semibold mb-3">Custom Macro Distribution</h3>
                      <div className="grid grid-cols-3 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-neutral-700 mb-1">
                            Protein (%)
                          </label>
                          <input
                            type="number"
                            value={customMacros.protein}
                            onChange={(e) => setCustomMacros(prev => ({ ...prev, protein: parseInt(e.target.value) || 0 }))}
                            min="10"
                            max="60"
                            className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-neutral-700 mb-1">
                            Carbs (%)
                          </label>
                          <input
                            type="number"
                            value={customMacros.carbs}
                            onChange={(e) => setCustomMacros(prev => ({ ...prev, carbs: parseInt(e.target.value) || 0 }))}
                            min="5"
                            max="70"
                            className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-neutral-700 mb-1">
                            Fat (%)
                          </label>
                          <input
                            type="number"
                            value={customMacros.fat}
                            onChange={(e) => setCustomMacros(prev => ({ ...prev, fat: parseInt(e.target.value) || 0 }))}
                            min="15"
                            max="80"
                            className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                          />
                        </div>
                      </div>
                      <p className="text-sm text-neutral-600 mt-2">
                        Total: {customMacros.protein + customMacros.carbs + customMacros.fat}% 
                        {customMacros.protein + customMacros.carbs + customMacros.fat !== 100 && (
                          <span className="text-red-600 ml-1">(Should equal 100%)</span>
                        )}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Results */}
              {isCalculated && results && (
                <div ref={resultRef} className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8">
                  <div className="p-6">
                    <h2 className="text-2xl font-bold mb-4">Your Meal Plan</h2>

                    {/* Daily Totals */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                      <div className="bg-primary/10 rounded-lg p-4">
                        <h3 className="text-lg font-semibold mb-2">Daily Calories</h3>
                        <p className="text-2xl font-bold text-primary">{results.targetCalories.toFixed(0)}</p>
                        <p className="text-sm text-neutral-600 mt-1">{results.calorieAdjustment}</p>
                      </div>

                      <div className="bg-blue-50 rounded-lg p-4">
                        <h3 className="text-lg font-semibold mb-2 text-blue-900">Protein</h3>
                        <p className="text-2xl font-bold text-blue-700">{results.proteinGrams.toFixed(0)}g</p>
                        <p className="text-sm text-blue-600">{results.macros.protein}% of calories</p>
                      </div>

                      <div className="bg-green-50 rounded-lg p-4">
                        <h3 className="text-lg font-semibold mb-2 text-green-900">Carbs</h3>
                        <p className="text-2xl font-bold text-green-700">{results.carbGrams.toFixed(0)}g</p>
                        <p className="text-sm text-green-600">{results.macros.carbs}% of calories</p>
                      </div>

                      <div className="bg-orange-50 rounded-lg p-4">
                        <h3 className="text-lg font-semibold mb-2 text-orange-900">Fat</h3>
                        <p className="text-2xl font-bold text-orange-700">{results.fatGrams.toFixed(0)}g</p>
                        <p className="text-sm text-orange-600">{results.macros.fat}% of calories</p>
                      </div>
                    </div>

                    {/* Meal Breakdown */}
                    <div className="mb-6">
                      <h3 className="text-xl font-bold mb-4">Meal Breakdown ({results.distributionName})</h3>
                      <div className="space-y-4">
                        {results.mealBreakdown.map((meal: any, index: number) => (
                          <div key={index} className="bg-neutral-50 rounded-lg p-4">
                            <div className="flex justify-between items-center mb-2">
                              <h4 className="text-lg font-semibold">{meal.name}</h4>
                              <span className="text-sm text-neutral-600">{meal.percentage}% of daily intake</span>
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                              <div>
                                <p className="text-sm text-neutral-600">Calories</p>
                                <p className="font-bold">{meal.calories.toFixed(0)}</p>
                              </div>
                              <div>
                                <p className="text-sm text-neutral-600">Protein</p>
                                <p className="font-bold text-blue-700">{meal.protein.toFixed(0)}g</p>
                              </div>
                              <div>
                                <p className="text-sm text-neutral-600">Carbs</p>
                                <p className="font-bold text-green-700">{meal.carbs.toFixed(0)}g</p>
                              </div>
                              <div>
                                <p className="text-sm text-neutral-600">Fat</p>
                                <p className="font-bold text-orange-700">{meal.fat.toFixed(0)}g</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Summary */}
                    <div className="p-4 bg-blue-50 rounded-lg">
                      <h3 className="font-semibold text-blue-900 mb-2">Plan Summary</h3>
                      <div className="text-blue-800 text-sm space-y-1">
                        <p>• BMR: {results.bmr.toFixed(0)} calories/day</p>
                        <p>• TDEE: {results.tdee.toFixed(0)} calories/day</p>
                        <p>• Target: {results.targetCalories.toFixed(0)} calories/day ({results.calorieAdjustment.toLowerCase()})</p>
                        <p>• Macro split: {results.macroPresetName} ({results.macros.protein}P/{results.macros.carbs}C/{results.macros.fat}F)</p>
                        <p>• Meal plan: {results.distributionName}</p>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex justify-center gap-4 mt-6 pt-4 border-t border-neutral-200">
                      <button
                        onClick={handlePrint}
                        className="flex items-center gap-2 px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-lg transition-colors"
                      >
                        <FiPrinter className="w-4 h-4" />
                        Print
                      </button>
                      <button
                        onClick={handleSave}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                      >
                        <FiSave className="w-4 h-4" />
                        Save
                      </button>
                      <button
                        onClick={handleShare}
                        className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors"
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
                  <h2 className="text-2xl font-bold mb-4">About Meal Planning</h2>
                  
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-lg font-semibold mb-2">Why Plan Your Meals?</h3>
                      <p className="text-neutral-700">
                        Meal planning helps you meet your nutrition goals consistently, saves time and money, 
                        reduces food waste, and takes the guesswork out of healthy eating.
                      </p>
                    </div>

                    <div>
                      <h3 className="text-lg font-semibold mb-2">Meal Timing Tips</h3>
                      <ul className="list-disc list-inside text-neutral-700 space-y-1">
                        <li>Eat protein at every meal to support muscle maintenance</li>
                        <li>Include carbs around workouts for energy and recovery</li>
                        <li>Don&apos;t skip meals - consistent eating supports metabolism</li>
                        <li>Plan snacks if you have long gaps between meals</li>
                        <li>Stay hydrated throughout the day</li>
                      </ul>
                    </div>

                    <div>
                      <h3 className="text-lg font-semibold mb-2">Macro Distribution Guidelines</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <h4 className="font-semibold mb-1">For Weight Loss</h4>
                          <ul className="text-sm text-neutral-700 space-y-1">
                            <li>• Higher protein (30-40%)</li>
                            <li>• Moderate carbs (25-35%)</li>
                            <li>• Moderate fat (25-35%)</li>
                          </ul>
                        </div>
                        <div>
                          <h4 className="font-semibold mb-1">For Muscle Gain</h4>
                          <ul className="text-sm text-neutral-700 space-y-1">
                            <li>• Adequate protein (25-30%)</li>
                            <li>• Higher carbs (40-50%)</li>
                            <li>• Moderate fat (20-30%)</li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-lg font-semibold mb-2">Sample Meal Ideas</h3>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <h4 className="font-semibold mb-1">High Protein</h4>
                          <ul className="text-sm text-neutral-700 space-y-1">
                            <li>• Greek yogurt with berries</li>
                            <li>• Chicken breast with vegetables</li>
                            <li>• Protein smoothie</li>
                            <li>• Eggs with spinach</li>
                          </ul>
                        </div>
                        <div>
                          <h4 className="font-semibold mb-1">Balanced Carbs</h4>
                          <ul className="text-sm text-neutral-700 space-y-1">
                            <li>• Oatmeal with fruit</li>
                            <li>• Quinoa bowl</li>
                            <li>• Sweet potato with protein</li>
                            <li>• Brown rice with vegetables</li>
                          </ul>
                        </div>
                        <div>
                          <h4 className="font-semibold mb-1">Healthy Fats</h4>
                          <ul className="text-sm text-neutral-700 space-y-1">
                            <li>• Avocado toast</li>
                            <li>• Nuts and seeds</li>
                            <li>• Salmon with vegetables</li>
                            <li>• Olive oil dressing</li>
                          </ul>
                        </div>
                      </div>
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
                    currentCalculatorId="meal-planner-calculator" 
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
                    Save your meal plan to access it later. Your data is stored locally on your device.
                  </p>
                </div>

                {/* Saved Calculations */}
                <SavedCalculations 
                  ref={savedCalculationsRef}
                  className="mb-6"
                  calculatorType="meal-planner"
                  onLoad={handleLoadSavedCalculation}
                />

                {/* Meal Planning Tips */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                  <h3 className="text-lg font-semibold mb-2">Meal Planning Tips</h3>
                  <p className="text-sm text-neutral-600">
                    Plan your meals in advance to meet your nutrition goals consistently. 
                    Use this calculator to distribute your daily calories and macros across meals effectively.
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
  const calculator = calculatorsData.find(calc => calc.slug === 'meal-planner-calculator');
  
  if (!calculator) {
    return {
      notFound: true,
    };
  }

  const relatedCalculators = calculatorsData
    .filter(calc => calc.category === 'fitness' && calc.slug !== 'meal-planner-calculator')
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

export default MealPlannerCalculator;
