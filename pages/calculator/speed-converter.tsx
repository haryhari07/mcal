import { useState, useEffect, useRef } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { GetStaticProps } from 'next';
import { FiPrinter, FiSave, FiShare2, FiBookmark, FiDownload, FiCopy } from 'react-icons/fi';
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

interface SpeedConverterProps {
  calculator: Calculator | null;
  relatedCalculators: Calculator[];
  popularCalculators: Calculator[];
}

// Speed conversion units
const speedUnits = {
  // Metric units
  mps: { name: 'Meters per second (m/s)', factor: 1 },
  kmh: { name: 'Kilometers per hour (km/h)', factor: 0.277778 },
  // Imperial units
  mph: { name: 'Miles per hour (mph)', factor: 0.44704 },
  fps: { name: 'Feet per second (ft/s)', factor: 0.3048 },
  // Nautical
  knots: { name: 'Knots (kn)', factor: 0.514444 },
  // Other units
  mach: { name: 'Mach (speed of sound)', factor: 343 },
  c: { name: 'Speed of light (c)', factor: 299792458 },
  // Additional common units
  cmps: { name: 'Centimeters per second (cm/s)', factor: 0.01 },
  mmps: { name: 'Millimeters per second (mm/s)', factor: 0.001 },
  ips: { name: 'Inches per second (in/s)', factor: 0.0254 },
  fpm: { name: 'Feet per minute (ft/min)', factor: 0.00508 },
  ipm: { name: 'Inches per minute (in/min)', factor: 0.000423333 }
};

