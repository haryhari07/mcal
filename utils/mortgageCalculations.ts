/**
 * Utility functions for mortgage calculations
 */

/**
 * Calculate monthly mortgage payment
 * @param loanAmount Principal loan amount
 * @param annualInterestRate Annual interest rate (as a percentage)
 * @param loanTermYears Loan term in years
 * @returns Monthly payment amount
 */
export const calculateMonthlyPayment = (
  loanAmount: number,
  annualInterestRate: number,
  loanTermYears: number
): number => {
  // Convert annual interest rate to monthly
  const monthlyInterestRate = annualInterestRate / 100 / 12;
  
  // Convert loan term to months
  const loanTermMonths = loanTermYears * 12;
  
  // Calculate monthly payment using the mortgage formula
  // M = P [ r(1+r)^n ] / [ (1+r)^n - 1 ]
  // Where:
  // M = monthly payment
  // P = principal (loan amount)
  // r = monthly interest rate
  // n = number of payments (loan term in months)
  
  // Handle edge case of 0% interest rate
  if (monthlyInterestRate === 0) {
    return loanAmount / loanTermMonths;
  }
  
  const payment = loanAmount * 
    (monthlyInterestRate * Math.pow(1 + monthlyInterestRate, loanTermMonths)) / 
    (Math.pow(1 + monthlyInterestRate, loanTermMonths) - 1);
  
  return parseFloat(payment.toFixed(2));
};

/**
 * Calculate total payment over the life of the loan
 * @param monthlyPayment Monthly payment amount
 * @param loanTermYears Loan term in years
 * @returns Total payment amount
 */
export const calculateTotalPayment = (
  monthlyPayment: number,
  loanTermYears: number
): number => {
  const totalPayment = monthlyPayment * loanTermYears * 12;
  return parseFloat(totalPayment.toFixed(2));
};

/**
 * Calculate total interest paid over the life of the loan
 * @param totalPayment Total payment amount
 * @param loanAmount Principal loan amount
 * @returns Total interest amount
 */
export const calculateTotalInterest = (
  totalPayment: number,
  loanAmount: number
): number => {
  const totalInterest = totalPayment - loanAmount;
  return parseFloat(totalInterest.toFixed(2));
};

/**
 * Generate amortization schedule
 * @param loanAmount Principal loan amount
 * @param annualInterestRate Annual interest rate (as a percentage)
 * @param loanTermYears Loan term in years
 * @param monthlyPayment Monthly payment amount
 * @param showFullSchedule Whether to show the full schedule or just key periods
 * @returns Array of payment periods with details
 */
export const generateAmortizationSchedule = (
  loanAmount: number,
  annualInterestRate: number,
  loanTermYears: number,
  monthlyPayment: number,
  showFullSchedule: boolean = false
): Array<{
  period: number;
  payment: number;
  principal: number;
  interest: number;
  balance: number;
}> => {
  // Convert annual interest rate to monthly
  const monthlyInterestRate = annualInterestRate / 100 / 12;
  
  // Convert loan term to months
  const loanTermMonths = loanTermYears * 12;
  
  let balance = loanAmount;
  let schedule = [];
  
  for (let i = 1; i <= loanTermMonths; i++) {
    // Calculate interest for this period
    const interestPayment = balance * monthlyInterestRate;
    
    // Calculate principal for this period
    const principalPayment = monthlyPayment - interestPayment;
    
    // Update remaining balance
    balance -= principalPayment;
    
    // Ensure balance doesn't go below zero due to rounding
    const adjustedBalance = balance > 0 ? parseFloat(balance.toFixed(2)) : 0;
    
    // Add to schedule
    const paymentDetails = {
      period: i,
      payment: parseFloat(monthlyPayment.toFixed(2)),
      principal: parseFloat(principalPayment.toFixed(2)),
      interest: parseFloat(interestPayment.toFixed(2)),
      balance: adjustedBalance
    };
    
    // Only show first 12 months, last 12 months, and every 12th month in between
    // unless showFullSchedule is true
    if (showFullSchedule || 
        i <= 12 || 
        i > loanTermMonths - 12 || 
        i % 12 === 0) {
      schedule.push(paymentDetails);
    }
  }
  
  return schedule;
};

