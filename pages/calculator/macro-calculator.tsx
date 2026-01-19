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

interface MacroCalculatorProps {
  calculator: Calculator;
  relatedCalculators: Calculator[];
  popularCalculators: Calculator[];
}

// Macro split presets
const macroPresets = {
  balanced: { protein: 25, carbs: 45, fat: 30, label: 'Balanced' },
  lowCarb: { protein: 30, carbs: 20, fat: 50, label: 'Low Carb' },
  highProtein: { protein: 40, carbs: 30, fat: 30, label: 'High Protein' },
  keto: { protein: 25, carbs: 5, fat: 70, label: 'Ketogenic' },
  endurance: { protein: 15, carbs: 65, fat: 20, label: 'Endurance' },
  cutting: { protein: 35, carbs: 35, fat: 30, label: 'Cutting' },
  bulking: { protein: 25, carbs: 50, fat: 25, label: 'Bulking' }
};

const MacroCalculator = ({ calculator, relatedCalculators, popularCalculators }: MacroCalculatorProps) => {
  // Auth and router hooks
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();
  
  // State for calculator inputs
  const [calories, setCalories] = useState<number>(2000);
  const [proteinPercent, setProteinPercent] = useState<number>(25);
  const [carbsPercent, setCarbsPercent] = useState<number>(45);
  const [fatPercent, setFatPercent] = useState<number>(30);
  const [preset, setPreset] = useState<string>('balanced');
  const [isCustom, setIsCustom] = useState<boolean>(false);
  const [macros, setMacros] = useState<any>(null);
  const [isCalculated, setIsCalculated] = useState<boolean>(false);

  // Calculate macros
  const calculateMacros = useCallback(() => {
    const proteinCalories = (calories * proteinPercent) / 100;
    const carbsCalories = (calories * carbsPercent) / 100;
    const fatCalories = (calories * fatPercent) / 100;

    const proteinGrams = proteinCalories / 4; // 4 calories per gram
    const carbsGrams = carbsCalories / 4; // 4 calories per gram
    const fatGrams = fatCalories / 9; // 9 calories per gram

    const calculatedMacros = {
      protein: {
        grams: proteinGrams,
        calories: proteinCalories,
        percent: proteinPercent
      },
      carbs: {
        grams: carbsGrams,
        calories: carbsCalories,
        percent: carbsPercent
      },
      fat: {
        grams: fatGrams,
        calories: fatCalories,
        percent: fatPercent
      },
      totalCalories: calories
    };

    setMacros(calculatedMacros);
    setIsCalculated(true);
  }, [calories, proteinPercent, carbsPercent, fatPercent]);

  // Handle preset change
  const handlePresetChange = (presetKey: string) => {
    if (presetKey === 'custom') {
      setIsCustom(true);
      setPreset('custom');
      return;
    }

    const selectedPreset = macroPresets[presetKey as keyof typeof macroPresets];
    if (selectedPreset) {
      setProteinPercent(selectedPreset.protein);
      setCarbsPercent(selectedPreset.carbs);
      setFatPercent(selectedPreset.fat);
      setPreset(presetKey);
      setIsCustom(false);
    }
  };

  // Handle manual percentage change
  const handlePercentChange = (macro: string, value: number) => {
    setIsCustom(true);
    setPreset('custom');
    
    if (macro === 'protein') {
      setProteinPercent(value);
    } else if (macro === 'carbs') {
      setCarbsPercent(value);
    } else if (macro === 'fat') {
      setFatPercent(value);
    }
  };

  // Auto-calculate on input change
  useEffect(() => {
    if (calories > 0) {
      calculateMacros();
    }
  }, [calculateMacros, calories]);

  // Check if percentages add up to 100
  const totalPercent = proteinPercent + carbsPercent + fatPercent;
  const isValidSplit = Math.abs(totalPercent - 100) < 0.1;

  // Refs for the result section and saved calculations
  const resultRef = useRef<HTMLDivElement>(null);
  const savedCalculationsRef = useRef<SavedCalculationsRef>(null);

  // Handle save action
  const handleSave = async () => {
    if (!isCalculated || !macros) {
      alert('Please calculate your macros first');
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
        calories,
        macros,
        preset: isCustom ? 'custom' : preset,
        proteinPercent,
        carbsPercent,
        fatPercent
      };

      const response = await fetch('/api/calculations/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          calculatorType: 'macro',
          calculationData,
          title: `Macros: ${calories} cal (P:${proteinPercent}% C:${carbsPercent}% F:${fatPercent}%)`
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
    if (isCalculated && macros) {
      const url = new URL(window.location.href);
      url.searchParams.set('calories', calories.toString());
      url.searchParams.set('protein', proteinPercent.toString());
      url.searchParams.set('carbs', carbsPercent.toString());
      url.searchParams.set('fat', fatPercent.toString());
      
      navigator.clipboard.writeText(url.toString())
        .then(() => alert('Link copied to clipboard!'))
        .catch(() => alert('Failed to copy link'));
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleLoadSavedCalculation = (calculation: any) => {
    const data = calculation.calculation_data || calculation;
    setCalories(data.calories || 2000);
    setProteinPercent(data.proteinPercent || 25);
    setCarbsPercent(data.carbsPercent || 45);
    setFatPercent(data.fatPercent || 30);
    setPreset(data.preset || 'custom');
    setIsCustom(data.preset === 'custom');
    setMacros(data.macros);
    setIsCalculated(true);
    
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>Macro Calculator - Macronutrient Split Calculator</title>
        <meta name="description" content="Calculate your daily macronutrient split (protein, carbs, fat) based on your calorie goals. Free macro calculator with preset ratios." />
        <link rel="canonical" href="https://calculatorhub.com/calculator/macro-calculator" />
      </Head>

      <Header calculators={calculatorsData as Calculator[]} />

      <main className="flex-grow pt-24 pb-16">
        <div className="container-custom">
          <Breadcrumb items={getCalculatorBreadcrumbs('macro-calculator')} />

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Left Column - Calculator UI */}
            <div className="w-full lg:w-2/3">
              <h1 className="text-3xl md:text-4xl font-bold mb-6">Macro Calculator</h1>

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
                  {/* Daily Calories Input */}
                  <div className="mb-6">
                    <label htmlFor="calories" className="block text-sm font-medium text-neutral-700 mb-1">
                      Daily Calories
                    </label>
                    <input
                      type="number"
                      id="calories"
                      value={calories}
                      onChange={(e) => setCalories(parseInt(e.target.value) || 0)}
                      min="800"
                      max="5000"
                      className="w-full p-3 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary text-lg"
                      placeholder="Enter your daily calorie goal"
                    />
                  </div>

                  {/* Preset Selection */}
                  <div className="mb-6">
                    <label className="block text-sm font-medium text-neutral-700 mb-2">
                      Macro Split Preset
                    </label>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                      {Object.entries(macroPresets).map(([key, presetData]) => (
                        <button
                          key={key}
                          onClick={() => handlePresetChange(key)}
                          className={`p-2 text-sm rounded border ${
                            !isCustom && preset === key
                              ? 'bg-primary text-white border-primary'
                              : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
                          }`}
                        >
                          {presetData.label}
                        </button>
                      ))}
                      <button
                        onClick={() => handlePresetChange('custom')}
                        className={`p-2 text-sm rounded border ${
                          isCustom
                            ? 'bg-primary text-white border-primary'
                            : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
                        }`}
                      >
                        Custom
                      </button>
                    </div>
                  </div>

                  {/* Macro Percentages */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                    {/* Protein */}
                    <div>
                      <label htmlFor="protein" className="block text-sm font-medium text-neutral-700 mb-1">
                        Protein (%)
                      </label>
                      <input
                        type="number"
                        id="protein"
                        value={proteinPercent}
                        onChange={(e) => handlePercentChange('protein', parseFloat(e.target.value) || 0)}
                        min="5"
                        max="60"
                        step="1"
                        className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                      />
                    </div>

                    {/* Carbs */}
                    <div>
                      <label htmlFor="carbs" className="block text-sm font-medium text-neutral-700 mb-1">
                        Carbs (%)
                      </label>
                      <input
                        type="number"
                        id="carbs"
                        value={carbsPercent}
                        onChange={(e) => handlePercentChange('carbs', parseFloat(e.target.value) || 0)}
                        min="5"
                        max="80"
                        step="1"
                        className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                      />
                    </div>

                    {/* Fat */}
                    <div>
                      <label htmlFor="fat" className="block text-sm font-medium text-neutral-700 mb-1">
                        Fat (%)
                      </label>
                      <input
                        type="number"
                        id="fat"
                        value={fatPercent}
                        onChange={(e) => handlePercentChange('fat', parseFloat(e.target.value) || 0)}
                        min="10"
                        max="80"
                        step="1"
                        className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                      />
                    </div>
                  </div>

                  {/* Total Percentage Validation */}
                  <div className="mb-4">
                    <div className={`text-sm ${isValidSplit ? 'text-green-600' : 'text-red-600'}`}>
                      Total: {totalPercent.toFixed(1)}% 
                      {!isValidSplit && ' (Should equal 100%)'}
                      {isValidSplit && ' ✓'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Results */}
              {isCalculated && macros && isValidSplit && (
                <div ref={resultRef} className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8">
                  <div className="p-6">
                    <div className="mb-4">
                      <h2 className="text-2xl font-bold">Your Macro Breakdown</h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                      {/* Protein */}
                      <div className="bg-blue-50 rounded-lg p-4">
                        <h3 className="text-lg font-semibold mb-2 text-blue-900">Protein</h3>
                        <p className="text-2xl font-bold text-blue-700">{macros.protein.grams.toFixed(0)}g</p>
                        <p className="text-sm text-blue-600">{macros.protein.calories.toFixed(0)} calories</p>
                        <p className="text-sm text-blue-600">{macros.protein.percent}% of total</p>
                      </div>

                      {/* Carbs */}
                      <div className="bg-green-50 rounded-lg p-4">
                        <h3 className="text-lg font-semibold mb-2 text-green-900">Carbohydrates</h3>
                        <p className="text-2xl font-bold text-green-700">{macros.carbs.grams.toFixed(0)}g</p>
                        <p className="text-sm text-green-600">{macros.carbs.calories.toFixed(0)} calories</p>
                        <p className="text-sm text-green-600">{macros.carbs.percent}% of total</p>
                      </div>

                      {/* Fat */}
                      <div className="bg-orange-50 rounded-lg p-4">
                        <h3 className="text-lg font-semibold mb-2 text-orange-900">Fat</h3>
                        <p className="text-2xl font-bold text-orange-700">{macros.fat.grams.toFixed(0)}g</p>
                        <p className="text-sm text-orange-600">{macros.fat.calories.toFixed(0)} calories</p>
                        <p className="text-sm text-orange-600">{macros.fat.percent}% of total</p>
                      </div>
                    </div>

                    {/* Visual Breakdown */}
                    <div className="mb-6">
                      <h3 className="text-lg font-semibold mb-2">Visual Breakdown</h3>
                      <div className="w-full bg-neutral-200 rounded-full h-6 flex overflow-hidden">
                        <div 
                          className="bg-blue-500 h-full flex items-center justify-center text-white text-xs font-medium"
                          style={{ width: `${macros.protein.percent}%` }}
                        >
                          {macros.protein.percent >= 15 && `P ${macros.protein.percent}%`}
                        </div>
                        <div 
                          className="bg-green-500 h-full flex items-center justify-center text-white text-xs font-medium"
                          style={{ width: `${macros.carbs.percent}%` }}
                        >
                          {macros.carbs.percent >= 15 && `C ${macros.carbs.percent}%`}
                        </div>
                        <div 
                          className="bg-orange-500 h-full flex items-center justify-center text-white text-xs font-medium"
                          style={{ width: `${macros.fat.percent}%` }}
                        >
                          {macros.fat.percent >= 15 && `F ${macros.fat.percent}%`}
                        </div>
                      </div>
                    </div>

                    <div className="p-4 bg-blue-50 rounded-lg">
                      <h3 className="font-semibold text-blue-900 mb-2">Daily Target Summary</h3>
                      <p className="text-blue-800 text-sm">
                        <strong>Total Calories:</strong> {macros.totalCalories} | 
                        <strong> Protein:</strong> {macros.protein.grams.toFixed(0)}g | 
                        <strong> Carbs:</strong> {macros.carbs.grams.toFixed(0)}g | 
                        <strong> Fat:</strong> {macros.fat.grams.toFixed(0)}g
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
                  <h2 className="text-2xl font-bold mb-4">About Macronutrients</h2>
                  
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-lg font-semibold mb-2">What are Macronutrients?</h3>
                      <p className="text-neutral-700">
                        Macronutrients are the three main nutrients your body needs in large amounts: protein, carbohydrates, and fat. Each provides energy (calories) and serves specific functions in your body.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <h4 className="font-semibold text-blue-900 mb-1">Protein (4 cal/g)</h4>
                        <ul className="text-sm text-neutral-700 space-y-1">
                          <li>• Builds and repairs muscle</li>
                          <li>• Supports immune function</li>
                          <li>• Helps with satiety</li>
                          <li>• Sources: meat, fish, eggs, beans</li>
                        </ul>
                      </div>

                      <div>
                        <h4 className="font-semibold text-green-900 mb-1">Carbohydrates (4 cal/g)</h4>
                        <ul className="text-sm text-neutral-700 space-y-1">
                          <li>• Primary energy source</li>
                          <li>• Fuels brain and muscles</li>
                          <li>• Supports recovery</li>
                          <li>• Sources: grains, fruits, vegetables</li>
                        </ul>
                      </div>

                      <div>
                        <h4 className="font-semibold text-orange-900 mb-1">Fat (9 cal/g)</h4>
                        <ul className="text-sm text-neutral-700 space-y-1">
                          <li>• Hormone production</li>
                          <li>• Vitamin absorption</li>
                          <li>• Long-term energy</li>
                          <li>• Sources: oils, nuts, avocado</li>
                        </ul>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-lg font-semibold mb-2">Common Macro Ratios</h3>
                      <ul className="list-disc list-inside text-neutral-700 space-y-1">
                        <li><strong>Balanced:</strong> 25% protein, 45% carbs, 30% fat - General health and fitness</li>
                        <li><strong>Low Carb:</strong> 30% protein, 20% carbs, 50% fat - Weight loss focus</li>
                        <li><strong>High Protein:</strong> 40% protein, 30% carbs, 30% fat - Muscle building</li>
                        <li><strong>Ketogenic:</strong> 25% protein, 5% carbs, 70% fat - Ketosis state</li>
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
                    currentCalculatorId="macro-calculator" 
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
                  calculatorType="macro"
                  onLoad={handleLoadSavedCalculation}
                />

                {/* Units Note */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                  <h3 className="text-lg font-semibold mb-2">About Units</h3>
                  <p className="text-sm text-neutral-600">
                    All calculations are based on calories and percentages. Protein and carbohydrates provide 4 calories per gram, while fat provides 9 calories per gram.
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
  const calculator = calculatorsData.find(calc => calc.slug === 'macro-calculator');
  
  if (!calculator) {
    return {
      notFound: true,
    };
  }

  const relatedCalculators = calculatorsData
    .filter(calc => calc.category === 'fitness' && calc.slug !== 'macro-calculator')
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

export default MacroCalculator;