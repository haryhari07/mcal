import React from 'react';

interface BMIFormulaProps {
  unit: 'us' | 'metric' | 'other';
  className?: string;
}

const BMIFormula: React.FC<BMIFormulaProps> = ({ unit, className = '' }) => {
  return (
    <div className={`${className}`}>
      <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
        <h4 className="font-medium mb-3">BMI Formula</h4>
        
        {unit === 'metric' && (
          <div>
            <div className="mb-2">
              <span className="font-medium">Metric Units:</span>
            </div>
            <div className="text-center mb-4">
              <div className="inline-block">
                <div className="border-b border-black">
                  <span className="font-medium">Weight (kg)</span>
                </div>
                <div className="mt-1">
                  <span className="font-medium">[Height (m)]²</span>
                </div>
              </div>
            </div>
            <div className="text-sm">
              <p className="mb-2">Example: For a person weighing 70 kg and 175 cm tall:</p>
              <div className="pl-4">
                <p>Height in meters = 175 cm ÷ 100 = 1.75 m</p>
                <p>BMI = 70 kg ÷ (1.75 m)² = 70 ÷ 3.06 = 22.9 kg/m²</p>
              </div>
            </div>
          </div>
        )}
        
        {unit === 'us' && (
          <div>
            <div className="mb-2">
              <span className="font-medium">US Units:</span>
            </div>
            <div className="text-center mb-4">
              <div className="inline-block">
                <div className="border-b border-black">
                  <span className="font-medium">Weight (lb) × 703</span>
                </div>
                <div className="mt-1">
                  <span className="font-medium">[Height (in)]²</span>
                </div>
              </div>
            </div>
            <div className="text-sm">
              <p className="mb-2">Example: For a person weighing 154 lb and 5&apos;9&quot; (69 in) tall:</p>
              <div className="pl-4">
                <p>BMI = (154 lb × 703) ÷ (69 in)² = 108,262 ÷ 4,761 = 22.7 kg/m²</p>
              </div>
            </div>
          </div>
        )}
        
        {unit === 'other' && (
          <div>
            <div className="mb-2">
              <span className="font-medium">Other Units:</span>
            </div>
            <div className="text-sm">
              <p>For other units, convert to either metric or US units first, then use the appropriate formula above.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BMIFormula;