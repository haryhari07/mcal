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

interface BodySurfaceAreaCalculatorProps {
  calculator: Calculator;
  relatedCalculators: Calculator[];
  popularCalculators: Calculator[];
}

const BodySurfaceAreaCalculator = ({ calculator, relatedCalculators, popularCalculators }: BodySurfaceAreaCalculatorProps) => {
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
  const [formula, setFormula] = useState<'dubois' | 'mosteller' | 'haycock' | 'gehan' | 'boyd'>('dubois');
  const [bodySurfaceArea, setBodySurfaceArea] = useState<number | null>(null);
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

  // Calculate body surface area
  const calculateBodySurfaceArea = () => {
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

    let bsa: number;
    
    switch (formula) {
      case 'dubois':
        // Du Bois & Du Bois formula: BSA = 0.007184 × W^0.425 × H^0.725
        bsa = 0.007184 * Math.pow(weightInKg, 0.425) * Math.pow(heightInCm, 0.725);
        break;
        
      case 'mosteller':
        // Mosteller formula: BSA = √(H × W / 3600)
        bsa = Math.sqrt((heightInCm * weightInKg) / 3600);
        break;
        
      case 'haycock':
        // Haycock formula: BSA = 0.024265 × W^0.5378 × H^0.3964
        bsa = 0.024265 * Math.pow(weightInKg, 0.5378) * Math.pow(heightInCm, 0.3964);
        break;
        
      case 'gehan':
        // Gehan & George formula: BSA = 0.0235 × W^0.51456 × H^0.42246
        bsa = 0.0235 * Math.pow(weightInKg, 0.51456) * Math.pow(heightInCm, 0.42246);
        break;
        
      case 'boyd':
        // Boyd formula: BSA = 0.03330 × W^(0.6157 - 0.0188 × log10(W)) × H^0.3
        const logWeight = Math.log10(weightInKg);
        bsa = 0.03330 * Math.pow(weightInKg, 0.6157 - 0.0188 * logWeight) * Math.pow(heightInCm, 0.3);
        break;
        
      default:
        return;
    }
    
    setBodySurfaceArea(Math.round(bsa * 1000) / 1000);
    setIsCalculated(true);
  };

  // Get formula description
  const getFormulaDescription = (formulaType: string): string => {
    switch (formulaType) {
      case 'dubois':
        return 'Most widely used formula, established in 1916, considered the gold standard';
      case 'mosteller':
        return 'Simple and accurate formula, commonly used in clinical practice';
      case 'haycock':
        return 'Good for children and adults, widely accepted in pediatrics';
      case 'gehan':
        return 'Alternative formula with good accuracy across age groups';
      case 'boyd':
        return 'Complex formula accounting for weight distribution';
      default:
        return '';
    }
  };

  // Get BSA category
  const getBSACategory = (bsa: number): string => {
    if (bsa < 1.0) return 'Below Average';
    if (bsa < 1.5) return 'Small';
    if (bsa < 2.0) return 'Average';
    if (bsa < 2.5) return 'Large';
    return 'Very Large';
  };

  // Get BSA color
  const getBSAColor = (category: string): string => {
    switch (category) {
      case 'Below Average': return 'text-blue-600';
      case 'Small': return 'text-green-600';
      case 'Average': return 'text-primary';
      case 'Large': return 'text-yellow-600';
      case 'Very Large': return 'text-red-600';
      default: return 'text-neutral-600';
    }
  };

  // Save calculation
  const handleSave = async () => {
    if (!bodySurfaceArea) {
      alert('Please calculate your body surface area first');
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
        bodySurfaceArea,
        formula,
        category: getBSACategory(bodySurfaceArea),
        unit,
        height: unit === 'us' ? { feet: heightFeet, inches: heightInches } : { cm: heightCm },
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
          calculatorType: 'body-surface-area',
          calculationData,
          title: `BSA: ${bodySurfaceArea} m² (${formula})`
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

  // Print calculation
  const handlePrint = () => {
    if (!bodySurfaceArea) {
      alert('Please calculate your body surface area first');
      return;
    }
    
    const printContent = `
      Body Surface Area Calculation
      ============================
      
      Formula: ${formula.charAt(0).toUpperCase() + formula.slice(1)}
      Body Surface Area: ${bodySurfaceArea} m²
      Category: ${getBSACategory(bodySurfaceArea)}
      
      Personal Information:
      Age: ${age} years
      Gender: ${gender}
      Height: ${unit === 'us' ? `${heightFeet}'${heightInches}"` : `${heightCm} cm`}
      Weight: ${unit === 'us' ? `${weightLbs} lbs` : `${weightKg} kg`}
      
      Formula Description: ${getFormulaDescription(formula)}
      
      Calculated on: ${new Date().toLocaleDateString()}
    `;
    
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`<pre>${printContent}</pre>`);
      printWindow.document.close();
      printWindow.print();
    }
  };

  // Share calculation
  const handleShare = async () => {
    if (!bodySurfaceArea) {
      alert('Please calculate your body surface area first');
      return;
    }

    const shareData = {
      title: 'Body Surface Area Calculation',
      text: `My BSA is ${bodySurfaceArea} m² (${getBSACategory(bodySurfaceArea)}) using the ${formula} formula.`,
      url: window.location.href
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (error) {
        console.log('Error sharing:', error);
      }
    } else {
      navigator.clipboard.writeText(`${shareData.text} ${shareData.url}`);
      alert('Calculation copied to clipboard!');
    }
  };

  // Export to CSV
  const exportToCSV = () => {
    if (!bodySurfaceArea) {
      alert('Please calculate your body surface area first');
      return;
    }

    const csvContent = [
      ['Field', 'Value'],
      ['Date', new Date().toLocaleDateString()],
      ['Formula', formula.charAt(0).toUpperCase() + formula.slice(1)],
      ['Body Surface Area', `${bodySurfaceArea} m²`],
      ['Category', getBSACategory(bodySurfaceArea)],
      ['Age', `${age} years`],
      ['Gender', gender],
      ['Height', unit === 'us' ? `${heightFeet}'${heightInches}"` : `${heightCm} cm`],
      ['Weight', unit === 'us' ? `${weightLbs} lbs` : `${weightKg} kg`],
      ['Formula Description', getFormulaDescription(formula)]
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `body-surface-area-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  // Export to PDF
  const exportToPDF = () => {
    if (!bodySurfaceArea) {
      alert('Please calculate your body surface area first');
      return;
    }
    
    const content = `
      Body Surface Area Calculation Report
      
      Formula: ${formula.charAt(0).toUpperCase() + formula.slice(1)}
      Body Surface Area: ${bodySurfaceArea} m²
      Category: ${getBSACategory(bodySurfaceArea)}
      
      Personal Information:
      Age: ${age} years
      Gender: ${gender}
      Height: ${unit === 'us' ? `${heightFeet}'${heightInches}"` : `${heightCm} cm`}
      Weight: ${unit === 'us' ? `${weightLbs} lbs` : `${weightKg} kg`}
      
      Formula Description: ${getFormulaDescription(formula)}
      
      Generated on: ${new Date().toLocaleDateString()}
    `;
    
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head><title>Body Surface Area Report</title></head>
          <body style="font-family: Arial, sans-serif; padding: 20px;">
            <pre style="white-space: pre-wrap;">${content}</pre>
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.print();
    }
  };

  // Load saved calculation
  const handleLoadSavedCalculation = (calculation: any) => {
    const data = calculation.calculationData;
    
    setAge(data.age || 25);
    setGender(data.gender || 'male');
    setFormula(data.formula || 'dubois');
    setUnit(data.unit || 'metric');
    
    if (data.unit === 'us') {
      setHeightFeet(data.height?.feet || 5);
      setHeightInches(data.height?.inches || 8);
      setWeightLbs(data.weight?.lbs || 150);
    } else {
      setHeightCm(data.height?.cm || 170);
      setWeightKg(data.weight?.kg || 70);
    }
    
    setBodySurfaceArea(data.bodySurfaceArea);
    setIsCalculated(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>Body Surface Area Calculator - Modern Calculator</title>
        <meta name="description" content="Calculate body surface area using multiple medical formulas. Essential for medical dosage calculations and metabolic assessments." />
        <link rel="canonical" href="https://calculatorhub.com/calculator/body-surface-area-calculator" />
      </Head>

      <Header calculators={calculatorsData as Calculator[]} />

      <main className="flex-grow pt-24 pb-16">
        <div className="container-custom">
          <Breadcrumb items={getCalculatorBreadcrumbs('body-surface-area-calculator')} />

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Left Column - Calculator UI */}
            <div className="w-full lg:w-2/3">
              <h1 className="text-3xl md:text-4xl font-bold mb-6">Body Surface Area Calculator</h1>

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
                  {/* Formula Selection */}
                  <div className="mb-6">
                    <label className="block text-sm font-medium text-neutral-700 mb-2">
                      Calculation Formula
                    </label>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                      <button
                        type="button"
                        className={`p-3 text-left border rounded ${formula === 'dubois' ? 'border-primary bg-primary/5 text-primary' : 'border-neutral-300 hover:border-neutral-400'}`}
                        onClick={() => setFormula('dubois')}
                      >
                        <div className="font-medium">Du Bois</div>
                        <div className="text-xs text-neutral-600">Gold standard</div>
                      </button>
                      <button
                        type="button"
                        className={`p-3 text-left border rounded ${formula === 'mosteller' ? 'border-primary bg-primary/5 text-primary' : 'border-neutral-300 hover:border-neutral-400'}`}
                        onClick={() => setFormula('mosteller')}
                      >
                        <div className="font-medium">Mosteller</div>
                        <div className="text-xs text-neutral-600">Simple & accurate</div>
                      </button>
                      <button
                        type="button"
                        className={`p-3 text-left border rounded ${formula === 'haycock' ? 'border-primary bg-primary/5 text-primary' : 'border-neutral-300 hover:border-neutral-400'}`}
                        onClick={() => setFormula('haycock')}
                      >
                        <div className="font-medium">Haycock</div>
                        <div className="text-xs text-neutral-600">Pediatric standard</div>
                      </button>
                      <button
                        type="button"
                        className={`p-3 text-left border rounded ${formula === 'gehan' ? 'border-primary bg-primary/5 text-primary' : 'border-neutral-300 hover:border-neutral-400'}`}
                        onClick={() => setFormula('gehan')}
                      >
                        <div className="font-medium">Gehan & George</div>
                        <div className="text-xs text-neutral-600">All ages</div>
                      </button>
                      <button
                        type="button"
                        className={`p-3 text-left border rounded ${formula === 'boyd' ? 'border-primary bg-primary/5 text-primary' : 'border-neutral-300 hover:border-neutral-400'}`}
                        onClick={() => setFormula('boyd')}
                      >
                        <div className="font-medium">Boyd</div>
                        <div className="text-xs text-neutral-600">Complex formula</div>
                      </button>
                    </div>
                    <p className="text-xs text-neutral-600 mt-2">{getFormulaDescription(formula)}</p>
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
                        min="0"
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
                            min="30"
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
                  </div>

                  {/* Calculate Button */}
                  <button
                    onClick={calculateBodySurfaceArea}
                    className="w-full bg-primary text-white py-3 px-6 rounded-lg font-medium hover:bg-primary-dark transition-colors"
                  >
                    Calculate Body Surface Area
                  </button>

                  {/* Results */}
                  {isCalculated && bodySurfaceArea !== null && (
                    <div className="mt-6 p-4 bg-neutral-50 rounded-lg">
                      <h3 className="text-lg font-semibold mb-2">Your Results</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm text-neutral-600">Body Surface Area</p>
                          <p className="text-2xl font-bold text-primary">{bodySurfaceArea} m²</p>
                        </div>
                        <div>
                          <p className="text-sm text-neutral-600">Category</p>
                          <p className={`text-lg font-semibold ${getBSAColor(getBSACategory(bodySurfaceArea))}`}>
                            {getBSACategory(bodySurfaceArea)}
                          </p>
                        </div>
                      </div>
                      <div className="mt-3">
                        <p className="text-sm text-neutral-600">Formula Used</p>
                        <p className="text-sm font-medium capitalize">{formula === 'dubois' ? 'Du Bois & Du Bois' : formula === 'gehan' ? 'Gehan & George' : formula}</p>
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
                  <h2 className="text-2xl font-bold mb-6">Understanding Body Surface Area</h2>
                  
                  {/* What is BSA */}
                  <div className="mb-8">
                    <h3 className="text-xl font-semibold mb-3">What is Body Surface Area?</h3>
                    <p className="text-neutral-700 mb-4">
                      Body Surface Area (BSA) is a measurement of the total surface area of the human body, expressed in square meters (m²). 
                      It&apos;s a critical parameter in medical practice, providing a more accurate basis for drug dosing, metabolic assessments, 
                      and clinical calculations than weight alone.
                    </p>
                    <p className="text-neutral-700">
                      BSA is particularly important because it correlates better with metabolic mass and physiological functions 
                      than body weight, making it essential for precise medical treatments and assessments.
                    </p>
                  </div>

                  {/* BSA Calculation Formulas */}
                  <div className="mb-8">
                    <h3 className="text-xl font-semibold mb-3">BSA Calculation Formulas</h3>
                    <div className="grid gap-4">
                      <div className="border border-neutral-200 rounded-lg p-4">
                        <h4 className="font-semibold text-primary mb-2">Du Bois & Du Bois (1916)</h4>
                        <p className="text-sm text-neutral-600 mb-2">BSA = 0.007184 × W^0.425 × H^0.725</p>
                        <p className="text-sm text-neutral-700">The most widely used formula, considered the gold standard in medical practice.</p>
                      </div>
                      <div className="border border-neutral-200 rounded-lg p-4">
                        <h4 className="font-semibold text-primary mb-2">Mosteller (1987)</h4>
                        <p className="text-sm text-neutral-600 mb-2">BSA = √(H × W / 3600)</p>
                        <p className="text-sm text-neutral-700">Simple and accurate formula commonly used in clinical practice.</p>
                      </div>
                      <div className="border border-neutral-200 rounded-lg p-4">
                        <h4 className="font-semibold text-primary mb-2">Haycock (1978)</h4>
                        <p className="text-sm text-neutral-600 mb-2">BSA = 0.024265 × W^0.5378 × H^0.3964</p>
                        <p className="text-sm text-neutral-700">Widely accepted in pediatrics, excellent for children and adults.</p>
                      </div>
                      <div className="border border-neutral-200 rounded-lg p-4">
                        <h4 className="font-semibold text-primary mb-2">Gehan & George (1970)</h4>
                        <p className="text-sm text-neutral-600 mb-2">BSA = 0.0235 × W^0.51456 × H^0.42246</p>
                        <p className="text-sm text-neutral-700">Alternative formula with good accuracy across all age groups.</p>
                      </div>
                      <div className="border border-neutral-200 rounded-lg p-4">
                        <h4 className="font-semibold text-primary mb-2">Boyd (1935)</h4>
                        <p className="text-sm text-neutral-600 mb-2">BSA = 0.03330 × W^(0.6157 - 0.0188 × log10(W)) × H^0.3</p>
                        <p className="text-sm text-neutral-700">Complex formula that accounts for weight distribution variations.</p>
                      </div>
                    </div>
                  </div>

                  {/* Normal BSA Ranges */}
                  <div className="mb-8">
                    <h3 className="text-xl font-semibold mb-3">Normal BSA Ranges</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="bg-blue-50 rounded-lg p-4">
                        <h4 className="font-semibold text-blue-900 mb-3">Adults</h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span>Small Adult:</span>
                            <span className="font-medium">1.2 - 1.6 m²</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Average Adult:</span>
                            <span className="font-medium">1.6 - 1.9 m²</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Large Adult:</span>
                            <span className="font-medium">1.9 - 2.5 m²</span>
                          </div>
                        </div>
                      </div>
                      <div className="bg-green-50 rounded-lg p-4">
                        <h4 className="font-semibold text-green-900 mb-3">Children</h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span>Newborn:</span>
                            <span className="font-medium">0.25 m²</span>
                          </div>
                          <div className="flex justify-between">
                            <span>1 year:</span>
                            <span className="font-medium">0.5 m²</span>
                          </div>
                          <div className="flex justify-between">
                            <span>10 years:</span>
                            <span className="font-medium">1.14 m²</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Medical Applications */}
                  <div className="mb-8">
                    <h3 className="text-xl font-semibold mb-3">Medical Applications</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <h4 className="font-semibold text-primary mb-2">Drug Dosing</h4>
                        <ul className="text-sm text-neutral-700 space-y-1">
                          <li>• Chemotherapy medications</li>
                          <li>• Immunosuppressive drugs</li>
                          <li>• Cardiac medications</li>
                          <li>• Pediatric dosing calculations</li>
                        </ul>
                      </div>
                      <div>
                        <h4 className="font-semibold text-primary mb-2">Clinical Assessments</h4>
                        <ul className="text-sm text-neutral-700 space-y-1">
                          <li>• Burn severity assessment</li>
                          <li>• Cardiac index calculations</li>
                          <li>• Renal function evaluation</li>
                          <li>• Metabolic rate studies</li>
                        </ul>
                      </div>
                    </div>
                  </div>

                  {/* Clinical Significance */}
                  <div className="mb-8">
                    <h3 className="text-xl font-semibold mb-3">Why BSA Matters in Medicine</h3>
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
                      <h4 className="font-semibold text-yellow-900 mb-2">Key Benefits</h4>
                      <ul className="text-sm text-yellow-800 space-y-1">
                        <li>• More accurate than weight-based calculations</li>
                        <li>• Better correlation with metabolic mass</li>
                        <li>• Standardizes dosing across different body sizes</li>
                        <li>• Reduces medication errors and toxicity</li>
                      </ul>
                    </div>
                    <p className="text-neutral-700 text-sm">
                      BSA provides a more physiologically relevant measure than weight alone because it better represents 
                      the metabolically active tissue mass. This is particularly crucial in oncology, pediatrics, and 
                      critical care medicine where precise dosing can be life-saving.
                    </p>
                  </div>

                  {/* Factors Affecting BSA */}
                  <div className="mb-8">
                    <h3 className="text-xl font-semibold mb-3">Factors Affecting BSA</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <h4 className="font-semibold mb-2">Primary Factors</h4>
                        <ul className="text-sm text-neutral-700 space-y-1">
                          <li>• Height and weight</li>
                          <li>• Body composition</li>
                          <li>• Age and development</li>
                        </ul>
                      </div>
                      <div>
                        <h4 className="font-semibold mb-2">Secondary Factors</h4>
                        <ul className="text-sm text-neutral-700 space-y-1">
                          <li>• Gender differences</li>
                          <li>• Ethnicity variations</li>
                          <li>• Genetic factors</li>
                        </ul>
                      </div>
                    </div>
                  </div>

                  {/* Frequently Asked Questions */}
                  <div className="mb-8">
                    <h3 className="text-xl font-semibold mb-3">Frequently Asked Questions</h3>
                    <div className="space-y-4">
                      <div className="border-l-4 border-primary pl-4">
                        <h4 className="font-semibold mb-1">Which formula is most accurate?</h4>
                        <p className="text-sm text-neutral-700">
                          The Du Bois formula is considered the gold standard and most widely used. However, 
                          different formulas may be preferred for specific populations (e.g., Haycock for pediatrics).
                        </p>
                      </div>
                      <div className="border-l-4 border-primary pl-4">
                        <h4 className="font-semibold mb-1">How often should BSA be recalculated?</h4>
                        <p className="text-sm text-neutral-700">
                          BSA should be recalculated whenever there are significant changes in height or weight, 
                          or as required by specific treatment protocols.
                        </p>
                      </div>
                      <div className="border-l-4 border-primary pl-4">
                        <h4 className="font-semibold mb-1">Is BSA the same for men and women?</h4>
                        <p className="text-sm text-neutral-700">
                          BSA calculations use the same formulas for both genders, but men typically have larger BSA 
                          due to generally larger body size and different body composition.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Important Note */}
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                    <h4 className="font-semibold text-red-900 mb-2">⚠️ Important Medical Disclaimer</h4>
                    <p className="text-sm text-red-800">
                      BSA calculations are for informational and educational purposes only. Always consult qualified 
                      healthcare professionals for medical dosing, treatment decisions, and clinical assessments. 
                      Different formulas may yield slightly different results, and the choice of formula should be 
                      based on clinical guidelines and medical expertise.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column - Sidebar */}
            <div className="w-full lg:w-1/3 space-y-6">
              {/* Static Ad Panel */}
              <div className="bg-gradient-to-br from-blue-50 to-indigo-100 rounded-lg p-6 border border-blue-200">
                <h3 className="text-lg font-semibold text-blue-900 mb-3">Medical Calculator Pro</h3>
                <p className="text-sm text-blue-700 mb-4">
                  Get access to advanced medical calculators, save unlimited calculations, and export detailed reports.
                </p>
                <button className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
                  Upgrade Now
                </button>
              </div>

              {/* Related Calculators */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200">
                <div className="p-4 border-b border-neutral-200">
                  <h3 className="text-lg font-semibold">Related Calculators</h3>
                </div>
                <div className="p-4">
                  <RelatedCalculators calculators={relatedCalculators} currentCalculatorId="body-surface-area-calculator" />
                </div>
              </div>

              {/* Save Calculation */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200">
                <div className="p-4 border-b border-neutral-200">
                  <h3 className="text-lg font-semibold">Save Calculation</h3>
                </div>
                <div className="p-4">
                  <p className="text-sm text-neutral-600 mb-3">
                    Save your BSA calculations to track changes over time and access them later.
                  </p>
                  <button
                    onClick={handleSave}
                    className="w-full bg-primary text-white py-2 px-4 rounded-lg text-sm font-medium hover:bg-primary-dark transition-colors"
                  >
                    Save This Calculation
                  </button>
                </div>
              </div>

              {/* Saved Calculations */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200">
                <div className="p-4 border-b border-neutral-200">
                  <h3 className="text-lg font-semibold">Saved Calculations</h3>
                </div>
                <div className="p-4">
                  <SavedCalculations 
                    ref={savedCalculationsRef}
                    calculatorType="body-surface-area"
                    onLoad={handleLoadSavedCalculation}
                  />
                </div>
              </div>

              {/* Unit Information */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200">
                <div className="p-4 border-b border-neutral-200">
                  <h3 className="text-lg font-semibold">Unit Information</h3>
                </div>
                <div className="p-4">
                  <div className="space-y-3 text-sm">
                    <div>
                      <h4 className="font-medium text-neutral-900">BSA Units</h4>
                      <p className="text-neutral-600">Square meters (m²)</p>
                    </div>
                    <div>
                      <h4 className="font-medium text-neutral-900">Height</h4>
                      <p className="text-neutral-600">Centimeters (cm) or Feet/Inches</p>
                    </div>
                    <div>
                      <h4 className="font-medium text-neutral-900">Weight</h4>
                      <p className="text-neutral-600">Kilograms (kg) or Pounds (lbs)</p>
                    </div>
                    <div>
                      <h4 className="font-medium text-neutral-900">Normal Range</h4>
                      <p className="text-neutral-600">Adults: 1.6 - 1.9 m²</p>
                    </div>
                  </div>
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
  const calculator = calculatorsData.find(calc => calc.slug === 'body-surface-area-calculator');
  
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

export default BodySurfaceAreaCalculator;
