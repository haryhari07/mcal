import React, { useEffect, useRef } from 'react';

interface AmortizationEntry {
  paymentNumber: number;
  paymentAmount: number;
  principalPayment: number;
  interestPayment: number;
  remainingBalance: number;
}

interface MortgageAmortizationChartProps {
  schedule: AmortizationEntry[];
  className?: string;
}

const MortgageAmortizationChart: React.FC<MortgageAmortizationChartProps> = ({ 
  schedule, 
  className = '' 
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Format currency for display
  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  useEffect(() => {
    if (!canvasRef.current || !schedule.length) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Set dimensions
    const margin = { top: 40, right: 30, bottom: 60, left: 80 };
    const width = canvas.width - margin.left - margin.right;
    const height = canvas.height - margin.top - margin.bottom;

    // Calculate max values for scaling
    const maxPayment = Math.max(...schedule.map(entry => entry.paymentAmount));
    const maxYear = Math.ceil(schedule.length / 12);

    // Define scales
    const xScale = width / maxYear;
    const yScale = height / maxPayment;

    // Draw axes
    ctx.beginPath();
    ctx.moveTo(margin.left, margin.top);
    ctx.lineTo(margin.left, margin.top + height);
    ctx.lineTo(margin.left + width, margin.top + height);
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Draw y-axis labels (payment amounts)
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#333';
    ctx.font = '12px Arial';

    const yTickCount = 5;
    for (let i = 0; i <= yTickCount; i++) {
      const value = maxPayment * (1 - i / yTickCount);
      const y = margin.top + (i / yTickCount) * height;
      
      ctx.beginPath();
      ctx.moveTo(margin.left - 5, y);
      ctx.lineTo(margin.left, y);
      ctx.stroke();
      
      ctx.fillText(formatCurrency(value), margin.left - 10, y);
    }

    // Draw x-axis labels (years)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    
    const xTickCount = Math.min(maxYear, 15); // Limit to 15 ticks for readability
    const xTickInterval = Math.ceil(maxYear / xTickCount);
    
    for (let i = 0; i <= maxYear; i += xTickInterval) {
      const x = margin.left + (i / maxYear) * width;
      
      ctx.beginPath();
      ctx.moveTo(x, margin.top + height);
      ctx.lineTo(x, margin.top + height + 5);
      ctx.stroke();
      
      ctx.fillText(`Year ${i}`, x, margin.top + height + 10);
    }

    // Draw title
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px Arial';
    ctx.fillText('Mortgage Amortization Schedule', canvas.width / 2, 20);

    // Group data by year for the stacked bar chart
    const yearlyData: { principal: number; interest: number }[] = [];
    
    for (let i = 0; i < maxYear; i++) {
      const yearEntries = schedule.slice(i * 12, (i + 1) * 12);
      const principalSum = yearEntries.reduce((sum, entry) => sum + entry.principalPayment, 0);
      const interestSum = yearEntries.reduce((sum, entry) => sum + entry.interestPayment, 0);
      
      yearlyData.push({ principal: principalSum, interest: interestSum });
    }

    // Draw stacked bar chart
    const barWidth = (width / maxYear) * 0.7;
    
    yearlyData.forEach((data, i) => {
      const x = margin.left + (i + 0.5) * (width / maxYear) - barWidth / 2;
      
      // Interest portion (bottom)
      const interestHeight = data.interest * yScale;
      ctx.fillStyle = '#FF6B6B'; // Red for interest
      ctx.fillRect(x, margin.top + height - interestHeight, barWidth, interestHeight);
      
      // Principal portion (top)
      const principalHeight = data.principal * yScale;
      ctx.fillStyle = '#4CAF50'; // Green for principal
      ctx.fillRect(x, margin.top + height - interestHeight - principalHeight, barWidth, principalHeight);
    });

    // Draw legend
    const legendX = margin.left + width - 150;
    const legendY = margin.top + 20;
    
    // Principal box
    ctx.fillStyle = '#4CAF50';
    ctx.fillRect(legendX, legendY, 15, 15);
    ctx.fillStyle = '#333';
    ctx.textAlign = 'left';
    ctx.font = '12px Arial';
    ctx.fillText('Principal', legendX + 25, legendY + 7.5);
    
    // Interest box
    ctx.fillStyle = '#FF6B6B';
    ctx.fillRect(legendX, legendY + 25, 15, 15);
    ctx.fillStyle = '#333';
    ctx.fillText('Interest', legendX + 25, legendY + 32.5);

  }, [schedule]);

  return (
    <div className={`bg-white p-4 rounded-lg shadow-sm ${className}`}>
      <canvas 
        ref={canvasRef} 
        width={800} 
        height={400} 
        className="w-full h-auto"
      />
      <div className="mt-4 text-sm text-gray-600">
        <p>This chart shows how your mortgage payments are distributed between principal and interest over the life of your loan. In the early years, most of your payment goes toward interest, while in later years, more goes toward principal.</p>
      </div>
    </div>
  );
};

export default MortgageAmortizationChart;