/**
 * Calculate the down payment amount based on percentage
 * @param totalPrice Total property price
 * @param downPaymentPercent Down payment percentage
 * @returns Down payment amount
 */
export const calculateDownPaymentAmount = (
  totalPrice: number,
  downPaymentPercent: number
): number => {
  return parseFloat((totalPrice * (downPaymentPercent / 100)).toFixed(2));
};

/**
 * Calculate the down payment percentage based on amount
 * @param downPaymentAmount Down payment amount
 * @param totalPrice Total property price
 * @returns Down payment percentage
 */
export const calculateDownPaymentPercent = (
  downPaymentAmount: number,
  totalPrice: number
): number => {
  return parseFloat(((downPaymentAmount / totalPrice) * 100).toFixed(2));
};

/**
 * Calculate the loan amount based on total price and down payment
 * @param totalPrice Total property price
 * @param downPaymentAmount Down payment amount
 * @returns Loan amount
 */
export const calculateLoanAmount = (
  totalPrice: number,
  downPaymentAmount: number
): number => {
  return parseFloat((totalPrice - downPaymentAmount).toFixed(2));
};

/**
 * Format a number as currency
 * @param value Number to format
 * @param locale Locale for formatting (default: 'en-US')
 * @param currency Currency code (default: 'USD')
 * @returns Formatted currency string
 */
export const formatCurrency = (
  value: number,
  locale: string = 'en-US',
  currency: string = 'USD'
): string => {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
};

/**
 * Calculate the total cost of a property
 * @param loanAmount Loan amount
 * @param downPaymentAmount Down payment amount
 * @returns Total property cost
 */
export const calculateTotalPropertyCost = (
  loanAmount: number,
  downPaymentAmount: number
): number => {
  return parseFloat((loanAmount + downPaymentAmount).toFixed(2));
};

/**
 * Calculate monthly payment for different payment frequencies
 * @param monthlyPayment Standard monthly payment
 * @param frequency Payment frequency ('monthly', 'biweekly', or 'weekly')
 * @returns Payment amount for the specified frequency
 */
export const calculatePaymentByFrequency = (
  monthlyPayment: number,
  frequency: 'monthly' | 'biweekly' | 'weekly'
): number => {
  switch (frequency) {
    case 'biweekly':
      // Biweekly is monthly payment * 12 / 26 (26 payments per year)
      return parseFloat(((monthlyPayment * 12) / 26).toFixed(2));
    case 'weekly':
      // Weekly is monthly payment * 12 / 52 (52 payments per year)
      return parseFloat(((monthlyPayment * 12) / 52).toFixed(2));
    case 'monthly':
    default:
      return monthlyPayment;
  }
};

/**
 * Calculate the annual percentage rate (APR) including fees
 * @param loanAmount Principal loan amount
 * @param annualInterestRate Annual interest rate (as a percentage)
 * @param loanTermYears Loan term in years
 * @param fees Total fees amount
 * @returns APR as a percentage
 */
export const calculateAPR = (
  loanAmount: number,
  annualInterestRate: number,
  loanTermYears: number,
  fees: number
): number => {
  // Simple APR calculation (not exact but a good approximation)
  const effectiveLoanAmount = loanAmount - fees;
  const totalInterest = calculateTotalInterest(
    calculateTotalPayment(
      calculateMonthlyPayment(loanAmount, annualInterestRate, loanTermYears),
      loanTermYears
    ),
    loanAmount
  );
  
  // APR = (Total interest + fees) / (Effective loan amount * loan term) * 100
  const apr = ((totalInterest + fees) / (effectiveLoanAmount * loanTermYears)) * 100;
  
  return parseFloat(apr.toFixed(2));
};