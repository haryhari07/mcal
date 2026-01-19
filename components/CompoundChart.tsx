import { useEffect } from 'react';
import dynamic from 'next/dynamic';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip, Legend } from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';

// Dynamically import Chart.js components to avoid SSR issues
const DynamicBar = dynamic(
  () => import('react-chartjs-2').then((mod) => mod.Bar),
  { ssr: false }
);

const DynamicLine = dynamic(
  () => import('react-chartjs-2').then((mod) => mod.Line),
  { ssr: false }
);

// Register Chart.js components only on client-side
if (typeof window !== 'undefined') {
  ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    LineElement,
    PointElement,
    Title,
    Tooltip,
    Legend
  );
}

// Helper function for Indian currency formatting
const formatIndianCurrency = (amount: number): string => {
  if (amount >= 10000000) { // 1 crore or more
    return `₹${(amount / 10000000).toFixed(2)} Cr`;
  } else if (amount >= 100000) { // 1 lakh or more
    return `₹${(amount / 100000).toFixed(2)} L`;
  } else if (amount >= 1000) { // 1 thousand or more
    return `₹${(amount / 1000).toFixed(2)} K`;
  } else {
    return `₹${amount.toLocaleString('en-IN')}`;
  }
};

interface CompoundChartProps {
  yearlyData: any[];
  principal: number;
  totalContributions: number;
  totalInterest: number;
}

const CompoundChart: React.FC<CompoundChartProps> = ({ 
  yearlyData,
  principal,
  totalContributions,
  totalInterest
}) => {
  const labels = yearlyData.map(data => `Year ${data.year}`);
  
  // Calculate cumulative data for stacked bar chart
  let cumulativeContributions = 0;
  let cumulativeInterest = 0;
  
  const chartData = {
    labels,
    datasets: [
      {
        label: 'Principal Amount',
        data: yearlyData.map(() => principal),
        backgroundColor: '#3B82F6', // Blue
        borderColor: '#2563EB',
        borderWidth: 1,
      },
      {
        label: 'Additional Contributions',
        data: yearlyData.map((data, index) => {
          // Calculate additional contributions (excluding principal for year 1)
          const additionalContrib = data.year === 1 ? 
            Math.max(0, data.contributions - principal) : 
            data.contributions;
          cumulativeContributions += additionalContrib;
          return cumulativeContributions;
        }),
        backgroundColor: '#10B981', // Green
        borderColor: '#059669',
        borderWidth: 1,
      },
      {
        label: 'Interest Earned',
        data: yearlyData.map((data, index) => {
          cumulativeInterest += data.interest;
          return cumulativeInterest;
        }),
        backgroundColor: '#F59E0B', // Amber
        borderColor: '#D97706',
        borderWidth: 1,
      },
    ],
  };
  
  const options = {
    plugins: {
      title: {
        display: true,
        text: 'Investment Growth Over Time',
        font: {
          size: 16,
          weight: 'bold' as const,
        },
        color: '#1F2937',
      },
      legend: {
        display: true,
        position: 'top' as const,
        labels: {
          usePointStyle: true,
          padding: 20,
          font: {
            size: 12,
          },
        },
      },
      tooltip: {
        mode: 'index' as const,
        intersect: false,
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        titleColor: '#fff',
        bodyColor: '#fff',
        borderColor: '#374151',
        borderWidth: 1,
        callbacks: {
          label: function(context: any) {
            let label = context.dataset.label || '';
            if (label) {
              label += ': ';
            }
            if (context.parsed.y !== null) {
              label += formatIndianCurrency(context.parsed.y);
            }
            return label;
          },
          afterBody: function(tooltipItems: any[]) {
            const yearIndex = tooltipItems[0].dataIndex;
            const yearData = yearlyData[yearIndex];
            return [
              '',
              `Total Balance: ${formatIndianCurrency(yearData.amount)}`,
              `Year ${yearData.year} Interest: ${formatIndianCurrency(yearData.interest)}`
            ];
          }
        }
      }
    },
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      x: {
        stacked: true,
        grid: {
          display: false,
        },
        ticks: {
          color: '#6B7280',
          font: {
            size: 11,
          },
        },
      },
      y: {
        stacked: true,
        grid: {
          color: '#E5E7EB',
          lineWidth: 1,
        },
        ticks: {
          color: '#6B7280',
          font: {
            size: 11,
          },
          callback: function(value: any) {
            return formatIndianCurrency(value);
          }
        },
        title: {
          display: true,
          text: 'Amount (₹)',
          color: '#374151',
          font: {
            size: 12,
            weight: 'bold' as const,
          },
        },
      },
    },
  };

  return (
    <div className="w-full bg-white rounded-lg shadow-sm border border-gray-200 p-4">
      <div className="h-80 w-full">
        {typeof window !== 'undefined' && (
          <DynamicBar data={chartData} options={options} />
        )}
      </div>
      
      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4 mt-6">
        <div className="bg-blue-50 rounded-lg p-3 text-center">
          <div className="text-sm font-medium text-blue-600">Principal</div>
          <div className="text-lg font-bold text-blue-800">{formatIndianCurrency(principal)}</div>
        </div>
        <div className="bg-green-50 rounded-lg p-3 text-center">
          <div className="text-sm font-medium text-green-600">Total Contributions</div>
          <div className="text-lg font-bold text-green-800">{formatIndianCurrency(totalContributions - principal)}</div>
        </div>
        <div className="bg-amber-50 rounded-lg p-3 text-center">
          <div className="text-sm font-medium text-amber-600">Interest Earned</div>
          <div className="text-lg font-bold text-amber-800">{formatIndianCurrency(totalInterest)}</div>
        </div>
      </div>
    </div>
  );
};

export default CompoundChart;