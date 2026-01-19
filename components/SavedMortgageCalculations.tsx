import { useState, useEffect } from 'react';
import { FiTrash2, FiClock } from 'react-icons/fi';

interface SavedCalculation {
  date: string;
  name?: string;
  loanAmount: number;
  interestRate: number;
  loanTerm: number;
  downPayment: number;
  downPaymentPercent: number;
  paymentFrequency: string;
  monthlyPayment: number;
  totalPayment: number;
  totalInterest: number;
}

interface SavedMortgageCalculationsProps {
  onLoad: (calculation: SavedCalculation) => void;
}

const SavedMortgageCalculations: React.FC<SavedMortgageCalculationsProps> = ({ onLoad }) => {
  const [savedCalculations, setSavedCalculations] = useState<SavedCalculation[]>([]);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  // Load saved calculations from localStorage on component mount
  useEffect(() => {
    const loadSavedCalculations = () => {
      const saved = localStorage.getItem('savedMortgageCalculations');
      if (saved) {
        try {
          const parsedData = JSON.parse(saved);
          setSavedCalculations(parsedData);
        } catch (error) {
          console.error('Error parsing saved mortgage calculations:', error);
        }
      }
    };

    loadSavedCalculations();
  }, []);

  // Format date for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Format currency
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value);
  };

  // Delete a saved calculation
  const handleDelete = (index: number) => {
    const updatedCalculations = [...savedCalculations];
    updatedCalculations.splice(index, 1);
    setSavedCalculations(updatedCalculations);
    localStorage.setItem('savedMortgageCalculations', JSON.stringify(updatedCalculations));
  };

  // Load a saved calculation
  const handleLoad = (calculation: SavedCalculation) => {
    onLoad(calculation);
  };

  if (savedCalculations.length === 0) {
    return (
      <div className="text-gray-500 text-sm italic">
        No saved calculations yet. Calculate and save to see your history here.
      </div>
    );
  }

  return (
    <div className="mt-4">
      <div 
        className="flex items-center justify-between cursor-pointer mb-2"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <h4 className="font-medium text-gray-700">Saved Calculations ({savedCalculations.length})</h4>
        <span className="text-gray-500">
          {isExpanded ? '▲' : '▼'}
        </span>
      </div>
      
      {isExpanded && (
        <div className="max-h-60 overflow-y-auto border border-gray-200 rounded-md">
          {savedCalculations.map((calc, index) => (
            <div 
              key={index} 
              className="p-3 border-b border-gray-200 last:border-b-0 hover:bg-gray-50 flex flex-col"
            >
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center text-xs text-gray-500">
                  <FiClock className="mr-1" />
                  {formatDate(calc.date)}
                </div>
                <div className="flex space-x-2">
                  <button 
                    onClick={() => handleLoad(calc)}
                    className="text-xs text-primary hover:text-primary-dark"
                  >
                    Load
                  </button>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(index);
                    }}
                    className="text-xs text-red-500 hover:text-red-700"
                  >
                    <FiTrash2 />
                  </button>
                </div>
              </div>
              
              <div className="text-sm font-medium">
                {calc.name || `${formatCurrency(calc.loanAmount)} at ${calc.interestRate}% for ${calc.loanTerm} years`}
              </div>
              
              <div className="text-xs text-gray-600 mt-1">
                <span className="font-medium">Payment:</span> {formatCurrency(calc.monthlyPayment)}/mo
                <span className="mx-1">•</span>
                <span className="font-medium">Down:</span> {formatCurrency(calc.downPayment)} ({calc.downPaymentPercent}%)
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SavedMortgageCalculations;