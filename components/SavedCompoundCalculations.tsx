import React, { useState, useEffect } from 'react';
import { FiTrash2, FiDownload, FiChevronDown, FiChevronUp } from 'react-icons/fi';

export interface SavedCompoundCalculation {
  id: string;
  name: string;
  principal: number;
  rate: number;
  time: number;
  compoundFrequency: string;
  additionalContribution: number;
  contributionFrequency: string;
  finalAmount: number;
  totalInterest: number;
  totalContributions: number;
  savedAt: string;
}

interface SavedCompoundCalculationsProps {
  onLoad: (calculation: SavedCompoundCalculation) => void;
}

const SavedCompoundCalculations: React.FC<SavedCompoundCalculationsProps> = ({ onLoad }) => {
  const [savedCalculations, setSavedCalculations] = useState<SavedCompoundCalculation[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    loadSavedCalculations();
  }, []);

  const loadSavedCalculations = () => {
    try {
      const saved = localStorage.getItem('savedCompoundCalculations');
      if (saved) {
        setSavedCalculations(JSON.parse(saved));
      }
    } catch (error) {
      console.error('Error loading saved calculations:', error);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getFrequencyLabel = (frequency: string) => {
    switch (frequency) {
      case 'annually': return 'Annually';
      case 'semi-annually': return 'Semi-annually';
      case 'quarterly': return 'Quarterly';
      case 'monthly': return 'Monthly';
      case 'weekly': return 'Weekly';
      case 'daily': return 'Daily';
      default: return frequency;
    }
  };

  const handleLoad = (calculation: SavedCompoundCalculation) => {
    onLoad(calculation);
  };

  const handleDelete = (id: string) => {
    const updatedCalculations = savedCalculations.filter(calc => calc.id !== id);
    setSavedCalculations(updatedCalculations);
    localStorage.setItem('savedCompoundCalculations', JSON.stringify(updatedCalculations));
  };

  if (savedCalculations.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
        <h3 className="text-lg font-semibold mb-2">Saved Calculations</h3>
        <p className="text-sm text-neutral-600">
          No saved calculations yet. Calculate and save your results to access them later.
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
          className="flex items-center text-sm text-primary hover:text-primary-dark"
        >
          {isExpanded ? <FiChevronUp /> : <FiChevronDown />}
          <span className="ml-1">{savedCalculations.length} saved</span>
        </button>
      </div>

      {isExpanded && (
        <div className="space-y-3 max-h-64 overflow-y-auto">
          {savedCalculations.map((calculation) => (
            <div key={calculation.id} className="border border-neutral-200 rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-medium text-sm">{calculation.name}</h4>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleLoad(calculation)}
                    className="text-xs bg-primary text-white px-2 py-1 rounded hover:bg-primary-dark"
                  >
                    <FiDownload className="inline mr-1" />
                    Load
                  </button>
                  <button
                    onClick={() => handleDelete(calculation.id)}
                    className="text-xs bg-red-500 text-white px-2 py-1 rounded hover:bg-red-600"
                  >
                    <FiTrash2 className="inline" />
                  </button>
                </div>
              </div>
              <div className="text-xs text-neutral-600 space-y-1">
                <div>Principal: ${calculation.principal.toLocaleString()}</div>
                <div>Rate: {calculation.rate}% ({getFrequencyLabel(calculation.compoundFrequency)})</div>
                <div>Time: {calculation.time} years</div>
                {calculation.additionalContribution > 0 && (
                  <div>Contribution: ${calculation.additionalContribution.toLocaleString()} ({getFrequencyLabel(calculation.contributionFrequency)})</div>
                )}
                <div>Final Amount: ${calculation.finalAmount.toLocaleString()}</div>
                <div className="text-neutral-500">Saved: {formatDate(calculation.savedAt)}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SavedCompoundCalculations;