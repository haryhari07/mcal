import React, { useState, useEffect, useCallback, forwardRef, useImperativeHandle } from 'react';
import { FiTrash2, FiClock } from 'react-icons/fi';
import { useAuth } from '../contexts/AuthContext';

interface SavedCalculation {
  id: number;
  calculator_type: string;
  calculation_data: {
    date: string;
    bmi: number;
    category: string;
    unit: 'us' | 'metric' | 'other';
    height: { feet?: number; inches?: number; cm?: number };
    weight: { lbs?: number; kg?: number };
    gender: string;
    age: number;
  };
  title: string;
  notes?: string;
  created_at: string;
}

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
  calculatorType?: string;
  onLoad?: (calculation: any) => void;
}

export interface SavedCalculationsRef {
  refresh: () => void;
}

const SavedCalculations = forwardRef<SavedCalculationsRef, SavedCalculationsProps>(({ className = '', calculatorType = 'bmi', onLoad }, ref) => {
  const { isAuthenticated } = useAuth();
  const [savedCalculations, setSavedCalculations] = useState<SavedCalculation[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Load saved calculations from API
  const loadSavedCalculations = useCallback(async () => {
    if (!isAuthenticated) {
      setSavedCalculations([]);
      return;
    }

    // Check if we're on the client-side
    if (typeof window === 'undefined') {
      return;
    }

    setIsLoading(true);
    try {
      const token = localStorage.getItem('authToken');
      if (!token) {
        setSavedCalculations([]);
        return;
      }

      const response = await fetch('/api/calculations', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        // Filter for specific calculator type
        const filteredCalculations = data.calculations.filter((calc: SavedCalculation) => 
          calc.calculator_type === calculatorType
        );
        setSavedCalculations(filteredCalculations);
      } else {
        console.error('Failed to fetch saved calculations');
        setSavedCalculations([]);
      }
    } catch (error) {
      console.error('Error loading saved calculations:', error);
      setSavedCalculations([]);
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, calculatorType]);

  useEffect(() => {
    loadSavedCalculations();
  }, [loadSavedCalculations]);

  // Expose refresh function to parent components
  useImperativeHandle(ref, () => ({
    refresh: loadSavedCalculations
  }));

  // Format date for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Delete a saved calculation
  const handleDelete = async (index: number) => {
    const calculation = savedCalculations[index];
    if (!calculation) return;

    try {
      const token = localStorage.getItem('authToken');
      if (!token) return;

      const response = await fetch(`/api/calculations/${calculation.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const updatedCalculations = [...savedCalculations];
        updatedCalculations.splice(index, 1);
        setSavedCalculations(updatedCalculations);
      } else {
        console.error('Failed to delete calculation');
        alert('Failed to delete calculation. Please try again.');
      }
    } catch (error) {
      console.error('Error deleting calculation:', error);
      alert('Failed to delete calculation. Please try again.');
    }
  };

  // Load a saved calculation
  const handleLoad = (calculation: SavedCalculation) => {
    if (onLoad) {
      onLoad(calculation.calculation_data);
      setIsOpen(false);
    }
  };

  // Format height display based on unit
  const formatHeight = (calculation: SavedCalculation) => {
    const data = calculation.calculation_data;
    if (!data.height) return 'N/A';
    
    if (data.unit === 'us' && data.height.feet !== undefined && data.height.inches !== undefined) {
      return `${data.height.feet}' ${data.height.inches}"`;  
    } else if (data.height.cm !== undefined) {
      return `${data.height.cm} cm`;
    }
    return 'N/A';
  };

  // Format weight display based on unit
  const formatWeight = (calculation: SavedCalculation) => {
    const data = calculation.calculation_data;
    if (!data.weight) return 'N/A';
    
    if (data.unit === 'us' && data.weight.lbs !== undefined) {
      return `${data.weight.lbs} lbs`;
    } else if (data.weight.kg !== undefined) {
      return `${data.weight.kg} kg`;
    }
    return 'N/A';
  };

  if (!isAuthenticated) {
    return null;
  }

  if (savedCalculations.length === 0 && !isLoading) {
    return null;
  }

  return (
    <div className={`${className}`}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center text-sm font-medium text-primary hover:text-primary-dark"
        disabled={isLoading}
      >
        <FiClock className="mr-1" /> 
        {isLoading ? 'Loading...' : `View Saved Calculations (${savedCalculations.length})`}
      </button>

      {isOpen && (
        <div className="mt-4 bg-white border border-gray-200 rounded-lg shadow-sm max-h-80 overflow-y-auto">
          <div className="p-3 border-b border-gray-200 bg-gray-50">
            <h4 className="font-medium">Saved Calculations</h4>
          </div>
          {isLoading ? (
            <div className="p-4 text-center text-gray-500">Loading saved calculations...</div>
          ) : savedCalculations.length === 0 ? (
            <div className="p-4 text-center text-gray-500">No saved calculations found</div>
          ) : (
            <ul className="divide-y divide-gray-200">
              {savedCalculations.map((calculation, index) => (
                <li key={calculation.id} className="p-3 hover:bg-gray-50">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="font-medium">
                        {calculation.title}
                      </div>
                      <div className="text-sm text-gray-600">
                        {formatDate(calculation.created_at)}
                      </div>
                      {calculatorType === 'bmi' && (
                        <div className="text-sm text-gray-600 mt-1">
                          Height: {formatHeight(calculation)}, Weight: {formatWeight(calculation)}
                        </div>
                      )}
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
           )}
        </div>
      )}
    </div>
  );
});

SavedCalculations.displayName = 'SavedCalculations';

export default SavedCalculations;