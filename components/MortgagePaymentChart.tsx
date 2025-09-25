import React from 'react';

interface MortgagePaymentChartProps {
  loanAmount: number;
  totalInterest: number;
  className?: string;
}

const MortgagePaymentChart: React.FC<MortgagePaymentChartProps> = ({ 
  loanAmount, 
  totalInterest,
  className = ''
}) => {
  // Calculate percentages for the pie chart
  const totalAmount = loanAmount + totalInterest;
  const principalPercentage = (loanAmount / totalAmount) * 100;
  const interestPercentage = (totalInterest / totalAmount) * 100;
  
  // Format currency
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  return (
    <div className={`${className}`}>
      <h3 className="text-lg font-semibold mb-4">Payment Breakdown</h3>
      
      {/* SVG Pie Chart */}
      <div className="flex justify-center mb-6">
        <svg width="200" height="200" viewBox="0 0 100 100">
          {/* Principal slice */}
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="transparent"
            stroke="#4299e1" // Blue color for principal
            strokeWidth="10"
            strokeDasharray={`${principalPercentage * 2.83} ${interestPercentage * 2.83}`}
            strokeDashoffset="0"
          />
          
          {/* Interest slice */}
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="transparent"
            stroke="#f56565" // Red color for interest
            strokeWidth="10"
            strokeDasharray={`${interestPercentage * 2.83} ${principalPercentage * 2.83}`}
            strokeDashoffset={`-${principalPercentage * 2.83}`}
            transform="rotate(-90 50 50)"
          />
          
          {/* Center text */}
          <text
            x="50"
            y="45"
            textAnchor="middle"
            fontSize="10"
            fontWeight="bold"
            fill="#2d3748"
          >
            Total
          </text>
          <text
            x="50"
            y="60"
            textAnchor="middle"
            fontSize="12"
            fontWeight="bold"
            fill="#2d3748"
          >
            {formatCurrency(totalAmount)}
          </text>
        </svg>
      </div>
      
      {/* Legend */}
      <div className="flex flex-col space-y-3">
        <div className="flex items-center">
          <div className="w-4 h-4 bg-blue-500 mr-2"></div>
          <div className="flex-1 text-sm">Principal</div>
          <div className="text-sm font-medium">
            {formatCurrency(loanAmount)} ({principalPercentage.toFixed(1)}%)
          </div>
        </div>
        
        <div className="flex items-center">
          <div className="w-4 h-4 bg-red-500 mr-2"></div>
          <div className="flex-1 text-sm">Interest</div>
          <div className="text-sm font-medium">
            {formatCurrency(totalInterest)} ({interestPercentage.toFixed(1)}%)
          </div>
        </div>
      </div>
    </div>
  );
};

export default MortgagePaymentChart;