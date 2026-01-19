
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
import { getCalculatorBreadcrumbs } from '../../utils/navigation';

interface LeanBodyMassCalculatorProps {
  calculator: Calculator;
  relatedCalculators: Calculator[];
  popularCalculators: Calculator[];
}

const LeanBodyMassCalculator = ({ calculator, relatedCalculators, popularCalculators }: LeanBodyMassCalculatorProps) => {
  // Auth and router hooks
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();
  
  // State for calculator inputs
  const [unit, setUnit] = useState<'us' | 'metric'>('us');
  const [age, setAge] = useState<number>(30);
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [heightFeet, setHeightFeet] = useState<number>(5);
  const [heightInches, setHeightInches] = useState<number>(8);
  const [heightCm, setHeightCm] = useState<number>(173);
  const [weightLbs, setWeightLbs] = useState<number>(160);
  const [weightKg, setWeightKg] = useState<number>(73);
  const [bodyFatPercentage, setBodyFatPercentage] = useState<number>(15);
  const [calculationMethod, setCalculationMethod] = useState<'bodyfat' | 'boer' | 'james' | 'hume'>('bodyfat');
  const [leanBodyMass, setLeanBodyMass] = useState<number | null>(null);
  const [fatMass, setFatMass] = useState<number | null>(null);
  const [isCalculated, setIsCalculated] = useState<boolean>(false);

  // Saved calculations ref
  const savedCalculationsRef = useRef<SavedCalculationsRef>(null);

  // Handle unit change
  const handleUnitChange = (newUnit: 'us' | 'metric') => {
    if (newUnit === unit) return;
    
    if (newUnit === 'metric') {
      // Convert US to metric
      const totalInches = heightFeet * 12 + heightInches;
      setHeightCm(Math.round(totalInches * 2.54));
      setWeightKg(Math.round(weightLbs / 2.205 * 10) / 10);
    } else {
      // Convert metric to US
      const totalInches = heightCm / 2.54;
      setHeightFeet(Math.floor(totalInches / 12));
      setHeightInches(Math.round(totalInches % 12));
      setWeightLbs(Math.round(weightKg * 2.205 * 10) / 10);
    }
    
    setUnit(newUnit);
  };

  // Calculate lean body mass
  const calculateLeanBodyMass = () => {
    let heightInCm: number;
    let weightInKg: number;
    
    if (unit === 'us') {
      const totalInches = heightFeet * 12 + heightInches;
      heightInCm = totalInches * 2.54;
      weightInKg = weightLbs / 2.205;
    } else {
      heightInCm = heightCm;
      weightInKg = weightKg;
    }
    
    if (heightInCm <= 0 || weightInKg <= 0) {
      alert('Please enter valid measurements');
      return;
    }

    let lbm: number;
    
    switch (calculationMethod) {
      case 'bodyfat':
        if (bodyFatPercentage < 0 || bodyFatPercentage > 50) {
          alert('Please enter a valid body fat percentage (0-50%)');
          return;
        }
        lbm = weightInKg * (1 - bodyFatPercentage / 100);
        setFatMass(weightInKg * (bodyFatPercentage / 100));
        break;
        
      case 'boer':
        // Boer formula
        if (gender === 'male') {
          lbm = (0.407 * weightInKg) + (0.267 * heightInCm) - 19.2;
        } else {
          lbm = (0.252 * weightInKg) + (0.473 * heightInCm) - 48.3;
        }
        setFatMass(weightInKg - lbm);
        break;
        
      case 'james':
        // James formula
        if (gender === 'male') {
          lbm = (1.1 * weightInKg) - 128 * Math.pow(weightInKg / heightInCm, 2);
        } else {
          lbm = (1.07 * weightInKg) - 148 * Math.pow(weightInKg / heightInCm, 2);
        }
        setFatMass(weightInKg - lbm);
        break;
        
      case 'hume':
        // Hume formula
        if (gender === 'male') {
          lbm = (0.32810 * weightInKg) + (0.33929 * heightInCm) - 29.5336;
        } else {
          lbm = (0.29569 * weightInKg) + (0.41813 * heightInCm) - 43.2933;
        }
        setFatMass(weightInKg - lbm);
        break;
        
      default:
        return;
    }
    
    setLeanBodyMass(Math.round(lbm * 10) / 10);
    setIsCalculated(true);
  };

  // Get method description
  const getMethodDescription = (method: string): string => {
    switch (method) {
      case 'bodyfat':
        return 'Uses body fat percentage to calculate lean mass directly';
      case 'boer':
        return 'Boer formula - based on height and weight, widely used in medical settings';
      case 'james':
        return 'James formula - considers body composition differences between genders';
      case 'hume':
        return 'Hume formula - commonly used in pharmaceutical calculations';
      default:
        return '';
    }
  };

  // Save calculation
  const handleSave = async () => {
    if (!leanBodyMass) {
      alert('Please calculate your lean body mass first');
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
        leanBodyMass,
        fatMass,
        calculationMethod,
        unit,
        height: unit === 'us' ? { feet: heightFeet, inches: heightInches } : { cm: heightCm },
        weight: unit === 'us' ? { lbs: weightLbs } : { kg: weightKg },
        bodyFatPercentage: calculationMethod === 'bodyfat' ? bodyFatPercentage : null,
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
          calculatorType: 'lean-body-mass',
          calculationData,
          title: `LBM: ${leanBodyMass}${unit === 'us' ? 'lbs' : 'kg'} (${calculationMethod})`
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
      alert('Failed to save calculation');
    }
  };

  // Print functionality
  const handlePrint = () => {
    window.print();
  };

  // Share functionality
  const handleShare = async () => {
    if (!leanBodyMass) {
      alert('Please calculate your lean body mass first');
      return;
    }

    const shareData = {
      title: 'Lean Body Mass Calculator Result',
      text: `My lean body mass is ${leanBodyMass}${unit === 'us' ? 'lbs' : 'kg'} using ${calculationMethod} method`,
      url: window.location.href
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(`${shareData.text} - ${shareData.url}`);
        alert('Result copied to clipboard!');
      }
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  // Export to CSV
  const exportToCSV = () => {
    if (!leanBodyMass) {
      alert('Please calculate your lean body mass first');
      return;
    }

    const csvData = [
      ['Metric', 'Value', 'Unit'],
      ['Lean Body Mass', leanBodyMass, unit === 'us' ? 'lbs' : 'kg'],
      ['Fat Mass', fatMass?.toFixed(1) || 'N/A', unit === 'us' ? 'lbs' : 'kg'],
      ['Calculation Method', calculationMethod, ''],
      ['Height', unit === 'us' ? `${heightFeet}'${heightInches}"` : `${heightCm}cm`, ''],
      ['Weight', unit === 'us' ? `${weightLbs}lbs` : `${weightKg}kg`, ''],
      ['Gender', gender, ''],
      ['Age', age, 'years'],
      ['Date', new Date().toLocaleDateString(), '']
    ];

    const csvContent = csvData.map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lean-body-mass-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  // Export to PDF
  const exportToPDF = async () => {
    if (!leanBodyMass) {
      alert('Please calculate your lean body mass first');
      return;
    }

    try {
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF();
      
      // Add title
      doc.setFontSize(20);
      doc.text('Lean Body Mass Calculator Results', 20, 30);
      
      // Add results
      doc.setFontSize(12);
      doc.text(`Lean Body Mass: ${leanBodyMass} ${unit === 'us' ? 'lbs' : 'kg'}`, 20, 50);
      doc.text(`Fat Mass: ${fatMass?.toFixed(1) || 'N/A'} ${unit === 'us' ? 'lbs' : 'kg'}`, 20, 65);
      doc.text(`Method: ${calculationMethod}`, 20, 80);
      doc.text(`Height: ${unit === 'us' ? `${heightFeet}'${heightInches}"` : `${heightCm}cm`}`, 20, 95);
      doc.text(`Weight: ${unit === 'us' ? `${weightLbs}lbs` : `${weightKg}kg`}`, 20, 110);
      doc.text(`Gender: ${gender}`, 20, 125);
      doc.text(`Age: ${age} years`, 20, 140);
      doc.text(`Date: ${new Date().toLocaleDateString()}`, 20, 155);
      
      doc.save(`lean-body-mass-${new Date().toISOString().split('T')[0]}.pdf`);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Error generating PDF. Please try again.');
    }
  };

  // Load saved calculation
  const handleLoadSavedCalculation = (calculation: any) => {
    const data = calculation.calculationData;
    
    setUnit(data.unit);
    setCalculationMethod(data.calculationMethod);
    setGender(data.gender);
    setAge(data.age);
    
    if (data.unit === 'us') {
      setHeightFeet(data.height.feet);
      setHeightInches(data.height.inches);
      setWeightLbs(data.weight.lbs);
    } else {
      setHeightCm(data.height.cm);
      setWeightKg(data.weight.kg);
    }
    
    if (data.bodyFatPercentage) {
      setBodyFatPercentage(data.bodyFatPercentage);
    }
    
    setLeanBodyMass(data.leanBodyMass);
    setFatMass(data.fatMass);
    setIsCalculated(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>Lean Body Mass Calculator - Modern Calculator</title>
        <meta name="description" content="Calculate your lean body mass using multiple formulas. Estimate muscle mass and non-fat body components for fitness and health assessment." />
        <link rel="canonical" href="https://calculatorhub.com/calculator/lean-body-mass-calculator" />
      </Head>

      <Header calculators={calculatorsData as Calculator[]} />

      <main className="flex-grow pt-24 pb-16">
        <div className="container-custom">
          <Breadcrumb items={getCalculatorBreadcrumbs('lean-body-mass-calculator')} />

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Left Column - Calculator UI */}
            <div className="w-full lg:w-2/3">
              <h1 className="text-3xl md:text-4xl font-bold mb-6">Lean Body Mass Calculator</h1>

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
                  {/* Calculation Method Selection */}
                  <div className="mb-6">
                    <label className="block text-sm font-medium text-neutral-700 mb-2">
                      Calculation Method
                    </label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      <button
                        type="button"
                        className={`p-3 text-left border rounded ${calculationMethod === 'bodyfat' ? 'border-primary bg-primary/5 text-primary' : 'border-neutral-300 hover:border-neutral-400'}`}
                        onClick={() => setCalculationMethod('bodyfat')}
                      >
                        <div className="font-medium">Body Fat %</div>
                        <div className="text-xs text-neutral-600">Most accurate if you know your body fat</div>
                      </button>
                      <button
                        type="button"
                        className={`p-3 text-left border rounded ${calculationMethod === 'boer' ? 'border-primary bg-primary/5 text-primary' : 'border-neutral-300 hover:border-neutral-400'}`}
                        onClick={() => setCalculationMethod('boer')}
                      >
                        <div className="font-medium">Boer Formula</div>
                        <div className="text-xs text-neutral-600">Medical standard, height & weight</div>
                      </button>
                      <button
                        type="button"
                        className={`p-3 text-left border rounded ${calculationMethod === 'james' ? 'border-primary bg-primary/5 text-primary' : 'border-neutral-300 hover:border-neutral-400'}`}
                        onClick={() => setCalculationMethod('james')}
                      >
                        <div className="font-medium">James Formula</div>
                        <div className="text-xs text-neutral-600">Gender-specific calculations</div>
                      </button>
                      <button
                        type="button"
                        className={`p-3 text-left border rounded ${calculationMethod === 'hume' ? 'border-primary bg-primary/5 text-primary' : 'border-neutral-300 hover:border-neutral-400'}`}
                        onClick={() => setCalculationMethod('hume')}
                      >
                        <div className="font-medium">Hume Formula</div>
                        <div className="text-xs text-neutral-600">Pharmaceutical standard</div>
                      </button>
                    </div>
                    <p className="text-xs text-neutral-600 mt-2">{getMethodDescription(calculationMethod)}</p>
                  </div>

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
                        min="2"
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
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-1">
                        Height
                      </label>
                      {unit === 'us' ? (
                        <div className="flex gap-2">
                          <div className="flex items-center flex-1">
                            <input
                              type="number"
                              value={heightFeet}
                              onChange={(e) => setHeightFeet(parseInt(e.target.value) || 0)}
                              min="1"
                              max="8"
                              className="w-full p-2 border border-neutral-300 rounded-l focus:ring-2 focus:ring-primary focus:border-primary"
                            />
                            <span className="bg-neutral-100 px-3 py-2 border border-l-0 border-neutral-300 rounded-r">ft</span>
                          </div>
                          <div className="flex items-center flex-1">
                            <input
                              type="number"
                              value={heightInches}
                              onChange={(e) => setHeightInches(parseInt(e.target.value) || 0)}
                              min="0"
                              max="11"
                              className="w-full p-2 border border-neutral-300 rounded-l focus:ring-2 focus:ring-primary focus:border-primary"
                            />
                            <span className="bg-neutral-100 px-3 py-2 border border-l-0 border-neutral-300 rounded-r">in</span>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center">
                          <input
                            type="number"
                            value={heightCm}
                            onChange={(e) => setHeightCm(parseInt(e.target.value) || 0)}
                            min="50"
                            max="250"
                            className="w-full p-2 border border-neutral-300 rounded-l focus:ring-2 focus:ring-primary focus:border-primary"
                          />
                          <span className="bg-neutral-100 px-3 py-2 border border-l-0 border-neutral-300 rounded-r">cm</span>
                        </div>
                      )}
                    </div>

                    {/* Weight Input */}
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-1">
                        Weight
                      </label>
                      <div className="flex items-center">
                        <input
                          type="number"
                          value={unit === 'us' ? weightLbs : weightKg}
                          onChange={(e) => unit === 'us' ? setWeightLbs(parseFloat(e.target.value) || 0) : setWeightKg(parseFloat(e.target.value) || 0)}
                          min="1"
                          max={unit === 'us' ? 1000 : 500}
                          step="0.1"
                          className="w-full p-2 border border-neutral-300 rounded-l focus:ring-2 focus:ring-primary focus:border-primary"
                        />
                        <span className="bg-neutral-100 px-3 py-2 border border-l-0 border-neutral-300 rounded-r">
                          {unit === 'us' ? 'lbs' : 'kg'}
                        </span>
                      </div>
                    </div>

                    {/* Body Fat Percentage (only for body fat method) */}
                    {calculationMethod === 'bodyfat' && (
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-neutral-700 mb-1">
                          Body Fat Percentage
                        </label>
                        <div className="flex items-center">
                          <input
                            type="number"
                            value={bodyFatPercentage}
                            onChange={(e) => setBodyFatPercentage(parseFloat(e.target.value) || 0)}
                            min="1"
                            max="50"
                            step="0.1"
                            className="w-full p-2 border border-neutral-300 rounded-l focus:ring-2 focus:ring-primary focus:border-primary"
                          />
                          <span className="bg-neutral-100 px-3 py-2 border border-l-0 border-neutral-300 rounded-r">%</span>
                        </div>
                        <p className="text-xs text-neutral-600 mt-1">
                          If you don&apos;t know your body fat percentage, try one of the other calculation methods.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Calculate Button */}
                  <button
                    onClick={calculateLeanBodyMass}
                    className="w-full bg-primary text-white py-3 px-6 rounded-lg font-medium hover:bg-primary-dark transition-colors"
                  >
                    Calculate Lean Body Mass
                  </button>

                  {/* Results */}
                  {isCalculated && leanBodyMass !== null && (
                    <div className="mt-6 p-4 bg-neutral-50 rounded-lg">
                      <h3 className="text-lg font-semibold mb-2">Your Results</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm text-neutral-600">Lean Body Mass</p>
                          <p className="text-2xl font-bold text-primary">
                            {unit === 'us' ? Math.round(leanBodyMass * 2.205 * 10) / 10 : leanBodyMass} {unit === 'us' ? 'lbs' : 'kg'}
                          </p>
                        </div>
                        {fatMass !== null && (
                          <div>
                            <p className="text-sm text-neutral-600">Fat Mass</p>
                            <p className="text-lg font-semibold text-neutral-700">
                              {unit === 'us' ? Math.round(fatMass * 2.205 * 10) / 10 : Math.round(fatMass * 10) / 10} {unit === 'us' ? 'lbs' : 'kg'}
                            </p>
                          </div>
                        )}
                      </div>
                      <div className="mt-3">
                        <p className="text-sm text-neutral-600">Calculation Method</p>
                        <p className="text-sm font-medium capitalize">{calculationMethod === 'bodyfat' ? 'Body Fat Percentage' : calculationMethod + ' Formula'}</p>
                      </div>
                      
                      {/* Action Buttons */}
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          onClick={handlePrint}
                          className="flex items-center gap-2 px-3 py-2 text-sm bg-white border border-neutral-300 rounded hover:bg-neutral-50 transition-colors"
                        >
                          <FiPrinter className="w-4 h-4" />
                          Print
                        </button>
                        <button
                          onClick={handleSave}
                          className="flex items-center gap-2 px-3 py-2 text-sm bg-white border border-neutral-300 rounded hover:bg-neutral-50 transition-colors"
                        >
                          <FiSave className="w-4 h-4" />
                          Save
                        </button>
                        <button
                          onClick={exportToCSV}
                          className="flex items-center gap-2 px-3 py-2 text-sm bg-white border border-neutral-300 rounded hover:bg-neutral-50 transition-colors"
                        >
                          <FiDownload className="w-4 h-4" />
                          CSV
                        </button>
                        <button
                          onClick={exportToPDF}
                          className="flex items-center gap-2 px-3 py-2 text-sm bg-white border border-neutral-300 rounded hover:bg-neutral-50 transition-colors"
                        >
                          <FiFileText className="w-4 h-4" />
                          PDF
                        </button>
                        <button
                          onClick={handleShare}
                          className="flex items-center gap-2 px-3 py-2 text-sm bg-white border border-neutral-300 rounded hover:bg-neutral-50 transition-colors"
                        >
                          <FiShare2 className="w-4 h-4" />
                          Share
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Information Section */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8">
                <div className="p-6">
                  <h2 className="text-2xl font-bold mb-6">Understanding Lean Body Mass</h2>
                  <div className="prose max-w-none">
                    
                    {/* What is Lean Body Mass */}
                    <div className="mb-6">
                      <h3 className="text-lg font-semibold mb-3">What is Lean Body Mass?</h3>
                      <p className="mb-3">
                        Lean Body Mass (LBM) represents the weight of everything in your body except fat. 
                        This includes muscles, bones, organs, blood, connective tissues, and other non-fat components. 
                        It&apos;s a crucial metric for fitness assessment, health monitoring, and medical calculations.
                      </p>
                      <p className="mb-3">
                        Unlike total body weight, lean body mass provides insight into your body composition 
                        and is a better indicator of metabolic health and physical fitness.
                      </p>
                    </div>

                    {/* Calculation Methods */}
                    <div className="mb-6">
                      <h3 className="text-lg font-semibold mb-3">LBM Calculation Methods</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-4 bg-neutral-50 rounded-lg">
                          <h4 className="font-medium mb-2">Body Fat Percentage Method</h4>
                          <p className="text-sm text-neutral-600 mb-2">
                            <strong>Formula:</strong> LBM = Total Weight × (1 - Body Fat %)
                          </p>
                          <p className="text-sm text-neutral-600">
                            Most accurate when you know your body fat percentage from DEXA, BodPod, or other reliable methods.
                          </p>
                        </div>
                        <div className="p-4 bg-neutral-50 rounded-lg">
                          <h4 className="font-medium mb-2">Boer Formula</h4>
                          <p className="text-sm text-neutral-600 mb-2">
                            <strong>Men:</strong> (0.407 × weight) + (0.267 × height) - 19.2
                          </p>
                          <p className="text-sm text-neutral-600 mb-2">
                            <strong>Women:</strong> (0.252 × weight) + (0.473 × height) - 48.3
                          </p>
                          <p className="text-sm text-neutral-600">
                            Widely used in medical settings and research.
                          </p>
                        </div>
                        <div className="p-4 bg-neutral-50 rounded-lg">
                          <h4 className="font-medium mb-2">James Formula</h4>
                          <p className="text-sm text-neutral-600 mb-2">
                            <strong>Men:</strong> (1.1 × weight) - 128 × (weight/height)²
                          </p>
                          <p className="text-sm text-neutral-600 mb-2">
                            <strong>Women:</strong> (1.07 × weight) - 148 × (weight/height)²
                          </p>
                          <p className="text-sm text-neutral-600">
                            Considers body composition differences between genders.
                          </p>
                        </div>
                        <div className="p-4 bg-neutral-50 rounded-lg">
                          <h4 className="font-medium mb-2">Hume Formula</h4>
                          <p className="text-sm text-neutral-600 mb-2">
                            <strong>Men:</strong> (0.32810 × weight) + (0.33929 × height) - 29.5336
                          </p>
                          <p className="text-sm text-neutral-600 mb-2">
                            <strong>Women:</strong> (0.29569 × weight) + (0.41813 × height) - 43.2933
                          </p>
                          <p className="text-sm text-neutral-600">
                            Commonly used in pharmaceutical calculations for drug dosing.
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* LBM Ranges */}
                    <div className="mb-6">
                      <h3 className="text-lg font-semibold mb-3">Typical LBM Ranges</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <h4 className="font-medium mb-3 text-blue-600">Men</h4>
                          <div className="space-y-2">
                            <div className="flex justify-between items-center p-2 bg-blue-50 rounded">
                              <span className="text-sm font-medium">Sedentary</span>
                              <span className="text-sm">60-70% of body weight</span>
                            </div>
                            <div className="flex justify-between items-center p-2 bg-blue-50 rounded">
                              <span className="text-sm font-medium">Active</span>
                              <span className="text-sm">70-80% of body weight</span>
                            </div>
                            <div className="flex justify-between items-center p-2 bg-blue-50 rounded">
                              <span className="text-sm font-medium">Athletic</span>
                              <span className="text-sm">80-90% of body weight</span>
                            </div>
                          </div>
                        </div>
                        <div>
                          <h4 className="font-medium mb-3 text-pink-600">Women</h4>
                          <div className="space-y-2">
                            <div className="flex justify-between items-center p-2 bg-pink-50 rounded">
                              <span className="text-sm font-medium">Sedentary</span>
                              <span className="text-sm">50-60% of body weight</span>
                            </div>
                            <div className="flex justify-between items-center p-2 bg-pink-50 rounded">
                              <span className="text-sm font-medium">Active</span>
                              <span className="text-sm">60-70% of body weight</span>
                            </div>
                            <div className="flex justify-between items-center p-2 bg-pink-50 rounded">
                              <span className="text-sm font-medium">Athletic</span>
                              <span className="text-sm">70-80% of body weight</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Why LBM Matters */}
                    <div className="mb-6">
                      <h3 className="text-lg font-semibold mb-3">Why Lean Body Mass Matters</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <h4 className="font-medium mb-2 text-green-600">Health Benefits</h4>
                          <ul className="list-disc pl-5 space-y-1 text-sm">
                            <li>Higher metabolic rate and calorie burn</li>
                            <li>Better insulin sensitivity</li>
                            <li>Improved bone density</li>
                            <li>Enhanced immune function</li>
                            <li>Better cardiovascular health</li>
                          </ul>
                        </div>
                        <div>
                          <h4 className="font-medium mb-2 text-purple-600">Practical Applications</h4>
                          <ul className="list-disc pl-5 space-y-1 text-sm">
                            <li>Tracking fitness progress</li>
                            <li>Setting realistic weight goals</li>
                            <li>Medical drug dosing calculations</li>
                            <li>Nutritional planning</li>
                            <li>Athletic performance optimization</li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* How to Improve LBM */}
                    <div className="mb-6">
                      <h3 className="text-lg font-semibold mb-3">How to Improve Lean Body Mass</h3>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="p-4 bg-orange-50 rounded-lg">
                          <h4 className="font-medium mb-2 text-orange-600">Exercise</h4>
                          <ul className="text-sm space-y-1">
                            <li>• Resistance training 3-4x/week</li>
                            <li>• Progressive overload</li>
                            <li>• Compound movements</li>
                            <li>• High-intensity interval training</li>
                          </ul>
                        </div>
                        <div className="p-4 bg-green-50 rounded-lg">
                          <h4 className="font-medium mb-2 text-green-600">Nutrition</h4>
                          <ul className="text-sm space-y-1">
                            <li>• Adequate protein (0.8-1.2g/kg)</li>
                            <li>• Balanced macronutrients</li>
                            <li>• Proper hydration</li>
                            <li>• Nutrient timing</li>
                          </ul>
                        </div>
                        <div className="p-4 bg-blue-50 rounded-lg">
                          <h4 className="font-medium mb-2 text-blue-600">Recovery</h4>
                          <ul className="text-sm space-y-1">
                            <li>• 7-9 hours of sleep</li>
                            <li>• Rest days between workouts</li>
                            <li>• Stress management</li>
                            <li>• Active recovery</li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* Frequently Asked Questions */}
                    <div className="mb-6">
                      <h3 className="text-lg font-semibold mb-3">Frequently Asked Questions</h3>
                      <div className="space-y-4">
                        <div className="p-4 bg-neutral-50 rounded-lg">
                          <h4 className="font-medium mb-2">What&apos;s the difference between lean body mass and muscle mass?</h4>
                          <p className="text-sm text-neutral-600">
                            Lean body mass includes all non-fat tissue (muscles, bones, organs, water), while muscle mass 
                            refers specifically to skeletal muscle tissue. LBM is typically 70-85% muscle mass.
                          </p>
                        </div>
                        <div className="p-4 bg-neutral-50 rounded-lg">
                          <h4 className="font-medium mb-2">How accurate are LBM calculation formulas?</h4>
                          <p className="text-sm text-neutral-600">
                            Formulas provide estimates with 3-5% accuracy. For precise measurements, use DEXA scans, 
                            BodPod, or underwater weighing. The body fat percentage method is most accurate when 
                            body fat is measured precisely.
                          </p>
                        </div>
                        <div className="p-4 bg-neutral-50 rounded-lg">
                          <h4 className="font-medium mb-2">Can lean body mass decrease with age?</h4>
                          <p className="text-sm text-neutral-600">
                            Yes, sarcopenia (muscle loss) typically begins around age 30, with 3-8% muscle mass loss 
                            per decade. Regular resistance training and adequate protein intake can help maintain LBM.
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Important Note */}
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                      <h4 className="font-medium text-amber-800 mb-2">Important Note</h4>
                      <p className="text-sm text-amber-700">
                        LBM calculations are estimates and can vary based on individual factors like bone density, 
                        muscle fiber type, hydration status, and ethnicity. For medical decisions or precise body 
                        composition analysis, consult healthcare professionals and consider advanced measurement methods.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column - Sidebar */}
            <div className="w-full lg:w-1/3 space-y-6">
              {/* Related Calculators */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200">
                <div className="p-4 border-b border-neutral-200">
                  <h3 className="text-lg font-semibold text-neutral-800">Related Calculators</h3>
                </div>
                <div className="p-4">
                  <RelatedCalculators calculators={relatedCalculators} currentCalculatorId="lean-body-mass-calculator" />
                </div>
              </div>

              {/* Save Calculation */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200">
                <div className="p-4 border-b border-neutral-200">
                  <h3 className="text-lg font-semibold text-neutral-800">Save Calculation</h3>
                </div>
                <div className="p-4">
                  <p className="text-sm text-neutral-600 mb-3">
                    Save your lean body mass calculation to track your progress over time.
                  </p>
                  <button
                    onClick={handleSave}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors"
                  >
                    <FiBookmark className="w-4 h-4" />
                    Save This Calculation
                  </button>
                </div>
              </div>

              {/* Saved Calculations */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200">
                <div className="p-4 border-b border-neutral-200">
                  <h3 className="text-lg font-semibold text-neutral-800">Saved Calculations</h3>
                </div>
                <div className="p-4">
                  <SavedCalculations 
                    ref={savedCalculationsRef}
                    calculatorType="lean-body-mass"
                  />
                </div>
              </div>

              {/* About Units */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200">
                <div className="p-4 border-b border-neutral-200">
                  <h3 className="text-lg font-semibold text-neutral-800">About Units</h3>
                </div>
                <div className="p-4">
                  <div className="space-y-3">
                    <div>
                      <h4 className="font-medium text-sm text-neutral-800 mb-1">Imperial (US)</h4>
                      <p className="text-xs text-neutral-600">
                        Height in feet and inches, weight in pounds (lbs)
                      </p>
                    </div>
                    <div>
                      <h4 className="font-medium text-sm text-neutral-800 mb-1">Metric</h4>
                      <p className="text-xs text-neutral-600">
                        Height in centimeters (cm), weight in kilograms (kg)
                      </p>
                    </div>
                    <div className="pt-2 border-t border-neutral-200">
                      <p className="text-xs text-neutral-600">
                        <strong>Tip:</strong> Use the unit toggle above to switch between measurement systems.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Advertisement Placeholder */}
              <div className="bg-neutral-100 rounded-lg border-2 border-dashed border-neutral-300">
                <div className="p-6 text-center">
                  <div className="text-neutral-400 mb-2">
                    <svg className="w-12 h-12 mx-auto" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <p className="text-sm text-neutral-500 font-medium">Advertisement</p>
                  <p className="text-xs text-neutral-400 mt-1">300 x 250</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer 
        categories={getCategoriesWithCounts(calculatorsData as Calculator[])}
        popularCalculators={popularCalculators}
      />
    </div>
  );
};

export const getStaticProps: GetStaticProps = async () => {
  const calculator = calculatorsData.find(calc => calc.slug === 'lean-body-mass-calculator');
  
  if (!calculator) {
    return {
      notFound: true,
    };
  }

  const relatedCalculators = calculatorsData
    .filter(calc => 
      calc.category === calculator.category && 
      calc.slug !== calculator.slug
    )
    .slice(0, 5);

  const popularCalculators = getPopularCalculators(calculatorsData as Calculator[], 5);

  return {
    props: {
      calculator,
      relatedCalculators,
      popularCalculators,
    },
  };
};

export default LeanBodyMassCalculator;