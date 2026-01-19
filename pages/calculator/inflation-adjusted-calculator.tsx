import { useState, useEffect } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { GetStaticProps } from 'next';
import { FiPrinter, FiSave, FiShare2, FiBookmark, FiTrendingDown, FiDollarSign, FiPercent, FiCalendar, FiDownload } from 'react-icons/fi';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import Breadcrumb from '../../components/Breadcrumb';
import RelatedCalculators from '../../components/RelatedCalculators';
import { Calculator } from '../../types';
import calculatorsData from '../../data/calculators.json';
import { getCategoriesWithCounts } from '../../utils/categories';
import { getPopularCalculators } from '../../utils/search';
import { getCalculatorBreadcrumbs } from '../../utils/navigation';

interface InflationAdjustedCalculatorProps {
  calculators: Calculator[];
  relatedCalculators: Calculator[];
  categories: any[];
  popularCalculators: Calculator[];
}

const InflationAdjustedCalculator: React.FC<InflationAdjustedCalculatorProps> = ({ 
  calculators,
  relatedCalculators,
  categories,
  popularCalculators
}) => {
  // State for calculator inputs
  const [initialInvestment, setInitialInvestment] = useState<number>(100000);
  const [finalValue, setFinalValue] = useState<number>(200000);
  const [timePeriod, setTimePeriod] = useState<number>(5);
  const [inflationRate, setInflationRate] = useState<number>(6);
  const [nominalReturn, setNominalReturn] = useState<number>(12);
  const [calculationType, setCalculationType] = useState<string>('future_value');
  
  // State for calculation results
  const [realReturn, setRealReturn] = useState<number>(0);
  const [inflationAdjustedValue, setInflationAdjustedValue] = useState<number>(0);
  const [purchasingPowerLoss, setPurchasingPowerLoss] = useState<number>(0);
  const [realGrowth, setRealGrowth] = useState<number>(0);
  const [yearlyData, setYearlyData] = useState<any[]>([]);
  const [showingResult, setShowingResult] = useState<boolean>(false);
  
  // State for save modal
  const [showSaveModal, setShowSaveModal] = useState<boolean>(false);
  const [calculationName, setCalculationName] = useState<string>('');

  // Calculate inflation-adjusted returns
  const calculateInflationAdjustedReturns = () => {
    if (timePeriod <= 0 || inflationRate < 0) {
      alert('Please enter valid values');
      return;
    }

    let realReturnRate = 0;
    let inflationAdjustedVal = 0;
    let realGrowthVal = 0;
    
    if (calculationType === 'future_value') {
      // Calculate real return rate: (1 + nominal rate) / (1 + inflation rate) - 1
      realReturnRate = ((1 + nominalReturn / 100) / (1 + inflationRate / 100) - 1) * 100;
      
      // Future value adjusted for inflation
      const nominalFutureValue = initialInvestment * Math.pow(1 + nominalReturn / 100, timePeriod);
      inflationAdjustedVal = nominalFutureValue / Math.pow(1 + inflationRate / 100, timePeriod);
      realGrowthVal = inflationAdjustedVal - initialInvestment;
    } else {
      // Calculate what the final value represents in today's purchasing power
      inflationAdjustedVal = finalValue / Math.pow(1 + inflationRate / 100, timePeriod);
      
      // Calculate real return rate from actual performance
      realReturnRate = (Math.pow(inflationAdjustedVal / initialInvestment, 1 / timePeriod) - 1) * 100;
      realGrowthVal = inflationAdjustedVal - initialInvestment;
    }

    const purchasingPowerLossVal = initialInvestment - (initialInvestment / Math.pow(1 + inflationRate / 100, timePeriod));

    setRealReturn(realReturnRate);
    setInflationAdjustedValue(Math.round(inflationAdjustedVal));
    setPurchasingPowerLoss(Math.round(purchasingPowerLossVal));
    setRealGrowth(Math.round(realGrowthVal));

    // Generate year-wise breakdown
    const yearlyResults: Array<{
      year: number;
      nominalValue: number;
      inflationAdjustedValue: number;
      purchasingPowerLoss: number;
      realGrowth: number;
    }> = [];

    for (let year = 1; year <= timePeriod; year++) {
      let nominalVal = 0;
      
      if (calculationType === 'future_value') {
        nominalVal = initialInvestment * Math.pow(1 + nominalReturn / 100, year);
      } else {
        // Linear interpolation for existing final value
        nominalVal = initialInvestment + ((finalValue - initialInvestment) * year / timePeriod);
      }
      
      const inflationAdjustedVal = nominalVal / Math.pow(1 + inflationRate / 100, year);
      const purchasingPowerLoss = initialInvestment - (initialInvestment / Math.pow(1 + inflationRate / 100, year));
      const realGrowthVal = inflationAdjustedVal - initialInvestment;
      
      yearlyResults.push({
        year,
        nominalValue: Math.round(nominalVal),
        inflationAdjustedValue: Math.round(inflationAdjustedVal),
        purchasingPowerLoss: Math.round(purchasingPowerLoss),
        realGrowth: Math.round(realGrowthVal)
      });
    }

    setYearlyData(yearlyResults);
    setShowingResult(true);
  };

  // Save calculation
  const saveCalculation = () => {
    if (!calculationName.trim()) return;
    
    const calculation = {
      id: Date.now().toString(),
      name: calculationName,
      initialInvestment,
      finalValue,
      timePeriod,
      inflationRate,
      nominalReturn,
      calculationType,
      realReturn,
      inflationAdjustedValue,
      purchasingPowerLoss,
      realGrowth,
      createdAt: new Date().toISOString()
    };

    const existingCalculations = JSON.parse(localStorage.getItem('inflationAdjustedCalculations') || '[]');
    existingCalculations.push(calculation);
    localStorage.setItem('inflationAdjustedCalculations', JSON.stringify(existingCalculations));
    
    setShowSaveModal(false);
    setCalculationName('');
    alert('Calculation saved successfully!');
  };

  // Print functionality
  const handlePrint = () => {
    window.print();
  };

  // Share functionality
  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: 'Inflation-Adjusted Returns Calculator Results',
        text: `Initial Investment: ₹${initialInvestment.toLocaleString()}, Real Return: ${realReturn.toFixed(2)}%, Inflation-Adjusted Value: ₹${inflationAdjustedValue.toLocaleString()}`,
        url: window.location.href,
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert('Link copied to clipboard!');
    }
  };

  // Export to CSV
  const exportToCSV = () => {
    if (yearlyData.length === 0) return;
    
    const headers = ['Year', 'Nominal Value', 'Inflation-Adjusted Value', 'Purchasing Power Loss', 'Real Growth'];
    const csvContent = [
      headers.join(','),
      ...yearlyData.map(row => [
        row.year,
        row.nominalValue,
        row.inflationAdjustedValue,
        row.purchasingPowerLoss,
        row.realGrowth
      ].join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'inflation-adjusted-calculation.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const breadcrumbItems = getCalculatorBreadcrumbs('inflation-adjusted-calculator');

  return (
    <>
      <Head>
        <title>Inflation-Adjusted Returns Calculator - Calculate Real Purchasing Power | Free Online Tool</title>
        <meta name="description" content="Calculate inflation-adjusted returns to understand the real purchasing power of your investments. Account for inflation impact on your portfolio returns." />
        <meta name="keywords" content="inflation adjusted returns, real returns calculator, purchasing power, inflation impact, investment returns" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="canonical" href="https://mcalculator.com/calculator/inflation-adjusted-calculator" />
      </Head>

      <Header 
        calculators={calculators}
      />

      <main className="min-h-screen bg-gray-50">
        <div className="container-custom py-8">
          <Breadcrumb items={breadcrumbItems} />
          
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Left Column - Calculator */}
            <div className="w-full lg:w-2/3">
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-8">
                <div className="p-6 border-b border-gray-200">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-red-100 rounded-lg">
                      <FiTrendingDown className="w-6 h-6 text-red-600" />
                    </div>
                    <div>
                      <h1 className="text-2xl font-bold text-gray-900">Inflation-Adjusted Returns Calculator</h1>
                      <p className="text-gray-600">Calculate real purchasing power of your investments</p>
                    </div>
                  </div>
                  
                  <button
                    onClick={() => setShowSaveModal(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                  >
                    <FiBookmark className="w-4 h-4" />
                    Save Calculation
                  </button>
                </div>
              </div>

                <div className="p-6">
              <div className="grid lg:grid-cols-2 gap-8">
                {/* Input Section */}
                <div className="space-y-6">
                  <h2 className="text-xl font-semibold text-gray-900 mb-4">Investment Details</h2>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Calculation Type
                    </label>
                    <select
                      value={calculationType}
                      onChange={(e) => setCalculationType(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                    >
                      <option value="future_value">Calculate Future Value (with expected return)</option>
                      <option value="existing_value">Analyze Existing Investment Performance</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <FiDollarSign className="inline w-4 h-4 mr-1" />
                      Initial Investment (₹)
                    </label>
                    <input
                      type="number"
                      value={initialInvestment}
                      onChange={(e) => setInitialInvestment(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                      min="1000"
                      step="1000"
                    />
                  </div>

                  {calculationType === 'future_value' ? (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        <FiPercent className="inline w-4 h-4 mr-1" />
                        Expected Nominal Return (%)
                      </label>
                      <input
                        type="number"
                        value={nominalReturn}
                        onChange={(e) => setNominalReturn(Number(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                        min="1"
                        max="30"
                        step="0.5"
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        <FiDollarSign className="inline w-4 h-4 mr-1" />
                        Current/Final Value (₹)
                      </label>
                      <input
                        type="number"
                        value={finalValue}
                        onChange={(e) => setFinalValue(Number(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                        min="1000"
                        step="1000"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <FiCalendar className="inline w-4 h-4 mr-1" />
                      Time Period (Years)
                    </label>
                    <input
                      type="number"
                      value={timePeriod}
                      onChange={(e) => setTimePeriod(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                      min="1"
                      max="50"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <FiTrendingDown className="inline w-4 h-4 mr-1" />
                      Inflation Rate (%)
                    </label>
                    <input
                      type="number"
                      value={inflationRate}
                      onChange={(e) => setInflationRate(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                      min="0"
                      max="20"
                      step="0.5"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Historical average inflation in India: 5-7%
                    </p>
                  </div>

                  <button
                    onClick={calculateInflationAdjustedReturns}
                    className="w-full bg-red-600 text-white py-3 px-4 rounded-md hover:bg-red-700 transition-colors font-medium"
                  >
                    Calculate Real Returns
                  </button>
                </div>

                {/* Results Section */}
                <div className="space-y-6">
                  {showingResult && (
                    <>
                      <h2 className="text-xl font-semibold text-gray-900 mb-4">Inflation-Adjusted Results</h2>
                      
                      <div className="grid grid-cols-1 gap-4">
                        <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                          <h3 className="text-sm font-medium text-red-800 mb-1">Real Return Rate</h3>
                          <p className="text-2xl font-bold text-red-900">{realReturn.toFixed(2)}%</p>
                          <p className="text-xs text-red-700 mt-1">After adjusting for inflation</p>
                        </div>
                        
                        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                          <h3 className="text-sm font-medium text-blue-800 mb-1">Inflation-Adjusted Value</h3>
                          <p className="text-xl font-bold text-blue-900">₹{inflationAdjustedValue.toLocaleString()}</p>
                          <p className="text-xs text-blue-700 mt-1">In today&apos;s purchasing power</p>
                        </div>
                        
                        <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                          <h3 className="text-sm font-medium text-orange-800 mb-1">Real Growth</h3>
                          <p className="text-xl font-bold text-orange-900">
                            {realGrowth >= 0 ? '+' : ''}₹{realGrowth.toLocaleString()}
                          </p>
                          <p className="text-xs text-orange-700 mt-1">Actual wealth increase</p>
                        </div>

                        <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                          <h3 className="text-sm font-medium text-purple-800 mb-1">Purchasing Power Loss</h3>
                          <p className="text-xl font-bold text-purple-900">₹{purchasingPowerLoss.toLocaleString()}</p>
                          <p className="text-xs text-purple-700 mt-1">Due to inflation impact</p>
                        </div>
                      </div>

                      {/* Performance Analysis */}
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <h3 className="text-sm font-medium text-gray-800 mb-2">Performance Analysis</h3>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span>Inflation Impact:</span>
                            <span className="font-medium text-red-600">
                              -{((purchasingPowerLoss / initialInvestment) * 100).toFixed(1)}%
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Real vs Nominal Return:</span>
                            <span className={realReturn > 0 ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
                              {calculationType === 'future_value' ? 
                                `${realReturn.toFixed(1)}% vs ${nominalReturn}%` : 
                                `${realReturn.toFixed(1)}% real return`
                              }
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Wealth Preservation:</span>
                            <span className={realGrowth >= 0 ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
                              {realGrowth >= 0 ? 'Wealth Increased' : 'Wealth Decreased'}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Investment Grade:</span>
                            <span className="font-medium">
                              {realReturn > 3 ? 'Excellent' : realReturn > 0 ? 'Good' : 'Poor'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex flex-wrap gap-2 pt-4 border-t border-gray-200">
                        <button
                          onClick={handlePrint}
                          className="flex items-center gap-1 px-3 py-2 text-sm text-gray-600 hover:text-blue-600 transition-colors"
                        >
                          <FiPrinter className="w-4 h-4" />
                          Print
                        </button>
                        <button
                          onClick={() => setShowSaveModal(true)}
                          className="flex items-center gap-1 px-3 py-2 text-sm text-gray-600 hover:text-blue-600 transition-colors"
                        >
                          <FiSave className="w-4 h-4" />
                          Save
                        </button>
                        <button
                          onClick={exportToCSV}
                          className="flex items-center gap-1 px-3 py-2 text-sm text-gray-600 hover:text-blue-600 transition-colors"
                        >
                          <FiDownload className="w-4 h-4" />
                          Export CSV
                        </button>
                        <button
                          onClick={handleShare}
                          className="flex items-center gap-1 px-3 py-2 text-sm text-gray-600 hover:text-blue-600 transition-colors"
                        >
                          <FiShare2 className="w-4 h-4" />
                          Share
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Yearly Breakdown Table */}
              {showingResult && yearlyData.length > 0 && (
                <div className="mt-8">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Year-wise Inflation Impact</h3>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Year</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nominal Value</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Inflation-Adjusted Value</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Purchasing Power Loss</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Real Growth</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {yearlyData.map((row) => (
                          <tr key={row.year}>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{row.year}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">₹{row.nominalValue.toLocaleString()}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-blue-600">₹{row.inflationAdjustedValue.toLocaleString()}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600">₹{row.purchasingPowerLoss.toLocaleString()}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm">
                              <span className={row.realGrowth >= 0 ? 'text-green-600' : 'text-red-600'}>
                                {row.realGrowth >= 0 ? '+' : ''}₹{row.realGrowth.toLocaleString()}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Information Section */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-8">
            <div className="p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">About Inflation-Adjusted Returns</h2>
              <div className="prose max-w-none text-gray-600">
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">What is Inflation?</h3>
                    <p className="mb-4">
                      Inflation is the rate at which the general level of prices for goods and services rises, 
                      eroding purchasing power. A 6% inflation rate means what costs ₹100 today will cost ₹106 next year.
                    </p>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Real vs Nominal Returns:</h3>
                    <ul className="list-disc pl-6 mb-4">
                      <li><strong>Nominal Return:</strong> The actual percentage return on investment</li>
                      <li><strong>Real Return:</strong> Return adjusted for inflation</li>
                      <li><strong>Formula:</strong> Real Return = (1 + Nominal Return) / (1 + Inflation) - 1</li>
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Why It Matters:</h3>
                    <ul className="list-disc pl-6 mb-4">
                      <li>Shows actual wealth creation</li>
                      <li>Helps in realistic financial planning</li>
                      <li>Compares investments fairly</li>
                      <li>Reveals true purchasing power</li>
                      <li>Essential for retirement planning</li>
                    </ul>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Historical Inflation Rates:</h3>
                    <ul className="list-disc pl-6">
                      <li>India (2010-2020): 5-7% average</li>
                      <li>USA (2010-2020): 1-3% average</li>
                      <li>Global average: 2-4%</li>
                      <li>High inflation periods: 8-12%</li>
                    </ul>
                  </div>
                </div>
                <div className="mt-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Investment Implications:</h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <h4 className="font-semibold text-gray-800 mb-2">Inflation-Beating Assets:</h4>
                      <ul className="list-disc pl-6 text-sm">
                        <li>Equity Mutual Funds (10-15% returns)</li>
                        <li>Real Estate (8-12% returns)</li>
                        <li>Gold (8-10% returns)</li>
                        <li>Inflation-Indexed Bonds</li>
                      </ul>
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-800 mb-2">Inflation-Vulnerable Assets:</h4>
                      <ul className="list-disc pl-6 text-sm">
                        <li>Fixed Deposits (5-7% returns)</li>
                        <li>Savings Account (3-4% returns)</li>
                        <li>Government Bonds (6-8% returns)</li>
                        <li>Cash Holdings (0% returns)</li>
                      </ul>
                    </div>
                  </div>
                  <p className="mt-4">
                    This calculator helps you understand whether your investments are truly growing your wealth 
                    or just keeping pace with inflation. Aim for real returns of 3-5% to build meaningful wealth.
                  </p>
                </div>
              </div>
            </div>
            {/* End Left Column */}
            </div>

            {/* Right Sidebar */}
            <div className="w-full lg:w-1/3">
              <div className="sticky top-24">
                <RelatedCalculators 
                  currentCalculatorId="inflation-adjusted-calculator"
                  calculators={relatedCalculators}
                />
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Save Modal */}
      {showSaveModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Save Calculation</h3>
            <input
              type="text"
              value={calculationName}
              onChange={(e) => setCalculationName(e.target.value)}
              placeholder="Enter calculation name"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 mb-4"
            />
            <div className="flex gap-3">
              <button
                onClick={saveCalculation}
                className="flex-1 bg-red-600 text-white py-2 px-4 rounded-md hover:bg-red-700 transition-colors"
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

      <Footer 
        categories={categories}
        popularCalculators={popularCalculators}
      />
    </>
  );
};

export const getStaticProps: GetStaticProps = async () => {
  const calculators = calculatorsData as Calculator[];
  const categories = getCategoriesWithCounts(calculators);
  const popularCalculators = getPopularCalculators(calculators);
  const relatedCalculators = calculators.filter(calc => 
    calc.category === 'financial' && calc.slug !== 'inflation-adjusted-calculator'
  ).slice(0, 6);

  return {
    props: {
      calculators,
      relatedCalculators,
      categories,
      popularCalculators,
    },
  };
};

export default InflationAdjustedCalculator;