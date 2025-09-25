import React, { useState } from 'react';
import { FiDollarSign, FiPercent } from 'react-icons/fi';
import { formatCurrency } from '../utils/mortgageCalculations';

interface MortgageAffordabilityCalculatorProps {
  className?: string;
  onCalculate?: (affordability: {
    maxLoanAmount: number;
    maxHomePrice: number;
    monthlyPayment: number;
  }) => void;
}

const MortgageAffordabilityCalculator: React.FC<MortgageAffordabilityCalculatorProps> = ({ 
  className = '',
  onCalculate 
}) => {
  // State for calculator inputs
  const [annualIncome, setAnnualIncome] = useState<number>(80000);
  const [monthlyDebts, setMonthlyDebts] = useState<number>(500);
  const [downPayment, setDownPayment] = useState<number>(40000);
  const [interestRate, setInterestRate] = useState<number>(4.5);
  const [loanTerm, setLoanTerm] = useState<number>(30);
  const [debtToIncomeRatio, setDebtToIncomeRatio] = useState<number>(36);
  
  // State for calculation results
  const [maxLoanAmount, setMaxLoanAmount] = useState<number | null>(null);
  const [maxHomePrice, setMaxHomePrice] = useState<number | null>(null);
  const [monthlyPayment, setMonthlyPayment] = useState<number | null>(null);
  const [isCalculated, setIsCalculated] = useState<boolean>(false);

  // Calculate affordability
  const calculateAffordability = () => {
    // Calculate monthly income
    const monthlyIncome = annualIncome / 12;
    
    // Calculate maximum monthly payment based on debt-to-income ratio
    const maxMonthlyDebtPayment = (monthlyIncome * debtToIncomeRatio) / 100;
    const maxMortgagePayment = maxMonthlyDebtPayment - monthlyDebts;
    
    // Convert annual interest rate to monthly
    const monthlyInterestRate = interestRate / 100 / 12;
    
    // Convert loan term to months
    const loanTermMonths = loanTerm * 12;
    
    // Calculate maximum loan amount using the mortgage formula
    // P = M * [ (1+r)^n - 1 ] / [ r(1+r)^n ]
    // Where:
    // P = principal (loan amount)
    // M = monthly payment
    // r = monthly interest rate
    // n = number of payments (loan term in months)
    
    let calculatedMaxLoanAmount = 0;
    
    if (monthlyInterestRate > 0) {
      calculatedMaxLoanAmount = maxMortgagePayment * 
        ((Math.pow(1 + monthlyInterestRate, loanTermMonths) - 1) / 
        (monthlyInterestRate * Math.pow(1 + monthlyInterestRate, loanTermMonths)));
    } else {
      // If interest rate is 0, simple division
      calculatedMaxLoanAmount = maxMortgagePayment * loanTermMonths;
    }
    
    // Round down to nearest 1000
    calculatedMaxLoanAmount = Math.floor(calculatedMaxLoanAmount / 1000) * 1000;
    
    // Calculate maximum home price (loan amount + down payment)
    const calculatedMaxHomePrice = calculatedMaxLoanAmount + downPayment;
    
    setMaxLoanAmount(calculatedMaxLoanAmount);
    setMaxHomePrice(calculatedMaxHomePrice);
    setMonthlyPayment(maxMortgagePayment);
    setIsCalculated(true);
    
    // Call the onCalculate callback if provided
    if (onCalculate) {
      onCalculate({
        maxLoanAmount: calculatedMaxLoanAmount,
        maxHomePrice: calculatedMaxHomePrice,
        monthlyPayment: maxMortgagePayment
      });
    }
  };

  return (
    <div className={`bg-white rounded-lg shadow-md border border-gray-200 ${className}`}>
      <div className="p-6">
        <h3 className="text-xl font-semibold mb-4">How Much House Can You Afford?</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {/* Annual Income */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Annual Income ($)
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <FiDollarSign className="text-gray-500" />
              </div>
              <input
                type="number"
                value={annualIncome}
                onChange={(e) => setAnnualIncome(Number(e.target.value))}
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary"
              />
            </div>
          </div>
          
          {/* Monthly Debts */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Monthly Debts ($)
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <FiDollarSign className="text-gray-500" />
              </div>
              <input
                type="number"
                value={monthlyDebts}
                onChange={(e) => setMonthlyDebts(Number(e.target.value))}
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary"
              />
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Include car loans, student loans, credit cards, etc.
            </p>
          </div>
          
          {/* Down Payment */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Down Payment ($)
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <FiDollarSign className="text-gray-500" />
              </div>
              <input
                type="number"
                value={downPayment}
                onChange={(e) => setDownPayment(Number(e.target.value))}
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary"
              />
            </div>
          </div>
          
          {/* Interest Rate */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Interest Rate (%)
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <FiPercent className="text-gray-500" />
              </div>
              <input
                type="number"
                step="0.01"
                value={interestRate}
                onChange={(e) => setInterestRate(Number(e.target.value))}
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary"
              />
            </div>
          </div>
          
          {/* Loan Term */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Loan Term (years)
            </label>
            <select
              value={loanTerm}
              onChange={(e) => setLoanTerm(Number(e.target.value))}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary"
            >
              <option value={30}>30 years</option>
              <option value={25}>25 years</option>
              <option value={20}>20 years</option>
              <option value={15}>15 years</option>
              <option value={10}>10 years</option>
            </select>
          </div>
          
          {/* Debt-to-Income Ratio */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Debt-to-Income Ratio (%)
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <FiPercent className="text-gray-500" />
              </div>
              <input
                type="number"
                min="1"
                max="50"
                value={debtToIncomeRatio}
                onChange={(e) => setDebtToIncomeRatio(Number(e.target.value))}
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary"
              />
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Lenders typically recommend 36-43% for mortgage approval
            </p>
          </div>
        </div>
        
        {/* Calculate Button */}
        <div className="mt-6">
          <button
            onClick={calculateAffordability}
            className="w-full btn-primary py-3"
          >
            Calculate Affordability
          </button>
        </div>
        
        {/* Results */}
        {isCalculated && maxLoanAmount !== null && maxHomePrice !== null && monthlyPayment !== null && (
          <div className="mt-6 p-4 bg-primary-light rounded-lg">
            <h4 className="font-semibold mb-3">Affordability Results</h4>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <div className="text-sm text-gray-600 mb-1">Maximum Home Price</div>
                <div className="text-xl font-bold text-primary">{formatCurrency(maxHomePrice)}</div>
              </div>
              
              <div>
                <div className="text-sm text-gray-600 mb-1">Maximum Loan Amount</div>
                <div className="text-xl font-bold text-primary">{formatCurrency(maxLoanAmount)}</div>
              </div>
              
              <div>
                <div className="text-sm text-gray-600 mb-1">Monthly Payment</div>
                <div className="text-xl font-bold text-primary">{formatCurrency(monthlyPayment)}</div>
              </div>
            </div>
            
            <p className="text-xs text-gray-500 mt-4">
              Note: This is an estimate based on the information provided. Actual loan amounts and monthly payments may vary based on credit score, property taxes, homeowners insurance, and other factors.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default MortgageAffordabilityCalculator;