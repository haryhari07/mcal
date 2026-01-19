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

interface KetoCalculatorProps {
  calculator: Calculator;
  relatedCalculators: Calculator[];
  popularCalculators: Calculator[];
}

// Keto macro presets
const ketoPresets = {
  standard: {
    name: 'Standard Keto',
    carbs: 5,
    protein: 20,
    fat: 75,
    description: 'Classic ketogenic diet for weight loss and general health'
  },
  targeted: {
    name: 'Targeted Keto (TKD)',
    carbs: 8,
    protein: 20,
    fat: 72,
    description: 'For active individuals who need carbs around workouts'
  },
  cyclical: {
    name: 'Cyclical Keto (CKD)',
    carbs: 10,
    protein: 20,
    fat: 70,
    description: 'Includes periodic high-carb refeed days'
  },
  high_protein: {
    name: 'High Protein Keto',
    carbs: 5,
    protein: 30,
    fat: 65,
    description: 'Higher protein for muscle preservation and satiety'
  },
  therapeutic: {
    name: 'Therapeutic Keto',
    carbs: 4,
    protein: 15,
    fat: 81,
    description: 'Medical ketogenic diet for epilepsy or other conditions'
  },
  low_carb: {
    name: 'Low Carb (Not Keto)',
    carbs: 15,
    protein: 25,
    fat: 60,
    description: 'Low carb approach without strict ketosis'
  }
};

// Activity multipliers for TDEE calculation
const activityMultipliers = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9
};

