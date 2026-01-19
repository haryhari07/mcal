import { useState, useEffect, useMemo } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { GetStaticProps } from 'next';
import { FiPrinter, FiSave, FiShare2, FiBookmark, FiTarget, FiDollarSign, FiPercent, FiCalendar, FiDownload } from 'react-icons/fi';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import Breadcrumb from '../../components/Breadcrumb';
import RelatedCalculators from '../../components/RelatedCalculators';
import { Calculator } from '../../types';
import calculatorsData from '../../data/calculators.json';
import { getCategoriesWithCounts } from '../../utils/categories';
import { getPopularCalculators } from '../../utils/search';
import { getCalculatorBreadcrumbs } from '../../utils/navigation';

interface GoalPlannerCalculatorProps {
  calculators: Calculator[];
  relatedCalculators: Calculator[];
  categories: any[];
  popularCalculators: Calculator[];
}

const GoalPlannerCalculator: React.FC<GoalPlannerCalculatorProps> = ({ 
  calculators,
  relatedCalculators,
  categories,
  popularCalculators
}) => {
  // State for calculator inputs
  const [goalAmount, setGoalAmount] = useState<number>(1000000);
  const [currentSavings, setCurrentSavings] = useState<number>(100000);
  const [timePeriod, setTimePeriod] = useState<number>(10);
  const [expectedReturn, setExpectedReturn] = useState<number>(12);
  const [inflationRate, setInflationRate] = useState<number>(6);
  const [goalType, setGoalType] = useState<string>('retirement');
  const [investmentType, setInvestmentType] = useState<string>('sip');
  
  // State for calculation results
  const [monthlyInvestment, setMonthlyInvestment] = useState<number>(0);
  const [lumpSumRequired, setLumpSumRequired] = useState<number>(0);
  const [inflationAdjustedGoal, setInflationAdjustedGoal] = useState<number>(0);
  const [totalInvestment, setTotalInvestment] = useState<number>(0);
  const [yearlyData, setYearlyData] = useState<any[]>([]);
  const [showingResult, setShowingResult] = useState<boolean>(false);
  
  // State for save modal
  const [showSaveModal, setShowSaveModal] = useState<boolean>(false);
  const [calculationName, setCalculationName] = useState<string>('');

  // Predefined goal types with typical amounts
  const goalTypes = useMemo(() => ({
    retirement: { name: 'Retirement', defaultAmount: 5000000 },
    house: { name: 'House Purchase', defaultAmount: 3000000 },
    education: { name: 'Child Education', defaultAmount: 1500000 },
    marriage: { name: 'Child Marriage', defaultAmount: 2000000 },
    car: { name: 'Car Purchase', defaultAmount: 800000 },
    vacation: { name: 'Dream Vacation', defaultAmount: 300000 },
    emergency: { name: 'Emergency Fund', defaultAmount: 600000 },
    business: { name: 'Start Business', defaultAmount: 2500000 },
    custom: { name: 'Custom Goal', defaultAmount: 1000000 }
  }), []);

  // Update goal amount when goal type changes
  useEffect(() => {
    if (goalTypes[goalType as keyof typeof goalTypes]) {
      setGoalAmount(goalTypes[goalType as keyof typeof goalTypes].defaultAmount);
    }
  }, [goalType, goalTypes]);

  // Calculate goal planning
  const calculateGoalPlanning = () => {
    if (goalAmount <= 0 || timePeriod <= 0 || expectedReturn <= 0) {
      alert('Please enter valid positive values');
      return;
    }

    const monthlyRate = expectedReturn / 100 / 12;
    const totalMonths = timePeriod * 12;
    const inflationAdjustedAmount = goalAmount * Math.pow(1 + inflationRate / 100, timePeriod);
    
    // Calculate future value of current savings
    const futureValueCurrentSavings = currentSavings * Math.pow(1 + expectedReturn / 100, timePeriod);
    
    // Remaining amount needed
    const remainingAmount = inflationAdjustedAmount - futureValueCurrentSavings;
    
    let monthlyInv = 0;
    let lumpSumReq = 0;
    
    if (investmentType === 'sip') {
      // SIP calculation: PMT = FV / [((1 + r)^n - 1) / r]
      if (remainingAmount > 0) {
        monthlyInv = remainingAmount / (((Math.pow(1 + monthlyRate, totalMonths) - 1) / monthlyRate) * (1 + monthlyRate));
      }
    } else {
      // Lump sum calculation: PV = FV / (1 + r)^n
      if (remainingAmount > 0) {
        lumpSumReq = remainingAmount / Math.pow(1 + expectedReturn / 100, timePeriod);
      }
    }

    setMonthlyInvestment(Math.max(0, Math.round(monthlyInv)));
    setLumpSumRequired(Math.max(0, Math.round(lumpSumReq)));
    setInflationAdjustedGoal(Math.round(inflationAdjustedAmount));
    setTotalInvestment(investmentType === 'sip' ? Math.round(monthlyInv * totalMonths) : Math.round(lumpSumReq));

    // Generate year-wise breakdown
    const yearlyResults: Array<{
      year: number;
      currentSavingsValue: number;
      investmentValue: number;
      totalValue: number;
      shortfall: number;
    }> = [];

    for (let year = 1; year <= timePeriod; year++) {
      const currentSavingsVal = currentSavings * Math.pow(1 + expectedReturn / 100, year);
      
      let investmentVal = 0;
      if (investmentType === 'sip') {
        const monthsCompleted = year * 12;
        investmentVal = monthlyInv * (Math.pow(1 + monthlyRate, monthsCompleted) - 1) / monthlyRate * (1 + monthlyRate);
      } else {
        investmentVal = lumpSumReq * Math.pow(1 + expectedReturn / 100, year);
      }
      
      const totalVal = currentSavingsVal + investmentVal;
      const goalAtYear = goalAmount * Math.pow(1 + inflationRate / 100, year);
      const shortfall = Math.max(0, goalAtYear - totalVal);
      
      yearlyResults.push({
        year,
        currentSavingsValue: Math.round(currentSavingsVal),
        investmentValue: Math.round(investmentVal),
        totalValue: Math.round(totalVal),
        shortfall: Math.round(shortfall)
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
      goalAmount,
      currentSavings,
      timePeriod,
      expectedReturn,
      inflationRate,
      goalType,
      investmentType,
      monthlyInvestment,
      lumpSumRequired,
      inflationAdjustedGoal,
      totalInvestment,
      createdAt: new Date().toISOString()
    };

    const existingCalculations = JSON.parse(localStorage.getItem('goalPlannerCalculations') || '[]');
    existingCalculations.push(calculation);
    localStorage.setItem('goalPlannerCalculations', JSON.stringify(existingCalculations));
    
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
    const investmentText = investmentType === 'sip' 
      ? `Monthly Investment: ₹${monthlyInvestment.toLocaleString()}`
      : `Lump Sum Required: ₹${lumpSumRequired.toLocaleString()}`;
    
    if (navigator.share) {
      navigator.share({
        title: 'Goal Planner Calculator Results',
        text: `Goal: ${goalTypes[goalType as keyof typeof goalTypes]?.name}, Target: ₹${goalAmount.toLocaleString()}, ${investmentText}`,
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
    
    const headers = ['Year', 'Current Savings Value', 'Investment Value', 'Total Value', 'Shortfall'];
    const csvContent = [
      headers.join(','),
      ...yearlyData.map(row => [
        row.year,
        row.currentSavingsValue,
        row.investmentValue,
        row.totalValue,
        row.shortfall
      ].join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'goal-planner-calculation.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const breadcrumbItems = getCalculatorBreadcrumbs('goal-planner-calculator');

  return (
    <>
      <Head>
        <title>Goal Planner Calculator - Plan Your Financial Goals | Free Online Tool</title>
        <meta name="description" content="Plan your financial goals with our free goal planner calculator. Calculate monthly SIP or lump sum investment needed for retirement, house, education, and more." />
        <meta name="keywords" content="goal planner calculator, financial goal planning, retirement planning, SIP calculator, investment planning" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="canonical" href="https://mcalculator.com/calculator/goal-planner-calculator" />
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
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <FiTarget className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                  <h1 className="text-2xl font-bold text-gray-900">Goal Planner Calculator</h1>
                  <p className="text-gray-600">Plan your financial goals and calculate required investments</p>
                </div>
              </div>
              
              <button
                onClick={() => setShowSaveModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <FiBookmark className="w-4 h-4" />
                Save Calculation
              </button>
            </div>

            <div className="p-6">
              <div className="grid lg:grid-cols-2 gap-8">
                {/* Input Section */}
                <div className="space-y-6">
                  <h2 className="text-xl font-semibold text-gray-900 mb-4">Goal Details</h2>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Goal Type
                    </label>
                    <select
                      value={goalType}
                      onChange={(e) => setGoalType(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {Object.entries(goalTypes).map(([key, value]) => (
                        <option key={key} value={key}>{value.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <FiTarget className="inline w-4 h-4 mr-1" />
                      Goal Amount (₹)
                    </label>
                    <input
                      type="number"
                      value={goalAmount}
                      onChange={(e) => setGoalAmount(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      min="10000"
                      step="10000"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <FiDollarSign className="inline w-4 h-4 mr-1" />
                      Current Savings (₹)
                    </label>
                    <input
                      type="number"
                      value={currentSavings}
                      onChange={(e) => setCurrentSavings(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      min="0"
                      step="10000"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <FiCalendar className="inline w-4 h-4 mr-1" />
                      Time Period (Years)
                    </label>
                    <input
                      type="number"
                      value={timePeriod}
                      onChange={(e) => setTimePeriod(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      min="1"
                      max="50"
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
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      min="1"
                      max="30"
                      step="0.5"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Inflation Rate (%)
                    </label>
                    <input
                      type="number"
                      value={inflationRate}
                      onChange={(e) => setInflationRate(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      min="0"
                      max="15"
                      step="0.5"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Investment Type
                    </label>
                    <select
                      value={investmentType}
                      onChange={(e) => setInvestmentType(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="sip">Monthly SIP</option>
                      <option value="lumpsum">Lump Sum</option>
                    </select>
                  </div>

                  <button
                    onClick={calculateGoalPlanning}
                    className="w-full bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 transition-colors font-medium"
                  >
                    Calculate Investment Plan
                  </button>
                </div>

                {/* Results Section */}
                <div className="space-y-6">
                  {showingResult && (
                    <>
                      <h2 className="text-xl font-semibold text-gray-900 mb-4">Investment Plan</h2>
                      
                      <div className="grid grid-cols-1 gap-4">
                        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                          <h3 className="text-sm font-medium text-blue-800 mb-1">
                            {investmentType === 'sip' ? 'Monthly SIP Required' : 'Lump Sum Required'}
                          </h3>
                          <p className="text-2xl font-bold text-blue-900">
                            ₹{(investmentType === 'sip' ? monthlyInvestment : lumpSumRequired).toLocaleString()}
                          </p>
                        </div>
                        
                        <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                          <h3 className="text-sm font-medium text-green-800 mb-1">Goal Amount (Today&apos;s Value)</h3>
                          <p className="text-xl font-bold text-green-900">₹{goalAmount.toLocaleString()}</p>
                        </div>
                        
                        <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                          <h3 className="text-sm font-medium text-orange-800 mb-1">Inflation-Adjusted Goal</h3>
                          <p className="text-xl font-bold text-orange-900">₹{inflationAdjustedGoal.toLocaleString()}</p>
                        </div>

                        <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                          <h3 className="text-sm font-medium text-purple-800 mb-1">Total Investment Required</h3>
                          <p className="text-xl font-bold text-purple-900">₹{totalInvestment.toLocaleString()}</p>
                        </div>
                      </div>

                      {/* Goal Progress Indicator */}
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <h3 className="text-sm font-medium text-gray-800 mb-2">Current Progress</h3>
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span>Current Savings:</span>
                            <span className="font-medium">₹{currentSavings.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span>Goal Progress:</span>
                            <span className="font-medium">{((currentSavings / goalAmount) * 100).toFixed(1)}%</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div 
                              className="bg-blue-600 h-2 rounded-full" 
                              style={{ width: `${Math.min((currentSavings / goalAmount) * 100, 100)}%` }}
                            ></div>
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
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Year-wise Goal Progress</h3>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Year</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Current Savings Value</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Investment Value</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Value</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Shortfall</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {yearlyData.map((row) => (
                          <tr key={row.year}>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{row.year}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">₹{row.currentSavingsValue.toLocaleString()}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-blue-600">₹{row.investmentValue.toLocaleString()}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600">₹{row.totalValue.toLocaleString()}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600">
                              {row.shortfall > 0 ? `₹${row.shortfall.toLocaleString()}` : 'Goal Achieved'}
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
              <h2 className="text-xl font-semibold text-gray-900 mb-4">About Goal Planner Calculator</h2>
              <div className="prose max-w-none text-gray-600">
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Why Plan Financial Goals?</h3>
                    <ul className="list-disc pl-6 mb-4">
                      <li>Provides clear investment targets</li>
                      <li>Helps in systematic wealth creation</li>
                      <li>Accounts for inflation impact</li>
                      <li>Enables disciplined investing</li>
                      <li>Reduces financial stress</li>
                    </ul>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Popular Financial Goals:</h3>
                    <ul className="list-disc pl-6">
                      <li>Retirement Planning</li>
                      <li>Child&apos;s Education</li>
                      <li>House Purchase</li>
                      <li>Emergency Fund</li>
                      <li>Child&apos;s Marriage</li>
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Investment Options:</h3>
                    <ul className="list-disc pl-6 mb-4">
                      <li><strong>SIP (Systematic Investment Plan):</strong> Regular monthly investments</li>
                      <li><strong>Lump Sum:</strong> One-time investment</li>
                      <li><strong>Equity Mutual Funds:</strong> 10-15% expected returns</li>
                      <li><strong>Debt Funds:</strong> 6-8% expected returns</li>
                      <li><strong>Hybrid Funds:</strong> 8-12% expected returns</li>
                    </ul>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Tips for Success:</h3>
                    <ul className="list-disc pl-6">
                      <li>Start early to benefit from compounding</li>
                      <li>Review and adjust goals annually</li>
                      <li>Consider inflation in planning</li>
                      <li>Diversify your investments</li>
                      <li>Stay disciplined with investments</li>
                    </ul>
                  </div>
                </div>
                <div className="mt-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Key Features:</h3>
                  <ul className="list-disc pl-6 mb-4">
                    <li>Calculate monthly SIP or lump sum investment required</li>
                    <li>Account for inflation and current savings</li>
                    <li>Year-wise progress tracking</li>
                    <li>Multiple goal types with realistic targets</li>
                    <li>Export calculations for record keeping</li>
                  </ul>
                  <p>
                    This calculator helps you plan your financial goals systematically by considering inflation, 
                    current savings, and expected returns to determine the exact investment amount needed.
                  </p>
                </div>
              </div>
            </div>
          </div>
            </div>

            {/* Right Sidebar */}
            <div className="w-full lg:w-1/3">
              <div className="sticky top-24">
                <RelatedCalculators 
                  currentCalculatorId="goal-planner-calculator"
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
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4"
            />
            <div className="flex gap-3">
              <button
                onClick={saveCalculation}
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
    calc.category === 'financial' && calc.slug !== 'goal-planner-calculator'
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

export default GoalPlannerCalculator;
