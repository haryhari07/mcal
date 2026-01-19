import { useState, useEffect, useRef } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { GetStaticProps } from 'next';
import { FiPrinter, FiSave, FiShare2, FiBookmark, FiDownload, FiFileText } from 'react-icons/fi';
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

interface BMRCalculatorProps {
  calculator: Calculator;
  relatedCalculators: Calculator[];
  popularCalculators: Calculator[];
}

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

const BMRCalculator = ({ calculator, relatedCalculators, popularCalculators }: BMRCalculatorProps) => {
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
  const [formula, setFormula] = useState<string>('mifflin-st-jeor');
  const [bmr, setBmr] = useState<number | null>(null);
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

  // Calculate BMR
  const handleCalculateBMR = () => {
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
    setBmr(calculatedBMR);
    setIsCalculated(true);
  };

  // Refs for the result section and saved calculations
  const resultRef = useRef<HTMLDivElement>(null);
  const savedCalculationsRef = useRef<SavedCalculationsRef>(null);

  // Handle save action
  const handleSave = async () => {
    if (!isCalculated || !bmr) {
      alert('Please calculate your BMR first');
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
          calculatorType: 'bmr',
          calculationData,
          title: `BMR: ${bmr.toFixed(0)} calories/day`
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
    if (isCalculated && bmr) {
      const url = new URL(window.location.href);
      url.searchParams.set('bmr', bmr.toString());
      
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
    setFormula(calculation.formula || 'mifflin-st-jeor');
    setBmr(calculation.bmr);
    setIsCalculated(true);
    
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePrint = () => {
    window.print();
  };

  const exportToCSV = () => {
    if (!isCalculated || !bmr) {
      alert('Please calculate your BMR first');
      return;
    }

    const csvData = [
      ['BMR Calculator Results'],
      ['Date', new Date().toLocaleDateString()],
      ['BMR', `${bmr.toFixed(0)} calories/day`],
      ['Formula', formula === 'mifflin-st-jeor' ? 'Mifflin-St Jeor' : formula === 'harris-benedict' ? 'Harris-Benedict' : 'Katch-McArdle'],
      ['Age', age.toString()],
      ['Gender', gender],
      ['Height', unit === 'us' ? `${heightFt}'${heightIn}"` : `${heightCm} cm`],
      ['Weight', unit === 'us' ? `${weightLbs} lbs` : `${weightKg} kg`],
      ['Unit System', unit === 'us' ? 'US Units' : 'Metric Units']
    ];

    const csvContent = csvData.map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bmr-calculation-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const exportToPDF = () => {
    if (!isCalculated || !bmr) {
      alert('Please calculate your BMR first');
      return;
    }

    // Create a new window for PDF generation
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>BMR Calculator Results</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { text-align: center; margin-bottom: 30px; }
            .result-box { border: 2px solid #3B82F6; padding: 20px; margin: 20px 0; border-radius: 8px; }
            .result-value { font-size: 24px; font-weight: bold; color: #3B82F6; }
            .details { margin-top: 20px; }
            .details table { width: 100%; border-collapse: collapse; }
            .details th, .details td { padding: 8px; text-align: left; border-bottom: 1px solid #ddd; }
            .details th { background-color: #f5f5f5; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>BMR Calculator Results</h1>
            <p>Generated on ${new Date().toLocaleDateString()}</p>
          </div>
          
          <div class="result-box">
            <h2>Your Basal Metabolic Rate</h2>
            <div class="result-value">${bmr.toFixed(0)} calories/day</div>
            <p>This is the number of calories your body burns at rest.</p>
          </div>
          
          <div class="details">
            <h3>Calculation Details</h3>
            <table>
              <tr><th>Formula Used</th><td>${formula === 'mifflin-st-jeor' ? 'Mifflin-St Jeor' : formula === 'harris-benedict' ? 'Harris-Benedict' : 'Katch-McArdle'}</td></tr>
              <tr><th>Age</th><td>${age} years</td></tr>
              <tr><th>Gender</th><td>${gender}</td></tr>
              <tr><th>Height</th><td>${unit === 'us' ? `${heightFt}'${heightIn}"` : `${heightCm} cm`}</td></tr>
              <tr><th>Weight</th><td>${unit === 'us' ? `${weightLbs} lbs` : `${weightKg} kg`}</td></tr>
              <tr><th>Unit System</th><td>${unit === 'us' ? 'US Units' : 'Metric Units'}</td></tr>
            </table>
          </div>
          
          <div style="margin-top: 30px; font-size: 12px; color: #666;">
            <p><strong>Note:</strong> BMR represents the minimum calories needed for basic bodily functions at rest. For total daily calorie needs, multiply by an activity factor.</p>
          </div>
        </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
    printWindow.print();
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>BMR Calculator - Basal Metabolic Rate Calculator</title>
        <meta name="description" content="Calculate your Basal Metabolic Rate (BMR) - the calories your body burns at rest. Free online BMR calculator with multiple formulas." />
        <link rel="canonical" href="https://calculatorhub.com/calculator/bmr-calculator" />
      </Head>

      <Header calculators={calculatorsData as Calculator[]} />

      <main className="flex-grow pt-24 pb-16">
        <div className="container-custom">
          <Breadcrumb items={getCalculatorBreadcrumbs('bmr-calculator')} />

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Left Column - Calculator UI */}
            <div className="w-full lg:w-2/3">
              <h1 className="text-3xl md:text-4xl font-bold mb-6">BMR Calculator</h1>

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
                    onClick={handleCalculateBMR}
                    className="w-full bg-primary text-white py-3 px-6 rounded-lg font-medium hover:bg-primary-dark transition-colors"
                  >
                    Calculate BMR
                  </button>
                </div>
              </div>

              {/* Results */}
              {isCalculated && bmr && (
                <div ref={resultRef} className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8">
                  <div className="p-6">
                    <h2 className="text-2xl font-bold mb-4">Your BMR Results</h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="bg-primary/10 rounded-lg p-4">
                        <h3 className="text-lg font-semibold mb-2">Basal Metabolic Rate</h3>
                        <p className="text-3xl font-bold text-primary">{bmr.toFixed(0)} calories/day</p>
                        <p className="text-sm text-neutral-600 mt-1">Calories burned at rest</p>
                      </div>

                      <div className="bg-neutral-50 rounded-lg p-4">
                        <h3 className="text-lg font-semibold mb-2">Formula Used</h3>
                        <p className="text-neutral-700">
                          {formula === 'mifflin-st-jeor' && 'Mifflin-St Jeor'}
                          {formula === 'harris-benedict' && 'Harris-Benedict (Revised)'}
                          {formula === 'katch-mcardle' && 'Katch-McArdle'}
                        </p>
                        <p className="text-sm text-neutral-600 mt-1">
                          {formula === 'mifflin-st-jeor' && 'Most accurate for general population'}
                          {formula === 'harris-benedict' && 'Traditional formula, slightly less accurate'}
                          {formula === 'katch-mcardle' && 'Best for lean individuals'}
                        </p>
                      </div>
                    </div>

                    <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                      <h3 className="font-semibold text-blue-900 mb-2">What is BMR?</h3>
                      <p className="text-blue-800 text-sm">
                        Your Basal Metabolic Rate (BMR) is the number of calories your body needs to maintain basic physiological functions like breathing, circulation, and cell production while at rest. This represents about 60-75% of your total daily energy expenditure.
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

              {/* Comprehensive Information Section */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8">
                <div className="p-6">
                  <h2 className="text-2xl font-bold mb-6">Understanding Basal Metabolic Rate (BMR)</h2>
                  
                  <div className="space-y-6">
                    {/* What is BMR */}
                    <div>
                      <h3 className="text-xl font-semibold mb-3 text-primary">What is Basal Metabolic Rate?</h3>
                      <p className="text-neutral-700 mb-3">
                        Basal Metabolic Rate (BMR) represents the minimum amount of energy your body requires to maintain basic physiological functions while at complete rest. This includes the energy needed for vital processes such as breathing, blood circulation, cell production, nutrient processing, protein synthesis, and maintaining body temperature.
                      </p>
                      <p className="text-neutral-700">
                        BMR typically accounts for 60-75% of your total daily energy expenditure, making it the largest component of your metabolism. Understanding your BMR is crucial for weight management, fitness planning, and overall health optimization.
                      </p>
                    </div>

                    {/* BMR Calculation Formulas */}
                    <div>
                      <h3 className="text-xl font-semibold mb-3 text-primary">BMR Calculation Formulas</h3>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="bg-blue-50 p-4 rounded-lg">
                          <h4 className="font-semibold text-blue-900 mb-2">Mifflin-St Jeor</h4>
                          <p className="text-sm text-blue-800 mb-2">Most accurate for general population</p>
                          <div className="text-xs text-blue-700">
                            <p><strong>Men:</strong> 10 × weight + 6.25 × height - 5 × age + 5</p>
                            <p><strong>Women:</strong> 10 × weight + 6.25 × height - 5 × age - 161</p>
                          </div>
                        </div>
                        <div className="bg-green-50 p-4 rounded-lg">
                          <h4 className="font-semibold text-green-900 mb-2">Harris-Benedict</h4>
                          <p className="text-sm text-green-800 mb-2">Traditional formula, revised version</p>
                          <div className="text-xs text-green-700">
                            <p><strong>Men:</strong> 88.362 + 13.397 × weight + 4.799 × height - 5.677 × age</p>
                            <p><strong>Women:</strong> 447.593 + 9.247 × weight + 3.098 × height - 4.330 × age</p>
                          </div>
                        </div>
                        <div className="bg-purple-50 p-4 rounded-lg">
                          <h4 className="font-semibold text-purple-900 mb-2">Katch-McArdle</h4>
                          <p className="text-sm text-purple-800 mb-2">Best for lean individuals</p>
                          <div className="text-xs text-purple-700">
                            <p><strong>Formula:</strong> 370 + 21.6 × lean body mass</p>
                            <p>Requires body fat percentage for accuracy</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Normal BMR Ranges */}
                    <div>
                      <h3 className="text-xl font-semibold mb-3 text-primary">Normal BMR Ranges</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="bg-neutral-50 p-4 rounded-lg">
                          <h4 className="font-semibold mb-2">Men</h4>
                          <ul className="text-sm text-neutral-700 space-y-1">
                            <li>• Ages 20-30: 1,600-1,800 calories/day</li>
                            <li>• Ages 31-50: 1,550-1,750 calories/day</li>
                            <li>• Ages 51+: 1,500-1,700 calories/day</li>
                          </ul>
                        </div>
                        <div className="bg-neutral-50 p-4 rounded-lg">
                          <h4 className="font-semibold mb-2">Women</h4>
                          <ul className="text-sm text-neutral-700 space-y-1">
                            <li>• Ages 20-30: 1,300-1,500 calories/day</li>
                            <li>• Ages 31-50: 1,250-1,450 calories/day</li>
                            <li>• Ages 51+: 1,200-1,400 calories/day</li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* BMR vs RMR vs TDEE */}
                    <div>
                      <h3 className="text-xl font-semibold mb-3 text-primary">BMR vs RMR vs TDEE</h3>
                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse border border-neutral-300">
                          <thead>
                            <tr className="bg-neutral-100">
                              <th className="border border-neutral-300 p-3 text-left">Metric</th>
                              <th className="border border-neutral-300 p-3 text-left">Definition</th>
                              <th className="border border-neutral-300 p-3 text-left">Measurement Conditions</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr>
                              <td className="border border-neutral-300 p-3 font-semibold">BMR</td>
                              <td className="border border-neutral-300 p-3">Basal Metabolic Rate</td>
                              <td className="border border-neutral-300 p-3">12-hour fast, complete rest, controlled temperature</td>
                            </tr>
                            <tr className="bg-neutral-50">
                              <td className="border border-neutral-300 p-3 font-semibold">RMR</td>
                              <td className="border border-neutral-300 p-3">Resting Metabolic Rate</td>
                              <td className="border border-neutral-300 p-3">Less restrictive, 10-20% higher than BMR</td>
                            </tr>
                            <tr>
                              <td className="border border-neutral-300 p-3 font-semibold">TDEE</td>
                              <td className="border border-neutral-300 p-3">Total Daily Energy Expenditure</td>
                              <td className="border border-neutral-300 p-3">BMR + activity + thermic effect of food</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Factors Affecting BMR */}
                    <div>
                      <h3 className="text-xl font-semibold mb-3 text-primary">Factors Affecting BMR</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <h4 className="font-semibold mb-2">Controllable Factors</h4>
                          <ul className="list-disc list-inside text-neutral-700 space-y-1">
                            <li>Body composition (muscle mass increases BMR)</li>
                            <li>Physical activity level</li>
                            <li>Diet and eating patterns</li>
                            <li>Sleep quality and duration</li>
                            <li>Stress management</li>
                          </ul>
                        </div>
                        <div>
                          <h4 className="font-semibold mb-2">Non-Controllable Factors</h4>
                          <ul className="list-disc list-inside text-neutral-700 space-y-1">
                            <li>Age (decreases ~2% per decade after 30)</li>
                            <li>Gender (males typically 10-15% higher)</li>
                            <li>Genetics and family history</li>
                            <li>Hormonal status (thyroid, insulin)</li>
                            <li>Medical conditions</li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* How to Use Your BMR */}
                    <div>
                      <h3 className="text-xl font-semibold mb-3 text-primary">How to Use Your BMR</h3>
                      <div className="bg-yellow-50 p-4 rounded-lg">
                        <h4 className="font-semibold mb-2">Activity Multipliers for TDEE</h4>
                        <ul className="text-sm text-neutral-700 space-y-1">
                          <li>• <strong>Sedentary (desk job, no exercise):</strong> BMR × 1.2</li>
                          <li>• <strong>Lightly active (light exercise 1-3 days/week):</strong> BMR × 1.375</li>
                          <li>• <strong>Moderately active (moderate exercise 3-5 days/week):</strong> BMR × 1.55</li>
                          <li>• <strong>Very active (hard exercise 6-7 days/week):</strong> BMR × 1.725</li>
                          <li>• <strong>Extremely active (very hard exercise, physical job):</strong> BMR × 1.9</li>
                        </ul>
                      </div>
                    </div>

                    {/* Frequently Asked Questions */}
                    <div>
                      <h3 className="text-xl font-semibold mb-3 text-primary">Frequently Asked Questions</h3>
                      <div className="space-y-4">
                        <div>
                          <h4 className="font-semibold mb-1">Can I eat below my BMR to lose weight?</h4>
                          <p className="text-sm text-neutral-700">Eating significantly below your BMR is not recommended as it can slow metabolism, cause muscle loss, and lead to nutritional deficiencies. Aim for a moderate deficit of 300-500 calories below your TDEE.</p>
                        </div>
                        <div>
                          <h4 className="font-semibold mb-1">How accurate are BMR calculators?</h4>
                          <p className="text-sm text-neutral-700">BMR calculators provide estimates with ~10-15% accuracy. Individual variations in metabolism, body composition, and genetics can affect actual BMR. For precise measurements, consider indirect calorimetry testing.</p>
                        </div>
                        <div>
                          <h4 className="font-semibold mb-1">Does BMR change with weight loss?</h4>
                          <p className="text-sm text-neutral-700">Yes, BMR decreases as you lose weight because there&apos;s less body mass to maintain. This is why weight loss often slows over time and why maintaining muscle mass during weight loss is important.</p>
                        </div>
                      </div>
                    </div>

                    {/* Important Medical Disclaimer */}
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                      <h3 className="text-lg font-semibold text-red-900 mb-2">Important Medical Disclaimer</h3>
                      <p className="text-sm text-red-800">
                        This BMR calculator provides estimates for educational purposes only and should not replace professional medical advice. Individual metabolic rates can vary significantly due to genetics, medical conditions, medications, and other factors. For personalized nutrition and fitness guidance, especially if you have health conditions or are taking medications, consult with healthcare professionals including registered dietitians, physicians, or certified fitness experts.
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
                    currentCalculatorId="bmr-calculator" 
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
  const calculator = calculatorsData.find(calc => calc.slug === 'bmr-calculator');
  
  if (!calculator) {
    return {
      notFound: true,
    };
  }

  const relatedCalculators = calculatorsData
    .filter(calc => calc.category === 'fitness' && calc.slug !== 'bmr-calculator')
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

export default BMRCalculator;
