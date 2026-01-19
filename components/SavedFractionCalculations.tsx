import React, { useState, useEffect } from 'react';
import { FiChevronDown, FiChevronUp, FiTrash2, FiDownload } from 'react-icons/fi';

export interface SavedFractionCalculation {
  id: string;
  name?: string;
  numerator1: number;
  denominator1: number;
  numerator2: number;
  denominator2: number;
  operation: string;
  resultNumerator: number;
  resultDenominator: number;
  simplifiedNumerator: number;
  simplifiedDenominator: number;
  decimalResult: number;
  savedAt: string;
}

interface SavedFractionCalculationsProps {
  onLoad: (calculation: SavedFractionCalculation) => void;
}

const SavedFractionCalculations: React.FC<SavedFractionCalculationsProps> = ({ onLoad }) => {
  const [savedCalculations, setSavedCalculations] = useState<SavedFractionCalculation[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    loadSavedCalculations();
  }, []);

  const loadSavedCalculations = () => {
    try {
      const saved = localStorage.getItem('savedFractionCalculations');
      if (saved) {
        const calculations = JSON.parse(saved);
        setSavedCalculations(calculations);
      }
    } catch (error) {
      console.error('Error loading saved calculations:', error);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getOperationSymbol = (operation: string) => {
    switch (operation) {
      case 'add': return '+';
      case 'subtract': return '-';
      case 'multiply': return '×';
      case 'divide': return '÷';
      default: return operation;
    }
  };

  const handleLoad = (calculation: SavedFractionCalculation) => {
    onLoad(calculation);
  };

  const handleDelete = (id: string) => {
    try {
      const updatedCalculations = savedCalculations.filter(calc => calc.id !== id);
      setSavedCalculations(updatedCalculations);
      localStorage.setItem('savedFractionCalculations', JSON.stringify(updatedCalculations));
    } catch (error) {
      console.error('Error deleting calculation:', error);
    }
  };

  if (savedCalculations.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
        <h3 className="text-lg font-semibold mb-2">Saved Calculations</h3>
        <p className="text-sm text-neutral-600">
          No saved calculations yet. Calculate a fraction operation and save it to see it here.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">Saved Calculations</h3>
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex items-center text-sm text-neutral-600 hover:text-neutral-800"
        >
          {isExpanded ? <FiChevronUp /> : <FiChevronDown />}
          <span className="ml-1">{savedCalculations.length}</span>
        </button>
      </div>

      {isExpanded && (
        <div className="space-y-3 max-h-96 overflow-y-auto">
          {savedCalculations.map((calculation) => (
            <div key={calculation.id} className="border border-neutral-200 rounded-lg p-3">
              <div className="flex justify-between items-start mb-2">
                <div className="flex-1">
                  <h4 className="font-medium text-sm">
                    {calculation.name || `${calculation.numerator1}/${calculation.denominator1} ${getOperationSymbol(calculation.operation)} ${calculation.numerator2}/${calculation.denominator2}`}
                  </h4>
                  <p className="text-xs text-neutral-600">
                    Result: {calculation.simplifiedNumerator}/{calculation.simplifiedDenominator} = {calculation.decimalResult.toFixed(4)}
                  </p>
                  <p className="text-xs text-neutral-500">
                    {formatDate(calculation.savedAt)}
                  </p>
                </div>
                <div className="flex space-x-1 ml-2">
                  <button
                    onClick={() => handleLoad(calculation)}
                    className="p-1 text-blue-600 hover:text-blue-800 text-xs"
                    title="Load calculation"
                  >
                    <FiDownload size={14} />
                  </button>
                  <button
                    onClick={() => handleDelete(calculation.id)}
                    className="p-1 text-red-600 hover:text-red-800 text-xs"
                    title="Delete calculation"
                  >
                    <FiTrash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SavedFractionCalculations;