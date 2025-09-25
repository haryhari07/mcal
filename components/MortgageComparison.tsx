import React, { useState } from 'react';
import { calculateMonthlyPayment, calculateTotalPayment, calculateTotalInterest, formatCurrency } from '../utils/mortgageCalculations';

interface MortgageOption {
  name: string;
  homePrice: number;
  downPayment: number;
  downPaymentPercent: number;
  loanAmount: number;
  interestRate: number;
  loanTerm: number;
  monthlyPayment: number;
  totalPayment: number;
  totalInterest: number;
}

const MortgageComparison: React.FC = () => {
  const [options, setOptions] = useState<MortgageOption[]>([
    {
      name: 'Option 1',
      homePrice: 300000,
      downPayment: 60000,
      downPaymentPercent: 20,
      loanAmount: 240000,
      interestRate: 4.5,
      loanTerm: 30,
      monthlyPayment: 0,
      totalPayment: 0,
      totalInterest: 0
    },
    {
      name: 'Option 2',
      homePrice: 300000,
      downPayment: 60000,
      downPaymentPercent: 20,
      loanAmount: 240000,
      interestRate: 4.0,
      loanTerm: 15,
      monthlyPayment: 0,
      totalPayment: 0,
      totalInterest: 0
    }
  ]);

  // Calculate mortgage details for all options
  React.useEffect(() => {
    const updatedOptions = options.map(option => {
      const monthlyPayment = calculateMonthlyPayment(
        option.loanAmount,
        option.interestRate,
        option.loanTerm
      );
      
      const totalPayment = calculateTotalPayment(
        monthlyPayment,
        option.loanTerm
      );
      
      const totalInterest = calculateTotalInterest(
        monthlyPayment,
        option.loanTerm,
        option.loanAmount
      );

      return {
        ...option,
        monthlyPayment,
        totalPayment,
        totalInterest
      };
    });

    setOptions(updatedOptions);
  }, []);

  // Handle input changes
  const handleInputChange = (index: number, field: keyof MortgageOption, value: string) => {
    const numValue = parseFloat(value);
    if (isNaN(numValue) && field !== 'name') return;

    const newOptions = [...options];
    const option = { ...newOptions[index] };

    if (field === 'name') {
      option[field] = value;
    } else if (field === 'homePrice') {
      option.homePrice = numValue;
      option.downPayment = (option.downPaymentPercent / 100) * numValue;
      option.loanAmount = numValue - option.downPayment;
    } else if (field === 'downPaymentPercent') {
      option.downPaymentPercent = numValue;
      option.downPayment = (numValue / 100) * option.homePrice;
      option.loanAmount = option.homePrice - option.downPayment;
    } else if (field === 'downPayment') {
      option.downPayment = numValue;
      option.downPaymentPercent = (numValue / option.homePrice) * 100;
      option.loanAmount = option.homePrice - numValue;
    } else {
      option[field] = numValue;
    }

    // Recalculate mortgage details
    option.monthlyPayment = calculateMonthlyPayment(
      option.loanAmount,
      option.interestRate,
      option.loanTerm
    );
    
    option.totalPayment = calculateTotalPayment(
      option.monthlyPayment,
      option.loanTerm
    );
    
    option.totalInterest = calculateTotalInterest(
      option.monthlyPayment,
      option.loanTerm,
      option.loanAmount
    );

    newOptions[index] = option;
    setOptions(newOptions);
  };

  // Add a new option
  const addOption = () => {
    const newOption: MortgageOption = {
      name: `Option ${options.length + 1}`,
      homePrice: 300000,
      downPayment: 60000,
      downPaymentPercent: 20,
      loanAmount: 240000,
      interestRate: 4.5,
      loanTerm: 30,
      monthlyPayment: 0,
      totalPayment: 0,
      totalInterest: 0
    };

    // Calculate mortgage details for the new option
    newOption.monthlyPayment = calculateMonthlyPayment(
      newOption.loanAmount,
      newOption.interestRate,
      newOption.loanTerm
    );
    
    newOption.totalPayment = calculateTotalPayment(
      newOption.monthlyPayment,
      newOption.loanTerm
    );
    
    newOption.totalInterest = calculateTotalInterest(
      newOption.monthlyPayment,
      newOption.loanTerm,
      newOption.loanAmount
    );

    setOptions([...options, newOption]);
  };

  // Remove an option
  const removeOption = (index: number) => {
    if (options.length <= 2) return; // Keep at least 2 options for comparison
    const newOptions = options.filter((_, i) => i !== index);
    setOptions(newOptions);
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
      <h3 className="text-xl font-semibold mb-4">Compare Mortgage Options</h3>
      
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left text-gray-700">
          <thead className="text-xs text-gray-700 uppercase bg-gray-50">
            <tr>
              <th className="px-4 py-2">Option</th>
              <th className="px-4 py-2">Home Price</th>
              <th className="px-4 py-2">Down Payment</th>
              <th className="px-4 py-2">Down Payment %</th>
              <th className="px-4 py-2">Loan Amount</th>
              <th className="px-4 py-2">Interest Rate</th>
              <th className="px-4 py-2">Loan Term</th>
              <th className="px-4 py-2">Monthly Payment</th>
              <th className="px-4 py-2">Total Payment</th>
              <th className="px-4 py-2">Total Interest</th>
              <th className="px-4 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {options.map((option, index) => (
              <tr key={index} className="border-b hover:bg-gray-50">
                <td className="px-4 py-2">
                  <input
                    type="text"
                    className="w-full p-1 border border-gray-300 rounded"
                    value={option.name}
                    onChange={(e) => handleInputChange(index, 'name', e.target.value)}
                  />
                </td>
                <td className="px-4 py-2">
                  <input
                    type="number"
                    className="w-full p-1 border border-gray-300 rounded"
                    value={option.homePrice}
                    onChange={(e) => handleInputChange(index, 'homePrice', e.target.value)}
                  />
                </td>
                <td className="px-4 py-2">
                  <input
                    type="number"
                    className="w-full p-1 border border-gray-300 rounded"
                    value={option.downPayment}
                    onChange={(e) => handleInputChange(index, 'downPayment', e.target.value)}
                  />
                </td>
                <td className="px-4 py-2">
                  <input
                    type="number"
                    className="w-full p-1 border border-gray-300 rounded"
                    value={option.downPaymentPercent}
                    onChange={(e) => handleInputChange(index, 'downPaymentPercent', e.target.value)}
                  />
                </td>
                <td className="px-4 py-2">
                  <input
                    type="number"
                    className="w-full p-1 border border-gray-300 rounded"
                    value={option.loanAmount}
                    onChange={(e) => handleInputChange(index, 'loanAmount', e.target.value)}
                  />
                </td>
                <td className="px-4 py-2">
                  <input
                    type="number"
                    className="w-full p-1 border border-gray-300 rounded"
                    step="0.1"
                    value={option.interestRate}
                    onChange={(e) => handleInputChange(index, 'interestRate', e.target.value)}
                  />
                </td>
                <td className="px-4 py-2">
                  <select
                    className="w-full p-1 border border-gray-300 rounded"
                    value={option.loanTerm}
                    onChange={(e) => handleInputChange(index, 'loanTerm', e.target.value)}
                  >
                    <option value={30}>30 years</option>
                    <option value={25}>25 years</option>
                    <option value={20}>20 years</option>
                    <option value={15}>15 years</option>
                    <option value={10}>10 years</option>
                  </select>
                </td>
                <td className="px-4 py-2 font-semibold">
                  {formatCurrency(option.monthlyPayment)}
                </td>
                <td className="px-4 py-2 font-semibold">
                  {formatCurrency(option.totalPayment)}
                </td>
                <td className="px-4 py-2 font-semibold">
                  {formatCurrency(option.totalInterest)}
                </td>
                <td className="px-4 py-2">
                  <button
                    className="text-red-600 hover:text-red-800"
                    onClick={() => removeOption(index)}
                    disabled={options.length <= 2}
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4">
        <button
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          onClick={addOption}
        >
          Add Option
        </button>
      </div>

      <div className="mt-6">
        <h4 className="text-lg font-semibold mb-2">Comparison Insights</h4>
        <div className="space-y-2 text-sm">
          {options.length >= 2 && (
            <>
              <p>
                <span className="font-medium">{options[0].name} vs {options[1].name}:</span> 
                {options[0].monthlyPayment < options[1].monthlyPayment ? (
                  <span> {options[0].name} has a lower monthly payment by {formatCurrency(options[1].monthlyPayment - options[0].monthlyPayment)} per month.</span>
                ) : (
                  <span> {options[1].name} has a lower monthly payment by {formatCurrency(options[0].monthlyPayment - options[1].monthlyPayment)} per month.</span>
                )}
              </p>
              <p>
                <span className="font-medium">Total Interest Difference:</span> 
                {options[0].totalInterest < options[1].totalInterest ? (
                  <span> {options[0].name} saves you {formatCurrency(options[1].totalInterest - options[0].totalInterest)} in interest over the life of the loan.</span>
                ) : (
                  <span> {options[1].name} saves you {formatCurrency(options[0].totalInterest - options[1].totalInterest)} in interest over the life of the loan.</span>
                )}
              </p>
            </>
          )}
          <p className="text-gray-600 italic">
            Tip: A lower interest rate or shorter loan term can significantly reduce the total interest paid over the life of the loan, even if the monthly payment is higher.
          </p>
        </div>
      </div>
    </div>
  );
};

export default MortgageComparison;