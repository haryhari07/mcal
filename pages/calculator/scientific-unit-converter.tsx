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

interface ScientificUnitConverterProps {
  calculator: Calculator | null;
  relatedCalculators: Calculator[];
  popularCalculators: Calculator[];
}

// Unit conversion categories and their units
const unitCategories = {
  pressure: {
    name: 'Pressure',
    units: {
      pascal: { name: 'Pascal (Pa)', factor: 1 },
      kilopascal: { name: 'Kilopascal (kPa)', factor: 1000 },
      megapascal: { name: 'Megapascal (MPa)', factor: 1000000 },
      bar: { name: 'Bar', factor: 100000 },
      atmosphere: { name: 'Atmosphere (atm)', factor: 101325 },
      psi: { name: 'PSI (lb/in²)', factor: 6894.76 },
      torr: { name: 'Torr', factor: 133.322 },
      mmhg: { name: 'mmHg', factor: 133.322 }
    }
  },
  force: {
    name: 'Force',
    units: {
      newton: { name: 'Newton (N)', factor: 1 },
      kilonewton: { name: 'Kilonewton (kN)', factor: 1000 },
      dyne: { name: 'Dyne', factor: 1e-5 },
      pound_force: { name: 'Pound-force (lbf)', factor: 4.448222 },
      kilogram_force: { name: 'Kilogram-force (kgf)', factor: 9.80665 },
      ounce_force: { name: 'Ounce-force (ozf)', factor: 0.2780139 }
    }
  },
  energy: {
    name: 'Energy',
    units: {
      joule: { name: 'Joule (J)', factor: 1 },
      kilojoule: { name: 'Kilojoule (kJ)', factor: 1000 },
      megajoule: { name: 'Megajoule (MJ)', factor: 1000000 },
      calorie: { name: 'Calorie (cal)', factor: 4.184 },
      kilocalorie: { name: 'Kilocalorie (kcal)', factor: 4184 },
      watt_hour: { name: 'Watt-hour (Wh)', factor: 3600 },
      kilowatt_hour: { name: 'Kilowatt-hour (kWh)', factor: 3600000 },
      btu: { name: 'BTU', factor: 1055.056 },
      erg: { name: 'Erg', factor: 1e-7 },
      foot_pound: { name: 'Foot-pound (ft⋅lbf)', factor: 1.355818 }
    }
  },
  power: {
    name: 'Power',
    units: {
      watt: { name: 'Watt (W)', factor: 1 },
      kilowatt: { name: 'Kilowatt (kW)', factor: 1000 },
      megawatt: { name: 'Megawatt (MW)', factor: 1000000 },
      horsepower: { name: 'Horsepower (hp)', factor: 745.69987 },
      metric_horsepower: { name: 'Metric Horsepower (PS)', factor: 735.49875 },
      btu_per_hour: { name: 'BTU/hour', factor: 0.29307107 },
      btu_per_second: { name: 'BTU/second', factor: 1055.056 },
      calorie_per_second: { name: 'Calorie/second', factor: 4.184 }
    }
  },
  frequency: {
    name: 'Frequency',
    units: {
      hertz: { name: 'Hertz (Hz)', factor: 1 },
      kilohertz: { name: 'Kilohertz (kHz)', factor: 1000 },
      megahertz: { name: 'Megahertz (MHz)', factor: 1000000 },
      gigahertz: { name: 'Gigahertz (GHz)', factor: 1000000000 },
      terahertz: { name: 'Terahertz (THz)', factor: 1000000000000 },
      rpm: { name: 'RPM (rev/min)', factor: 1/60 },
      rps: { name: 'RPS (rev/sec)', factor: 1 },
      rad_per_second: { name: 'Radians/second', factor: 1/(2*Math.PI) }
    }
  }
};

