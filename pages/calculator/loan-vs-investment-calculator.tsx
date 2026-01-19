import { useState, useEffect, useRef } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { GetStaticProps } from 'next';
import { FiPrinter, FiSave, FiShare2, FiBookmark, FiTrendingUp, FiDollarSign, FiPercent, FiCalendar } from 'react-icons/fi';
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

interface LoanVsInvestmentCalculatorProps {
  calculator: Calculator;
  relatedCalculators: Calculator[];
  popularCalculators: Calculator[];
}

interface LoanVsInvestmentResult {
  loanTotalPayment: number;
  loanTotalInterest: number;
  investmentFinalValue: number;
  investmentGain: number;
  netBenefit: number;
  recommendation: 'loan' | 'investment';
  monthlyPayment: number;
}

const LoanVsInvestmentCalculator = ({ calculator, relatedCalculators, popularCalculators }: LoanVsInvestmentCalculatorProps) => {
  const router = useRouter();
  const { user } = useAuth();
  const resultRef = useRef<HTMLDivElement>(null);
  const savedCalculationsRef = useRef<SavedCalculationsRef>(null);

  // Form state
  const [amount, setAmount] = useState<string>('100000');
  const [loanInterestRate, setLoanInterestRate] = useState<string>('7.5');
  const [investmentReturnRate, setInvestmentReturnRate] = useState<string>('10');
  const [loanTerm, setLoanTerm] = useState<string>('20');
  const [investmentPeriod, setInvestmentPeriod] = useState<string>('20');

  // Results state
  const [result, setResult] = useState<LoanVsInvestmentResult | null>(null);
  const [isCalculated, setIsCalculated] = useState(false);

  // Breadcrumb data
  const breadcrumbItems = getCalculatorBreadcrumbs('loan-vs-investment-calculator');

  const calculateLoanVsInvestment = () => {
    const principal = parseFloat(amount);
    const loanRate = parseFloat(loanInterestRate) / 100 / 12;
    const investmentRate = parseFloat(investmentReturnRate) / 100 / 12;
    const loanMonths = parseFloat(loanTerm) * 12;
    const investmentMonths = parseFloat(investmentPeriod) * 12;

    if (principal <= 0 || loanRate < 0 || investmentRate < 0 || loanMonths <= 0 || investmentMonths <= 0) {
      return;
    }

    // Calculate loan details
    const monthlyPayment = (principal * loanRate * Math.pow(1 + loanRate, loanMonths)) / 
                          (Math.pow(1 + loanRate, loanMonths) - 1);
    const loanTotalPayment = monthlyPayment * loanMonths;
    const loanTotalInterest = loanTotalPayment - principal;

    // Calculate investment details (compound interest)
    const investmentFinalValue = principal * Math.pow(1 + investmentRate, investmentMonths);
    const investmentGain = investmentFinalValue - principal;

    // Calculate net benefit
    const netBenefit = investmentGain - loanTotalInterest;
    const recommendation = netBenefit > 0 ? 'investment' : 'loan';

    const calculationResult: LoanVsInvestmentResult = {
      loanTotalPayment,
      loanTotalInterest,
      investmentFinalValue,
      investmentGain,
      netBenefit,
      recommendation,
      monthlyPayment
    };

    setResult(calculationResult);
    setIsCalculated(true);

    // Scroll to results
    setTimeout(() => {
      resultRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const handleCalculate = () => {
    calculateLoanVsInvestment();
  };

  const handlePrint = () => {
    window.print();
  };

  const handleSave = () => {
    if (!result) return;
    
    // Note: Saving functionality would be implemented here
    // For now, we'll show a simple alert
    alert('Calculation saved! (Feature to be implemented)');
  };

  const handleShare = () => {
    if (navigator.share && result) {
      navigator.share({
        title: 'Loan vs Investment Calculator Result',
        text: `Loan vs Investment Analysis: ${result.recommendation === 'investment' ? 'Investment is better' : 'Taking loan is better'} with net benefit of $${Math.abs(result.netBenefit).toLocaleString()}`,
        url: window.location.href,
      });
    } else {
      // Fallback to copying URL
      navigator.clipboard.writeText(window.location.href);
      alert('URL copied to clipboard!');
    }
  };

  const handleLoadSavedCalculation = (data: any) => {
    if (data.type === 'loan-vs-investment') {
      setAmount(data.inputs.amount);
      setLoanInterestRate(data.inputs.loanInterestRate);
      setInvestmentReturnRate(data.inputs.investmentReturnRate);
      setLoanTerm(data.inputs.loanTerm);
      setInvestmentPeriod(data.inputs.investmentPeriod);
      setResult(data.result);
      setIsCalculated(true);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  return (
    <div className="min-h-screen bg-neutral-50">
      <Head>
        <title>Loan vs Investment Calculator - Compare Loan and Investment Returns | MathCalculators</title>
        <meta 
          name="description" 
          content="Compare taking a loan vs investing the same amount. Calculate which option provides better financial returns with our comprehensive loan vs investment calculator."
        />
        <meta 
          name="keywords" 
          content="loan vs investment calculator, loan or invest, financial calculator, investment returns, loan interest, compound interest"
        />
        <link rel="canonical" href={`${process.env.NEXT_PUBLIC_BASE_URL}/calculator/loan-vs-investment-calculator`} />
      </Head>

      <Header calculators={calculatorsData as Calculator[]} />
      
      <main className="pt-16">
        <div className="container mx-auto px-4 py-8">
          <Breadcrumb items={breadcrumbItems} />
          
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Main Content */}
            <div className="w-full lg:w-2/3">
              {/* Calculator Card */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-8">
                <div className="flex items-center justify-between mb-6">
                  <h1 className="text-2xl font-bold text-neutral-800">Loan vs Investment Calculator</h1>
                  <button
                    onClick={handleSave}
                    disabled={!isCalculated}
                    className={`flex items-center text-sm ${isCalculated ? 'text-primary hover:text-primary-dark' : 'text-neutral-400'}`}
                  >
                    <FiBookmark className="mr-1" /> Save
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Amount Input */}
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-2">
                      <FiDollarSign className="inline mr-1" />
                      Amount ($)
                    </label>
                    <input
                      type="number"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full px-3 py-2 border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                      placeholder="Enter amount"
                    />
                  </div>

                  {/* Loan Interest Rate */}
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-2">
                      <FiPercent className="inline mr-1" />
                      Loan Interest Rate (% per year)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={loanInterestRate}
                      onChange={(e) => setLoanInterestRate(e.target.value)}
                      className="w-full px-3 py-2 border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                      placeholder="Enter loan interest rate"
                    />
                  </div>

                  {/* Investment Return Rate */}
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-2">
                      <FiTrendingUp className="inline mr-1" />
                      Expected Investment Return (% per year)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={investmentReturnRate}
                      onChange={(e) => setInvestmentReturnRate(e.target.value)}
                      className="w-full px-3 py-2 border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                      placeholder="Enter expected return rate"
                    />
                  </div>

                  {/* Loan Term */}
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-2">
                      <FiCalendar className="inline mr-1" />
                      Loan Term (years)
                    </label>
                    <input
                      type="number"
                      value={loanTerm}
                      onChange={(e) => setLoanTerm(e.target.value)}
                      className="w-full px-3 py-2 border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                      placeholder="Enter loan term"
                    />
                  </div>
                </div>

                {/* Investment Period */}
                <div className="mt-4">
                  <label className="block text-sm font-medium text-neutral-700 mb-2">
                    <FiCalendar className="inline mr-1" />
                    Investment Period (years)
                  </label>
                  <input
                    type="number"
                    value={investmentPeriod}
                    onChange={(e) => setInvestmentPeriod(e.target.value)}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                    placeholder="Enter investment period"
                  />
                </div>

                {/* Calculate Button */}
                <div className="mt-6">
                  <button
                    onClick={handleCalculate}
                    className="w-full btn-primary py-3"
                  >
                    Calculate & Compare
                  </button>
                </div>

                {/* Results Panel */}
                {isCalculated && result && (
                  <div ref={resultRef} className="mt-8 p-6 bg-primary-light rounded-lg">
                    <h3 className="text-xl font-semibold mb-4">Analysis Results</h3>
                    
                    {/* Recommendation */}
                    <div className={`p-4 rounded-lg mb-4 ${result.recommendation === 'investment' ? 'bg-green-100 border border-green-300' : 'bg-blue-100 border border-blue-300'}`}>
                      <h4 className="font-semibold text-lg mb-2">
                        Recommendation: {result.recommendation === 'investment' ? 'Invest the Money' : 'Take the Loan'}
                      </h4>
                      <p className="text-sm">
                        {result.recommendation === 'investment' 
                          ? `Investing would give you a net benefit of ${formatCurrency(Math.abs(result.netBenefit))} compared to taking a loan.`
                          : `Taking a loan would save you ${formatCurrency(Math.abs(result.netBenefit))} compared to investing.`
                        }
                      </p>
                    </div>

                    {/* Detailed Results */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Loan Details */}
                      <div className="bg-white p-4 rounded-lg border">
                        <h5 className="font-semibold text-blue-600 mb-3">Loan Option</h5>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span>Monthly Payment:</span>
                            <span className="font-medium">{formatCurrency(result.monthlyPayment)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Total Payment:</span>
                            <span className="font-medium">{formatCurrency(result.loanTotalPayment)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Total Interest:</span>
                            <span className="font-medium text-red-600">{formatCurrency(result.loanTotalInterest)}</span>
                          </div>
                        </div>
                      </div>

                      {/* Investment Details */}
                      <div className="bg-white p-4 rounded-lg border">
                        <h5 className="font-semibold text-green-600 mb-3">Investment Option</h5>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span>Initial Investment:</span>
                            <span className="font-medium">{formatCurrency(parseFloat(amount))}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Final Value:</span>
                            <span className="font-medium">{formatCurrency(result.investmentFinalValue)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Total Gain:</span>
                            <span className="font-medium text-green-600">{formatCurrency(result.investmentGain)}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex space-x-4 mt-6">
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
                        onClick={handleShare}
                        className="flex items-center text-sm text-neutral-600 hover:text-primary transition-colors"
                      >
                        <FiShare2 className="mr-1" /> Share
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Content Area */}
              <div className="prose max-w-none">
                <h2>What is Loan vs Investment Analysis?</h2>
                <p>
                  Loan vs Investment analysis helps you decide whether to take a loan for a purchase or invest the money instead. 
                  This financial decision depends on various factors including loan interest rates, expected investment returns, 
                  and your risk tolerance.
                </p>

                <h2>How Does the Calculation Work?</h2>
                <p>The calculator compares two scenarios:</p>
                <ul>
                  <li><strong>Loan Scenario:</strong> Calculate the total cost of borrowing including interest payments</li>
                  <li><strong>Investment Scenario:</strong> Calculate the potential returns from investing the same amount</li>
                </ul>
                
                <div className="bg-neutral-100 p-4 rounded-lg my-4">
                  <h4 className="font-medium mb-2">Key Formulas:</h4>
                  <p><strong>Monthly Loan Payment:</strong> P × [r(1+r)^n] / [(1+r)^n - 1]</p>
                  <p><strong>Investment Future Value:</strong> P × (1 + r)^n</p>
                  <p className="text-sm text-neutral-600 mt-2">
                    Where P = Principal, r = Monthly interest rate, n = Number of months
                  </p>
                </div>

                <h2>Factors to Consider</h2>
                <ul>
                  <li><strong>Interest Rates:</strong> Compare loan interest rates with expected investment returns</li>
                  <li><strong>Risk Tolerance:</strong> Investments carry risk while loan payments are fixed</li>
                  <li><strong>Tax Implications:</strong> Consider tax deductions on loan interest and investment gains</li>
                  <li><strong>Liquidity Needs:</strong> Loans provide immediate access to funds</li>
                  <li><strong>Market Conditions:</strong> Economic conditions affect both loan rates and investment returns</li>
                </ul>

                <h2>When to Choose a Loan</h2>
                <ul>
                  <li>When loan interest rates are lower than expected investment returns</li>
                  <li>When you need immediate access to funds</li>
                  <li>When you want predictable monthly payments</li>
                  <li>When loan interest is tax-deductible (e.g., mortgage interest)</li>
                </ul>

                <h2>When to Choose Investment</h2>
                <ul>
                  <li>When expected investment returns exceed loan interest rates</li>
                  <li>When you have a long investment horizon</li>
                  <li>When you can tolerate investment risk</li>
                  <li>When you want to build wealth over time</li>
                </ul>

                <h2>Important Disclaimers</h2>
                <p>
                  This calculator provides estimates based on the inputs provided. Actual results may vary due to:
                </p>
                <ul>
                  <li>Market volatility and investment performance</li>
                  <li>Changes in interest rates</li>
                  <li>Tax implications and regulations</li>
                  <li>Individual financial circumstances</li>
                </ul>
                <p>
                  Always consult with a financial advisor before making significant financial decisions.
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
                    currentCalculatorId="loan-vs-investment-calculator" 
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

                {/* Financial Tips */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                  <h3 className="text-lg font-semibold mb-2">Financial Tips</h3>
                  <div className="text-sm text-neutral-600 space-y-2">
                    <p>• Consider your risk tolerance when making investment decisions</p>
                    <p>• Factor in tax implications for both loans and investments</p>
                    <p>• Emergency funds should be easily accessible</p>
                    <p>• Diversify your investment portfolio</p>
                  </div>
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
    </div>
  );
};

export const getStaticProps: GetStaticProps = async () => {
  // Type assertion to ensure calculatorsData is treated as Calculator[]
  const calculators = calculatorsData as Calculator[];
  
  // Get the loan vs investment calculator data
  const calculator = calculators.find(calc => calc.slug === 'loan-vs-investment-calculator');
  
  // Get related calculators (other financial calculators)
  const relatedCalculators = calculators
    .filter(calc => calc.category === 'financial' && calc.slug !== 'loan-vs-investment-calculator')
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

export default LoanVsInvestmentCalculator;
