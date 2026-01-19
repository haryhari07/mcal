import { useState, useEffect, useRef } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { GetStaticProps } from 'next';
import { FiPrinter, FiSave, FiShare2, FiBookmark, FiActivity, FiClock, FiZap } from 'react-icons/fi';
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

interface CalorieExerciseCalculatorProps {
  calculator: Calculator;
  relatedCalculators: Calculator[];
  popularCalculators: Calculator[];
}

interface ExerciseData {
  name: string;
  metValue: number;
  icon: string;
  category: string;
}

const CalorieExerciseCalculator = ({ calculator, relatedCalculators, popularCalculators }: CalorieExerciseCalculatorProps) => {
  // Auth and router hooks
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();
  
  // State for calculator inputs
  const [calories, setCalories] = useState<number>(0);
  const [weight, setWeight] = useState<number>(0);
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lbs'>('kg');
  const [selectedExercise, setSelectedExercise] = useState<string>('running');
  
  // Results state
  const [exerciseResults, setExerciseResults] = useState<Array<{
    exercise: string;
    duration: number;
    category: string;
    icon: string;
  }>>([]);
  const [isCalculated, setIsCalculated] = useState<boolean>(false);

  // Exercise data with MET values (Metabolic Equivalent of Task)
  const exercises: ExerciseData[] = [
    { name: 'Running (6 mph)', metValue: 9.8, icon: '🏃‍♂️', category: 'Cardio' },
    { name: 'Running (8 mph)', metValue: 11.8, icon: '🏃‍♀️', category: 'Cardio' },
    { name: 'Walking (3.5 mph)', metValue: 4.3, icon: '🚶‍♂️', category: 'Cardio' },
    { name: 'Walking (4.5 mph)', metValue: 5.3, icon: '🚶‍♀️', category: 'Cardio' },
    { name: 'Cycling (12-14 mph)', metValue: 8.0, icon: '🚴‍♂️', category: 'Cardio' },
    { name: 'Cycling (16-19 mph)', metValue: 12.0, icon: '🚴‍♀️', category: 'Cardio' },
    { name: 'Swimming (moderate)', metValue: 5.8, icon: '🏊‍♂️', category: 'Cardio' },
    { name: 'Swimming (vigorous)', metValue: 9.8, icon: '🏊‍♀️', category: 'Cardio' },
    { name: 'Jump Rope', metValue: 12.3, icon: '🪢', category: 'Cardio' },
    { name: 'Rowing Machine', metValue: 7.0, icon: '🚣‍♂️', category: 'Cardio' },
    { name: 'Elliptical', metValue: 5.0, icon: '⚡', category: 'Cardio' },
    { name: 'Stair Climbing', metValue: 8.8, icon: '🪜', category: 'Cardio' },
    { name: 'Weight Training', metValue: 6.0, icon: '🏋️‍♂️', category: 'Strength' },
    { name: 'Bodyweight Exercises', metValue: 5.0, icon: '💪', category: 'Strength' },
    { name: 'Yoga (Hatha)', metValue: 2.5, icon: '🧘‍♀️', category: 'Flexibility' },
    { name: 'Yoga (Vinyasa)', metValue: 3.0, icon: '🧘‍♂️', category: 'Flexibility' },
    { name: 'Pilates', metValue: 3.0, icon: '🤸‍♀️', category: 'Flexibility' },
    { name: 'Dancing', metValue: 4.8, icon: '💃', category: 'Fun' },
    { name: 'Basketball', metValue: 6.5, icon: '🏀', category: 'Sports' },
    { name: 'Tennis', metValue: 7.3, icon: '🎾', category: 'Sports' },
    { name: 'Soccer', metValue: 7.0, icon: '⚽', category: 'Sports' },
    { name: 'Golf (walking)', metValue: 4.8, icon: '⛳', category: 'Sports' },
    { name: 'Hiking', metValue: 6.0, icon: '🥾', category: 'Outdoor' },
    { name: 'Rock Climbing', metValue: 8.0, icon: '🧗‍♂️', category: 'Outdoor' }
  ];

  // Convert weight to kg if needed
  const getWeightInKg = () => {
    return weightUnit === 'kg' ? weight : weight * 0.453592;
  };

  // Calculate calories burned per minute for an exercise
  const calculateCaloriesPerMinute = (metValue: number, weightKg: number) => {
    return (metValue * weightKg * 3.5) / 200;
  };

  // Calculate exercise duration needed to burn specified calories
  const calculateExerciseDuration = () => {
    if (!calories || !weight) return;

    const weightKg = getWeightInKg();
    const results: Array<{
      exercise: string;
      duration: number;
      category: string;
      icon: string;
    }> = [];

    exercises.forEach(exercise => {
      const caloriesPerMinute = calculateCaloriesPerMinute(exercise.metValue, weightKg);
      const durationMinutes = calories / caloriesPerMinute;
      
      results.push({
        exercise: exercise.name,
        duration: durationMinutes,
        category: exercise.category,
        icon: exercise.icon
      });
    });

    // Sort by duration (shortest first)
    results.sort((a, b) => a.duration - b.duration);

    setExerciseResults(results);
    setIsCalculated(true);
  };

  // Ref for the result section
  const resultRef = useRef<HTMLDivElement>(null);

  // Handle print, save, and share actions
  const handlePrint = () => {
    window.print();
  };

  const handleSave = async () => {
    if (!isCalculated) {
      alert('Please calculate first');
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
        calories,
        weight,
        weightUnit,
        selectedExercise,
        exerciseResults,
        calculatedAt: new Date().toISOString()
      };

      const response = await fetch('/api/calculations/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          calculatorType: 'calorie-to-exercise-converter',
          calculationData,
          title: `Burn ${calories} calories - Exercise Duration`
        })
      });

      const result = await response.json();

      if (response.ok) {
        alert('Calculation saved successfully!');
        // Note: SavedCalculations component will automatically refresh on next load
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
    if (isCalculated && calories) {
      const url = new URL(window.location.href);
      url.searchParams.set('calories', calories.toString());
      url.searchParams.set('weight', weight.toString());
      url.searchParams.set('weightUnit', weightUnit);
      
      // Copy to clipboard
      navigator.clipboard.writeText(url.toString())
        .then(() => alert('Link copied to clipboard!'))
        .catch(() => alert('Failed to copy link'));
    }
  };

  // Format duration for display
  const formatDuration = (minutes: number) => {
    if (minutes < 60) {
      return `${Math.round(minutes)} min`;
    } else {
      const hours = Math.floor(minutes / 60);
      const remainingMinutes = Math.round(minutes % 60);
      return `${hours}h ${remainingMinutes}m`;
    }
  };

  // Handle loading a saved calculation
  const handleLoadSavedCalculation = (calculation: any) => {
    // Set the values from saved calculation
    setCalories(calculation.calories || 0);
    setWeight(calculation.weight || 0);
    setWeightUnit(calculation.weightUnit || 'kg');
    setSelectedExercise(calculation.selectedExercise || 'running');
    
    // Set results if available
    if (calculation.exerciseResults) {
      setExerciseResults(calculation.exerciseResults);
      setIsCalculated(true);
    }
    
    // Scroll to calculator
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Group exercises by category
  const groupedResults = exerciseResults.reduce((acc, result) => {
    if (!acc[result.category]) {
      acc[result.category] = [];
    }
    acc[result.category].push(result);
    return acc;
  }, {} as Record<string, typeof exerciseResults>);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>Calorie to Exercise Converter Calculator | Modern Calculator</title>
        <meta name="description" content="Find out how long you need to exercise to burn specific calories. Convert calories to exercise duration for running, walking, cycling, and more." />
        <meta name="keywords" content="calorie to exercise converter, exercise duration calculator, calories burned, workout time calculator, fitness calculator" />
        <link rel="canonical" href="https://calculatorhub.com/calculator/calorie-to-exercise-converter" />
        <link rel="icon" href="/favicon.svg" />
      </Head>

      <Header calculators={calculatorsData as Calculator[]} />

      <main className="flex-grow pt-24 pb-16">
        <div className="container-custom">
          {/* Breadcrumb Navigation */}
          <Breadcrumb 
            items={getCalculatorBreadcrumbs('calorie-to-exercise-converter')} 
          />

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Left Column - Calculator UI */}
            <div className="w-full lg:w-2/3">
              <h1 className="text-3xl md:text-4xl font-bold mb-6">Calorie to Exercise Converter</h1>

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
                      className={`px-4 py-3 text-sm font-medium ${weightUnit === 'kg' ? 'text-primary border-b-2 border-primary' : 'text-neutral-600 hover:text-primary'}`}
                      onClick={() => setWeightUnit('kg')}
                    >
                      Metric (kg)
                    </button>
                    <button
                      className={`px-4 py-3 text-sm font-medium ${weightUnit === 'lbs' ? 'text-primary border-b-2 border-primary' : 'text-neutral-600 hover:text-primary'}`}
                      onClick={() => setWeightUnit('lbs')}
                    >
                      Imperial (lbs)
                    </button>
                  </div>
                </div>

                {/* Calculator Form */}
                <div className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    {/* Calories Input */}
                    <div className="md:col-span-2">
                      <label htmlFor="calories" className="block text-sm font-medium text-neutral-700 mb-1">
                        Calories to Burn
                      </label>
                      <input
                        type="number"
                        id="calories"
                        value={calories || ''}
                        onChange={(e) => setCalories(Number(e.target.value))}
                        min="1"
                        max="5000"
                        className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                        placeholder="Enter calories (e.g., 300)"
                      />
                    </div>

                    {/* Weight Input */}
                    <div className="md:col-span-2">
                      <label htmlFor="weight" className="block text-sm font-medium text-neutral-700 mb-1">
                        Your Weight
                      </label>
                      <div className="flex items-center">
                        <input
                          type="number"
                          id="weight"
                          value={weight || ''}
                          onChange={(e) => setWeight(Number(e.target.value))}
                          min="1"
                          max="500"
                          step="0.1"
                          className="w-full p-2 border border-neutral-300 rounded-l focus:ring-2 focus:ring-primary focus:border-primary"
                          placeholder={`Weight in ${weightUnit}`}
                        />
                        <span className="bg-neutral-100 px-3 py-2 border border-l-0 border-neutral-300 rounded-r">
                          {weightUnit}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Calculate Button */}
                  <div className="mt-6 sticky bottom-0 bg-white py-4">
                    <button
                      onClick={calculateExerciseDuration}
                      disabled={!calories || !weight}
                      className="w-full btn-primary py-3"
                    >
                      Calculate Exercise Duration
                    </button>
                  </div>

                  {/* Results Panel */}
                  {isCalculated && exerciseResults.length > 0 && (
                    <div ref={resultRef} className="mt-8 p-6 bg-primary-light rounded-lg">
                      <h3 className="text-xl font-semibold mb-2">Your Results</h3>
                      <div className="text-lg font-bold text-primary mb-4">
                        Exercise Duration to Burn {calories} Calories
                      </div>

                      <div className="space-y-4">
                        {Object.entries(groupedResults).map(([category, exercises]) => (
                          <div key={category} className="bg-white p-4 rounded-lg">
                            <h4 className="font-semibold text-primary mb-3">{category}</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              {exercises.slice(0, 6).map((result, index) => (
                                <div key={index} className="flex items-center justify-between p-2 bg-neutral-50 rounded">
                                  <div className="flex items-center">
                                    <span className="text-lg mr-2">{result.icon}</span>
                                    <span className="text-sm">{result.exercise}</span>
                                  </div>
                                  <span className="text-primary font-bold text-sm">
                                    {formatDuration(result.duration)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Quick Comparison */}
                      <div className="mt-4 p-4 bg-white rounded-lg">
                        <h4 className="font-semibold mb-3">Quick Comparison</h4>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                          <div>
                            <div className="text-2xl mb-1">🏃‍♂️</div>
                            <div className="font-medium">Fastest</div>
                            <div className="text-sm text-neutral-600">
                              {exerciseResults[0]?.exercise}: {formatDuration(exerciseResults[0]?.duration)}
                            </div>
                          </div>
                          <div>
                            <div className="text-2xl mb-1">🚶‍♂️</div>
                            <div className="font-medium">Moderate</div>
                            <div className="text-sm text-neutral-600">
                              Walking: {formatDuration(exerciseResults.find(r => r.exercise.includes('Walking'))?.duration || 0)}
                            </div>
                          </div>
                          <div>
                            <div className="text-2xl mb-1">🧘‍♀️</div>
                            <div className="font-medium">Gentle</div>
                            <div className="text-sm text-neutral-600">
                              Yoga: {formatDuration(exerciseResults.find(r => r.exercise.includes('Yoga'))?.duration || 0)}
                            </div>
                          </div>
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
                          onClick={handleShare}
                          className="flex items-center text-sm text-neutral-600 hover:text-primary transition-colors"
                        >
                          <FiShare2 className="mr-1" /> Share
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Educational Content */}
                <div className="mt-8 p-6 bg-blue-50 rounded-lg border border-blue-200">
                  <h3 className="text-lg font-bold mb-4 text-blue-900">Understanding Exercise & Calories</h3>
                  <div className="space-y-3 text-blue-800">
                    <p>
                      <strong>MET Values:</strong> Metabolic Equivalent of Task measures energy expenditure. Higher MET = more calories burned per minute.
                    </p>
                    <p>
                      <strong>Weight Impact:</strong> Heavier individuals burn more calories doing the same exercise due to increased energy requirements.
                    </p>
                    <p>
                      <strong>Intensity Matters:</strong> Higher intensity exercises burn calories faster but may be harder to sustain for long periods.
                    </p>
                    <p>
                      <strong>Individual Variation:</strong> Actual calories burned can vary based on fitness level, age, gender, and exercise efficiency.
                    </p>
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
                    currentCalculatorId="calorie-to-exercise-converter" 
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
                    Save your calculation to access it later. Your data is stored securely.
                  </p>
                </div>

                {/* Saved Calculations */}
                <SavedCalculations 
                  className="mb-6"
                  calculatorType="calorie-to-exercise-converter"
                  onLoad={handleLoadSavedCalculation}
                />

                {/* Units Note */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                  <h3 className="text-lg font-semibold mb-2">About Units</h3>
                  <p className="text-sm text-neutral-600">
                    This calculator supports both metric (kg) and imperial (lbs) weight units. 
                    Calories are measured in kilocalories (kcal), commonly referred to as &quot;calories&quot; in nutrition.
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
  const calculator = calculatorsData.find(calc => calc.slug === 'calorie-to-exercise-converter');
  
  if (!calculator) {
    return { notFound: true };
  }

  const relatedCalculatorSlugs = [
    'calorie-calculator', 'bmi-calculator', 'body-fat-percentage-calculator',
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

export default CalorieExerciseCalculator;
