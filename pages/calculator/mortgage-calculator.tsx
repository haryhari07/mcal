import { useState, useEffect, useRef } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { GetStaticProps } from 'next';
import { FiPrinter, FiSave, FiShare2, FiBookmark, FiDollarSign, FiCalendar, FiPercent, FiDownload } from 'react-icons/fi';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import Breadcrumb from '../../components/Breadcrumb';
import RelatedCalculators from '../../components/RelatedCalculators';
import SavedMortgageCalculations from '../../components/SavedMortgageCalculations';
import MortgagePaymentChart from '../../components/MortgagePaymentChart';
import MortgageAffordabilityCalculator from '../../components/MortgageAffordabilityCalculator';
import MortgageComparison from '../../components/MortgageComparison';
import MortgageAmortizationChart from '../../components/MortgageAmortizationChart';
import MortgageExtraPaymentCalculator from '../../components/MortgageExtraPaymentCalculator';
import { Calculator } from '../../types';
import calculatorsData from '../../data/calculators.json';
import { getCategoriesWithCounts } from '../../utils/categories';
import { getPopularCalculators } from '../../utils/search';
import { getCalculatorBreadcrumbs } from '../../utils/navigation';
import {
  calculateMonthlyPayment,
  calculateTotalPayment,
  calculateTotalInterest,
  generateAmortizationSchedule,
  calculateDownPaymentAmount,
  calculateDownPaymentPercent,
  formatCurrency
} from '../../utils/mortgageCalculations';

interface MortgageCalculatorProps {
  calculators: Calculator[];
  relatedCalculators: Calculator[];
  categories: any[];
  popularCalculators: Calculator[];
}

