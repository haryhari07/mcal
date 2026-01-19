import React, { useState, useEffect } from 'react';
import { FiTrash2, FiClock } from 'react-icons/fi';

export interface SavedCalorieCalculation {
  date: string;
  name?: string;
  age: number;
  gender: 'male' | 'female';
  weight: number;
  height: number;
  activityLevel: string;
  goal: string;
  bmr: number;
  tdee: number;
  targetCalories: number;
  proteinNeeds: number;
  carbNeeds: number;
  fatNeeds: number;
}

interface SavedCalorieCalculationsProps {
  onLoad: (calculation: SavedCalorieCalculation) => void;
}

const SavedCalorieCalculations: React.FC<SavedCalorieCalculationsProps> = ({ onLoad }) => {
  const [savedCalculations, setSavedCalculations] = useState<SavedCalorieCalculation[]>([]);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  // Load saved calculations from localStorage on component mount
  useEffect(() => {
    const loadSavedCalculations = () => {
      // Check if we're on the client-side
      if (typeof window === 'undefined') return;
      
      const saved = localStorage.getItem('savedCalorieCalculations');
      if (saved) {
        try {
          const parsedData = JSON.parse(saved);
          setSavedCalculations(parsedData);
        } catch (error) {
          console.error('Error parsing saved calorie calculations:', error);
        }
      }
    };

    loadSavedCalculations();
  }, []);

  // Format date for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Handle loading a saved calculation
  const handleLoad = (calculation: SavedCalorieCalculation) => {
    onLoad(calculation);
  };

  // Handle deleting a saved calculation
  const handleDelete = (index: number) => {
    const updatedCalculations = savedCalculations.filter((_, i) => i !== index);
    setSavedCalculations(updatedCalculations);
    
    // Only update localStorage on client-side
    if (typeof window !== 'undefined') {
      localStorage.setItem('savedCalorieCalculations', JSON.stringify(updatedCalculations));
    }
  };

  // Get activity level display name
  const getActivityLevelName = (level: string) => {
    const levels: { [key: string]: string } = {
      sedentary: 'Sedentary',
      light: 'Light Activity',
      moderate: 'Moderate Activity',
      active: 'Very Active',
      extra: 'Extra Active'
    };
    return levels[level] || level;
  };

  // Get goal display name
  const getGoalName = (goal: string) => {
    const goals: { [key: string]: string } = {
      lose: 'Lose Weight',
      maintain: 'Maintain Weight',
      gain: 'Gain Weight'
    };
    return goals[goal] || goal;
  };

  return (
    <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-neutral-800">Saved Calculations</h3>
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="text-sm text-primary hover:text-primary-dark"
        >
          {isExpanded ? 'Hide' : 'Show'} ({savedCalculations.length})
        </button>
      </div>

      {isExpanded && (
        <div className="space-y-3">
          {savedCalculations.length === 0 ? (
            <p className="text-neutral-500 text-sm text-center py-4">
              No saved calculations yet. Save your first calculation to see it here.
            </p>
          ) : (
            <ul className="space-y-3">
              {savedCalculations.map((calculation, index) => (
                <li key={index} className="border border-neutral-200 rounded-lg p-3">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="font-medium text-neutral-800">
                        {calculation.name || `${calculation.targetCalories} cal/day - ${calculation.gender}, ${calculation.age}y`}
                      </div>
                      <div className="text-sm text-gray-600 mt-1">
                        <FiClock className="inline w-3 h-3 mr-1" />
                        {formatDate(calculation.date)}
                      </div>
                      <div className="text-sm text-gray-600 mt-1">
                        {calculation.weight}kg, {calculation.height}cm - {getActivityLevelName(calculation.activityLevel)}
                      </div>
                      <div className="text-sm text-gray-600">
                        Goal: {getGoalName(calculation.goal)} | BMR: {calculation.bmr} cal
                      </div>
                    </div>
                    <div className="flex space-x-2 ml-4">
                      <button
                        onClick={() => handleLoad(calculation)}
                        className="text-xs px-3 py-1 bg-primary text-white rounded hover:bg-primary-dark transition-colors"
                      >
                        Load
                      </button>
                      <button
                        onClick={() => handleDelete(index)}
                        className="text-xs px-2 py-1 bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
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
};

export default SavedCalorieCalculations;