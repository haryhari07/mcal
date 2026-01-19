import { useState, useEffect, useCallback, useMemo } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { GetStaticProps } from 'next';
import { FiPrinter, FiSave, FiShare2, FiBookmark, FiActivity, FiTarget, FiUser, FiDownload } from 'react-icons/fi';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import Breadcrumb from '../../components/Breadcrumb';
import RelatedCalculators from '../../components/RelatedCalculators';
import CalorieChart from '../../components/CalorieChart';
import SavedCalorieCalculations, { SavedCalorieCalculation } from '../../components/SavedCalorieCalculations';
import { Calculator } from '../../types';
import calculatorsData from '../../data/calculators.json';
import { getCategoriesWithCounts } from '../../utils/categories';
import { getPopularCalculators } from '../../utils/search';
import { getCalculatorBreadcrumbs } from '../../utils/navigation';

interface CalorieCalculatorProps {
  calculators: Calculator[];
  relatedCalculators: Calculator[];
  categories: any[];
  popularCalculators: Calculator[];
}

const CalorieCalculator: React.FC<CalorieCalculatorProps> = ({ 
  calculators,
  relatedCalculators,
  categories,
  popularCalculators
}) => {
  // State for calculator inputs
  const [age, setAge] = useState<number>(30);
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [weight, setWeight] = useState<number>(70); // in kg
  const [height, setHeight] = useState<number>(170); // in cm
  const [activityLevel, setActivityLevel] = useState<string>('moderate');
  const [goal, setGoal] = useState<string>('maintain');
  
  // State for calculation results
  const [bmr, setBmr] = useState<number>(0);
  const [tdee, setTdee] = useState<number>(0);
  const [targetCalories, setTargetCalories] = useState<number>(0);
  const [proteinNeeds, setProteinNeeds] = useState<number>(0);
  const [carbNeeds, setCarbNeeds] = useState<number>(0);
  const [fatNeeds, setFatNeeds] = useState<number>(0);
  const [proteinCalories, setProteinCalories] = useState<number>(0);
  const [carbCalories, setCarbCalories] = useState<number>(0);
  const [fatCalories, setFatCalories] = useState<number>(0);
  
  // State for save functionality
  const [showSaveModal, setShowSaveModal] = useState<boolean>(false);
  const [calculationName, setCalculationName] = useState<string>('');

  // Activity level multipliers
  const activityMultipliers = useMemo(() => ({
    sedentary: 1.2, // Little or no exercise
    light: 1.375, // Light exercise 1-3 days/week
    moderate: 1.55, // Moderate exercise 3-5 days/week
    active: 1.725, // Hard exercise 6-7 days/week
    veryActive: 1.9 // Very hard exercise & physical job or 2x training
  }), []);

  // Goal adjustments
  const goalAdjustments = useMemo(() => ({
    lose: -500, // Calorie deficit for weight loss
    maintain: 0, // Maintain current weight
    gain: 500 // Calorie surplus for weight gain
  }), []);

  // Calculate BMR using Mifflin-St Jeor Equation
  const calculateBMR = useCallback(() => {
    let result = 0;
    if (gender === 'male') {
      result = 10 * weight + 6.25 * height - 5 * age + 5;
    } else {
      result = 10 * weight + 6.25 * height - 5 * age - 161;
    }
    return Math.round(result);
  }, [gender, weight, height, age]);

  // Calculate TDEE (Total Daily Energy Expenditure)
  const calculateTDEE = useCallback((bmr: number) => {
    return Math.round(bmr * activityMultipliers[activityLevel as keyof typeof activityMultipliers]);
  }, [activityLevel, activityMultipliers]);

  // Calculate target calories based on goal
  const calculateTargetCalories = useCallback((tdee: number) => {
    return Math.round(tdee + goalAdjustments[goal as keyof typeof goalAdjustments]);
  }, [goal, goalAdjustments]);

  // Calculate macronutrient needs
  const calculateMacros = (targetCalories: number) => {
    // Protein: 30% of calories (4 calories per gram)
    const proteinPercent = 0.3;
    const proteinCalories = targetCalories * proteinPercent;
    const protein = Math.round(proteinCalories / 4);
    
    // Carbs: 40% of calories (4 calories per gram)
    const carbPercent = 0.4;
    const carbCalories = targetCalories * carbPercent;
    const carbs = Math.round(carbCalories / 4);
    
    // Fat: 30% of calories (9 calories per gram)
    const fatPercent = 0.3;
    const fatCalories = targetCalories * fatPercent;
    const fat = Math.round(fatCalories / 9);
    
    return { 
      protein, 
      carbs, 
      fat, 
      proteinCalories: Math.round(proteinCalories),
      carbCalories: Math.round(carbCalories),
      fatCalories: Math.round(fatCalories)
    };
  };

  // Calculate calories function for button
  const calculateCalories = useCallback(() => {
    const calculatedBMR = calculateBMR();
    const calculatedTDEE = calculateTDEE(calculatedBMR);
    const calculatedTargetCalories = calculateTargetCalories(calculatedTDEE);
    const macros = calculateMacros(calculatedTargetCalories);
    
    setBmr(calculatedBMR);
    setTdee(calculatedTDEE);
    setTargetCalories(calculatedTargetCalories);
    setProteinNeeds(macros.protein);
    setCarbNeeds(macros.carbs);
    setFatNeeds(macros.fat);
    setProteinCalories(macros.proteinCalories);
    setCarbCalories(macros.carbCalories);
    setFatCalories(macros.fatCalories);
  }, [calculateBMR, calculateTDEE, calculateTargetCalories]);

  // Perform calculations when inputs change
  useEffect(() => {
    calculateCalories();
  }, [calculateCalories]);

  // Handle saving calculation
  const handleSave = () => {
    if (bmr === 0 || targetCalories === 0) {
      alert('Please calculate your calorie needs first before saving.');
      return;
    }

    // Generate default name
    const defaultName = `${targetCalories} cal/day - ${gender}, ${age}y (${new Date().toLocaleDateString()})`;
    setCalculationName(defaultName);
    setShowSaveModal(true);
  };

  // Handle save confirmation
  const handleSaveConfirm = () => {
    try {
      const savedCalculation: SavedCalorieCalculation = {
        date: new Date().toISOString(),
        name: calculationName.trim() || `${targetCalories} cal/day - ${gender}, ${age}y`,
        age,
        gender,
        weight,
        height,
        activityLevel,
        goal,
        bmr,
        tdee,
        targetCalories,
        proteinNeeds,
        carbNeeds,
        fatNeeds
      };
      
      // Get existing saved calculations or initialize empty array
      const existingSaved = localStorage.getItem('savedCalorieCalculations');
      let savedCalculations = [];
      
      if (existingSaved) {
        try {
          savedCalculations = JSON.parse(existingSaved);
        } catch (parseError) {
          console.error('Error parsing existing saved calculations:', parseError);
          savedCalculations = [];
        }
      }
      
      // Limit to maximum 20 saved calculations
      if (savedCalculations.length >= 20) {
        savedCalculations = savedCalculations.slice(-19);
      }
      
      // Add new calculation and save back to localStorage
      savedCalculations.push(savedCalculation);
      localStorage.setItem('savedCalorieCalculations', JSON.stringify(savedCalculations));
      
      setShowSaveModal(false);
      setCalculationName('');
      alert('Calculation saved successfully!');
    } catch (error) {
      console.error('Error saving calculation:', error);
      alert('Failed to save calculation. Please try again.');
    }
  };

  // Handle loading a saved calculation
  const handleLoadSavedCalculation = (calculation: SavedCalorieCalculation) => {
    setAge(calculation.age);
    setGender(calculation.gender);
    setWeight(calculation.weight);
    setHeight(calculation.height);
    setActivityLevel(calculation.activityLevel);
    setGoal(calculation.goal);
    setBmr(calculation.bmr);
    setTdee(calculation.tdee);
    setTargetCalories(calculation.targetCalories);
    setProteinNeeds(calculation.proteinNeeds);
    setCarbNeeds(calculation.carbNeeds);
    setFatNeeds(calculation.fatNeeds);
    
    // Calculate calories for display
    const macros = calculateMacros(calculation.targetCalories);
    setProteinCalories(macros.proteinCalories);
    setCarbCalories(macros.carbCalories);
    setFatCalories(macros.fatCalories);
    
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Handle CSV export
  const handleExportCSV = () => {
    if (bmr === 0 || targetCalories === 0) {
      alert('Please calculate your calorie needs first before exporting.');
      return;
    }

    const csvData = [
      ['Calorie Calculation Results'],
      [''],
      ['Personal Information'],
      ['Age', `${age} years`],
      ['Gender', gender],
      ['Weight', `${weight} kg`],
      ['Height', `${height} cm`],
      ['Activity Level', activityLevel],
      ['Goal', goal],
      [''],
      ['Calculation Results'],
      ['Basal Metabolic Rate (BMR)', `${bmr} calories/day`],
      ['Total Daily Energy Expenditure (TDEE)', `${tdee} calories/day`],
      ['Target Daily Calories', `${targetCalories} calories/day`],
      [''],
      ['Macronutrient Breakdown'],
      ['Protein', `${proteinNeeds}g (${proteinCalories} calories)`],
      ['Carbohydrates', `${carbNeeds}g (${carbCalories} calories)`],
      ['Fat', `${fatNeeds}g (${fatCalories} calories)`],
      [''],
      ['Generated on', new Date().toLocaleString()]
    ];

    const csvContent = csvData.map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `calorie-calculation-${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  // Handle PDF export (print)
  const handleExportPDF = () => {
    if (bmr === 0 || targetCalories === 0) {
      alert('Please calculate your calorie needs first before exporting.');
      return;
    }
    window.print();
  };

  // Handle print
  const handlePrint = () => {
    window.print();
  };

  // Handle share
  const handleShare = () => {
    if (bmr > 0 && targetCalories > 0) {
      const url = new URL(window.location.href);
      url.searchParams.set('age', age.toString());
      url.searchParams.set('gender', gender);
      url.searchParams.set('weight', weight.toString());
      url.searchParams.set('height', height.toString());
      url.searchParams.set('activityLevel', activityLevel);
      url.searchParams.set('goal', goal);
      
      navigator.clipboard.writeText(url.toString())
        .then(() => alert('Link copied to clipboard!'))
        .catch(() => alert('Failed to copy link'));
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>Calorie Calculator - Calculate Your Daily Calorie Needs</title>
        <meta name="description" content="Calculate your daily calorie needs based on your age, gender, weight, height, and activity level. Get personalized macronutrient recommendations." />
        <link rel="canonical" href="https://calculatorhub.com/calculator/calorie-calculator" />
      </Head>

      <Header calculators={calculators} />

      <main className="flex-grow pt-24 pb-16">
        <div className="container-custom">
          {/* Breadcrumb Navigation */}
          <Breadcrumb items={getCalculatorBreadcrumbs('calorie-calculator')} />

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Left Column - Calculator UI */}
            <div className="w-full lg:w-2/3">
              <h1 className="text-3xl md:text-4xl font-bold mb-6 text-neutral-800">Calorie Calculator</h1>
              <p className="text-neutral-600 mb-8">Calculate your daily calorie needs based on your personal information and activity level.</p>

              {/* Calculator Card */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8 relative">
                <div className="absolute top-4 right-4">
                  <button 
                    className="text-neutral-400 hover:text-primary transition-colors"
                    aria-label="Save this calculation"
                  >
                    <FiBookmark className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    {/* Age Input */}
                    <div>
                      <label htmlFor="age" className="block text-sm font-medium text-neutral-700 mb-1">
                        Age (years)
                      </label>
                      <input
                        type="number"
                        id="age"
                        value={age}
                        onChange={(e) => setAge(Number(e.target.value))}
                        min="15"
                        max="100"
                        className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                      />
                    </div>

                    {/* Gender Selection */}
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-1">
                        Gender
                      </label>
                      <div className="flex border border-neutral-300 rounded overflow-hidden">
                        <button
                          type="button"
                          className={`flex-1 py-2 px-4 text-center transition-colors ${gender === 'male' ? 'bg-primary text-white' : 'bg-white text-neutral-700 hover:bg-neutral-50'}`}
                          onClick={() => setGender('male')}
                        >
                          Male
                        </button>
                        <button
                          type="button"
                          className={`flex-1 py-2 px-4 text-center transition-colors ${gender === 'female' ? 'bg-primary text-white' : 'bg-white text-neutral-700 hover:bg-neutral-50'}`}
                          onClick={() => setGender('female')}
                        >
                          Female
                        </button>
                      </div>
                    </div>

                    {/* Weight Input */}
                    <div>
                      <label htmlFor="weight" className="block text-sm font-medium text-neutral-700 mb-1">
                        Weight
                      </label>
                      <div className="flex items-center">
                        <input
                          type="number"
                          id="weight"
                          value={weight}
                          onChange={(e) => setWeight(Number(e.target.value))}
                          min="30"
                          max="300"
                          step="0.1"
                          className="w-full p-2 border border-neutral-300 rounded-l focus:ring-2 focus:ring-primary focus:border-primary"
                        />
                        <span className="bg-neutral-100 px-3 py-2 border border-l-0 border-neutral-300 rounded-r">
                          kg
                        </span>
                      </div>
                    </div>

                    {/* Height Input */}
                    <div>
                      <label htmlFor="height" className="block text-sm font-medium text-neutral-700 mb-1">
                        Height
                      </label>
                      <div className="flex items-center">
                        <input
                          type="number"
                          id="height"
                          value={height}
                          onChange={(e) => setHeight(Number(e.target.value))}
                          min="100"
                          max="250"
                          className="w-full p-2 border border-neutral-300 rounded-l focus:ring-2 focus:ring-primary focus:border-primary"
                        />
                        <span className="bg-neutral-100 px-3 py-2 border border-l-0 border-neutral-300 rounded-r">
                          cm
                        </span>
                      </div>
                    </div>

                    {/* Activity Level Selection */}
                    <div className="md:col-span-2">
                      <label htmlFor="activityLevel" className="block text-sm font-medium text-neutral-700 mb-1">
                        Activity Level
                      </label>
                      <select
                        id="activityLevel"
                        value={activityLevel}
                        onChange={(e) => setActivityLevel(e.target.value)}
                        className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                      >
                        <option value="sedentary">Sedentary (little or no exercise)</option>
                        <option value="light">Lightly active (light exercise 1-3 days/week)</option>
                        <option value="moderate">Moderately active (moderate exercise 3-5 days/week)</option>
                        <option value="active">Very active (hard exercise 6-7 days/week)</option>
                        <option value="veryActive">Extra active (very hard exercise & physical job)</option>
                      </select>
                    </div>

                    {/* Goal Selection */}
                    <div className="md:col-span-2">
                      <label htmlFor="goal" className="block text-sm font-medium text-neutral-700 mb-1">
                        Goal
                      </label>
                      <select
                        id="goal"
                        value={goal}
                        onChange={(e) => setGoal(e.target.value)}
                        className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                      >
                        <option value="lose">Lose weight</option>
                        <option value="maintain">Maintain weight</option>
                        <option value="gain">Gain weight</option>
                      </select>
                    </div>
                  </div>

                  {/* Calculate Button */}
                  <button
                    onClick={calculateCalories}
                    className="w-full bg-primary text-white py-3 px-6 rounded font-medium hover:bg-primary-dark transition-colors"
                  >
                    Calculate Calories
                  </button>
                </div>
              </div>

              {/* Results Section */}
              {bmr > 0 && (
                <div className="bg-white rounded-lg shadow-md p-6 mb-8">
                  <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-semibold text-neutral-800">Your Results</h2>
                    <div className="flex space-x-2">
                      <button 
                        onClick={handlePrint}
                        className="p-2 text-neutral-500 hover:text-neutral-700"
                        title="Print results"
                      >
                        <FiPrinter />
                      </button>
                      <button 
                        onClick={handleSave}
                        className="p-2 text-neutral-500 hover:text-neutral-700"
                        title="Save calculation"
                      >
                        <FiSave />
                      </button>
                      <button 
                        onClick={handleExportCSV}
                        className="p-2 text-neutral-500 hover:text-neutral-700"
                        title="Export as CSV"
                      >
                        <FiDownload />
                      </button>
                      <button 
                        onClick={handleExportPDF}
                        className="p-2 text-neutral-500 hover:text-neutral-700"
                        title="Export as PDF"
                      >
                        <FiPrinter />
                      </button>
                      <button 
                        onClick={handleShare}
                        className="p-2 text-neutral-500 hover:text-neutral-700"
                        title="Share results"
                      >
                        <FiShare2 />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-6">
                    {/* Calorie Needs */}
                    <div>
                      <h3 className="text-lg font-medium text-neutral-700 mb-3">
                        <FiActivity className="inline mr-2" />
                        Daily Calorie Needs
                      </h3>
                      <div className="bg-blue-50 p-4 rounded-md">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-neutral-600">Basal Metabolic Rate (BMR):</span>
                          <span className="font-semibold">{bmr} calories/day</span>
                        </div>
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-neutral-600">Total Daily Energy Expenditure:</span>
                          <span className="font-semibold">{tdee} calories/day</span>
                        </div>
                        <div className="flex justify-between items-center pt-2 border-t border-blue-100">
                          <span className="text-neutral-800 font-medium">Target Daily Calories:</span>
                          <span className="text-xl font-bold text-blue-600">{targetCalories} calories</span>
                        </div>
                      </div>
                    </div>

                    {/* Calorie Distribution Chart */}
                    <CalorieChart 
                      proteinCalories={proteinCalories}
                      carbCalories={carbCalories}
                      fatCalories={fatCalories}
                    />

                    {/* Macronutrient Breakdown */}
                    <div>
                      <h3 className="text-lg font-medium text-neutral-700 mb-3">
                        <FiTarget className="inline mr-2" />
                        Recommended Macronutrients
                      </h3>
                      <div className="space-y-3">
                        <div className="bg-green-50 p-3 rounded-md">
                          <div className="flex justify-between items-center">
                            <span className="text-neutral-700">Protein:</span>
                            <span className="font-semibold">{proteinNeeds}g (30%)</span>
                          </div>
                        </div>
                        <div className="bg-yellow-50 p-3 rounded-md">
                          <div className="flex justify-between items-center">
                            <span className="text-neutral-700">Carbohydrates:</span>
                            <span className="font-semibold">{carbNeeds}g (40%)</span>
                          </div>
                        </div>
                        <div className="bg-red-50 p-3 rounded-md">
                          <div className="flex justify-between items-center">
                            <span className="text-neutral-700">Fat:</span>
                            <span className="font-semibold">{fatNeeds}g (30%)</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    {/* Action Buttons */}
                    <div className="flex space-x-4 mt-6">
                      <button
                        onClick={() => window.print()}
                        className="flex items-center text-sm text-neutral-600 hover:text-primary transition-colors"
                      >
                        <FiPrinter className="mr-1" /> Print
                      </button>
                      <button
                        onClick={() => alert('Calculation saved!')}
                        className="flex items-center text-sm text-neutral-600 hover:text-primary transition-colors"
                      >
                        <FiSave className="mr-1" /> Save
                      </button>
                      <button
                        onClick={() => alert('Sharing link copied!')}
                        className="flex items-center text-sm text-neutral-600 hover:text-primary transition-colors"
                      >
                        <FiShare2 className="mr-1" /> Share
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Content Area */}
              <div className="prose max-w-none">
                <h2>Understanding Your Calorie Needs</h2>
                <p>
                  Calorie calculation is essential for maintaining a healthy weight and achieving your fitness goals. 
                  Your daily calorie needs depend on various factors including age, gender, weight, height, and activity level.
                </p>

                <h2>What is BMR?</h2>
                <p>
                  Basal Metabolic Rate (BMR) is the number of calories your body needs to maintain basic physiological functions while at rest. 
                  This includes breathing, circulating blood, cell production, and maintaining body temperature.
                </p>

                <h2>What is TDEE?</h2>
                <p>
                  Total Daily Energy Expenditure (TDEE) is the total number of calories you burn in a day, including your BMR and 
                  additional calories burned through physical activity and digestion.
                </p>

                <h2>Macronutrients Explained</h2>
                <p>Macronutrients are the nutrients your body needs in large amounts:</p>
                <ul>
                  <li><strong>Protein (4 calories/gram):</strong> Essential for building and repairing tissues</li>
                  <li><strong>Carbohydrates (4 calories/gram):</strong> Your body&apos;s primary energy source</li>
                  <li><strong>Fat (9 calories/gram):</strong> Important for hormone production and vitamin absorption</li>
                </ul>
              </div>
            </div>

            {/* Right Sidebar */}
            <div className="w-full lg:w-1/3">
              <div className="sticky top-24">
                {/* Related Calculators */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                  <RelatedCalculators 
                    calculators={relatedCalculators} 
                    currentCalculatorId="calorie-calculator" 
                  />
                </div>

                {/* Saved Calculations */}
                <SavedCalorieCalculations onLoad={handleLoadSavedCalculation} />

                {/* About Calories */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                  <h3 className="text-lg font-semibold mb-2">About Calories</h3>
                  <p className="text-sm text-neutral-600">
                    This calculator uses the Mifflin-St Jeor equation to estimate your BMR and multiplies it by your activity level 
                    to determine your total daily energy expenditure. Understanding your calorie needs is essential for maintaining a healthy weight and achieving your fitness goals.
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
        categories={categories} 
        popularCalculators={popularCalculators.map(calc => ({ 
          title: calc.title, 
          slug: calc.slug 
        }))}
      />

      {/* Save Modal */}
      {showSaveModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-4">Save Calculation</h3>
            <div className="mb-4">
              <label htmlFor="calculationName" className="block text-sm font-medium text-neutral-700 mb-2">
                Calculation Name
              </label>
              <input
                type="text"
                id="calculationName"
                value={calculationName}
                onChange={(e) => setCalculationName(e.target.value)}
                className="w-full px-3 py-2 border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="Enter a name for this calculation"
              />
            </div>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowSaveModal(false);
                  setCalculationName('');
                }}
                className="px-4 py-2 text-neutral-600 hover:text-neutral-800"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveConfirm}
                className="px-4 py-2 bg-primary text-white rounded-md hover:bg-primary-dark"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const getStaticProps: GetStaticProps = async () => {
  const calculators = calculatorsData as Calculator[];
  const categories = getCategoriesWithCounts(calculators);
  const popularCalculators = getPopularCalculators(calculators);
  
  // Get related calculators (health and fitness calculators)
  const relatedCalculators = calculators.filter(calc => 
    calc.category === 'fitness'
  ).slice(0, 6);

  return {
    props: {
      calculators,
      relatedCalculators,
      categories,
      popularCalculators
    },
  };
};

export default CalorieCalculator;
