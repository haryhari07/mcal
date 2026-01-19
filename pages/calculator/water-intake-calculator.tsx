import { useState, useEffect, useCallback, useMemo } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { GetStaticProps } from 'next';
import { FiPrinter, FiSave, FiShare2, FiBookmark, FiDroplet, FiActivity, FiUser, FiDownload } from 'react-icons/fi';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import Breadcrumb from '../../components/Breadcrumb';
import RelatedCalculators from '../../components/RelatedCalculators';
import { Calculator } from '../../types';
import calculatorsData from '../../data/calculators.json';
import { getCategoriesWithCounts } from '../../utils/categories';
import { getPopularCalculators } from '../../utils/search';
import { getCalculatorBreadcrumbs } from '../../utils/navigation';

interface WaterIntakeCalculatorProps {
  calculators: Calculator[];
  relatedCalculators: Calculator[];
  categories: any[];
  popularCalculators: Calculator[];
}

const WaterIntakeCalculator: React.FC<WaterIntakeCalculatorProps> = ({ 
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
  const [climate, setClimate] = useState<string>('temperate');
  const [pregnancyStatus, setPregnancyStatus] = useState<string>('none');
  const [healthConditions, setHealthConditions] = useState<string[]>([]);
  
  // State for calculation results
  const [dailyWaterIntake, setDailyWaterIntake] = useState<number>(0);
  const [baseWaterNeeds, setBaseWaterNeeds] = useState<number>(0);
  const [activityAdjustment, setActivityAdjustment] = useState<number>(0);
  const [climateAdjustment, setClimateAdjustment] = useState<number>(0);
  const [totalAdjustments, setTotalAdjustments] = useState<number>(0);
  const [showingResult, setShowingResult] = useState<boolean>(false);
  
  // State for save functionality
  const [showSaveModal, setShowSaveModal] = useState<boolean>(false);
  const [calculationName, setCalculationName] = useState<string>('');

  // Activity level multipliers for water intake
  const activityMultipliers = useMemo(() => ({
    sedentary: 1.0, // No additional water needed
    light: 1.1, // Light exercise
    moderate: 1.2, // Moderate exercise
    active: 1.3, // Active lifestyle
    veryActive: 1.4 // Very active lifestyle
  }), []);

  // Climate adjustments (in ml)
  const climateAdjustments = useMemo(() => ({
    cold: -200, // Cold climate
    temperate: 0, // Normal climate
    hot: 400, // Hot climate
    humid: 600 // Hot and humid climate
  }), []);

  // Calculate base water needs using body weight method
  const calculateBaseWaterNeeds = useCallback(() => {
    // Basic formula: 35ml per kg of body weight
    const baseNeeds = weight * 35;
    return Math.round(baseNeeds);
  }, [weight]);

  // Calculate activity adjustment
  const calculateActivityAdjustment = useCallback((baseNeeds: number) => {
    const multiplier = activityMultipliers[activityLevel as keyof typeof activityMultipliers];
    return Math.round(baseNeeds * (multiplier - 1));
  }, [activityLevel, activityMultipliers]);

  // Calculate climate adjustment
  const calculateClimateAdjustment = useCallback(() => {
    return climateAdjustments[climate as keyof typeof climateAdjustments];
  }, [climate, climateAdjustments]);

  // Calculate total daily water intake
  const calculateWaterIntake = useCallback(() => {
    const baseNeeds = calculateBaseWaterNeeds();
    const activityAdj = calculateActivityAdjustment(baseNeeds);
    const climateAdj = calculateClimateAdjustment();
    
    let totalIntake = baseNeeds + activityAdj + climateAdj;
    
    // Pregnancy and breastfeeding adjustments
    if (pregnancyStatus === 'pregnant') {
      totalIntake += 300; // Additional 300ml for pregnancy
    } else if (pregnancyStatus === 'breastfeeding') {
      totalIntake += 700; // Additional 700ml for breastfeeding
    }
    
    // Age adjustments
    if (age > 65) {
      totalIntake += 200; // Older adults need more water
    }
    
    return {
      baseNeeds,
      activityAdj,
      climateAdj,
      totalIntake: Math.round(totalIntake)
    };
  }, [age, pregnancyStatus, calculateBaseWaterNeeds, calculateActivityAdjustment, calculateClimateAdjustment]);

  // Generate personalized tips
  const generatePersonalizedTips = (): string[] => {
    const personalizedTips: string[] = [];
    
    if (age > 65) {
      personalizedTips.push("Monitor urine color - older adults have decreased thirst sensation");
    }
    
    if (climate === 'hot' || climate === 'humid') {
      personalizedTips.push("Drink before you feel thirsty in hot weather");
    }
    
    if (activityLevel === 'active' || activityLevel === 'veryActive') {
      personalizedTips.push("Weigh yourself before and after exercise - drink 150% of weight lost");
    }
    
    if (activityLevel === 'veryActive') {
      personalizedTips.push("Consider electrolyte replacement for exercise over 1 hour");
    }
    
    if (dailyWaterIntake > 3000) {
      personalizedTips.push("Increase intake gradually and listen to your body");
    }
    
    if (pregnancyStatus === 'breastfeeding') {
      personalizedTips.push("Drink a glass of water each time you nurse");
    }
    
    return personalizedTips;
  };

  // Perform calculations when inputs change
  useEffect(() => {
    const results = calculateWaterIntake();
    setBaseWaterNeeds(results.baseNeeds);
    setActivityAdjustment(results.activityAdj);
    setClimateAdjustment(results.climateAdj);
    setTotalAdjustments(results.activityAdj + results.climateAdj);
    setDailyWaterIntake(results.totalIntake);
    setShowingResult(true);
  }, [calculateWaterIntake]);

  // Handle save calculation
  const handleSaveCalculation = () => {
    // Check if we're on the client-side
    if (typeof window === 'undefined') return;
    
    const calculation = {
      name: calculationName || `Water Intake - ${new Date().toLocaleDateString()}`,
      age,
      gender,
      weight,
      height,
      activityLevel,
      climate,
      pregnancyStatus,
      dailyWaterIntake,
      baseWaterNeeds,
      activityAdjustment,
      climateAdjustment,
      date: new Date().toISOString()
    };
    
    // Save to localStorage
    const savedCalculations = JSON.parse(localStorage.getItem('waterIntakeCalculations') || '[]');
    savedCalculations.push(calculation);
    localStorage.setItem('waterIntakeCalculations', JSON.stringify(savedCalculations));
    
    setShowSaveModal(false);
    setCalculationName('');
    alert('Calculation saved successfully!');
  };

  // Handle print
  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  // Handle share
  const handleShare = async () => {
    if (typeof window === 'undefined') return;
    
    const shareData = {
      title: 'Water Intake Calculator Results',
      text: `My daily water intake recommendation: ${dailyWaterIntake}ml`,
      url: window.location.href
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        console.log('Error sharing:', err);
      }
    } else {
      // Fallback to copying to clipboard
      navigator.clipboard.writeText(`${shareData.text} - ${shareData.url}`);
      alert('Results copied to clipboard!');
    }
  };

  const breadcrumbItems = getCalculatorBreadcrumbs('water-intake-calculator');
  const personalizedTips = generatePersonalizedTips();

  return (
    <>
      <Head>
        <title>Water Intake Calculator - Daily Hydration Needs | Mcal</title>
        <meta name="description" content="Calculate your daily water intake needs based on weight, activity level, climate, and personal factors. Get personalized hydration recommendations." />
        <meta name="keywords" content="water intake calculator, hydration calculator, daily water needs, water consumption" />
        <link rel="canonical" href="https://mcal.com/calculator/water-intake-calculator" />
      </Head>

      <div className="min-h-screen bg-gray-50">
        <Header calculators={calculators} />
        
        <main className="container mx-auto px-4 py-8">
          <Breadcrumb items={breadcrumbItems} />
          
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Main Content */}
            <div className="lg:w-2/3">
              <h1 className="text-3xl font-bold text-gray-900 mb-6">Water Intake Calculator</h1>
              
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8">
                <div className="p-6">
                  <div className="grid lg:grid-cols-2 gap-8">
                  {/* Input Form */}
                  <div className="space-y-6">
                    <h2 className="text-xl font-semibold text-gray-900 flex items-center">
                      <FiUser className="mr-2" />
                      Personal Information
                    </h2>

                    {/* Age */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Age (years)
                      </label>
                      <input
                        type="number"
                        value={age}
                        onChange={(e) => setAge(Number(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        min="1"
                        max="120"
                      />
                    </div>

                    {/* Gender */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Gender
                      </label>
                      <select
                        value={gender}
                        onChange={(e) => setGender(e.target.value as 'male' | 'female')}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                      </select>
                    </div>

                    {/* Weight */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Weight (kg)
                      </label>
                      <input
                        type="number"
                        value={weight}
                        onChange={(e) => setWeight(Number(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        min="1"
                        max="300"
                      />
                    </div>

                    {/* Activity Level */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Activity Level
                      </label>
                      <select
                        value={activityLevel}
                        onChange={(e) => setActivityLevel(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="sedentary">Sedentary (little or no exercise)</option>
                        <option value="light">Light (light exercise 1-3 days/week)</option>
                        <option value="moderate">Moderate (moderate exercise 3-5 days/week)</option>
                        <option value="active">Active (hard exercise 6-7 days/week)</option>
                        <option value="veryActive">Very Active (very hard exercise & physical job)</option>
                      </select>
                    </div>

                    {/* Climate */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Climate
                      </label>
                      <select
                        value={climate}
                        onChange={(e) => setClimate(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="cold">Cold</option>
                        <option value="temperate">Temperate</option>
                        <option value="hot">Hot</option>
                        <option value="humid">Hot & Humid</option>
                      </select>
                    </div>

                    {/* Pregnancy Status */}
                    {gender === 'female' && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Pregnancy/Breastfeeding Status
                        </label>
                        <select
                          value={pregnancyStatus}
                          onChange={(e) => setPregnancyStatus(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="none">None</option>
                          <option value="pregnant">Pregnant</option>
                          <option value="breastfeeding">Breastfeeding</option>
                        </select>
                      </div>
                    )}
                  </div>

                  {/* Results */}
                  {showingResult && (
                    <div className="space-y-6">
                      <h2 className="text-xl font-semibold text-gray-900 flex items-center">
                        <FiDroplet className="mr-2" />
                        Your Water Intake Recommendation
                      </h2>

                      {/* Main Result */}
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 text-center">
                        <div className="text-3xl font-bold text-blue-600 mb-2">
                          {dailyWaterIntake.toLocaleString()} ml
                        </div>
                        <div className="text-lg text-blue-800 mb-1">Daily Water Intake</div>
                        <div className="text-sm text-blue-600">
                          ({Math.round(dailyWaterIntake / 250)} glasses of water)
                        </div>
                      </div>

                      {/* Breakdown */}
                      <div className="space-y-3">
                        <h3 className="font-semibold text-gray-900">Calculation Breakdown:</h3>
                        
                        <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                          <div className="flex justify-between">
                            <span className="text-gray-600">Base water needs:</span>
                            <span className="font-medium">{baseWaterNeeds.toLocaleString()} ml</span>
                          </div>
                          
                          {activityAdjustment > 0 && (
                            <div className="flex justify-between">
                              <span className="text-gray-600">Activity adjustment:</span>
                              <span className="font-medium text-green-600">+{activityAdjustment.toLocaleString()} ml</span>
                            </div>
                          )}
                          
                          {climateAdjustment !== 0 && (
                            <div className="flex justify-between">
                              <span className="text-gray-600">Climate adjustment:</span>
                              <span className={`font-medium ${climateAdjustment > 0 ? 'text-green-600' : 'text-red-600'}`}>
                                {climateAdjustment > 0 ? '+' : ''}{climateAdjustment.toLocaleString()} ml
                              </span>
                            </div>
                          )}
                          
                          {pregnancyStatus !== 'none' && (
                            <div className="flex justify-between">
                              <span className="text-gray-600">{pregnancyStatus === 'pregnant' ? 'Pregnancy' : 'Breastfeeding'} adjustment:</span>
                              <span className="font-medium text-green-600">
                                +{pregnancyStatus === 'pregnant' ? '300' : '700'} ml
                              </span>
                            </div>
                          )}
                          
                          {age > 65 && (
                            <div className="flex justify-between">
                              <span className="text-gray-600">Age adjustment (65+):</span>
                              <span className="font-medium text-green-600">+200 ml</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Personalized Tips */}
                      {personalizedTips.length > 0 && (
                        <div className="space-y-3">
                          <h3 className="font-semibold text-gray-900">Personalized Tips:</h3>
                          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                            <ul className="space-y-2">
                              {personalizedTips.map((tip, index) => (
                                <li key={index} className="flex items-start">
                                  <span className="text-yellow-600 mr-2">•</span>
                                  <span className="text-yellow-800 text-sm">{tip}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      )}

                      {/* General Tips */}
                      <div className="space-y-3">
                        <h3 className="font-semibold text-gray-900">General Hydration Tips:</h3>
                        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                          <ul className="space-y-2 text-sm text-green-800">
                            <li>• Start your day with a glass of water</li>
                            <li>• Keep a water bottle with you throughout the day</li>
                            <li>• Drink water before, during, and after exercise</li>
                            <li>• Monitor your urine color - pale yellow indicates good hydration</li>
                            <li>• Eat water-rich foods like fruits and vegetables</li>
                            <li>• Set reminders to drink water regularly</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* About Section */}
            <div className="mt-8 bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">About Water Intake Calculator</h2>
              <div className="prose max-w-none text-gray-600">
                <p className="mb-4">
                  Our Water Intake Calculator helps you determine your daily hydration needs based on scientific recommendations 
                  and personal factors. Proper hydration is essential for optimal health, supporting everything from cognitive 
                  function to physical performance.
                </p>
                
                <h3 className="text-lg font-semibold text-gray-900 mt-6 mb-3">How It Works</h3>
                <p className="mb-4">
                  The calculator uses the body weight method (35ml per kg) as a baseline and adjusts for various factors:
                </p>
                <ul className="list-disc list-inside mb-4 space-y-1">
                  <li>Activity level increases water needs due to sweat loss</li>
                  <li>Climate affects hydration requirements</li>
                  <li>Age, pregnancy, and breastfeeding modify water needs</li>
                  <li>Individual health conditions may require adjustments</li>
                </ul>
                
                <h3 className="text-lg font-semibold text-gray-900 mt-6 mb-3">Important Notes</h3>
                <ul className="list-disc list-inside mb-4 space-y-1">
                  <li>These are general recommendations - consult healthcare providers for specific needs</li>
                  <li>Increase intake during illness, fever, or hot weather</li>
                  <li>Some medications may affect hydration needs</li>
                  <li>Listen to your body and adjust as needed</li>
                </ul>
              </div>
            </div>

            {/* Action Buttons */}
            {showingResult && (
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8">
                <div className="p-6">
                  <div className="flex items-center space-x-6 pt-4 border-t border-neutral-200">
                    <button
                      onClick={handlePrint}
                      className="flex items-center text-sm text-neutral-600 hover:text-neutral-800"
                    >
                      <FiPrinter className="mr-1" /> Print
                    </button>
                    <button
                      onClick={() => setShowSaveModal(true)}
                      className="flex items-center text-sm text-neutral-600 hover:text-neutral-800"
                    >
                      <FiSave className="mr-1" /> Save
                    </button>
                    <button
                      onClick={handleShare}
                      className="flex items-center text-sm text-neutral-600 hover:text-neutral-800"
                    >
                      <FiShare2 className="mr-1" /> Share
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Sidebar */}
          <div className="w-full lg:w-1/3">
            <div className="sticky top-24">
              {/* Related Calculators */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                <RelatedCalculators 
                  calculators={relatedCalculators} 
                  currentCalculatorId="water-intake-calculator" 
                />
              </div>

              {/* Save Calculation */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">Save Calculation</h3>
                  <button 
                    onClick={() => setShowSaveModal(true)}
                    disabled={!showingResult}
                    className={`flex items-center text-sm ${showingResult ? 'text-primary hover:text-primary-dark' : 'text-neutral-400'}`}
                  >
                    <FiBookmark className="mr-1" /> Save
                  </button>
                </div>
                <p className="text-sm text-neutral-600 mt-2">
                  Save your calculation to access it later. Your data is stored locally on your device.
                </p>
              </div>

              {/* Saved Calculations */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                <h3 className="text-lg font-semibold mb-2">Saved Calculations</h3>
                <p className="text-sm text-neutral-600">
                  Your saved calculations will appear here for quick access.
                </p>
              </div>

              {/* About Units */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                <h3 className="text-lg font-semibold mb-2">About Units</h3>
                <p className="text-sm text-neutral-600">
                  Water intake is calculated based on body weight (35ml per kg) and adjusted for activity level, 
                  climate, and other factors. Results are provided in both liters and fluid ounces.
                </p>
              </div>

              {/* Ad Placeholder */}
              <div className="bg-neutral-100 rounded-lg p-6 border border-dashed border-neutral-300 flex items-center justify-center">
                <p className="text-neutral-500 text-center">Advertisement Placeholder</p>
              </div>
            </div>
          </div>
        </div>
        </main>

        <Footer categories={categories} popularCalculators={popularCalculators} />

        {/* Save Modal */}
        {showSaveModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Save Calculation</h3>
              <input
                type="text"
                placeholder="Enter calculation name (optional)"
                value={calculationName}
                onChange={(e) => setCalculationName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4"
              />
              <div className="flex space-x-3">
                <button
                  onClick={handleSaveCalculation}
                  className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors"
                >
                  Save
                </button>
                <button
                  onClick={() => setShowSaveModal(false)}
                  className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-400 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export const getStaticProps: GetStaticProps = async () => {
  const calculators = calculatorsData as Calculator[];
  const categories = getCategoriesWithCounts(calculators);
  const popularCalculators = getPopularCalculators(calculators);
  
  // Get related calculators (fitness category)
  const relatedCalculators = calculators
    .filter(calc => calc.category === 'fitness' && calc.slug !== 'water-intake-calculator')
    .slice(0, 6);

  return {
    props: {
      calculators,
      relatedCalculators,
      categories,
      popularCalculators,
    },
  };
};

export default WaterIntakeCalculator;
