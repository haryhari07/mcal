import React from 'react';

interface BMIChartProps {
  bmi: number | null;
  className?: string;
}

const BMIChart: React.FC<BMIChartProps> = ({ bmi, className = '' }) => {
  // BMI category ranges
  const categories = [
    { name: 'Underweight', min: 0, max: 18.5, color: '#3498db' },
    { name: 'Normal', min: 18.5, max: 25, color: '#2ecc71' },
    { name: 'Overweight', min: 25, max: 30, color: '#f39c12' },
    { name: 'Obese', min: 30, max: 40, color: '#e74c3c' },
  ];

  // Chart dimensions
  const width = 100;
  const height = 20;
  const totalRange = 40; // Max BMI value to show

  // Calculate marker position based on BMI
  const getMarkerPosition = (bmiValue: number) => {
    const position = (bmiValue / totalRange) * width;
    return Math.min(Math.max(position, 0), width); // Clamp between 0 and width
  };

  return (
    <div className={`w-full ${className}`}>
      {/* BMI Scale */}
      <div className="relative h-8 mb-1">
        <div className="absolute bottom-0 w-full h-5 flex">
          {categories.map((category, index) => {
            const categoryWidth = ((category.max - category.min) / totalRange) * 100;
            return (
              <div 
                key={index}
                className="h-full flex items-center justify-center text-xs text-white font-medium"
                style={{ 
                  width: `${categoryWidth}%`, 
                  backgroundColor: category.color,
                  borderTopLeftRadius: index === 0 ? '4px' : '0',
                  borderBottomLeftRadius: index === 0 ? '4px' : '0',
                  borderTopRightRadius: index === categories.length - 1 ? '4px' : '0',
                  borderBottomRightRadius: index === categories.length - 1 ? '4px' : '0'
                }}
              >
                {category.name}
              </div>
            );
          })}
        </div>

        {/* BMI Marker */}
        {bmi !== null && (
          <div 
            className="absolute bottom-0 w-0.5 h-8 bg-black z-10 transform -translate-x-1/2"
            style={{ left: `${getMarkerPosition(bmi)}%` }}
          >
            <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 bg-gray-800 text-white px-2 py-1 rounded text-xs whitespace-nowrap">
              {bmi.toFixed(1)}
            </div>
          </div>
        )}
      </div>

      {/* Scale numbers */}
      <div className="flex justify-between text-xs text-gray-600 px-0.5">
        <span>0</span>
        <span>10</span>
        <span>20</span>
        <span>30</span>
        <span>40+</span>
      </div>
    </div>
  );
};

export default BMIChart;