const ScientificUnitConverter: React.FC<ScientificUnitConverterProps> = ({
  calculator,
  relatedCalculators,
  popularCalculators
}) => {
  const router = useRouter();
  const { user } = useAuth();
  const savedCalculationsRef = useRef<SavedCalculationsRef>(null);

  // State for conversion
  const [selectedCategory, setSelectedCategory] = useState<keyof typeof unitCategories>('pressure');
  const [fromUnit, setFromUnit] = useState<string>('pascal');
  const [toUnit, setToUnit] = useState<string>('bar');
  const [inputValue, setInputValue] = useState<number>(1);
  const [result, setResult] = useState<number>(0);
  const [isCalculated, setIsCalculated] = useState(false);

  // State for saving
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [saveTitle, setSaveTitle] = useState('');
  const [saveNotes, setSaveNotes] = useState('');

  // Update units when category changes
  useEffect(() => {
    const categoryUnits = Object.keys(unitCategories[selectedCategory].units);
    setFromUnit(categoryUnits[0]);
    setToUnit(categoryUnits[1] || categoryUnits[0]);
    setIsCalculated(false);
  }, [selectedCategory]);

  // Perform conversion
  useEffect(() => {
    if (inputValue && fromUnit && toUnit) {
      // Check if the units exist in the current category
      const currentCategoryUnits = unitCategories[selectedCategory].units;
      const fromUnitData = (currentCategoryUnits as any)[fromUnit];
      const toUnitData = (currentCategoryUnits as any)[toUnit];
      
      if (fromUnitData && toUnitData) {
        const fromFactor = fromUnitData.factor;
        const toFactor = toUnitData.factor;
        
        // Convert to base unit, then to target unit
        const baseValue = inputValue * fromFactor;
        const convertedValue = baseValue / toFactor;
        
        setResult(convertedValue);
        setIsCalculated(true);
      } else {
        // Reset if units don't exist in current category
        setResult(0);
        setIsCalculated(false);
      }
    }
  }, [inputValue, fromUnit, toUnit, selectedCategory]);

  const handlePrint = () => {
    window.print();
  };

  const handleShare = async () => {
    if (!isCalculated) return;
    
    const currentCategoryUnits = unitCategories[selectedCategory].units;
    const fromUnitData = (currentCategoryUnits as any)[fromUnit];
    const toUnitData = (currentCategoryUnits as any)[toUnit];
    
    if (!fromUnitData || !toUnitData) return;
    
    const shareText = `${inputValue} ${fromUnitData.name} = ${result.toFixed(6)} ${toUnitData.name}`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Scientific Unit Converter Result',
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
    setSaveTitle(`${unitCategories[selectedCategory].name} Conversion - ${new Date().toLocaleDateString()}`);
  };

  const handleSaveConfirm = async () => {
    if (!isCalculated) return;

    const calculationData = {
      category: selectedCategory,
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
            calculatorType: 'scientific-unit-converter',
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
      const savedCalculations = JSON.parse(localStorage.getItem('savedScientificUnitConversions') || '[]');
      const newCalculation = {
        id: Date.now().toString(),
        ...calculationData,
        title: saveTitle,
        notes: saveNotes,
        savedAt: new Date().toISOString(),
      };
      savedCalculations.push(newCalculation);
      localStorage.setItem('savedScientificUnitConversions', JSON.stringify(savedCalculations));
      alert('Calculation saved successfully!');
    }

    setShowSaveModal(false);
    setSaveTitle('');
    setSaveNotes('');
  };

  const handleLoadSavedCalculation = (calculation: any) => {
    setSelectedCategory(calculation.calculation_data.category);
    setFromUnit(calculation.calculation_data.fromUnit);
    setToUnit(calculation.calculation_data.toUnit);
    setInputValue(calculation.calculation_data.inputValue);
  };

  const handleExportCSV = () => {
    if (!isCalculated) return;
    
    const currentCategoryUnits = unitCategories[selectedCategory].units;
    const fromUnitData = (currentCategoryUnits as any)[fromUnit];
    const toUnitData = (currentCategoryUnits as any)[toUnit];
    
    if (!fromUnitData || !toUnitData) return;
    
    const csvContent = `Category,From Unit,To Unit,Input Value,Result,Date\n${selectedCategory},${fromUnitData.name},${toUnitData.name},${inputValue},${result},${new Date().toLocaleDateString()}`;
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'scientific-unit-conversion.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleExportPDF = () => {
    window.print();
  };

  const breadcrumbItems = getCalculatorBreadcrumbs('scientific-unit-converter');

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>Scientific Unit Converter | Modern Calculator</title>
        <meta name="description" content="Convert scientific units like pressure, force, energy, power, and frequency. Free online scientific unit converter with accurate results." />
        <meta name="keywords" content="scientific unit converter, pressure converter, force converter, energy converter, power converter, frequency converter" />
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
                  <h1 className="text-2xl font-bold text-neutral-900">Scientific Unit Converter</h1>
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

                {/* Category Selection */}
                <div className="mb-6">
                  <label className="block text-sm font-medium text-neutral-700 mb-2">
                    Unit Category
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(unitCategories).map(([key, category]) => (
                      <button
                        key={key}
                        onClick={() => setSelectedCategory(key as keyof typeof unitCategories)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                          selectedCategory === key
                            ? 'bg-primary text-white'
                            : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                        }`}
                      >
                        {category.name}
                      </button>
                    ))}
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
                      {Object.entries(unitCategories[selectedCategory].units).map(([key, unit]) => (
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
                      {Object.entries(unitCategories[selectedCategory].units).map(([key, unit]) => (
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
                <h2>Scientific Unit Conversion</h2>
                <p>
                  This scientific unit converter allows you to convert between various units used in science and engineering. 
                  It supports conversion for pressure, force, energy, power, and frequency units commonly used in scientific calculations.
                </p>

                <h2>Supported Unit Categories</h2>
                <ul>
                  <li><strong>Pressure:</strong> Pascal, Bar, Atmosphere, PSI, Torr, mmHg</li>
                  <li><strong>Force:</strong> Newton, Dyne, Pound-force, Kilogram-force</li>
                  <li><strong>Energy:</strong> Joule, Calorie, Watt-hour, BTU, Erg</li>
                  <li><strong>Power:</strong> Watt, Horsepower, BTU/hour</li>
                  <li><strong>Frequency:</strong> Hertz, RPM</li>
                </ul>

                <h2>How to Use</h2>
                <ol>
                  <li>Select the unit category you want to convert</li>
                  <li>Choose the source unit from the &quot;From&quot; dropdown</li>
                  <li>Enter the value you want to convert</li>
                  <li>Select the target unit from the &quot;To&quot; dropdown</li>
                  <li>The result will be calculated automatically</li>
                </ol>

                <h2>Applications</h2>
                <p>
                  Scientific unit conversion is essential in various fields including physics, chemistry, engineering, 
                  and research. Whether you&apos;re working with pressure measurements in fluid dynamics, force calculations 
                  in mechanics, or energy conversions in thermodynamics, this tool provides accurate conversions.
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
                    currentCalculatorId="scientific-unit-converter" 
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

                {/* Units Information */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                  <h3 className="text-lg font-semibold mb-2">About Scientific Units</h3>
                  <p className="text-sm text-neutral-600">
                    This converter uses standard scientific conversion factors. All conversions are based on 
                    internationally accepted unit definitions and provide high precision results suitable for 
                    scientific and engineering applications.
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
  
  // Get the scientific unit converter data
  const calculator = calculators.find(calc => calc.slug === 'scientific-unit-converter');
  
  // Get related calculators (other scientific/engineering calculators)
  const relatedCalculators = calculators
    .filter(calc => 
      (calc.category === 'other' && 
       (calc.tags.includes('scientific') || 
        calc.tags.includes('engineering') || 
        calc.tags.includes('physics') ||
        calc.slug.includes('converter'))) && 
      calc.slug !== 'scientific-unit-converter'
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

export default ScientificUnitConverter;
