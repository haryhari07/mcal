import React from 'react';
import dynamic from 'next/dynamic';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';

// Register Chart.js components
if (typeof window !== 'undefined') {
  ChartJS.register(ArcElement, Tooltip, Legend);
}

// Dynamically import Pie chart component to avoid SSR issues
const Pie = dynamic(
  () => import('react-chartjs-2').then(mod => mod.Pie),
  { ssr: false }
);

interface CalorieChartProps {
  proteinCalories: number;
  carbCalories: number;
  fatCalories: number;
}

const CalorieChart: React.FC<CalorieChartProps> = ({ 
  proteinCalories, 
  carbCalories, 
  fatCalories 
}) => {
  const data = {
    labels: ['Protein', 'Carbohydrates', 'Fat'],
    datasets: [
      {
        data: [proteinCalories, carbCalories, fatCalories],
        backgroundColor: [
          'rgba(75, 192, 192, 0.6)',
          'rgba(255, 206, 86, 0.6)',
          'rgba(255, 99, 132, 0.6)',
        ],
        borderColor: [
          'rgba(75, 192, 192, 1)',
          'rgba(255, 206, 86, 1)',
          'rgba(255, 99, 132, 1)',
        ],
        borderWidth: 1,
      },
    ],
  };

  const options = {
    responsive: true,
    plugins: {
      legend: {
        position: 'bottom' as const,
        labels: {
          font: {
            size: 14,
          },
        },
      },
      tooltip: {
        callbacks: {
          label: function(context: any) {
            const label = context.label || '';
            const value = context.raw || 0;
            const total = context.dataset.data.reduce((a: number, b: number) => a + b, 0);
            const percentage = Math.round((value / total) * 100);
            return `${label}: ${value} calories (${percentage}%)`;
          }
        }
      }
    },
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-4">
      <h3 className="text-lg font-medium text-gray-700 mb-4 text-center">Calorie Distribution</h3>
      <div className="max-w-xs mx-auto">
        <Pie data={data} options={options} />
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
        <div className="bg-blue-50 p-2 rounded">
          <div className="font-medium">Protein</div>
          <div>{proteinCalories} cal</div>
        </div>
        <div className="bg-yellow-50 p-2 rounded">
          <div className="font-medium">Carbs</div>
          <div>{carbCalories} cal</div>
        </div>
        <div className="bg-red-50 p-2 rounded">
          <div className="font-medium">Fat</div>
          <div>{fatCalories} cal</div>
        </div>
      </div>
    </div>
  );
};

export default CalorieChart;