import { useState, useEffect } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { GetStaticProps } from 'next';
import { FiHome, FiChevronRight, FiPrinter, FiSave, FiShare2, FiBookmark, FiActivity, FiTarget, FiUser } from 'react-icons/fi';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import RelatedCalculators from '../../components/RelatedCalculators';
import CalorieChart from '../../components/CalorieChart';
import { Calculator } from '../../types';
import calculatorsData from '../../data/calculators.json';
import { getCategoriesWithCounts } from '../../utils/categories';
import { getPopularCalculators } from '../../utils/search';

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

  // Activity level multipliers
  const activityMultipliers = {
    sedentary: 1.2, // Little or no exercise
    light: 1.375, // Light exercise 1-3 days/week
    moderate: 1.55, // Moderate exercise 3-5 days/week
    active: 1.725, // Hard exercise 6-7 days/week
    veryActive: 1.9 // Very hard exercise & physical job or 2x training
  };

  // Goal adjustments
  const goalAdjustments = {
    lose: -500, // Calorie deficit for weight loss
    maintain: 0, // Maintain current weight
    gain: 500 // Calorie surplus for weight gain
  };

  // Calculate BMR using Mifflin-St Jeor Equation
  const calculateBMR = () => {
    let result = 0;
    if (gender === 'male') {
      result = 10 * weight + 6.25 * height - 5 * age + 5;
    } else {
      result = 10 * weight + 6.25 * height - 5 * age - 161;
    }
    return Math.round(result);
  };

  // Calculate TDEE (Total Daily Energy Expenditure)
  const calculateTDEE = (bmr: number) => {
    return Math.round(bmr * activityMultipliers[activityLevel as keyof typeof activityMultipliers]);
  };

  // Calculate target calories based on goal
  const calculateTargetCalories = (tdee: number) => {
    return Math.round(tdee + goalAdjustments[goal as keyof typeof goalAdjustments]);
  };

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

  // Perform calculations when inputs change
  useEffect(() => {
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
  }, [age, gender, weight, height, activityLevel, goal]);

  return (
    <div className="min-h-screen bg-gray-50">
      <Head>
        <title>Calorie Calculator - Calculate Your Daily Calorie Needs</title>
        <meta name="description" content="Calculate your daily calorie needs based on your age, gender, weight, height, and activity level. Get personalized macronutrient recommendations." />
        <link rel="icon" href="/favicon.svg" />
      </Head>

      <Header />

      <main className="container mx-auto px-4 py-8">
        {/* Breadcrumb */}
        <nav className="flex mb-8 text-sm">
          <Link href="/" className="flex items-center text-blue-600 hover:text-blue-800">
            <FiHome className="mr-1" />
            Home
          </Link>
          <FiChevronRight className="mx-2 text-gray-500" />
          <Link href="/#calculators" className="text-blue-600 hover:text-blue-800">
            Calculators
          </Link>
          <FiChevronRight className="mx-2 text-gray-500" />
          <span className="text-gray-700">Calorie Calculator</span>
        </nav>

        {/* Calculator Title */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Calorie Calculator</h1>
          <p className="text-lg text-gray-600">Calculate your daily calorie needs and macronutrient recommendations</p>
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* Main Content Area - 2/3 width on large screens */}
          <div className="w-full lg:w-2/3">
            <div className="bg-white rounded-lg shadow-md p-6 mb-8">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Personal Information</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                {/* Age Input */}
                <div>
                  <label htmlFor="age" className="block text-sm font-medium text-gray-700 mb-1">
                    Age (years)
                  </label>
                  <input
                    type="number"
                    id="age"
                    value={age}
                    onChange={(e) => setAge(Number(e.target.value))}
                    min="15"
                    max="100"
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                {/* Gender Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Gender
                  </label>
                  <div className="flex border border-gray-300 rounded overflow-hidden">
                    <button
                      type="button"
                      className={`flex-1 py-2 px-4 text-center ${gender === 'male' ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-100'}`}
                      onClick={() => setGender('male')}
                    >
                      Male
                    </button>
                    <button
                      type="button"
                      className={`flex-1 py-2 px-4 text-center ${gender === 'female' ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-100'}`}
                      onClick={() => setGender('female')}
                    >
                      Female
                    </button>
                  </div>
                </div>

                {/* Weight Input */}
                <div>
                  <label htmlFor="weight" className="block text-sm font-medium text-gray-700 mb-1">
                    Weight (kg)
                  </label>
                  <input
                    type="number"
                    id="weight"
                    value={weight}
                    onChange={(e) => setWeight(Number(e.target.value))}
                    min="30"
                    max="300"
                    step="0.1"
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                {/* Height Input */}
                <div>
                  <label htmlFor="height" className="block text-sm font-medium text-gray-700 mb-1">
                    Height (cm)
                  </label>
                  <input
                    type="number"
                    id="height"
                    value={height}
                    onChange={(e) => setHeight(Number(e.target.value))}
                    min="100"
                    max="250"
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>

              <h2 className="text-xl font-semibold text-gray-800 mb-4">Activity & Goals</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Activity Level Selection */}
                <div>
                  <label htmlFor="activityLevel" className="block text-sm font-medium text-gray-700 mb-1">
                    Activity Level
                  </label>
                  <select
                    id="activityLevel"
                    value={activityLevel}
                    onChange={(e) => setActivityLevel(e.target.value)}
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="sedentary">Sedentary (little or no exercise)</option>
                    <option value="light">Lightly active (light exercise 1-3 days/week)</option>
                    <option value="moderate">Moderately active (moderate exercise 3-5 days/week)</option>
                    <option value="active">Very active (hard exercise 6-7 days/week)</option>
                    <option value="veryActive">Extra active (very hard exercise & physical job)</option>
                  </select>
                </div>

                {/* Goal Selection */}
                <div>
                  <label htmlFor="goal" className="block text-sm font-medium text-gray-700 mb-1">
                    Goal
                  </label>
                  <select
                    id="goal"
                    value={goal}
                    onChange={(e) => setGoal(e.target.value)}
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="lose">Lose weight</option>
                    <option value="maintain">Maintain weight</option>
                    <option value="gain">Gain weight</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Results Section */}
            <div className="bg-white rounded-lg shadow-md p-6 mb-8">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold text-gray-800">Your Results</h2>
                <div className="flex space-x-2">
                  <button className="p-2 text-gray-500 hover:text-gray-700">
                    <FiPrinter title="Print results" />
                  </button>
                  <button className="p-2 text-gray-500 hover:text-gray-700">
                    <FiSave title="Save calculation" />
                  </button>
                  <button className="p-2 text-gray-500 hover:text-gray-700">
                    <FiShare2 title="Share results" />
                  </button>
                  <button className="p-2 text-gray-500 hover:text-gray-700">
                    <FiBookmark title="Bookmark" />
                  </button>
                </div>
              </div>

              <div className="space-y-6">
                {/* Calorie Needs */}
                <div>
                  <h3 className="text-lg font-medium text-gray-700 mb-3">
                    <FiActivity className="inline mr-2" />
                    Daily Calorie Needs
                  </h3>
                  <div className="bg-blue-50 p-4 rounded-md">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-gray-600">Basal Metabolic Rate (BMR):</span>
                      <span className="font-semibold">{bmr} calories/day</span>
                    </div>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-gray-600">Total Daily Energy Expenditure:</span>
                      <span className="font-semibold">{tdee} calories/day</span>
                    </div>
                    <div className="flex justify-between items-center pt-2 border-t border-blue-100">
                      <span className="text-gray-800 font-medium">Target Daily Calories:</span>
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
                  <h3 className="text-lg font-medium text-gray-700 mb-3">
                    <FiTarget className="inline mr-2" />
                    Recommended Macronutrients
                  </h3>
                  <div className="space-y-3">
                    <div className="bg-green-50 p-3 rounded-md">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-700">Protein:</span>
                        <span className="font-semibold">{proteinNeeds}g (30%)</span>
                      </div>
                    </div>
                    <div className="bg-yellow-50 p-3 rounded-md">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-700">Carbohydrates:</span>
                        <span className="font-semibold">{carbNeeds}g (40%)</span>
                      </div>
                    </div>
                    <div className="bg-red-50 p-3 rounded-md">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-700">Fat:</span>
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
          </div>

          {/* Right Sidebar - 1/3 width on large screens */}
          <div className="w-full lg:w-1/3">
            <div className="sticky top-24">
              {/* Related Calculators */}
              <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6 mb-6">
                <h3 className="text-lg font-semibold mb-4">Related Calculators</h3>
                <ul className="space-y-2">
                  {relatedCalculators.slice(0, 5).map((calc) => (
                    <li key={calc.id}>
                      <Link href={calc.path} className="text-blue-600 hover:text-blue-800 flex items-center">
                        <FiChevronRight className="mr-1" />
                        {calc.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Save Calculation */}
              <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6 mb-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">Save Calculation</h3>
                  <button 
                    className="flex items-center text-sm text-blue-600 hover:text-blue-800"
                  >
                    <FiBookmark className="mr-1" /> Save
                  </button>
                </div>
                <p className="text-sm text-gray-600 mt-2">
                  Save your calculation to access it later or track your progress over time.
                </p>
              </div>

              {/* Advertisement */}
              <div className="bg-gradient-to-r from-blue-500 to-blue-700 rounded-lg shadow-md p-6 mb-6 text-white">
                <h3 className="text-lg font-semibold mb-2">Premium Nutrition Plan</h3>
                <p className="text-sm mb-4">
                  Get a personalized nutrition plan based on your calorie needs and fitness goals.
                </p>
                <button className="bg-white text-blue-600 hover:bg-gray-100 font-medium py-2 px-4 rounded-md text-sm">
                  Learn More
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Calorie Information Section */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h2 className="text-2xl font-semibold text-gray-800 mb-4">Understanding Your Calorie Needs</h2>
          
          <div className="space-y-6">
            <div>
              <h3 className="text-xl font-medium text-gray-700 mb-2">What is BMR?</h3>
              <p className="text-gray-600">
                Basal Metabolic Rate (BMR) is the number of calories your body needs to maintain basic physiological functions while at rest. This includes breathing, circulating blood, cell production, and maintaining body temperature. Your BMR represents the minimum amount of energy needed to keep your body functioning.
              </p>
            </div>
            
            <div>
              <h3 className="text-xl font-medium text-gray-700 mb-2">What is TDEE?</h3>
              <p className="text-gray-600">
                Total Daily Energy Expenditure (TDEE) is the total number of calories you burn in a day, including your BMR and additional calories burned through physical activity and digestion. Your TDEE varies based on your activity level—the more active you are, the higher your TDEE.
              </p>
            </div>
            
            <div>
              <h3 className="text-xl font-medium text-gray-700 mb-2">Macronutrients Explained</h3>
              <p className="text-gray-600 mb-4">
                Macronutrients are the nutrients your body needs in large amounts: protein, carbohydrates, and fats. Each plays a vital role in your health:
              </p>
              <ul className="list-disc pl-6 space-y-2 text-gray-600">
                <li><strong>Protein (4 calories/gram):</strong> Essential for building and repairing tissues, immune function, and making enzymes and hormones.</li>
                <li><strong>Carbohydrates (4 calories/gram):</strong> Your body's primary energy source, especially for brain function and during high-intensity exercise.</li>
                <li><strong>Fat (9 calories/gram):</strong> Important for hormone production, vitamin absorption, and providing energy during low-intensity activities.</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Related Calculators */}
        <RelatedCalculators calculators={relatedCalculators} />
      </main>

      <Footer categories={categories} popularCalculators={popularCalculators} />
    </div>
  );
};

export const getStaticProps: GetStaticProps = async () => {
  const calculators = calculatorsData;
  const categories = getCategoriesWithCounts(calculators);
  const popularCalculators = getPopularCalculators(calculators);
  
  // Get related calculators (health and fitness calculators)
  const relatedCalculators = calculators.filter(calc => 
    calc.category === 'Health' || calc.category === 'Fitness'
  ).slice(0, 6);

  return {
    props: {
      calculators,
      relatedCalculators,
      categories,
      popularCalculators
    },
    revalidate: 3600 // Revalidate the data once per hour
  };
};

export default CalorieCalculator;