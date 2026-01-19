import { useState, useEffect, useRef } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { GetStaticProps } from 'next';
import { FiPrinter, FiSave, FiShare2, FiBookmark, FiDownload } from 'react-icons/fi';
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

interface BodyFatCalculatorProps {
  calculator: Calculator;
  relatedCalculators: Calculator[];
  popularCalculators: Calculator[];
  categories: any[];
}

const BodyFatCalculator = ({ calculator, relatedCalculators, popularCalculators, categories }: BodyFatCalculatorProps) => {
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
  const [waistInches, setWaistInches] = useState<number>(32);
  const [waistCm, setWaistCm] = useState<number>(81);
  const [neckInches, setNeckInches] = useState<number>(15);
  const [neckCm, setNeckCm] = useState<number>(38);
  const [hipInches, setHipInches] = useState<number>(38);
  const [hipCm, setHipCm] = useState<number>(96);
  const [bodyFat, setBodyFat] = useState<number | null>(null);
  const [bodyFatCategory, setBodyFatCategory] = useState<string>('');
  const [isCalculated, setIsCalculated] = useState<boolean>(false);

  // Saved calculations ref
  const savedCalculationsRef = useRef<SavedCalculationsRef>(null);

  // Handle print, save, share, and export actions
  const handlePrint = () => {
    window.print();
  };

  const handleShare = () => {
    // Create shareable URL with query parameters
    if (isCalculated && bodyFat !== null) {
      const url = new URL(window.location.href);
      url.searchParams.set('bodyFat', bodyFat.toString());
      url.searchParams.set('category', bodyFatCategory);
      
      // Copy to clipboard
      navigator.clipboard.writeText(url.toString())
        .then(() => alert('Link copied to clipboard!'))
        .catch(() => alert('Failed to copy link'));
    }
  };

  // Export to CSV
  const exportToCSV = () => {
    if (!isCalculated || bodyFat === null) {
      alert('Please calculate your body fat percentage first');
      return;
    }
    
    const headers = ['Measurement', 'Value', 'Unit'];
    const csvContent = [
      headers.join(','),
      ['Body Fat Percentage', bodyFat, '%'].join(','),
      ['Category', bodyFatCategory, ''].join(','),
      ['Gender', gender, ''].join(','),
      ['Age', age, 'years'].join(','),
      ['Height', unit === 'us' ? `${heightFt}'${heightIn}"` : heightCm, unit === 'us' ? '' : 'cm'].join(','),
      ['Weight', unit === 'us' ? weightLbs : weightKg, unit === 'us' ? 'lbs' : 'kg'].join(','),
      ['Waist', unit === 'us' ? waistInches : waistCm, unit === 'us' ? 'in' : 'cm'].join(','),
      ['Neck', unit === 'us' ? neckInches : neckCm, unit === 'us' ? 'in' : 'cm'].join(','),
      ...(gender === 'female' ? [['Hip', unit === 'us' ? hipInches : hipCm, unit === 'us' ? 'in' : 'cm'].join(',')] : [])
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'body-fat-calculation.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  // Handle unit change
  const handleUnitChange = (newUnit: 'us' | 'metric') => {
    if (newUnit === unit) return;
    
    if (newUnit === 'metric') {
      // Convert US to metric
      setHeightCm(Math.round((heightFt * 12 + heightIn) * 2.54));
      setWeightKg(Math.round(weightLbs * 0.453592 * 10) / 10);
      setWaistCm(Math.round(waistInches * 2.54));
      setNeckCm(Math.round(neckInches * 2.54));
      setHipCm(Math.round(hipInches * 2.54));
    } else {
      // Convert metric to US
      const totalInches = Math.round(heightCm / 2.54);
      setHeightFt(Math.floor(totalInches / 12));
      setHeightIn(totalInches % 12);
      setWeightLbs(Math.round(weightKg * 2.20462));
      setWaistInches(Math.round(waistCm / 2.54 * 10) / 10);
      setNeckInches(Math.round(neckCm / 2.54 * 10) / 10);
      setHipInches(Math.round(hipCm / 2.54 * 10) / 10);
    }
    
    setUnit(newUnit);
  };

  // Calculate body fat percentage using US Navy method
  const calculateBodyFat = () => {
    let heightInCm = unit === 'metric' ? heightCm : (heightFt * 12 + heightIn) * 2.54;
    let waistInCm = unit === 'metric' ? waistCm : waistInches * 2.54;
    let neckInCm = unit === 'metric' ? neckCm : neckInches * 2.54;
    let hipInCm = unit === 'metric' ? hipCm : hipInches * 2.54;

    let bodyFatPercentage: number;

    if (gender === 'male') {
      // US Navy formula for men: 495 / (1.0324 - 0.19077 * log10(waist - neck) + 0.15456 * log10(height)) - 450
      bodyFatPercentage = 495 / (1.0324 - 0.19077 * Math.log10(waistInCm - neckInCm) + 0.15456 * Math.log10(heightInCm)) - 450;
    } else {
      // US Navy formula for women: 495 / (1.29579 - 0.35004 * log10(waist + hip - neck) + 0.22100 * log10(height)) - 450
      bodyFatPercentage = 495 / (1.29579 - 0.35004 * Math.log10(waistInCm + hipInCm - neckInCm) + 0.22100 * Math.log10(heightInCm)) - 450;
    }

    setBodyFat(Math.round(bodyFatPercentage * 10) / 10);
    setBodyFatCategory(getBodyFatCategory(bodyFatPercentage, gender));
    setIsCalculated(true);
  };

  // Get body fat category
  const getBodyFatCategory = (bodyFat: number, gender: 'male' | 'female'): string => {
    if (gender === 'male') {
      if (bodyFat < 6) return 'Essential Fat';
      if (bodyFat < 14) return 'Athletes';
      if (bodyFat < 18) return 'Fitness';
      if (bodyFat < 25) return 'Average';
      return 'Obese';
    } else {
      if (bodyFat < 14) return 'Essential Fat';
      if (bodyFat < 21) return 'Athletes';
      if (bodyFat < 25) return 'Fitness';
      if (bodyFat < 32) return 'Average';
      return 'Obese';
    }
  };

  // Save calculation
  const handleSave = async () => {
    if (!bodyFat) {
      alert('Please calculate your body fat percentage first');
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
        bodyFat,
        category: bodyFatCategory,
        unit,
        height: unit === 'us' ? { feet: heightFt, inches: heightIn } : { cm: heightCm },
        weight: unit === 'us' ? { lbs: weightLbs } : { kg: weightKg },
        waist: unit === 'us' ? { inches: waistInches } : { cm: waistCm },
        neck: unit === 'us' ? { inches: neckInches } : { cm: neckCm },
        hip: unit === 'us' ? { inches: hipInches } : { cm: hipCm },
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
          calculatorType: 'body-fat',
          calculationData,
          title: `Body Fat: ${bodyFat}% (${bodyFatCategory})`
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

  const handleLoadSavedCalculation = (calculationData: any) => {
    try {
      // Set unit first
      setUnit(calculationData.unit);
      
      // Set basic data
      setAge(calculationData.age);
      setGender(calculationData.gender);
      
      // Set height based on unit
      if (calculationData.unit === 'us') {
        setHeightFt(calculationData.height.feet);
        setHeightIn(calculationData.height.inches);
        // Convert to metric for internal calculations
        const totalInches = calculationData.height.feet * 12 + calculationData.height.inches;
        setHeightCm(Math.round(totalInches * 2.54));
      } else {
        setHeightCm(calculationData.height.cm);
        // Convert to US for internal calculations
        const totalInches = calculationData.height.cm / 2.54;
        setHeightFt(Math.floor(totalInches / 12));
        setHeightIn(Math.round(totalInches % 12));
      }
      
      // Set weight based on unit
      if (calculationData.unit === 'us') {
        setWeightLbs(calculationData.weight.lbs);
        setWeightKg(Math.round(calculationData.weight.lbs / 2.205));
      } else {
        setWeightKg(calculationData.weight.kg);
        setWeightLbs(Math.round(calculationData.weight.kg * 2.205));
      }
      
      // Set measurements based on unit
      if (calculationData.unit === 'us') {
        setWaistInches(calculationData.waist.inches);
        setWaistCm(Math.round(calculationData.waist.inches * 2.54));
        setNeckInches(calculationData.neck.inches);
        setNeckCm(Math.round(calculationData.neck.inches * 2.54));
        if (calculationData.hip) {
          setHipInches(calculationData.hip.inches);
          setHipCm(Math.round(calculationData.hip.inches * 2.54));
        }
      } else {
        setWaistCm(calculationData.waist.cm);
        setWaistInches(Math.round(calculationData.waist.cm / 2.54));
        setNeckCm(calculationData.neck.cm);
        setNeckInches(Math.round(calculationData.neck.cm / 2.54));
        if (calculationData.hip) {
          setHipCm(calculationData.hip.cm);
          setHipInches(Math.round(calculationData.hip.cm / 2.54));
        }
      }
      
      // Set results
      setBodyFat(calculationData.bodyFat);
      setBodyFatCategory(calculationData.category);
      setIsCalculated(true);
      
    } catch (error) {
      console.error('Error loading saved calculation:', error);
      alert('Failed to load saved calculation');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>Body Fat Percentage Calculator - Modern Calculator</title>
        <meta name="description" content="Calculate your body fat percentage using the US Navy method. Get accurate body composition analysis." />
        <link rel="canonical" href="https://calculatorhub.com/calculator/body-fat-percentage-calculator" />
      </Head>

      <Header calculators={calculatorsData as Calculator[]} />

      <main className="flex-grow pt-24 pb-16">
        <div className="container-custom">
          <Breadcrumb items={getCalculatorBreadcrumbs('body-fat-percentage-calculator')} />

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Left Column - Calculator UI */}
            <div className="w-full lg:w-2/3">
              <h1 className="text-3xl md:text-4xl font-bold mb-6">Body Fat Percentage Calculator</h1>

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
                    {unit === 'us' ? (
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-neutral-700 mb-1">
                          Height
                        </label>
                        <div className="flex space-x-4">
                          <div className="flex-1">
                            <div className="flex items-center">
                              <input
                                type="number"
                                value={heightFt}
                                onChange={(e) => setHeightFt(parseInt(e.target.value) || 0)}
                                min="1"
                                max="8"
                                className="w-full p-2 border border-neutral-300 rounded-l focus:ring-2 focus:ring-primary focus:border-primary"
                              />
                              <span className="bg-neutral-100 px-3 py-2 border border-l-0 border-neutral-300 rounded-r">
                                ft
                              </span>
                            </div>
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center">
                              <input
                                type="number"
                                value={heightIn}
                                onChange={(e) => setHeightIn(parseInt(e.target.value) || 0)}
                                min="0"
                                max="11"
                                className="w-full p-2 border border-neutral-300 rounded-l focus:ring-2 focus:ring-primary focus:border-primary"
                              />
                              <span className="bg-neutral-100 px-3 py-2 border border-l-0 border-neutral-300 rounded-r">
                                in
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="md:col-span-2">
                        <label htmlFor="height-cm" className="block text-sm font-medium text-neutral-700 mb-1">
                          Height
                        </label>
                        <div className="flex items-center">
                          <input
                            type="number"
                            id="height-cm"
                            value={heightCm}
                            onChange={(e) => setHeightCm(parseInt(e.target.value) || 0)}
                            min="50"
                            max="250"
                            className="w-full p-2 border border-neutral-300 rounded-l focus:ring-2 focus:ring-primary focus:border-primary"
                          />
                          <span className="bg-neutral-100 px-3 py-2 border border-l-0 border-neutral-300 rounded-r">
                            cm
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Weight Input */}
                    <div className="md:col-span-2">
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

                    {/* Waist Input */}
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-1">
                        Waist Circumference
                      </label>
                      <div className="flex items-center">
                        <input
                          type="number"
                          value={unit === 'us' ? waistInches : waistCm}
                          onChange={(e) => unit === 'us' ? setWaistInches(parseFloat(e.target.value) || 0) : setWaistCm(parseFloat(e.target.value) || 0)}
                          min="1"
                          max={unit === 'us' ? 100 : 250}
                          step="0.1"
                          className="w-full p-2 border border-neutral-300 rounded-l focus:ring-2 focus:ring-primary focus:border-primary"
                        />
                        <span className="bg-neutral-100 px-3 py-2 border border-l-0 border-neutral-300 rounded-r">
                          {unit === 'us' ? 'in' : 'cm'}
                        </span>
                      </div>
                    </div>

                    {/* Neck Input */}
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-1">
                        Neck Circumference
                      </label>
                      <div className="flex items-center">
                        <input
                          type="number"
                          value={unit === 'us' ? neckInches : neckCm}
                          onChange={(e) => unit === 'us' ? setNeckInches(parseFloat(e.target.value) || 0) : setNeckCm(parseFloat(e.target.value) || 0)}
                          min="1"
                          max={unit === 'us' ? 30 : 75}
                          step="0.1"
                          className="w-full p-2 border border-neutral-300 rounded-l focus:ring-2 focus:ring-primary focus:border-primary"
                        />
                        <span className="bg-neutral-100 px-3 py-2 border border-l-0 border-neutral-300 rounded-r">
                          {unit === 'us' ? 'in' : 'cm'}
                        </span>
                      </div>
                    </div>

                    {/* Hip Input (for females) */}
                    {gender === 'female' && (
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-neutral-700 mb-1">
                          Hip Circumference
                        </label>
                        <div className="flex items-center">
                          <input
                            type="number"
                            value={unit === 'us' ? hipInches : hipCm}
                            onChange={(e) => unit === 'us' ? setHipInches(parseFloat(e.target.value) || 0) : setHipCm(parseFloat(e.target.value) || 0)}
                            min="1"
                            max={unit === 'us' ? 100 : 250}
                            step="0.1"
                            className="w-full p-2 border border-neutral-300 rounded-l focus:ring-2 focus:ring-primary focus:border-primary"
                          />
                          <span className="bg-neutral-100 px-3 py-2 border border-l-0 border-neutral-300 rounded-r">
                            {unit === 'us' ? 'in' : 'cm'}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Calculate Button */}
                  <button
                    onClick={calculateBodyFat}
                    className="w-full bg-primary text-white py-3 px-6 rounded-lg font-medium hover:bg-primary-dark transition-colors"
                  >
                    Calculate Body Fat Percentage
                  </button>

                  {/* Results */}
                  {isCalculated && bodyFat !== null && (
                    <div className="mt-6 p-4 bg-neutral-50 rounded-lg">
                      <h3 className="text-lg font-semibold mb-2">Your Results</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm text-neutral-600">Body Fat Percentage</p>
                          <p className="text-2xl font-bold text-primary">{bodyFat}%</p>
                        </div>
                        <div>
                          <p className="text-sm text-neutral-600">Category</p>
                          <p className="text-lg font-semibold">{bodyFatCategory}</p>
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
                          onClick={exportToCSV}
                          className="flex items-center text-sm text-neutral-600 hover:text-primary transition-colors"
                        >
                          <FiDownload className="mr-1" /> Export CSV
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
              </div>

              {/* What is Body Fat Percentage Section */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-8">
                <div className="prose max-w-none">
                  <h2 className="text-xl font-semibold mb-4">What is Body Fat Percentage?</h2>
                  <p className="mb-4">
                    Body fat percentage is the proportion of fat to the total body weight. It&apos;s a more accurate indicator of health and fitness than weight alone, 
                    as it distinguishes between muscle mass and fat mass. This calculator uses the US Navy method, which is considered one of the most accurate 
                    methods for estimating body fat percentage using body measurements.
                  </p>
                  <p className="mb-4">
                    Unlike BMI, which only considers height and weight, body fat percentage provides a clearer picture of body composition. 
                    Two people with the same BMI can have vastly different body fat percentages due to differences in muscle mass.
                  </p>
                </div>
              </div>

              {/* Body Fat Calculation Formula Section */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-8">
                <div className="prose max-w-none">
                  <h2 className="text-xl font-semibold mb-4">Body Fat Calculation Formula</h2>
                  <p className="mb-4">
                    This calculator uses the US Navy method, which employs different formulas for men and women:
                  </p>
                  
                  <div className="bg-neutral-50 p-4 rounded-lg mb-4">
                    <h3 className="text-lg font-semibold mb-2">For Men:</h3>
                    <p className="font-mono text-sm mb-2">
                      Body Fat % = 495 / (1.0324 - 0.19077 × log₁₀(waist - neck) + 0.15456 × log₁₀(height)) - 450
                    </p>
                  </div>

                  <div className="bg-neutral-50 p-4 rounded-lg mb-4">
                    <h3 className="text-lg font-semibold mb-2">For Women:</h3>
                    <p className="font-mono text-sm mb-2">
                      Body Fat % = 495 / (1.29579 - 0.35004 × log₁₀(waist + hip - neck) + 0.22100 × log₁₀(height)) - 450
                    </p>
                  </div>

                  <p className="text-sm text-neutral-600">
                    All measurements should be in centimeters for the formula. The calculator automatically converts units as needed.
                  </p>
                </div>
              </div>

              {/* Body Fat Categories Section */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-8">
                <div className="prose max-w-none">
                  <h2 className="text-xl font-semibold mb-4">Body Fat Categories</h2>
                  <p className="mb-4">
                    Body fat percentage ranges vary between men and women due to biological differences. Here are the standard categories:
                  </p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
                    <div className="bg-blue-50 p-4 rounded-lg">
                      <h3 className="text-lg font-semibold mb-3 text-blue-800">Men</h3>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="font-medium">Essential Fat:</span>
                          <span>2-5%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="font-medium">Athletes:</span>
                          <span>6-13%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="font-medium">Fitness:</span>
                          <span>14-17%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="font-medium">Average:</span>
                          <span>18-24%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="font-medium">Obese:</span>
                          <span>25%+</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="bg-pink-50 p-4 rounded-lg">
                      <h3 className="text-lg font-semibold mb-3 text-pink-800">Women</h3>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="font-medium">Essential Fat:</span>
                          <span>10-13%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="font-medium">Athletes:</span>
                          <span>14-20%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="font-medium">Fitness:</span>
                          <span>21-24%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="font-medium">Average:</span>
                          <span>25-31%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="font-medium">Obese:</span>
                          <span>32%+</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* How to Measure Section */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-8">
                <div className="prose max-w-none">
                  <h2 className="text-xl font-semibold mb-4">How to Take Accurate Measurements</h2>
                  <p className="mb-4">
                    Accurate measurements are crucial for reliable body fat percentage calculations. Follow these guidelines:
                  </p>
                  
                  <div className="space-y-4">
                    <div className="border-l-4 border-primary pl-4">
                      <h3 className="font-semibold mb-2">Waist Measurement</h3>
                      <ul className="list-disc pl-5 space-y-1 text-sm">
                        <li>Measure at the narrowest point of your waist, usually just above the navel</li>
                        <li>Keep the tape measure level and snug but not tight</li>
                        <li>Breathe normally and measure at the end of a normal exhale</li>
                        <li>Don&apos;t suck in your stomach</li>
                      </ul>
                    </div>

                    <div className="border-l-4 border-primary pl-4">
                      <h3 className="font-semibold mb-2">Neck Measurement</h3>
                      <ul className="list-disc pl-5 space-y-1 text-sm">
                        <li>Measure just below the larynx (Adam&apos;s apple)</li>
                        <li>Keep your head in a normal position</li>
                        <li>The tape should be snug but not tight</li>
                        <li>Round down to the nearest half inch</li>
                      </ul>
                    </div>

                    <div className="border-l-4 border-primary pl-4">
                      <h3 className="font-semibold mb-2">Hip Measurement (Women Only)</h3>
                      <ul className="list-disc pl-5 space-y-1 text-sm">
                        <li>Measure at the widest point of your hips</li>
                        <li>Keep the tape measure level around your body</li>
                        <li>Stand with feet together</li>
                        <li>Don&apos;t compress the soft tissue</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>

              {/* Limitations Section */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-8">
                <div className="prose max-w-none">
                  <h2 className="text-xl font-semibold mb-4">Limitations of Body Fat Calculators</h2>
                  <p className="mb-4">
                    While the US Navy method is more accurate than BMI, it still has limitations:
                  </p>
                  
                  <ul className="list-disc pl-5 space-y-2 text-sm">
                    <li><strong>Measurement accuracy:</strong> Results depend heavily on accurate measurements</li>
                    <li><strong>Individual variation:</strong> Body fat distribution varies among individuals</li>
                    <li><strong>Age considerations:</strong> The formula may be less accurate for very young or elderly individuals</li>
                    <li><strong>Athletic populations:</strong> May overestimate body fat in very muscular individuals</li>
                    <li><strong>Ethnicity:</strong> The formula was developed primarily using data from specific populations</li>
                  </ul>
                  
                  <p className="mt-4 text-sm text-neutral-600">
                    For the most accurate body composition analysis, consider professional methods like DEXA scans, 
                    hydrostatic weighing, or bioelectrical impedance analysis.
                  </p>
                </div>
              </div>

              {/* Frequently Asked Questions Section */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-8">
                <div className="prose max-w-none">
                  <h2 className="text-xl font-semibold mb-4">Frequently Asked Questions</h2>
                  
                  <div className="space-y-4">
                    <div>
                      <h3 className="font-semibold mb-2">What&apos;s the difference between body fat percentage and BMI?</h3>
                      <p className="text-sm text-neutral-700">
                        BMI only considers height and weight, while body fat percentage distinguishes between muscle and fat mass. 
                        Body fat percentage provides a more accurate assessment of body composition and health risks.
                      </p>
                    </div>

                    <div>
                      <h3 className="font-semibold mb-2">How often should I measure my body fat percentage?</h3>
                      <p className="text-sm text-neutral-700">
                        For tracking progress, measure monthly. Daily fluctuations are normal due to hydration, food intake, 
                        and other factors. Focus on long-term trends rather than daily changes.
                      </p>
                    </div>

                    <div>
                      <h3 className="font-semibold mb-2">Is the US Navy method accurate?</h3>
                      <p className="text-sm text-neutral-700">
                        The US Navy method is generally accurate within 3-4% for most people. It&apos;s more accurate than BMI 
                        but less precise than professional methods like DEXA scans.
                      </p>
                    </div>

                    <div>
                      <h3 className="font-semibold mb-2">What&apos;s a healthy body fat percentage?</h3>
                      <p className="text-sm text-neutral-700">
                        For men, 10-20% is generally considered healthy, while for women, 16-25% is typical. 
                        Athletes may have lower percentages, while some variation is normal based on age and genetics.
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
                    currentCalculatorId="body-fat-percentage-calculator" 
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
        categories={categories} 
        popularCalculators={popularCalculators.map(calc => ({ title: calc.title, slug: calc.slug }))}
      />
    </div>
  );
};

export const getStaticProps: GetStaticProps = async () => {
  const calculator = calculatorsData.find(calc => calc.slug === 'body-fat-percentage-calculator');
  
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
  const categories = getCategoriesWithCounts(calculatorsData as Calculator[]);

  return {
    props: {
      calculator,
      relatedCalculators,
      popularCalculators,
      categories,
    },
  };
};

export default BodyFatCalculator;
