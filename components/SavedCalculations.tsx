import React, { useState, useEffect } from 'react';
import { FiTrash2, FiClock } from 'react-icons/fi';

interface SavedBMICalculation {
  date: string;
  bmi: number;
  category: string;
  unit: 'us' | 'metric' | 'other';
  height: { feet?: number; inches?: number; cm?: number };
  weight: { lbs?: number; kg?: number };
  gender: string;
  age: number;
}

interface SavedCalculationsProps {
  className?: string;
  onLoad?: (calculation: SavedBMICalculation) => void;
}

const SavedCalculations: React.FC<SavedCalculationsProps> = ({ className = '', onLoad }) => {
  const [savedCalculations, setSavedCalculations] = useState<SavedBMICalculation[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  // Load saved calculations from localStorage
  useEffect(() => {
    const loadSavedCalculations = () => {
      const saved = localStorage.getItem('savedCalculations');
      if (saved) {
        try {
          const parsedData = JSON.parse(saved);
          setSavedCalculations(Array.isArray(parsedData) ? parsedData : []);
        } catch (error) {
          console.error('Error parsing saved calculations:', error);
          setSavedCalculations([]);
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

  // Delete a saved calculation
  const handleDelete = (index: number) => {
    const updatedCalculations = [...savedCalculations];
    updatedCalculations.splice(index, 1);
    setSavedCalculations(updatedCalculations);
    localStorage.setItem('savedCalculations', JSON.stringify(updatedCalculations));
  };

  // Load a saved calculation
  const handleLoad = (calculation: SavedBMICalculation) => {
    if (onLoad) {
      onLoad(calculation);
      setIsOpen(false);
    }
  };

  // Format height display based on unit
  const formatHeight = (calculation: SavedBMICalculation) => {
    if (calculation.unit === 'us' && calculation.height.feet !== undefined && calculation.height.inches !== undefined) {
      return `${calculation.height.feet}' ${calculation.height.inches}"`;  
    } else if (calculation.height.cm !== undefined) {
      return `${calculation.height.cm} cm`;
    }
    return 'N/A';
  };

  // Format weight display based on unit
  const formatWeight = (calculation: SavedBMICalculation) => {
    if (calculation.unit === 'us' && calculation.weight.lbs !== undefined) {
      return `${calculation.weight.lbs} lbs`;
    } else if (calculation.weight.kg !== undefined) {
      return `${calculation.weight.kg} kg`;
    }
    return 'N/A';
  };

  if (savedCalculations.length === 0) {
    return null;
  }

  return (
    <div className={`${className}`}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center text-sm font-medium text-primary hover:text-primary-dark"
      >
        <FiClock className="mr-1" /> View Saved Calculations ({savedCalculations.length})
      </button>

      {isOpen && (
        <div className="mt-4 bg-white border border-gray-200 rounded-lg shadow-sm max-h-80 overflow-y-auto">
          <div className="p-3 border-b border-gray-200 bg-gray-50">
            <h4 className="font-medium">Saved Calculations</h4>
          </div>
          <ul className="divide-y divide-gray-200">
            {savedCalculations.map((calculation, index) => (
              <li key={index} className="p-3 hover:bg-gray-50">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="font-medium">
                      BMI: {calculation.bmi} ({calculation.category})
                    </div>
                    <div className="text-sm text-gray-600">
                      {formatDate(calculation.date)}
                    </div>
                    <div className="text-sm text-gray-600 mt-1">
                      Height: {formatHeight(calculation)}, Weight: {formatWeight(calculation)}
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleLoad(calculation)}
                      className="text-xs px-2 py-1 bg-primary text-white rounded hover:bg-primary-dark"
                    >
                      Load
                    </button>
                    <button
                      onClick={() => handleDelete(index)}
                      className="text-xs px-2 py-1 bg-red-500 text-white rounded hover:bg-red-600"
                    >
                      <FiTrash2 />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default SavedCalculations;