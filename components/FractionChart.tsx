import React from 'react';
import dynamic from 'next/dynamic';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement } from 'chart.js';

// Register Chart.js components
if (typeof window !== 'undefined') {
  ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement);
}

// Dynamically import Bar chart component to avoid SSR issues
const Bar = dynamic(
  () => import('react-chartjs-2').then(mod => mod.Bar),
  { ssr: false }
);

interface FractionChartProps {
  numerator1: number;
  denominator1: number;
  numerator2: number;
  denominator2: number;
  resultNumerator: number;
  resultDenominator: number;
  operation: string;
}

const FractionChart: React.FC<FractionChartProps> = ({
  numerator1,
  denominator1,
  numerator2,
  denominator2,
  resultNumerator,
  resultDenominator,
  operation
}) => {
  // Convert fractions to decimals for visualization
  const fraction1 = numerator1 / denominator1;
  const fraction2 = numerator2 / denominator2;
  const result = resultNumerator / resultDenominator;

  // Format operation symbol for display
  const getOperationSymbol = () => {
    switch (operation) {
      case 'add': return '+';
      case 'subtract': return '-';
      case 'multiply': return '×';
      case 'divide': return '÷';
      default: return '+';
    }
  };

  // Format fractions for display
  const formatFraction = (numerator: number, denominator: number) => {
    return denominator === 1 ? `${numerator}` : `${numerator}/${denominator}`;
  };

  // Chart data
  const chartData = {
    labels: [
      `Fraction 1: ${formatFraction(numerator1, denominator1)}`,
      `Fraction 2: ${formatFraction(numerator2, denominator2)}`,
      `Result: ${formatFraction(resultNumerator, resultDenominator)}`
    ],
    datasets: [
      {
        label: 'Decimal Value',
        data: [fraction1, fraction2, result],
        backgroundColor: [
          'rgba(54, 162, 235, 0.6)',
          'rgba(255, 99, 132, 0.6)',
          'rgba(75, 192, 192, 0.6)',
        ],
        borderColor: [
          'rgba(54, 162, 235, 1)',
          'rgba(255, 99, 132, 1)',
          'rgba(75, 192, 192, 1)',
        ],
        borderWidth: 1,
      },
    ],
  };

  // Chart options
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      y: {
        beginAtZero: true,
        title: {
          display: true,
          text: 'Decimal Value'
        }
      }
    },
    plugins: {
      tooltip: {
        callbacks: {
          label: function(context: any) {
            const value = context.raw;
            return `Decimal: ${value.toFixed(4)}`;
          }
        }
      },
      legend: {
        display: false
      }
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-4">
      <div className="flex justify-center items-center mb-4 text-xl font-medium">
        <span>{formatFraction(numerator1, denominator1)}</span>
        <span className="mx-2">{getOperationSymbol()}</span>
        <span>{formatFraction(numerator2, denominator2)}</span>
        <span className="mx-2">=</span>
        <span>{formatFraction(resultNumerator, resultDenominator)}</span>
      </div>
      
      <div className="h-64">
        <Bar data={chartData} options={chartOptions} />
      </div>
      
      <div className="mt-4 text-sm text-gray-600">
        <p className="text-center">
          This chart visualizes the decimal values of each fraction and the result.
        </p>
      </div>
    </div>
  );
};

export default FractionChart;