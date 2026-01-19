import { useState, useEffect } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { GetStaticProps } from 'next';
import { FiPrinter, FiSave, FiShare2, FiBookmark, FiTrendingUp, FiDollarSign, FiPercent, FiCalendar, FiDownload, FiClock } from 'react-icons/fi';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import Breadcrumb from '../../components/Breadcrumb';
import RelatedCalculators from '../../components/RelatedCalculators';
import { Calculator } from '../../types';
import calculatorsData from '../../data/calculators.json';
import { getCategoriesWithCounts } from '../../utils/categories';
import { getPopularCalculators } from '../../utils/search';
import { getCalculatorBreadcrumbs } from '../../utils/navigation';

interface CAGRCalculatorProps {
  calculators: Calculator[];
  relatedCalculators: Calculator[];
  categories: any[];
  popularCalculators: Calculator[];
}

const CAGRCalculator: React.FC<CAGRCalculatorProps> = ({ 
  calculators,
  relatedCalculators,
  categories,
  popularCalculators
}) => {
  // State for calculator inputs
  const [initialValue, setInitialValue] = useState<number>(100000);
  const [finalValue, setFinalValue] = useState<number>(200000);
  const [timePeriod, setTimePeriod] = useState<number>(5);
  const [periodType, setPeriodType] = useState<string>('years');
  
  // State for calculation results
  const [cagrRate, setCagrRate] = useState<number>(0);
  const [totalReturn, setTotalReturn] = useState<number>(0);
  const [absoluteReturn, setAbsoluteReturn] = useState<number>(0);
  const [yearlyData, setYearlyData] = useState<any[]>([]);
  const [showingResult, setShowingResult] = useState<boolean>(false);
  
  // State for save modal
  const [showSaveModal, setShowSaveModal] = useState<boolean>(false);
  const [calculationName, setCalculationName] = useState<string>('');

  // Calculate CAGR
  const calculateCAGR = () => {
    if (initialValue <= 0 || finalValue <= 0 || timePeriod <= 0) {
      alert('Please enter valid positive values');
      return;
    }

    // Convert time period to years if needed
    let timeInYears = timePeriod;
    if (periodType === 'months') {
      timeInYears = timePeriod / 12;
    } else if (periodType === 'days') {
      timeInYears = timePeriod / 365;
    }

    // CAGR Formula: ((Final Value / Initial Value)^(1/n)) - 1
    const cagr = (Math.pow(finalValue / initialValue, 1 / timeInYears) - 1) * 100;
    const totalRet = ((finalValue - initialValue) / initialValue) * 100;
    const absoluteRet = finalValue - initialValue;

    setCagrRate(cagr);
    setTotalReturn(totalRet);
    setAbsoluteReturn(absoluteRet);

    // Generate year-wise projection data
    const yearlyResults: Array<{
      year: number;
      value: number;
      growth: number;
      cumulativeGrowth: number;
    }> = [];

    for (let year = 1; year <= Math.ceil(timeInYears); year++) {
      const yearValue = initialValue * Math.pow(1 + cagr/100, year);
      const yearGrowth = year === 1 ? yearValue - initialValue : yearValue - (initialValue * Math.pow(1 + cagr/100, year - 1));
      const cumulativeGrowth = yearValue - initialValue;
      
      yearlyResults.push({
        year,
        value: Math.round(yearValue),
        growth: Math.round(yearGrowth),
        cumulativeGrowth: Math.round(cumulativeGrowth)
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
      initialValue,
      finalValue,
      timePeriod,
      periodType,
      cagrRate,
      totalReturn,
      absoluteReturn,
      createdAt: new Date().toISOString()
    };

    const existingCalculations = JSON.parse(localStorage.getItem('cagrCalculations') || '[]');
    existingCalculations.push(calculation);
    localStorage.setItem('cagrCalculations', JSON.stringify(existingCalculations));
    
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
        title: 'CAGR Calculator Results',
        text: `Initial Value: ₹${initialValue.toLocaleString()}, Final Value: ₹${finalValue.toLocaleString()}, Time Period: ${timePeriod} ${periodType}, CAGR: ${cagrRate.toFixed(2)}%`,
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
    
    const headers = ['Year', 'Portfolio Value', 'Annual Growth', 'Cumulative Growth'];
    const csvContent = [
      headers.join(','),
      ...yearlyData.map(row => [
        row.year,
        row.value,
        row.growth,
        row.cumulativeGrowth
      ].join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cagr-calculation.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const breadcrumbItems = getCalculatorBreadcrumbs('cagr-calculator');

  return (
    <>
      <Head>
        <title>CAGR Calculator - Calculate Compound Annual Growth Rate | Free Online Tool</title>
        <meta name="description" content="Calculate CAGR (Compound Annual Growth Rate) to measure investment performance over time. Compare different investments with our free online calculator." />
        <meta name="keywords" content="CAGR calculator, compound annual growth rate, investment returns, portfolio performance, annualized returns" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="canonical" href="https://mcalculator.com/calculator/cagr-calculator" />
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
                    <div className="p-2 bg-green-100 rounded-lg">
                      <FiTrendingUp className="w-6 h-6 text-green-600" />
                    </div>
                    <div>
                      <h1 className="text-2xl font-bold text-gray-900">CAGR Calculator</h1>
                      <p className="text-gray-600">Calculate Compound Annual Growth Rate for investments</p>
                    </div>
                  </div>
                  
                  <button
                    onClick={() => setShowSaveModal(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    <FiBookmark className="w-4 h-4" />
                    Save Calculation
                  </button>
                </div>

            <div className="p-6">
              <div className="grid lg:grid-cols-2 gap-8">
                {/* Input Section */}
                <div className="space-y-6">
                  <h2 className="text-xl font-semibold text-gray-900 mb-4">Investment Details</h2>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <FiDollarSign className="inline w-4 h-4 mr-1" />
                      Initial Value (₹)
                    </label>
                    <input
                      type="number"
                      value={initialValue}
                      onChange={(e) => setInitialValue(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                      min="1"
                      step="1000"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <FiDollarSign className="inline w-4 h-4 mr-1" />
                      Final Value (₹)
                    </label>
                    <input
                      type="number"
                      value={finalValue}
                      onChange={(e) => setFinalValue(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                      min="1"
                      step="1000"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <FiCalendar className="inline w-4 h-4 mr-1" />
                      Time Period
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        value={timePeriod}
                        onChange={(e) => setTimePeriod(Number(e.target.value))}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                        min="1"
                      />
                      <select
                        value={periodType}
                        onChange={(e) => setPeriodType(e.target.value)}
                        className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                      >
                        <option value="years">Years</option>
                        <option value="months">Months</option>
                        <option value="days">Days</option>
                      </select>
                    </div>
                  </div>

                  <button
                    onClick={calculateCAGR}
                    className="w-full bg-green-600 text-white py-3 px-4 rounded-md hover:bg-green-700 transition-colors font-medium"
                  >
                    Calculate CAGR
                  </button>
                </div>

                {/* Results Section */}
                <div className="space-y-6">
                  {showingResult && (
                    <>
                      <h2 className="text-xl font-semibold text-gray-900 mb-4">CAGR Results</h2>
                      
                      <div className="grid grid-cols-1 gap-4">
                        <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                          <h3 className="text-sm font-medium text-green-800 mb-1">CAGR (Annualized Return)</h3>
                          <p className="text-2xl font-bold text-green-900">{cagrRate.toFixed(2)}%</p>
                        </div>
                        
                        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                          <h3 className="text-sm font-medium text-blue-800 mb-1">Total Return</h3>
                          <p className="text-xl font-bold text-blue-900">{totalReturn.toFixed(2)}%</p>
                        </div>
                        
                        <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                          <h3 className="text-sm font-medium text-purple-800 mb-1">Absolute Return</h3>
                          <p className="text-xl font-bold text-purple-900">₹{absoluteReturn.toLocaleString()}</p>
                        </div>

                        <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                          <h3 className="text-sm font-medium text-orange-800 mb-1">Investment Multiple</h3>
                          <p className="text-xl font-bold text-orange-900">{(finalValue / initialValue).toFixed(2)}x</p>
                        </div>
                      </div>

                      {/* Performance Indicators */}
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <h3 className="text-sm font-medium text-gray-800 mb-2">Performance Analysis</h3>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span>Performance vs Fixed Deposit (6%):</span>
                            <span className={cagrRate > 6 ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
                              {cagrRate > 6 ? `+${(cagrRate - 6).toFixed(2)}%` : `${(cagrRate - 6).toFixed(2)}%`}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Performance vs Inflation (6%):</span>
                            <span className={cagrRate > 6 ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
                              {cagrRate > 6 ? 'Beats Inflation' : 'Below Inflation'}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Risk Category:</span>
                            <span className="font-medium">
                              {cagrRate > 15 ? 'High Return' : cagrRate > 10 ? 'Moderate Return' : 'Conservative Return'}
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

              {/* Yearly Projection Table */}
              {showingResult && yearlyData.length > 0 && (
                <div className="mt-8">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Year-wise Growth Projection</h3>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Year</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Portfolio Value</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Annual Growth</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cumulative Growth</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {yearlyData.map((row) => (
                          <tr key={row.year}>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{row.year}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">₹{row.value.toLocaleString()}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600">₹{row.growth.toLocaleString()}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-blue-600">₹{row.cumulativeGrowth.toLocaleString()}</td>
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
              <h2 className="text-xl font-semibold text-gray-900 mb-4">About CAGR Calculator</h2>
              <div className="prose max-w-none text-gray-600">
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">What is CAGR?</h3>
                    <p className="mb-4">
                      CAGR (Compound Annual Growth Rate) is the rate of return that would be required for an investment 
                      to grow from its beginning balance to its ending balance, assuming the profits were reinvested 
                      at the end of each year.
                    </p>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">CAGR Formula:</h3>
                    <p className="mb-4 font-mono bg-gray-100 p-2 rounded">
                      CAGR = ((Final Value / Initial Value)^(1/n)) - 1
                    </p>
                    <p>Where n = number of years</p>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Why Use CAGR?</h3>
                    <ul className="list-disc pl-6 mb-4">
                      <li>Smooths out volatility in returns</li>
                      <li>Provides a single growth rate</li>
                      <li>Easy to compare different investments</li>
                      <li>Accounts for compounding effect</li>
                      <li>Industry standard for performance measurement</li>
                    </ul>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">CAGR Benchmarks:</h3>
                    <ul className="list-disc pl-6">
                      <li>Fixed Deposits: 5-7%</li>
                      <li>Equity Mutual Funds: 10-15%</li>
                      <li>Stock Market (Nifty): 10-12%</li>
                      <li>Real Estate: 8-10%</li>
                      <li>Gold: 8-10%</li>
                    </ul>
                  </div>
                </div>
                <div className="mt-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Key Features:</h3>
                  <ul className="list-disc pl-6 mb-4">
                    <li>Calculate CAGR for any time period (years, months, or days)</li>
                    <li>Compare performance against benchmarks</li>
                    <li>Year-wise growth projection</li>
                    <li>Performance analysis and risk categorization</li>
                    <li>Export calculations for record keeping</li>
                  </ul>
                  <p>
                    CAGR is particularly useful for evaluating the performance of mutual funds, stocks, 
                    and other investments over multiple years, providing a clear picture of annualized returns.
                  </p>
                </div>
              </div>
            </div>
          </div>
            </div>

            {/* Right Sidebar */}
            <div className="w-full lg:w-1/3">
              <div className="sticky top-24 space-y-6">
                {/* Related Calculators */}
                <RelatedCalculators 
                  currentCalculatorId="cagr-calculator"
                  calculators={relatedCalculators}
                />

                {/* Save Calculation */}
                <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Save Calculation</h3>
                  <button
                    onClick={() => setShowSaveModal(true)}
                    disabled={!showingResult}
                    className={`w-full flex items-center justify-center gap-2 py-3 px-4 rounded-md font-medium transition-colors ${
                      showingResult 
                        ? 'bg-green-600 text-white hover:bg-green-700' 
                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    <FiBookmark className="w-4 h-4" />
                    Save This Calculation
                  </button>
                  <p className="text-sm text-gray-500 mt-2">
                    {showingResult ? 'Save your calculation for future reference' : 'Calculate first to save results'}
                  </p>
                </div>

                {/* Saved Calculations */}
                <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Saved Calculations</h3>
                  <div className="space-y-3">
                    <p className="text-sm text-gray-500">
                      Your saved CAGR calculations will appear here.
                    </p>
                    <button className="w-full text-left p-3 bg-gray-50 rounded-md hover:bg-gray-100 transition-colors">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-700">View Saved Calculations</span>
                        <FiClock className="w-4 h-4 text-gray-400" />
                      </div>
                    </button>
                  </div>
                </div>

                {/* CAGR Investment Tips */}
                <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">CAGR Analysis Tips</h3>
                  <div className="space-y-3">
                    <div className="p-3 bg-blue-50 rounded-md border border-blue-200">
                      <h4 className="text-sm font-medium text-blue-800 mb-1">Compare Investments</h4>
                      <p className="text-xs text-blue-700">Use CAGR to compare the performance of different investments over time.</p>
                    </div>
                    <div className="p-3 bg-green-50 rounded-md border border-green-200">
                      <h4 className="text-sm font-medium text-green-800 mb-1">Long-term View</h4>
                      <p className="text-xs text-green-700">CAGR smooths out volatility and shows the true growth rate over time.</p>
                    </div>
                    <div className="p-3 bg-purple-50 rounded-md border border-purple-200">
                      <h4 className="text-sm font-medium text-purple-800 mb-1">Realistic Expectations</h4>
                      <p className="text-xs text-purple-700">Historical CAGR doesn&apos;t guarantee future performance.</p>
                    </div>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
                  <div className="space-y-2">
                    <button
                      onClick={() => window.print()}
                      className="w-full flex items-center gap-2 p-3 text-left bg-gray-50 rounded-md hover:bg-gray-100 transition-colors"
                    >
                      <FiPrinter className="w-4 h-4 text-gray-600" />
                      <span className="text-sm font-medium text-gray-700">Print Results</span>
                    </button>
                    <button
                      onClick={exportToCSV}
                      disabled={!showingResult}
                      className={`w-full flex items-center gap-2 p-3 text-left rounded-md transition-colors ${
                        showingResult 
                          ? 'bg-gray-50 hover:bg-gray-100' 
                          : 'bg-gray-100 cursor-not-allowed'
                      }`}
                    >
                      <FiDownload className="w-4 h-4 text-gray-600" />
                      <span className={`text-sm font-medium ${showingResult ? 'text-gray-700' : 'text-gray-400'}`}>
                        Download CSV
                      </span>
                    </button>
                    <button
                      onClick={() => {
                        if (navigator.share && showingResult) {
                          navigator.share({
                            title: 'CAGR Calculation',
                            text: `CAGR: ${cagrRate.toFixed(2)}% over ${timePeriod} years`,
                            url: window.location.href
                          });
                        }
                      }}
                      disabled={!showingResult}
                      className={`w-full flex items-center gap-2 p-3 text-left rounded-md transition-colors ${
                        showingResult 
                          ? 'bg-gray-50 hover:bg-gray-100' 
                          : 'bg-gray-100 cursor-not-allowed'
                      }`}
                    >
                      <FiShare2 className="w-4 h-4 text-gray-600" />
                      <span className={`text-sm font-medium ${showingResult ? 'text-gray-700' : 'text-gray-400'}`}>
                        Share Results
                      </span>
                    </button>
                  </div>
                </div>

                {/* Disclaimer */}
                <div className="bg-yellow-50 rounded-lg border border-yellow-200 p-4">
                  <h4 className="text-sm font-medium text-yellow-800 mb-2">Disclaimer</h4>
                  <p className="text-xs text-yellow-700">
                    This calculator provides estimates based on the inputs provided. Past performance does not guarantee future results. 
                    Please consult with a financial advisor for personalized investment advice.
                  </p>
                </div>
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
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 mb-4"
            />
            <div className="flex gap-3">
              <button
                onClick={saveCalculation}
                className="flex-1 bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700 transition-colors"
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
    calc.category === 'financial' && calc.slug !== 'cagr-calculator'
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

export default CAGRCalculator;