const KetoCalculator = ({ calculator, relatedCalculators, popularCalculators }: KetoCalculatorProps) => {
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
  const [goal, setGoal] = useState<string>('weight_loss');
  const [ketoType, setKetoType] = useState<string>('standard');
  const [customMacros, setCustomMacros] = useState({ carbs: 5, protein: 20, fat: 75 });
  const [useCustomMacros, setUseCustomMacros] = useState<boolean>(false);
  const [results, setResults] = useState<any>(null);
  const [isCalculated, setIsCalculated] = useState<boolean>(false);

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
  const calculateBMR = (weightKg: number, heightCm: number, age: number, gender: string): number => {
    if (gender === 'male') {
      return 10 * weightKg + 6.25 * heightCm - 5 * age + 5;
    } else {
      return 10 * weightKg + 6.25 * heightCm - 5 * age - 161;
    }
  };

  // Calculate keto macros
  const calculateKetoMacros = useCallback(() => {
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
    const macros = useCustomMacros ? customMacros : ketoPresets[ketoType as keyof typeof ketoPresets];
    const presetInfo = ketoPresets[ketoType as keyof typeof ketoPresets];
    
    // Calculate macro grams
    const carbCalories = (targetCalories * macros.carbs) / 100;
    const proteinCalories = (targetCalories * macros.protein) / 100;
    const fatCalories = (targetCalories * macros.fat) / 100;
    
    const carbGrams = carbCalories / 4;
    const proteinGrams = proteinCalories / 4;
    const fatGrams = fatCalories / 9;

    // Calculate net carbs (assuming 25% fiber)
    const netCarbGrams = carbGrams * 0.75;
    const fiberGrams = carbGrams * 0.25;

    // Protein per kg body weight
    const proteinPerKg = proteinGrams / weightInKg;

    // Fat percentage of total calories
    const fatPercentage = (fatCalories / targetCalories) * 100;

    // Ketosis indicators
    const isKetogenic = macros.carbs <= 10 && macros.fat >= 65;
    const ketoLevel = macros.carbs <= 5 ? 'Deep Ketosis' : 
                     macros.carbs <= 10 ? 'Ketosis' : 
                     macros.carbs <= 20 ? 'Low Carb' : 'Moderate Carb';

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
      carbGrams,
      proteinGrams,
      fatGrams,
      netCarbGrams,
      fiberGrams,
      proteinPerKg,
      fatPercentage,
      isKetogenic,
      ketoLevel,
      presetName: useCustomMacros ? 'Custom' : presetInfo.name,
      presetDescription: useCustomMacros ? 'Custom macro distribution' : presetInfo.description
    };

    setResults(calculationResults);
    setIsCalculated(true);
  }, [weightLbs, weightKg, height, heightFeet, heightInches, age, gender, activityLevel, goal, ketoType, customMacros, useCustomMacros, unit]);

  // Auto-calculate on input change
  useEffect(() => {
    if ((unit === 'us' && weightLbs > 0 && heightFeet > 0) || (unit === 'metric' && weightKg > 0 && height > 0)) {
      calculateKetoMacros();
    }
  }, [calculateKetoMacros, unit, weightLbs, heightFeet, weightKg, height]);

  // Refs for the result section and saved calculations
  const resultRef = useRef<HTMLDivElement>(null);
  const savedCalculationsRef = useRef<SavedCalculationsRef>(null);

  // Handle print action
  const handlePrint = () => {
    window.print();
  };

  // Handle save action
  const handleSave = async () => {
    if (!isCalculated || !results) {
      alert('Please calculate your keto macros first');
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
        ketoType,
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
          calculatorType: 'keto',
          calculationData,
          title: `Keto Plan: ${results.targetCalories.toFixed(0)} cal/day (${results.presetName})`
        })
      });

      const result = await response.json();

      if (response.ok) {
        alert('Keto calculation saved successfully!');
        if (savedCalculationsRef.current) {
          savedCalculationsRef.current.refresh();
        }
      } else {
        if (response.status === 401) {
          router.push('/signin?redirect=' + encodeURIComponent(router.asPath));
        } else {
          alert(result.error || 'Failed to save keto calculation');
        }
      }
    } catch (error) {
      console.error('Error saving keto calculation:', error);
      alert('Failed to save keto calculation. Please try again.');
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
      url.searchParams.set('keto', ketoType);
      
      navigator.clipboard.writeText(url.toString())
        .then(() => alert('Link copied to clipboard!'))
        .catch(() => alert('Failed to copy link'));
    }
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
    setGoal(calculation.goal || 'weight_loss');
    setKetoType(calculation.ketoType || 'standard');
    setCustomMacros(calculation.customMacros || { carbs: 5, protein: 20, fat: 75 });
    setUseCustomMacros(calculation.useCustomMacros || false);
    setResults(calculation.results);
    setIsCalculated(true);
    
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>Keto Calculator - Ketogenic Diet Macro Calculator</title>
        <meta name="description" content="Calculate your ketogenic diet macros. Get personalized carb, protein, and fat targets for keto, low-carb, and therapeutic ketogenic diets. Free keto calculator." />
        <link rel="canonical" href="https://calculatorhub.com/calculator/keto-calculator" />
      </Head>

      <Header calculators={calculatorsData as Calculator[]} />

      <main className="flex-grow pt-24 pb-16">
        <div className="container-custom">
          <Breadcrumb items={getCalculatorBreadcrumbs('keto-calculator')} />

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Left Column - Calculator UI */}
            <div className="w-full lg:w-2/3">
              <h1 className="text-3xl md:text-4xl font-bold mb-6">Keto / Low-Carb Calculator</h1>

              {/* Calculator Card */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8 relative">
                <div className="absolute top-4 right-4">
                  <button 
                    onClick={handleSave}
                    className="text-neutral-400 hover:text-primary transition-colors"
                    aria-label="Save this keto calculation"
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
                  </div>

                  {/* Keto Type Selection */}
                  <div className="mb-6">
                    <label htmlFor="keto-type" className="block text-sm font-medium text-neutral-700 mb-1">
                      Keto/Low-Carb Type
                    </label>
                    <select
                      id="keto-type"
                      value={useCustomMacros ? 'custom' : ketoType}
                      onChange={(e) => {
                        if (e.target.value === 'custom') {
                          setUseCustomMacros(true);
                        } else {
                          setUseCustomMacros(false);
                          setKetoType(e.target.value);
                        }
                      }}
                      className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                    >
                      {Object.entries(ketoPresets).map(([key, preset]) => (
                        <option key={key} value={key}>
                          {preset.name} ({preset.carbs}C/{preset.protein}P/{preset.fat}F)
                        </option>
                      ))}
                      <option value="custom">Custom</option>
                    </select>
                    {!useCustomMacros && (
                      <p className="text-sm text-neutral-600 mt-1">
                        {ketoPresets[ketoType as keyof typeof ketoPresets].description}
                      </p>
                    )}
                  </div>

                  {/* Custom Macros */}
                  {useCustomMacros && (
                    <div className="mb-6 p-4 bg-neutral-50 rounded-lg">
                      <h3 className="text-lg font-semibold mb-3">Custom Macro Distribution</h3>
                      <div className="grid grid-cols-3 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-neutral-700 mb-1">
                            Carbs (%)
                          </label>
                          <input
                            type="number"
                            value={customMacros.carbs}
                            onChange={(e) => setCustomMacros(prev => ({ ...prev, carbs: parseInt(e.target.value) || 0 }))}
                            min="2"
                            max="30"
                            className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-neutral-700 mb-1">
                            Protein (%)
                          </label>
                          <input
                            type="number"
                            value={customMacros.protein}
                            onChange={(e) => setCustomMacros(prev => ({ ...prev, protein: parseInt(e.target.value) || 0 }))}
                            min="10"
                            max="40"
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
                            min="50"
                            max="85"
                            className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                          />
                        </div>
                      </div>
                      <p className="text-sm text-neutral-600 mt-2">
                        Total: {customMacros.carbs + customMacros.protein + customMacros.fat}% 
                        {customMacros.carbs + customMacros.protein + customMacros.fat !== 100 && (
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
                    <div className="flex justify-between items-start mb-4">
                      <h2 className="text-2xl font-bold">Your Keto Macros</h2>
                      <div className="flex gap-2">
                        <button
                          onClick={handleShare}
                          className="text-neutral-400 hover:text-primary transition-colors"
                          aria-label="Share keto calculation"
                        >
                          <FiShare2 className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => window.print()}
                          className="text-neutral-400 hover:text-primary transition-colors"
                          aria-label="Print keto calculation"
                        >
                          <FiPrinter className="w-5 h-5" />
                        </button>
                      </div>
                    </div>

                    {/* Ketosis Status */}
                    <div className={`p-4 rounded-lg mb-6 ${results.isKetogenic ? 'bg-green-50 border border-green-200' : 'bg-yellow-50 border border-yellow-200'}`}>
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className={`text-lg font-semibold ${results.isKetogenic ? 'text-green-900' : 'text-yellow-900'}`}>
                            {results.ketoLevel}
                          </h3>
                          <p className={`text-sm ${results.isKetogenic ? 'text-green-700' : 'text-yellow-700'}`}>
                            {results.presetName} - {results.presetDescription}
                          </p>
                        </div>
                        <div className={`px-3 py-1 rounded-full text-sm font-medium ${results.isKetogenic ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                          {results.macros.carbs}% Carbs
                        </div>
                      </div>
                    </div>

                    {/* Daily Totals */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                      <div className="bg-primary/10 rounded-lg p-4">
                        <h3 className="text-lg font-semibold mb-2">Daily Calories</h3>
                        <p className="text-2xl font-bold text-primary">{results.targetCalories.toFixed(0)}</p>
                        <p className="text-sm text-neutral-600 mt-1">{results.calorieAdjustment}</p>
                      </div>

                      <div className="bg-red-50 rounded-lg p-4">
                        <h3 className="text-lg font-semibold mb-2 text-red-900">Net Carbs</h3>
                        <p className="text-2xl font-bold text-red-700">{results.netCarbGrams.toFixed(0)}g</p>
                        <p className="text-sm text-red-600">{results.macros.carbs}% of calories</p>
                      </div>

                      <div className="bg-blue-50 rounded-lg p-4">
                        <h3 className="text-lg font-semibold mb-2 text-blue-900">Protein</h3>
                        <p className="text-2xl font-bold text-blue-700">{results.proteinGrams.toFixed(0)}g</p>
                        <p className="text-sm text-blue-600">{results.proteinPerKg.toFixed(1)}g per kg</p>
                      </div>

                      <div className="bg-orange-50 rounded-lg p-4">
                        <h3 className="text-lg font-semibold mb-2 text-orange-900">Fat</h3>
                        <p className="text-2xl font-bold text-orange-700">{results.fatGrams.toFixed(0)}g</p>
                        <p className="text-sm text-orange-600">{results.macros.fat}% of calories</p>
                      </div>
                    </div>

                    {/* Detailed Breakdown */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                      <div className="bg-neutral-50 rounded-lg p-4">
                        <h3 className="text-lg font-semibold mb-3">Carbohydrate Breakdown</h3>
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span>Total Carbs:</span>
                            <span className="font-semibold">{results.carbGrams.toFixed(0)}g</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Net Carbs:</span>
                            <span className="font-semibold text-red-700">{results.netCarbGrams.toFixed(0)}g</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Fiber (est.):</span>
                            <span className="font-semibold">{results.fiberGrams.toFixed(0)}g</span>
                          </div>
                        </div>
                      </div>

                      <div className="bg-neutral-50 rounded-lg p-4">
                        <h3 className="text-lg font-semibold mb-3">Metabolic Info</h3>
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span>BMR:</span>
                            <span className="font-semibold">{results.bmr.toFixed(0)} cal/day</span>
                          </div>
                          <div className="flex justify-between">
                            <span>TDEE:</span>
                            <span className="font-semibold">{results.tdee.toFixed(0)} cal/day</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Fat %:</span>
                            <span className="font-semibold text-orange-700">{results.fatPercentage.toFixed(0)}%</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Keto Tips */}
                    <div className="p-4 bg-blue-50 rounded-lg">
                      <h3 className="font-semibold text-blue-900 mb-2">Keto Success Tips</h3>
                      <div className="text-blue-800 text-sm space-y-1">
                        <p>• Track net carbs (total carbs - fiber) to stay in ketosis</p>
                        <p>• Increase electrolytes (sodium, potassium, magnesium) especially in the first weeks</p>
                        <p>• Stay hydrated - drink plenty of water throughout the day</p>
                        <p>• Focus on whole foods: meat, fish, eggs, low-carb vegetables, healthy fats</p>
                        <p>• Be patient - it can take 2-4 weeks to become fully keto-adapted</p>
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex space-x-4 mt-6 pt-4 border-t border-neutral-200">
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

              {/* Information Section */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8">
                <div className="p-6">
                  <h2 className="text-2xl font-bold mb-4">About Ketogenic Diets</h2>
                  
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-lg font-semibold mb-2">What is Ketosis?</h3>
                      <p className="text-neutral-700">
                        Ketosis is a metabolic state where your body burns fat for fuel instead of carbohydrates. 
                        This happens when carbohydrate intake is very low (typically under 20-50g net carbs per day), 
                        forcing the body to produce ketones from fat breakdown.
                      </p>
                    </div>

                    <div>
                      <h3 className="text-lg font-semibold mb-2">Types of Ketogenic Diets</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <h4 className="font-semibold mb-1">Standard Keto (SKD)</h4>
                          <p className="text-sm text-neutral-700">5% carbs, 20% protein, 75% fat. Most common and well-researched approach.</p>
                        </div>
                        <div>
                          <h4 className="font-semibold mb-1">Targeted Keto (TKD)</h4>
                          <p className="text-sm text-neutral-700">Allows carbs around workouts. Good for active individuals.</p>
                        </div>
                        <div>
                          <h4 className="font-semibold mb-1">Cyclical Keto (CKD)</h4>
                          <p className="text-sm text-neutral-700">Includes high-carb refeed days. For advanced practitioners.</p>
                        </div>
                        <div>
                          <h4 className="font-semibold mb-1">High Protein Keto</h4>
                          <p className="text-sm text-neutral-700">More protein for muscle preservation. Good for weight loss.</p>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-lg font-semibold mb-2">Keto-Friendly Foods</h3>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <h4 className="font-semibold mb-1">Proteins</h4>
                          <ul className="text-sm text-neutral-700 space-y-1">
                            <li>• Meat, poultry, fish</li>
                            <li>• Eggs</li>
                            <li>• Full-fat dairy</li>
                            <li>• Nuts and seeds</li>
                          </ul>
                        </div>
                        <div>
                          <h4 className="font-semibold mb-1">Fats</h4>
                          <ul className="text-sm text-neutral-700 space-y-1">
                            <li>• Avocado and avocado oil</li>
                            <li>• Olive oil and olives</li>
                            <li>• Coconut oil and MCT oil</li>
                            <li>• Butter and ghee</li>
                          </ul>
                        </div>
                        <div>
                          <h4 className="font-semibold mb-1">Low-Carb Vegetables</h4>
                          <ul className="text-sm text-neutral-700 space-y-1">
                            <li>• Leafy greens</li>
                            <li>• Broccoli, cauliflower</li>
                            <li>• Zucchini, cucumber</li>
                            <li>• Bell peppers</li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-lg font-semibold mb-2">Foods to Avoid</h3>
                      <ul className="list-disc list-inside text-neutral-700 space-y-1">
                        <li>Grains (wheat, rice, oats, quinoa)</li>
                        <li>Sugar and sweetened foods</li>
                        <li>Most fruits (except small amounts of berries)</li>
                        <li>Starchy vegetables (potatoes, corn, peas)</li>
                        <li>Legumes (beans, lentils, chickpeas)</li>
                        <li>Most processed foods</li>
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
                    currentCalculatorId="keto-calculator" 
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

                {/* Keto Tips */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                  <h3 className="text-lg font-semibold mb-2">Keto Tips</h3>
                  <p className="text-sm text-neutral-600">
                    Start gradually by reducing carbs over 1-2 weeks. Stay hydrated and track your macros carefully. 
                    Focus on quality fats like avocados, nuts, and olive oil for optimal results.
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
  const calculator = calculatorsData.find(calc => calc.slug === 'keto-calculator');
  
  if (!calculator) {
    return {
      notFound: true,
    };
  }

  const relatedCalculators = calculatorsData
    .filter(calc => calc.category === 'fitness' && calc.slug !== 'keto-calculator')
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

export default KetoCalculator;