const MortgageCalculator: React.FC<MortgageCalculatorProps> = ({ 
  calculators,
  relatedCalculators,
  categories,
  popularCalculators
}) => {
  // State for calculator inputs
  const [loanAmount, setLoanAmount] = useState<number>(300000);
  const [interestRate, setInterestRate] = useState<number>(4.5);
  const [loanTerm, setLoanTerm] = useState<number>(30);
  const [downPayment, setDownPayment] = useState<number>(60000);
  const [downPaymentPercent, setDownPaymentPercent] = useState<number>(20);
  const [paymentFrequency, setPaymentFrequency] = useState<'monthly' | 'biweekly' | 'weekly'>('monthly');
  
  // State for calculation results
  const [monthlyPayment, setMonthlyPayment] = useState<number | null>(null);
  const [totalPayment, setTotalPayment] = useState<number | null>(null);
  const [totalInterest, setTotalInterest] = useState<number | null>(null);
  const [isCalculated, setIsCalculated] = useState<boolean>(false);
  const [amortizationSchedule, setAmortizationSchedule] = useState<any[]>([]);
  const [showFullSchedule, setShowFullSchedule] = useState<boolean>(false);
  
  // State for save modal
  const [showSaveModal, setShowSaveModal] = useState<boolean>(false);
  const [calculationName, setCalculationName] = useState<string>('');

  // Refs
  const resultRef = useRef<HTMLDivElement>(null);

  // Handle down payment changes
  useEffect(() => {
    // When loan amount changes, update down payment percentage
    if (loanAmount > 0 && downPayment >= 0) {
      const totalPrice = loanAmount + downPayment;
      const percentage = (downPayment / totalPrice) * 100;
      setDownPaymentPercent(parseFloat(percentage.toFixed(2)));
    }
  }, [loanAmount, downPayment]);

  // Handle down payment percentage changes
  const handleDownPaymentPercentChange = (percent: number) => {
    setDownPaymentPercent(percent);
    if (loanAmount > 0) {
      // Calculate the total price first
      const totalPrice = loanAmount / (1 - percent / 100);
      // Then calculate the down payment amount
      const newDownPayment = calculateDownPaymentAmount(totalPrice, percent);
      setDownPayment(newDownPayment);
    }
  };

  // Calculate mortgage
  const calculateMortgage = () => {
    // Calculate monthly payment
    const payment = calculateMonthlyPayment(loanAmount, interestRate, loanTerm);
    setMonthlyPayment(payment);
    
    // Calculate total payment
    const total = calculateTotalPayment(payment, loanTerm);
    setTotalPayment(total);
    
    // Calculate total interest
    const interest = calculateTotalInterest(total, loanAmount);
    setTotalInterest(interest);
    
    // Generate amortization schedule
    const schedule = generateAmortizationSchedule(
      loanAmount, 
      interestRate, 
      loanTerm, 
      payment, 
      showFullSchedule
    );
    setAmortizationSchedule(schedule);
    
    setIsCalculated(true);
    
    // Scroll to results
    if (resultRef.current) {
      resultRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };





  // Handle print, save, and share actions
  const handlePrint = () => {
    window.print();
  };

  const handleSave = () => {
    // Validate that calculation has been performed
    if (!isCalculated || !monthlyPayment || !totalPayment || !totalInterest) {
      alert('Please calculate your mortgage payment first before saving.');
      return;
    }

    // Validate input values
    if (loanAmount <= 0 || interestRate < 0 || loanTerm <= 0) {
      alert('Please ensure all input values are valid before saving.');
      return;
    }

    // Generate default name
    const defaultName = `Mortgage ${formatCurrency(loanAmount)} at ${interestRate}%`;
    setCalculationName(defaultName);
    setShowSaveModal(true);
  };

  const handleSaveConfirm = () => {
    try {
      const savedCalculation = {
        date: new Date().toISOString(),
        name: calculationName.trim() || `Mortgage ${formatCurrency(loanAmount)} at ${interestRate}%`,
        loanAmount,
        interestRate,
        loanTerm,
        downPayment,
        downPaymentPercent,
        paymentFrequency,
        monthlyPayment,
        totalPayment,
        totalInterest
      };
      
      // Get existing saved calculations or initialize empty array
      const existingSaved = localStorage.getItem('savedMortgageCalculations');
      let savedCalculations = [];
      
      if (existingSaved) {
        try {
          savedCalculations = JSON.parse(existingSaved);
        } catch (parseError) {
          console.error('Error parsing existing saved calculations:', parseError);
          savedCalculations = [];
        }
      }
      
      // Limit to maximum 20 saved calculations to prevent localStorage bloat
      if (savedCalculations.length >= 20) {
        savedCalculations = savedCalculations.slice(-19); // Keep the 19 most recent
      }
      
      // Add new calculation and save back to localStorage
      savedCalculations.push(savedCalculation);
      localStorage.setItem('savedMortgageCalculations', JSON.stringify(savedCalculations));
      
      setShowSaveModal(false);
      setCalculationName('');
      alert('Calculation saved successfully! You can find it in the "Saved Calculations" section below.');
    } catch (error) {
      console.error('Error saving calculation:', error);
      alert('Failed to save calculation. Please try again.');
    }
  };

  const handleShare = () => {
    // Create shareable URL with query parameters
    if (isCalculated && monthlyPayment) {
      const url = new URL(window.location.href);
      url.searchParams.set('loanAmount', loanAmount.toString());
      url.searchParams.set('interestRate', interestRate.toString());
      url.searchParams.set('loanTerm', loanTerm.toString());
      url.searchParams.set('downPayment', downPayment.toString());
      
      // Copy to clipboard
      navigator.clipboard.writeText(url.toString())
        .then(() => alert('Link copied to clipboard!'))
        .catch(() => alert('Failed to copy link'));
    }
  };

  const handleExportCSV = () => {
    if (!isCalculated || !monthlyPayment) {
      alert('Please calculate your mortgage payment first before exporting.');
      return;
    }

    const csvData = [
      ['Mortgage Calculation Results'],
      [''],
      ['Input Parameters'],
      ['Loan Amount', formatCurrency(loanAmount)],
      ['Interest Rate', `${interestRate}%`],
      ['Loan Term', `${loanTerm} years`],
      ['Down Payment', formatCurrency(downPayment)],
      ['Down Payment Percentage', `${downPaymentPercent}%`],
      ['Payment Frequency', paymentFrequency],
      [''],
      ['Calculation Results'],
      ['Monthly Payment', formatCurrency(monthlyPayment)],
      ['Total Payment', formatCurrency(totalPayment || 0)],
      ['Total Interest', formatCurrency(totalInterest || 0)],
      [''],
      ['Generated on', new Date().toLocaleString()]
    ];

    const csvContent = csvData.map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `mortgage-calculation-${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleExportPDF = () => {
    if (!isCalculated || !monthlyPayment) {
      alert('Please calculate your mortgage payment first before exporting.');
      return;
    }
    
    // Use browser's print functionality for PDF export
    window.print();
  };
  
  // Load a saved calculation
  const handleLoadSavedCalculation = (calculation: any) => {
    setLoanAmount(calculation.loanAmount);
    setInterestRate(calculation.interestRate);
    setLoanTerm(calculation.loanTerm);
    setDownPayment(calculation.downPayment);
    setDownPaymentPercent(calculation.downPaymentPercent);
    setPaymentFrequency(calculation.paymentFrequency as 'monthly' | 'biweekly' | 'weekly');
    
    // Recalculate to update the results
    calculateMortgage();
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>Mortgage Calculator | Modern Calculator</title>
        <meta name="description" content="Calculate your monthly mortgage payment, total interest, and view amortization schedule with our free mortgage calculator." />
        <meta name="keywords" content="mortgage calculator, home loan calculator, mortgage payment calculator, amortization schedule, interest rate, down payment" />
        <link rel="icon" href="/favicon.svg" />
      </Head>

      <Header calculators={calculators} />

      <main className="flex-grow pt-24 pb-16">
        <div className="container-custom">
          <Breadcrumb items={getCalculatorBreadcrumbs('mortgage-calculator')} />
          
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-neutral-900 mb-4">Mortgage Calculator</h1>
            <p className="text-lg text-neutral-600">
              Calculate your monthly mortgage payment, total interest, and view detailed amortization schedule.
            </p>
          </div>
          
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Main Content */}
            <div className="lg:w-2/3">
              {/* Calculator Card */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8">
                <div className="p-6">
                  <h2 className="text-xl font-semibold mb-4 text-neutral-900">Calculate Your Mortgage Payment</h2>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Loan Amount */}
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-1">
                        Loan Amount ($)
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <FiDollarSign className="text-neutral-500" />
                        </div>
                        <input
                          type="number"
                          value={loanAmount}
                          onChange={(e) => setLoanAmount(Number(e.target.value))}
                          className="block w-full pl-10 pr-3 py-2 border border-neutral-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary"
                        />
                      </div>
                    </div>
                    
                    {/* Interest Rate */}
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-1">
                        Interest Rate (%)
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <FiPercent className="text-neutral-500" />
                        </div>
                        <input
                          type="number"
                          step="0.01"
                          value={interestRate}
                          onChange={(e) => setInterestRate(Number(e.target.value))}
                          className="block w-full pl-10 pr-3 py-2 border border-neutral-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary"
                        />
                      </div>
                    </div>
                    
                    {/* Loan Term */}
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-1">
                        Loan Term (years)
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <FiCalendar className="text-neutral-500" />
                        </div>
                        <select
                          value={loanTerm}
                          onChange={(e) => setLoanTerm(Number(e.target.value))}
                          className="block w-full pl-10 pr-3 py-2 border border-neutral-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary"
                        >
                          <option value={30}>30 years</option>
                          <option value={25}>25 years</option>
                          <option value={20}>20 years</option>
                          <option value={15}>15 years</option>
                          <option value={10}>10 years</option>
                          <option value={5}>5 years</option>
                        </select>
                      </div>
                    </div>
                    
                    {/* Down Payment */}
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-1">
                        Down Payment ($)
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <FiDollarSign className="text-neutral-500" />
                        </div>
                        <input
                          type="number"
                          value={downPayment}
                          onChange={(e) => setDownPayment(Number(e.target.value))}
                          className="block w-full pl-10 pr-3 py-2 border border-neutral-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary"
                        />
                      </div>
                      <div className="mt-2 flex items-center">
                        <span className="text-sm text-neutral-500 mr-2">{downPaymentPercent}%</span>
                        <input
                          type="range"
                          min="0"
                          max="50"
                          step="1"
                          value={downPaymentPercent}
                          onChange={(e) => handleDownPaymentPercentChange(Number(e.target.value))}
                          className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                        />
                      </div>
                    </div>
                    
                    {/* Payment Frequency */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Payment Frequency
                      </label>
                      <select
                        value={paymentFrequency}
                        onChange={(e) => setPaymentFrequency(e.target.value as 'monthly' | 'biweekly' | 'weekly')}
                        className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary"
                      >
                        <option value="monthly">Monthly</option>
                        <option value="biweekly">Bi-weekly</option>
                        <option value="weekly">Weekly</option>
                      </select>
                    </div>
                  </div>
                  
                  {/* Calculate Button */}
                  <div className="mt-6">
                    <button
                      onClick={calculateMortgage}
                      className="w-full btn-primary py-3"
                    >
                      Calculate Mortgage
                    </button>
                  </div>
                  
                  {/* Results Panel */}
                  {isCalculated && monthlyPayment !== null && (
                    <div ref={resultRef} className="mt-8 p-6 bg-primary-light rounded-lg">
                      <h3 className="text-xl font-semibold mb-4">Your Results</h3>
                      
                      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 mb-6">
                        <div className="lg:col-span-3">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="bg-white p-4 rounded-lg shadow-sm">
                              <div className="text-sm text-gray-600 mb-1">Monthly Payment</div>
                              <div className="text-2xl font-bold text-primary">{formatCurrency(monthlyPayment)}</div>
                              {paymentFrequency !== 'monthly' && (
                                <div className="text-xs text-gray-500 mt-1">
                                  {paymentFrequency === 'biweekly' ? 'Biweekly' : 'Weekly'}: 
                                  {formatCurrency(paymentFrequency === 'biweekly' 
                                    ? (monthlyPayment * 12) / 26 
                                    : (monthlyPayment * 12) / 52)}
                                </div>
                              )}
                            </div>
                            
                            <div className="bg-white p-4 rounded-lg shadow-sm">
                              <div className="text-sm text-gray-600 mb-1">Total Payment</div>
                              <div className="text-2xl font-bold text-primary">{formatCurrency(totalPayment || 0)}</div>
                              <div className="text-xs text-gray-500 mt-1">
                                Over {loanTerm} years
                              </div>
                            </div>
                            
                            <div className="bg-white p-4 rounded-lg shadow-sm">
                              <div className="text-sm text-gray-600 mb-1">Total Interest</div>
                              <div className="text-2xl font-bold text-primary">{formatCurrency(totalInterest || 0)}</div>
                              <div className="text-xs text-gray-500 mt-1">
                                {((totalInterest || 0) / loanAmount * 100).toFixed(1)}% of loan
                              </div>
                            </div>
                          </div>
                        </div>
                        
                        <div className="bg-white p-4 rounded-lg shadow-sm hidden lg:block">
                          <MortgagePaymentChart 
                            loanAmount={loanAmount} 
                            totalInterest={totalInterest || 0} 
                          />
                        </div>
                      </div>
                      
                      {/* Payment Breakdown Chart (mobile) */}
                      <div className="lg:hidden bg-white p-4 rounded-lg shadow-sm mb-4">
                        <MortgagePaymentChart 
                          loanAmount={loanAmount} 
                          totalInterest={totalInterest || 0} 
                        />
                      </div>
                      
                      <div className="flex justify-center space-x-4 mt-4">
                        <button 
                          onClick={handlePrint}
                          className="flex items-center text-sm text-gray-600 hover:text-primary"
                        >
                          <FiPrinter className="mr-1" /> Print
                        </button>
                        <button 
                          onClick={handleSave}
                          className="flex items-center text-sm text-gray-600 hover:text-primary"
                        >
                          <FiSave className="mr-1" /> Save
                        </button>
                        <button 
                          onClick={handleExportCSV}
                          className="flex items-center text-sm text-gray-600 hover:text-primary"
                        >
                          <FiDownload className="mr-1" /> Export CSV
                        </button>
                        <button 
                          onClick={handleExportPDF}
                          className="flex items-center text-sm text-gray-600 hover:text-primary"
                        >
                          <FiPrinter className="mr-1" /> Export PDF
                        </button>
                        <button 
                          onClick={handleShare}
                          className="flex items-center text-sm text-gray-600 hover:text-primary"
                        >
                          <FiShare2 className="mr-1" /> Share
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              
              {/* Amortization Schedule */}
              {isCalculated && amortizationSchedule.length > 0 && (
                <div className="bg-white rounded-lg shadow-md border border-gray-200 mb-8">
                  <div className="p-6">
                    <h2 className="text-xl font-semibold mb-4">Amortization Schedule</h2>
                    
                    {/* Amortization Chart */}
                    <div className="mb-6">
                      <MortgageAmortizationChart schedule={amortizationSchedule} />
                    </div>
                    
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Payment #
                            </th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Payment
                            </th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Principal
                            </th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Interest
                            </th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Remaining Balance
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {amortizationSchedule.map((payment, index) => (
                            <tr key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                {payment.period}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                {formatCurrency(payment.payment)}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                {formatCurrency(payment.principal)}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                {formatCurrency(payment.interest)}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                {formatCurrency(payment.balance)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    
                    <div className="mt-4 text-center">
                      <button
                        onClick={() => setShowFullSchedule(!showFullSchedule)}
                        className="text-primary hover:text-primary-dark text-sm font-medium"
                      >
                        {showFullSchedule ? 'Show Less' : 'Show Full Schedule'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Educational Content */}
              <div className="space-y-8">
                {/* Affordability Calculator */}
                <div>
                  <h2 className="text-2xl font-bold mb-4">How Much House Can You Afford?</h2>
                  <p className="text-gray-700 mb-4">
                    Use this calculator to estimate how much house you can afford based on your income, debts, and other factors.
                  </p>
                  <div className="mt-4">
                    <MortgageAffordabilityCalculator />
                  </div>
                </div>
                
                <div>
                  <h2 className="text-2xl font-bold mb-4">Understanding Mortgage Payments</h2>
                  <p className="text-gray-700 mb-4">
                    A mortgage payment typically consists of four components, often referred to as PITI: Principal, Interest, Taxes, and Insurance.
                  </p>
                  <ul className="list-disc pl-5 space-y-2 text-gray-700">
                    <li><strong>Principal:</strong> The amount you borrowed and need to pay back.</li>
                    <li><strong>Interest:</strong> The cost of borrowing money, calculated as a percentage of the loan.</li>
                    <li><strong>Taxes:</strong> Property taxes collected by your lender and paid to your local government.</li>
                    <li><strong>Insurance:</strong> Homeowners insurance and possibly private mortgage insurance (PMI).</li>
                  </ul>
                  <p className="text-gray-700 mt-4">
                    This calculator focuses on the principal and interest portions of your payment. You should add your estimated property taxes and insurance costs to get your total monthly payment.
                  </p>
                </div>
                
                <div>
                  <h2 className="text-2xl font-bold mb-4">Extra Payment Calculator</h2>
                  <p className="text-gray-700 mb-4">
                    See how making extra payments can help you pay off your mortgage faster and save on interest.
                  </p>
                  <div className="mt-4">
                    <MortgageExtraPaymentCalculator />
                  </div>
                </div>
                
                <div>
                  <h2 className="text-2xl font-bold mb-4">Mortgage Formula</h2>
                  <div className="bg-gray-50 p-4 border border-gray-200 rounded-lg mb-4">
                    <h3 className="text-lg font-semibold mb-2">Monthly Payment Formula</h3>
                    <div className="text-center mb-4">
                      <div className="inline-block">
                        <div className="border-b border-black">
                          <span className="font-medium">P × r × (1 + r)ⁿ</span>
                        </div>
                        <div className="mt-1">
                          <span className="font-medium">(1 + r)ⁿ - 1</span>
                        </div>
                      </div>
                    </div>
                    <p className="text-sm text-gray-600">
                      Where:<br />
                      P = Principal (loan amount)<br />
                      r = Monthly interest rate (annual rate divided by 12)<br />
                      n = Total number of payments (loan term in years × 12)
                    </p>
                  </div>
                </div>
                
                <div>
                  <h2 className="text-2xl font-bold mb-4">Compare Mortgage Options</h2>
                  <p className="text-gray-700 mb-4">
                    Use this tool to compare different mortgage scenarios and see how changes in home price, down payment, interest rate, and loan term affect your payments.
                  </p>
                  <div className="mt-4">
                    <MortgageComparison />
                  </div>
                </div>
                
                <div>
                  <h2 className="text-2xl font-bold mb-4">Factors Affecting Your Mortgage</h2>
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-lg font-semibold mb-2">Loan Amount</h3>
                      <p className="text-gray-700">
                        The loan amount is the purchase price minus your down payment. A larger loan amount will result in higher monthly payments and more interest paid over the life of the loan.
                      </p>
                    </div>
                    
                    <div>
                      <h3 className="text-lg font-semibold mb-2">Interest Rate</h3>
                      <p className="text-gray-700">
                        Even a small difference in interest rate can significantly impact your monthly payment and the total amount of interest paid over the life of the loan. Shop around for the best rates and consider improving your credit score to qualify for lower rates.
                      </p>
                    </div>
                    
                    <div>
                      <h3 className="text-lg font-semibold mb-2">Loan Term</h3>
                      <p className="text-gray-700">
                        A longer loan term (e.g., 30 years) will result in lower monthly payments but more interest paid over time. A shorter loan term (e.g., 15 years) will have higher monthly payments but less total interest and faster equity building.
                      </p>
                    </div>
                    
                    <div>
                      <h3 className="text-lg font-semibold mb-2">Down Payment</h3>
                      <p className="text-gray-700">
                        A larger down payment reduces your loan amount and may eliminate the need for private mortgage insurance (PMI), which is typically required for down payments less than 20% of the purchase price.
                      </p>
                    </div>
                  </div>
                </div>
                
                <div>
                  <h2 className="text-2xl font-bold mb-4">Frequently Asked Questions</h2>
                  <div className="space-y-4">
                    <div className="border border-gray-200 rounded-lg overflow-hidden">
                      <div className="bg-gray-50 p-4 border-b border-gray-200">
                        <h3 className="font-semibold">What is amortization?</h3>
                      </div>
                      <div className="p-4">
                        <p className="text-gray-700">
                          Amortization is the process of paying off a debt (in this case, a mortgage) through regular payments over time. Each payment is divided between the principal and interest, with early payments going mostly toward interest and later payments going mostly toward principal.
                        </p>
                      </div>
                    </div>
                    
                    <div className="border border-gray-200 rounded-lg overflow-hidden">
                      <div className="bg-gray-50 p-4 border-b border-gray-200">
                        <h3 className="font-semibold">How can I lower my monthly mortgage payment?</h3>
                      </div>
                      <div className="p-4">
                        <p className="text-gray-700">
                          You can lower your monthly payment by:<br />
                          - Making a larger down payment<br />
                          - Extending the loan term<br />
                          - Finding a lower interest rate<br />
                          - Refinancing your mortgage<br />
                          - Eliminating private mortgage insurance (PMI)
                        </p>
                      </div>
                    </div>
                    
                    <div className="border border-gray-200 rounded-lg overflow-hidden">
                      <div className="bg-gray-50 p-4 border-b border-gray-200">
                        <h3 className="font-semibold">What&apos;s the difference between fixed-rate and adjustable-rate mortgages?</h3>
                      </div>
                      <div className="p-4">
                        <p className="text-gray-700">
                          A fixed-rate mortgage has the same interest rate for the entire loan term, providing predictable monthly payments. An adjustable-rate mortgage (ARM) has an interest rate that can change periodically based on market conditions, potentially resulting in varying monthly payments.
                        </p>
                      </div>
                    </div>
                    
                    <div className="border border-gray-200 rounded-lg overflow-hidden">
                      <div className="bg-gray-50 p-4 border-b border-gray-200">
                        <h3 className="font-semibold">What is private mortgage insurance (PMI)?</h3>
                      </div>
                      <div className="p-4">
                        <p className="text-gray-700">
                          Private mortgage insurance (PMI) is a type of insurance that protects the lender if you stop making payments on your loan. It&apos;s typically required when your down payment is less than 20% of the home&apos;s purchase price. PMI can add 0.5% to 1% of the loan amount to your annual costs.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Right Sidebar */}
            <div className="lg:w-1/3">
              <div className="sticky top-24">
                {/* Related Calculators */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                  <RelatedCalculators 
                    calculators={relatedCalculators} 
                    currentCalculatorId="mortgage-calculator" 
                  />
                </div>

                {/* Save Calculation */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold">Save Calculation</h3>
                    <button 
                      onClick={handleSave}
                      className="flex items-center text-sm text-primary hover:text-primary-dark"
                      disabled={!isCalculated}
                    >
                      <FiBookmark className="mr-1" /> Save
                    </button>
                  </div>
                  <p className="text-sm text-neutral-600 mt-2">
                    Save your calculation to access it later. Your data is stored locally on your device.
                  </p>
                  
                  {/* Saved Calculations */}
                  <SavedMortgageCalculations onLoad={handleLoadSavedCalculation} />
                </div>
                
                {/* Mortgage Tips */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                  <h3 className="text-lg font-semibold mb-2">About Mortgages</h3>
                  <p className="text-sm text-neutral-600">
                    This calculator uses standard mortgage formulas to estimate your monthly payment. 
                    Actual payments may vary based on lender requirements and additional costs.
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
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Calculation Name
              </label>
              <input
                type="text"
                value={calculationName}
                onChange={(e) => setCalculationName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                placeholder="Enter a name for this calculation"
                maxLength={50}
              />
              <p className="text-xs text-gray-500 mt-1">
                Give your calculation a memorable name (optional)
              </p>
            </div>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowSaveModal(false);
                  setCalculationName('');
                }}
                className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveConfirm}
                className="px-4 py-2 bg-primary text-white rounded-md hover:bg-primary-dark"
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
  // Get all calculators
  const calculators = calculatorsData as Calculator[];
  
  // Get categories with counts
  const categories = getCategoriesWithCounts(calculators);
  
  // Get popular calculators
  const popularCalculators = getPopularCalculators(calculators, 5);
  
  // Get related calculators (financial calculators)
  const relatedCalculators = calculators.filter(calc => 
    calc.category === 'financial' || 
    calc.tags.some(tag => ['mortgage', 'loan', 'finance', 'home'].includes(tag))
  );

  return {
    props: {
      calculators,
      relatedCalculators,
      categories,
      popularCalculators
    }
  };
};

export default MortgageCalculator;