const SpeedConverter: React.FC<SpeedConverterProps> = ({
  calculator,
  relatedCalculators,
  popularCalculators
}) => {
  const router = useRouter();
  const { user } = useAuth();
  const savedCalculationsRef = useRef<SavedCalculationsRef>(null);

  // State for conversion
  const [fromUnit, setFromUnit] = useState<string>('kmh');
  const [toUnit, setToUnit] = useState<string>('mph');
  const [inputValue, setInputValue] = useState<number>(1);
  const [result, setResult] = useState<number>(0);
  const [isCalculated, setIsCalculated] = useState(false);

  // State for saving
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [saveTitle, setSaveTitle] = useState('');
  const [saveNotes, setSaveNotes] = useState('');

  // Perform conversion
  useEffect(() => {
    if (inputValue && fromUnit && toUnit) {
      const fromUnitData = (speedUnits as any)[fromUnit];
      const toUnitData = (speedUnits as any)[toUnit];
      
      if (fromUnitData && toUnitData) {
        const fromFactor = fromUnitData.factor;
        const toFactor = toUnitData.factor;
        
        // Convert to base unit (m/s), then to target unit
        const baseValue = inputValue * fromFactor;
        const convertedValue = baseValue / toFactor;
        
        setResult(convertedValue);
        setIsCalculated(true);
      } else {
        setResult(0);
        setIsCalculated(false);
      }
    }
  }, [inputValue, fromUnit, toUnit]);

  const handlePrint = () => {
    window.print();
  };

  const handleShare = async () => {
    if (!isCalculated) return;
    
    const fromUnitData = (speedUnits as any)[fromUnit];
    const toUnitData = (speedUnits as any)[toUnit];
    
    if (!fromUnitData || !toUnitData) return;
    
    const shareText = `${inputValue} ${fromUnitData.name} = ${result.toFixed(6)} ${toUnitData.name}`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Speed & Velocity Converter Result',
          text: shareText,
          url: window.location.href,
        });
      } catch (error) {
        console.log('Error sharing:', error);
      }
    } else {
      // Fallback: copy to clipboard
      navigator.clipboard.writeText(shareText);
      alert('Result copied to clipboard!');
    }
  };

  const handleSave = () => {
    if (!isCalculated) return;
    setShowSaveModal(true);
    setSaveTitle(`Speed Conversion - ${new Date().toLocaleDateString()}`);
  };

  const handleSaveConfirm = async () => {
    if (!isCalculated) return;

    const calculationData = {
      fromUnit,
      toUnit,
      inputValue,
      result,
      date: new Date().toISOString(),
    };

    if (user) {
      // Save to database for authenticated users
      try {
        const token = localStorage.getItem('authToken');
        const response = await fetch('/api/calculations/save', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            calculatorType: 'speed-converter',
            calculationData,
            title: saveTitle,
            notes: saveNotes
          })
        });

        const result = await response.json();

        if (response.ok) {
          alert('Calculation saved successfully!');
          if (savedCalculationsRef.current) {
            savedCalculationsRef.current.refresh();
          }
        } else {
          alert(result.error || 'Failed to save calculation');
        }
      } catch (error) {
        console.error('Error saving calculation:', error);
        alert('Failed to save calculation. Please try again.');
      }
    } else {
      // Save to localStorage for non-authenticated users
      const savedCalculations = JSON.parse(localStorage.getItem('savedSpeedConversions') || '[]') as any[];
      const newCalculation = {
        id: Date.now().toString(),
        ...calculationData,
        title: saveTitle,
        notes: saveNotes,
        savedAt: new Date().toISOString(),
      };
      savedCalculations.push(newCalculation);
      localStorage.setItem('savedSpeedConversions', JSON.stringify(savedCalculations));
      alert('Calculation saved successfully!');
    }

    setShowSaveModal(false);
    setSaveTitle('');
    setSaveNotes('');
  };

  const handleLoadSavedCalculation = (calculation: any) => {
    const data = calculation.calculation_data || calculation;
    setFromUnit(data.fromUnit);
    setToUnit(data.toUnit);
    setInputValue(data.inputValue);
  };

  const handleExportCSV = () => {
    if (!isCalculated) return;
    
    const fromUnitData = (speedUnits as any)[fromUnit];
    const toUnitData = (speedUnits as any)[toUnit];
    
    if (!fromUnitData || !toUnitData) return;
    
    const csvContent = `From Unit,To Unit,Input Value,Result,Date\n${fromUnitData.name},${toUnitData.name},${inputValue},${result},${new Date().toLocaleDateString()}`;
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'speed-conversion.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleExportPDF = () => {
    window.print();
  };

  const breadcrumbItems = getCalculatorBreadcrumbs('speed-converter');

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>Speed & Velocity Converter | Modern Calculator</title>
        <meta name="description" content="Convert between mph, km/h, m/s, knots, and other speed units. Free online speed and velocity converter with accurate results." />
        <meta name="keywords" content="speed converter, velocity converter, mph to kmh, kmh to mph, speed units, velocity units" />
        <link rel="icon" href="/favicon.svg" />
      </Head>

      <Header calculators={calculatorsData as Calculator[]} />

      <main className="flex-grow pt-24 pb-16">
        <div className="container-custom">
          {/* Breadcrumb */}
          <Breadcrumb items={breadcrumbItems} />

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Main Content */}
            <div className="w-full lg:w-2/3">
              {/* Calculator Card */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-8">
                <div className="flex items-center justify-between mb-6">
                  <h1 className="text-2xl font-bold text-neutral-900">Speed & Velocity Converter</h1>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={handleSave}
                      disabled={!isCalculated}
                      className={`flex items-center px-3 py-2 rounded text-sm ${
                        isCalculated 
                          ? 'bg-primary text-white hover:bg-primary-dark' 
                          : 'bg-neutral-200 text-neutral-400 cursor-not-allowed'
                      }`}
                    >
                      <FiBookmark className="mr-1" /> Save
                    </button>
                  </div>
                </div>

                {/* Conversion Form */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* From Unit */}
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-2">
                      From
                    </label>
                    <select
                      value={fromUnit}
                      onChange={(e) => setFromUnit(e.target.value)}
                      className="w-full p-3 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
                    >
                      {Object.entries(speedUnits).map(([key, unit]) => (
                        <option key={key} value={key}>
                          {unit.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      value={inputValue}
                      onChange={(e) => setInputValue(parseFloat(e.target.value) || 0)}
                      className="w-full p-3 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary mt-2"
                      placeholder="Enter value"
                      step="any"
                    />
                  </div>

                  {/* To Unit */}
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-2">
                      To
                    </label>
                    <select
                      value={toUnit}
                      onChange={(e) => setToUnit(e.target.value)}
                      className="w-full p-3 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
                    >
                      {Object.entries(speedUnits).map(([key, unit]) => (
                        <option key={key} value={key}>
                          {unit.name}
                        </option>
                      ))}
                    </select>
                    <div className="w-full p-3 border border-neutral-300 rounded-lg bg-neutral-50 mt-2">
                      <span className="text-lg font-semibold text-primary">
                        {isCalculated ? result.toFixed(6) : '0'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                {isCalculated && (
                  <div className="mt-6 flex flex-wrap gap-2">
                    <button
                      onClick={handlePrint}
                      className="flex items-center px-4 py-2 bg-neutral-600 text-white rounded hover:bg-neutral-700"
                    >
                      <FiPrinter className="mr-2" /> Print
                    </button>
                    <button
                      onClick={handleShare}
                      className="flex items-center px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                    >
                      <FiShare2 className="mr-2" /> Share
                    </button>
                    <button
                      onClick={handleExportCSV}
                      className="flex items-center px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                    >
                      <FiDownload className="mr-2" /> CSV
                    </button>
                    <button
                      onClick={handleExportPDF}
                      className="flex items-center px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
                    >
                      <FiDownload className="mr-2" /> PDF
                    </button>
                  </div>
                )}
              </div>

              {/* Content Area */}
              <div className="prose max-w-none">
                <h2>Speed & Velocity Conversion</h2>
                <p>
                  This speed and velocity converter allows you to convert between various units of speed and velocity. 
                  Whether you need to convert miles per hour to kilometers per hour, or work with scientific units 
                  like meters per second, this tool provides accurate conversions for all your needs.
                </p>

                <h2>Supported Speed Units</h2>
                <ul>
                  <li><strong>Metric:</strong> Meters per second (m/s), Kilometers per hour (km/h), Centimeters per second (cm/s)</li>
                  <li><strong>Imperial:</strong> Miles per hour (mph), Feet per second (ft/s), Inches per second (in/s)</li>
                  <li><strong>Nautical:</strong> Knots (kn)</li>
                  <li><strong>Scientific:</strong> Mach, Speed of light (c)</li>
                </ul>

                <h2>How to Use</h2>
                <ol>
                  <li>Select the source unit from the &quot;From&quot; dropdown</li>
                  <li>Enter the speed value you want to convert</li>
                  <li>Select the target unit from the &quot;To&quot; dropdown</li>
                  <li>The result will be calculated automatically</li>
                  <li>Use the action buttons to print, share, or export your results</li>
                </ol>

                <h2>Common Conversions</h2>
                <p>
                  Some of the most common speed conversions include mph to km/h for international travel, 
                  m/s to km/h for scientific calculations, and knots to mph for maritime and aviation applications. 
                  This converter handles all these conversions with high precision.
                </p>

                <h2>Applications</h2>
                <p>
                  Speed conversion is essential in various fields including automotive, aviation, maritime navigation, 
                  sports, physics, and engineering. Whether you&apos;re planning a trip, analyzing vehicle performance, 
                  or working on scientific calculations, accurate speed conversion is crucial.
                </p>
              </div>
            </div>

            {/* Right Sidebar */}
            <div className="w-full lg:w-1/3">
              <div className="sticky top-24">
                {/* Related Calculators */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                  <RelatedCalculators 
                    calculators={relatedCalculators} 
                    currentCalculatorId="speed-converter" 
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
                    Save your conversion to access it later. Your data is stored locally on your device.
                  </p>
                </div>

                {/* Saved Calculations */}
                <SavedCalculations 
                  ref={savedCalculationsRef}
                  className="mb-6"
                  onLoad={handleLoadSavedCalculation}
                />

                {/* Speed Information */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                  <h3 className="text-lg font-semibold mb-2">About Speed Units</h3>
                  <p className="text-sm text-neutral-600">
                    This converter uses standard conversion factors based on internationally accepted definitions. 
                    All conversions provide high precision results suitable for professional, scientific, and 
                    everyday applications.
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
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  value={saveTitle}
                  onChange={(e) => setSaveTitle(e.target.value)}
                  className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                  placeholder="Enter a title for this calculation"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1">
                  Notes (optional)
                </label>
                <textarea
                  value={saveNotes}
                  onChange={(e) => setSaveNotes(e.target.value)}
                  className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                  rows={3}
                  placeholder="Add any notes about this calculation"
                />
              </div>
            </div>
            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => setShowSaveModal(false)}
                className="px-4 py-2 text-neutral-600 hover:text-neutral-800"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveConfirm}
                className="px-4 py-2 bg-primary text-white rounded hover:bg-primary-dark"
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
  // Type assertion to ensure calculatorsData is treated as Calculator[]
  const calculators = calculatorsData as Calculator[];
  
  // Get the speed converter data
  const calculator = calculators.find(calc => calc.slug === 'speed-converter');
  
  // Get related calculators (other conversion calculators)
  const relatedCalculators = calculators
    .filter(calc => 
      (calc.category === 'other' && 
       (calc.tags.includes('conversion') || 
        calc.tags.includes('measurement') || 
        calc.tags.includes('utility') ||
        calc.slug.includes('converter'))) && 
      calc.slug !== 'speed-converter'
    )
    .slice(0, 5);
  
  // Get popular calculators
  const popularCalculators = getPopularCalculators(calculators, 5);

  return {
    props: {
      calculator: calculator || null,
      relatedCalculators,
      popularCalculators,
    },
  };
};

export default SpeedConverter;
