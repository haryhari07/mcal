import { useState, useEffect } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { GetStaticProps } from 'next';
import { FiPrinter, FiSave, FiShare2, FiBookmark, FiTarget, FiDollarSign, FiPercent, FiCalendar, FiDownload, FiClock } from 'react-icons/fi';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import Breadcrumb from '../../components/Breadcrumb';
import RelatedCalculators from '../../components/RelatedCalculators';
import { Calculator } from '../../types';
import calculatorsData from '../../data/calculators.json';
import { getCategoriesWithCounts } from '../../utils/categories';
import { getPopularCalculators } from '../../utils/search';
import { getCalculatorBreadcrumbs } from '../../utils/navigation';

interface LumpSumCalculatorProps {
  calculators: Calculator[];
  relatedCalculators: Calculator[];
  categories: any[];
  popularCalculators: Calculator[];
}

const LumpSumCalculator: React.FC<LumpSumCalculatorProps> = ({ 
  calculators,
  relatedCalculators,
  categories,
  popularCalculators
}) => {
  // State for calculator inputs
  const [investmentAmount, setInvestmentAmount] = useState<number>(100000);
  const [expectedReturn, setExpectedReturn] = useState<number>(12);
  const [timePeriod, setTimePeriod] = useState<number>(10);
  const [compoundingFrequency, setCompoundingFrequency] = useState<string>('annually');
  
  // State for calculation results
  const [maturityAmount, setMaturityAmount] = useState<number>(0);
  const [totalReturns, setTotalReturns] = useState<number>(0);
  const [yearlyData, setYearlyData] = useState<any[]>([]);
  const [showingResult, setShowingResult] = useState<boolean>(false);
  
  // State for save modal
  const [showSaveModal, setShowSaveModal] = useState<boolean>(false);
  const [calculationName, setCalculationName] = useState<string>('');

  // Helper function to get compounding frequency number
  const getCompoundingFrequencyNumber = (frequency: string): number => {
    switch (frequency) {
      case 'annually': return 1;
      case 'semi-annually': return 2;
      case 'quarterly': return 4;
      case 'monthly': return 12;
      case 'daily': return 365;
      default: return 1;
    }
  };

  // Calculate lump sum returns
  const calculateLumpSum = () => {
    const principal = investmentAmount;
    const rate = expectedReturn / 100;
    const time = timePeriod;
    const n = getCompoundingFrequencyNumber(compoundingFrequency);
    
    // Calculate compound interest: A = P(1 + r/n)^(nt)
    const maturityValue = principal * Math.pow((1 + rate/n), n * time);
    const totalReturn = maturityValue - principal;
    
    // Calculate year-wise breakdown
    const yearlyResults: Array<{
      year: number;
      yearEndValue: number;
      yearlyGrowth: number;
      cumulativeGrowth: number;
    }> = [];

    for (let year = 1; year <= time; year++) {
      const yearEndValue = principal * Math.pow((1 + rate/n), n * year);
      const previousYearValue = year === 1 ? principal : principal * Math.pow((1 + rate/n), n * (year - 1));
      const yearlyGrowth = yearEndValue - previousYearValue;
      const cumulativeGrowth = yearEndValue - principal;
      
      yearlyResults.push({
        year,
        yearEndValue: Math.round(yearEndValue),
        yearlyGrowth: Math.round(yearlyGrowth),
        cumulativeGrowth: Math.round(cumulativeGrowth)
      });
    }

    setMaturityAmount(Math.round(maturityValue));
    setTotalReturns(Math.round(totalReturn));
    setYearlyData(yearlyResults);
    setShowingResult(true);
  };

  // Save calculation
  const saveCalculation = () => {
    if (!calculationName.trim()) return;
    
    const calculation = {
      id: Date.now().toString(),
      name: calculationName,
      investmentAmount,
      expectedReturn,
      timePeriod,
      compoundingFrequency,
      maturityAmount,
      totalReturns,
      createdAt: new Date().toISOString()
    };

    const existingCalculations = JSON.parse(localStorage.getItem('lumpSumCalculations') || '[]');
    existingCalculations.push(calculation);
    localStorage.setItem('lumpSumCalculations', JSON.stringify(existingCalculations));
    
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
        title: 'Lump Sum Investment Calculator Results',
        text: `Investment: ₹${investmentAmount.toLocaleString()}, Expected Return: ${expectedReturn}%, Time Period: ${timePeriod} years, Maturity Amount: ₹${maturityAmount.toLocaleString()}`,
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
    
    const headers = ['Year', 'Year End Value', 'Yearly Growth', 'Cumulative Growth'];
    const csvContent = [
      headers.join(','),
      ...yearlyData.map(row => [
        row.year,
        row.yearEndValue,
        row.yearlyGrowth,
        row.cumulativeGrowth
      ].join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'lump-sum-calculation.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const breadcrumbItems = getCalculatorBreadcrumbs('lump-sum-calculator');

  return (
    <>
      <Head>
        <title>Lump Sum Investment Calculator - Calculate One-time Investment Returns | Free Online Tool</title>
        <meta name="description" content="Calculate your lump sum investment returns with our free online calculator. Plan your one-time investments with detailed yearly breakdown and compounding options." />
        <meta name="keywords" content="lump sum calculator, investment calculator, mutual fund calculator, compound interest, one-time investment" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="canonical" href="https://mcalculator.com/calculator/lump-sum-calculator" />
      </Head>

      <Header 
        calculators={calculators}
      />

      <main className="flex-grow pt-24 pb-16">
        <div className="container-custom">
          {/* Breadcrumb Navigation */}
          <Breadcrumb items={breadcrumbItems} />

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Left Column - Calculator UI */}
            <div className="w-full lg:w-2/3">
              <h1 className="text-3xl md:text-4xl font-bold mb-6">Lump Sum Investment Calculator</h1>
              <p className="text-gray-600 mb-8">Calculate returns on your one-time investment and plan your financial goals.</p>

              {/* Calculator Card */}
              <div className="bg-white rounded-lg shadow-md border border-gray-200 mb-8 relative">
                <div className="absolute top-4 right-4">
                  <button 
                    onClick={() => setShowSaveModal(true)}
                    className="text-gray-400 hover:text-blue-600 transition-colors"
                    aria-label="Save this calculation"
                  >
                    <FiBookmark className="w-5 h-5" />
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
                      Investment Amount (₹)
                    </label>
                    <input
                      type="number"
                      value={investmentAmount}
                      onChange={(e) => setInvestmentAmount(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                      min="1000"
                      step="1000"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <FiPercent className="inline w-4 h-4 mr-1" />
                      Expected Annual Return (%)
                    </label>
                    <input
                      type="number"
                      value={expectedReturn}
                      onChange={(e) => setExpectedReturn(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                      min="1"
                      max="30"
                      step="0.5"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <FiCalendar className="inline w-4 h-4 mr-1" />
                      Investment Period (Years)
                    </label>
                    <input
                      type="number"
                      value={timePeriod}
                      onChange={(e) => setTimePeriod(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                      min="1"
                      max="50"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Compounding Frequency
                    </label>
                    <select
                      value={compoundingFrequency}
                      onChange={(e) => setCompoundingFrequency(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                    >
                      <option value="annually">Annually</option>
                      <option value="semi-annually">Semi-annually</option>
                      <option value="quarterly">Quarterly</option>
                      <option value="monthly">Monthly</option>
                      <option value="daily">Daily</option>
                    </select>
                  </div>

                  <button
                    onClick={calculateLumpSum}
                    className="w-full bg-green-600 text-white py-3 px-4 rounded-md hover:bg-green-700 transition-colors font-medium"
                  >
                    Calculate Investment Returns
                  </button>
                </div>

                {/* Results Section */}
                <div className="space-y-6">
                  {showingResult && (
                    <>
                      <h2 className="text-xl font-semibold text-gray-900 mb-4">Calculation Results</h2>
                      
                      <div className="grid grid-cols-1 gap-4">
                        <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                          <h3 className="text-sm font-medium text-green-800 mb-1">Maturity Amount</h3>
                          <p className="text-2xl font-bold text-green-900">₹{maturityAmount.toLocaleString()}</p>
                        </div>
                        
                        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                          <h3 className="text-sm font-medium text-blue-800 mb-1">Initial Investment</h3>
                          <p className="text-xl font-bold text-blue-900">₹{investmentAmount.toLocaleString()}</p>
                        </div>
                        
                        <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                          <h3 className="text-sm font-medium text-purple-800 mb-1">Total Returns</h3>
                          <p className="text-xl font-bold text-purple-900">₹{totalReturns.toLocaleString()}</p>
                        </div>

                        <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                          <h3 className="text-sm font-medium text-orange-800 mb-1">Return Percentage</h3>
                          <p className="text-xl font-bold text-orange-900">{((totalReturns / investmentAmount) * 100).toFixed(2)}%</p>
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
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Year-wise Growth Breakdown</h3>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Year</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Year End Value</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Yearly Growth</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cumulative Growth</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {yearlyData.map((row) => (
                          <tr key={row.year}>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{row.year}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">₹{row.yearEndValue.toLocaleString()}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600">₹{row.yearlyGrowth.toLocaleString()}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600">₹{row.cumulativeGrowth.toLocaleString()}</td>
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
              <div className="bg-white rounded-lg shadow-md border border-gray-200 mb-8">
                <div className="p-6">
                  <h2 className="text-xl font-semibold text-gray-900 mb-4">About Lump Sum Investment Calculator</h2>
                  <div className="prose max-w-none text-gray-600">
                    <p className="mb-4">
                      A lump sum investment calculator helps you estimate the future value of a one-time investment. 
                      Unlike SIP, where you invest regularly, lump sum investment involves investing a large amount at once.
                    </p>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Key Features:</h3>
                    <ul className="list-disc pl-6 mb-4">
                      <li>Compound Interest Calculation - your returns generate further returns</li>
                      <li>Multiple Compounding Frequencies - annual, semi-annual, quarterly, monthly, or daily</li>
                      <li>Year-wise Breakdown - see how your investment grows each year</li>
                      <li>Flexible Time Periods - from 1 to 50 years</li>
                      <li>Export and Save Options - keep track of your calculations</li>
                    </ul>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">When to Choose Lump Sum:</h3>
                    <ul className="list-disc pl-6 mb-4">
                      <li>When you have a large amount available for investment</li>
                      <li>During market lows for potentially higher returns</li>
                      <li>For long-term goals where time can maximize compounding</li>
                      <li>When you want to invest inheritance, bonus, or windfall gains</li>
                    </ul>
                    <p>
                      The calculator uses the compound interest formula: A = P(1 + r/n)^(nt), where A is the final amount, 
                      P is the principal, r is the annual interest rate, n is the compounding frequency, and t is the time period.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Sidebar */}
            <div className="w-full lg:w-1/3">
              <div className="sticky top-24 space-y-6">
                {/* Related Calculators */}
                <RelatedCalculators 
                  currentCalculatorId="lump-sum-calculator"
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
                      Your saved lump sum calculations will appear here.
                    </p>
                    <button className="w-full text-left p-3 bg-gray-50 rounded-md hover:bg-gray-100 transition-colors">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-700">View Saved Calculations</span>
                        <FiClock className="w-4 h-4 text-gray-400" />
                      </div>
                    </button>
                  </div>
                </div>

                {/* Investment Tips */}
                <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Investment Tips</h3>
                  <div className="space-y-3">
                    <div className="p-3 bg-blue-50 rounded-md border border-blue-200">
                      <h4 className="text-sm font-medium text-blue-800 mb-1">Diversification</h4>
                      <p className="text-xs text-blue-700">Don&apos;t put all your money in one investment. Spread risk across different assets.</p>
                    </div>
                    <div className="p-3 bg-green-50 rounded-md border border-green-200">
                      <h4 className="text-sm font-medium text-green-800 mb-1">Long-term Perspective</h4>
                      <p className="text-xs text-green-700">Longer investment periods generally help smooth out market volatility.</p>
                    </div>
                    <div className="p-3 bg-purple-50 rounded-md border border-purple-200">
                      <h4 className="text-sm font-medium text-purple-800 mb-1">Regular Review</h4>
                      <p className="text-xs text-purple-700">Review your investments periodically and rebalance if needed.</p>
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
                            title: 'Lump Sum Investment Calculation',
                            text: `Investment: ₹${investmentAmount.toLocaleString()}, Returns: ₹${totalReturns.toLocaleString()}`,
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
                    This calculator provides estimates based on the inputs provided. Actual returns may vary due to market conditions, 
                    fees, taxes, and other factors. Please consult with a financial advisor for personalized investment advice.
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
    calc.category === 'financial' && calc.slug !== 'lump-sum-calculator'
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

export default LumpSumCalculator;
