import React, { useState, useEffect, useCallback } from 'react';
import { calculateMonthlyPayment, formatCurrency } from '../utils/mortgageCalculations';

interface ExtraPaymentResult {
  originalLoanTerm: number;
  newLoanTerm: number;
  monthsSaved: number;
  totalInterestOriginal: number;
  totalInterestWithExtra: number;
  interestSaved: number;
}

const MortgageExtraPaymentCalculator: React.FC = () => {
  // State for input values
  const [loanAmount, setLoanAmount] = useState<number>(300000);
  const [interestRate, setInterestRate] = useState<number>(4.5);
  const [loanTerm, setLoanTerm] = useState<number>(30);
  const [extraPayment, setExtraPayment] = useState<number>(100);
  const [extraPaymentFrequency, setExtraPaymentFrequency] = useState<string>('monthly');
  const [startAfterPayment, setStartAfterPayment] = useState<number>(1);
  
  // State for calculation results
  const [results, setResults] = useState<ExtraPaymentResult | null>(null);

  // Calculate the impact of extra payments
  const calculateExtraPaymentImpact = useCallback(() => {
    // Convert annual interest rate to monthly
    const monthlyRate = interestRate / 100 / 12;
    
    // Calculate original monthly payment
    const monthlyPayment = calculateMonthlyPayment(loanAmount, interestRate, loanTerm);
    
    // Original loan details
    const originalTotalMonths = loanTerm * 12;
    let originalTotalInterest = (monthlyPayment * originalTotalMonths) - loanAmount;
    
    // Calculate with extra payments
    let balance = loanAmount;
    let month = 1;
    let totalInterestPaid = 0;
    
    // We'll apply extra payments based on frequency directly
    // No need to calculate a monthly equivalent
    
    while (balance > 0 && month <= originalTotalMonths) {
      // Calculate interest for this month
      const interestForMonth = balance * monthlyRate;
      totalInterestPaid += interestForMonth;
      
      // Calculate principal for this month
      let principalForMonth = monthlyPayment - interestForMonth;
      
      // Add extra payment if applicable
      if (month >= startAfterPayment) {
        // Apply extra payment based on frequency
        if (extraPaymentFrequency === 'monthly' || 
            (extraPaymentFrequency === 'quarterly' && month % 3 === 0) || 
            (extraPaymentFrequency === 'annually' && month % 12 === 0)) {
          principalForMonth += extraPayment;
        }
      }
      
      // Ensure we don't pay more than the remaining balance
      if (principalForMonth > balance) {
        principalForMonth = balance;
      }
      
      // Update balance
      balance -= principalForMonth;
      month++;
    }
    
    // Calculate results
    const newLoanTerm = (month - 1) / 12; // Convert back to years
    const monthsSaved = originalTotalMonths - (month - 1);
    const interestSaved = originalTotalInterest - totalInterestPaid;
    
    setResults({
      originalLoanTerm: loanTerm,
      newLoanTerm,
      monthsSaved,
      totalInterestOriginal: originalTotalInterest,
      totalInterestWithExtra: totalInterestPaid,
      interestSaved
    });
  }, [loanAmount, interestRate, loanTerm, extraPayment, extraPaymentFrequency, startAfterPayment]);

  // Calculate results when inputs change
  useEffect(() => {
    calculateExtraPaymentImpact();
  }, [calculateExtraPaymentImpact]);

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h3 className="text-lg font-semibold mb-4">Loan Information</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Loan Amount</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">$</span>
                <input
                  type="number"
                  value={loanAmount}
                  onChange={(e) => setLoanAmount(Number(e.target.value))}
                  className="pl-8 w-full p-2 border border-gray-300 rounded"
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Interest Rate (%)</label>
              <input
                type="number"
                step="0.1"
                value={interestRate}
                onChange={(e) => setInterestRate(Number(e.target.value))}
                className="w-full p-2 border border-gray-300 rounded"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Loan Term (years)</label>
              <select
                value={loanTerm}
                onChange={(e) => setLoanTerm(Number(e.target.value))}
                className="w-full p-2 border border-gray-300 rounded"
              >
                <option value={30}>30 years</option>
                <option value={25}>25 years</option>
                <option value={20}>20 years</option>
                <option value={15}>15 years</option>
                <option value={10}>10 years</option>
              </select>
            </div>
          </div>
          
          <h3 className="text-lg font-semibold mt-6 mb-4">Extra Payment Information</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Extra Payment Amount</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">$</span>
                <input
                  type="number"
                  value={extraPayment}
                  onChange={(e) => setExtraPayment(Number(e.target.value))}
                  className="pl-8 w-full p-2 border border-gray-300 rounded"
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Payment Frequency</label>
              <select
                value={extraPaymentFrequency}
                onChange={(e) => setExtraPaymentFrequency(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded"
              >
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="annually">Annually</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Start After Payment #</label>
              <input
                type="number"
                min="1"
                value={startAfterPayment}
                onChange={(e) => setStartAfterPayment(Number(e.target.value))}
                className="w-full p-2 border border-gray-300 rounded"
              />
            </div>
          </div>
        </div>
        
        <div>
          <h3 className="text-lg font-semibold mb-4">Results</h3>
          {results && (
            <div className="space-y-6">
              <div className="bg-blue-50 p-4 rounded-lg">
                <h4 className="font-medium text-blue-800 mb-2">Loan Term Impact</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Original Term</p>
                    <p className="text-lg font-semibold">{results.originalLoanTerm} years</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">New Term</p>
                    <p className="text-lg font-semibold">{results.newLoanTerm.toFixed(1)} years</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-sm text-gray-600">Time Saved</p>
                    <p className="text-lg font-semibold text-green-600">
                      {Math.floor(results.monthsSaved / 12)} years, {results.monthsSaved % 12} months
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="bg-green-50 p-4 rounded-lg">
                <h4 className="font-medium text-green-800 mb-2">Interest Savings</h4>
                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Original Total Interest</p>
                    <p className="text-lg font-semibold">{formatCurrency(results.totalInterestOriginal)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">New Total Interest</p>
                    <p className="text-lg font-semibold">{formatCurrency(results.totalInterestWithExtra)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Interest Saved</p>
                    <p className="text-lg font-semibold text-green-600">{formatCurrency(results.interestSaved)}</p>
                  </div>
                </div>
              </div>
              
              <div className="mt-4 text-sm text-gray-600">
                <p className="font-medium">Key Takeaways:</p>
                <ul className="list-disc pl-5 mt-2 space-y-1">
                  <li>Making extra payments of {formatCurrency(extraPayment)} {extraPaymentFrequency} will save you {formatCurrency(results.interestSaved)} in interest.</li>
                  <li>You&apos;ll pay off your mortgage {Math.floor(results.monthsSaved / 12)} years and {results.monthsSaved % 12} months earlier.</li>
                  <li>The more you pay extra and the earlier you start, the more you save.</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MortgageExtraPaymentCalculator;