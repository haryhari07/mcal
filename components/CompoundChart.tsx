import { useEffect } from 'react';
import dynamic from 'next/dynamic';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
import { Bar } from 'react-chartjs-2';

// Dynamically import Chart.js components to avoid SSR issues
const DynamicBar = dynamic(
  () => import('react-chartjs-2').then((mod) => mod.Bar),
  { ssr: false }
);

// Register Chart.js components only on client-side
if (typeof window !== 'undefined') {
  ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend
  );
}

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
  
  const chartData = {
    labels,
    datasets: [
      {
        label: 'Principal',
        data: yearlyData.map(() => principal),
        backgroundColor: 'rgba(53, 162, 235, 0.5)',
      },
      {
        label: 'Contributions',
        data: yearlyData.map((data, index) => {
          // Calculate cumulative contributions up to this year
          const contributionsUpToYear = yearlyData
            .slice(0, index + 1)
            .reduce((sum, yearData) => sum + (yearData.contributions - (yearData.year === 1 ? principal : 0)), 0);
          return contributionsUpToYear;
        }),
        backgroundColor: 'rgba(75, 192, 192, 0.5)',
      },
      {
        label: 'Interest',
        data: yearlyData.map((data, index) => {
          // Calculate cumulative interest up to this year
          const interestUpToYear = yearlyData
            .slice(0, index + 1)
            .reduce((sum, yearData) => sum + yearData.interest, 0);
          return interestUpToYear;
        }),
        backgroundColor: 'rgba(153, 102, 255, 0.5)',
      },
    ],
  };
  
  const options = {
    plugins: {
      title: {
        display: true,
        text: 'Compound Interest Growth Over Time',
      },
      tooltip: {
        callbacks: {
          label: function(context: any) {
            let label = context.dataset.label || '';
            if (label) {
              label += ': ';
            }
            if (context.parsed.y !== null) {
              label += new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(context.parsed.y);
            }
            return label;
          }
        }
      }
    },
    responsive: true,
    scales: {
      x: {
        stacked: true,
      },
      y: {
        stacked: true,
        ticks: {
          callback: function(value: any) {
            return new Intl.NumberFormat('en-US', { 
              style: 'currency', 
              currency: 'USD',
              maximumSignificantDigits: 3
            }).format(value);
          }
        }
      },
    },
  };

  // Summary data for the pie chart
  const summaryData = {
    labels: ['Principal', 'Additional Contributions', 'Interest'],
    datasets: [
      {
        data: [principal, totalContributions, totalInterest],
        backgroundColor: [
          'rgba(53, 162, 235, 0.5)',
          'rgba(75, 192, 192, 0.5)',
          'rgba(153, 102, 255, 0.5)',
        ],
        borderColor: [
          'rgba(53, 162, 235, 1)',
          'rgba(75, 192, 192, 1)',
          'rgba(153, 102, 255, 1)',
        ],
        borderWidth: 1,
      },
    ],
  };

  return (
    <div className="w-full h-full">
      {typeof window !== 'undefined' && (
        <DynamicBar data={chartData} options={options} />
      )}
    </div>
  );
};

export default CompoundChart;