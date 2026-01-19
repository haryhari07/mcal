import { useState, useEffect, useRef } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { GetStaticProps } from 'next';
import { FiPrinter, FiSave, FiShare2, FiBookmark, FiTrendingUp, FiPlus, FiTrash2, FiEdit3, FiBarChart } from 'react-icons/fi';
import { useAuth } from '../../contexts/AuthContext';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import Breadcrumb from '../../components/Breadcrumb';
import RelatedCalculators from '../../components/RelatedCalculators';
import SavedCalculations, { SavedCalculationsRef } from '../../components/SavedCalculations';
import { Calculator } from '../../types';
import calculatorsData from '../../data/calculators.json';
import { getCategoriesWithCounts } from '../../utils/categories';
import { getPopularCalculators } from '../../utils/search';
import { getCalculatorBreadcrumbs } from '../../utils/navigation';

interface BodyCompositionEntry {
  id: string;
  date: string;
  weight: number;
  bodyFat: number;
  muscleMass: number;
  notes?: string;
}

interface BodyCompositionTrackerProps {
  calculator: Calculator;
  relatedCalculators: Calculator[];
  popularCalculators: Calculator[];
}

const BodyCompositionTracker = ({ calculator, relatedCalculators, popularCalculators }: BodyCompositionTrackerProps) => {
  // Auth and router hooks
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();
  
  // State for entries
  const [entries, setEntries] = useState<BodyCompositionEntry[]>([]);
  const [editingEntry, setEditingEntry] = useState<BodyCompositionEntry | null>(null);
  
  // State for new entry form
  const [newEntry, setNewEntry] = useState<Partial<BodyCompositionEntry>>({
    date: new Date().toISOString().split('T')[0],
    weight: 0,
    bodyFat: 0,
    muscleMass: 0,
    notes: ''
  });

  // State for units
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lbs'>('kg');
  
  // State for analysis
  const [showAnalysis, setShowAnalysis] = useState<boolean>(false);
  const [analysisResults, setAnalysisResults] = useState<any>(null);
  
  // Refs for saved calculations
  const savedCalculationsRef = useRef<SavedCalculationsRef>(null);

  // Convert weight between units
  const convertWeight = (weight: number, from: 'kg' | 'lbs', to: 'kg' | 'lbs') => {
    if (from === to) return weight;
    if (from === 'kg' && to === 'lbs') return weight * 2.20462;
    if (from === 'lbs' && to === 'kg') return weight / 2.20462;
    return weight;
  };

  // Add new entry
  const addEntry = () => {
    if (!newEntry.weight || !newEntry.bodyFat || !newEntry.muscleMass || !newEntry.date) {
      alert('Please fill in all required fields');
      return;
    }

    const entry: BodyCompositionEntry = {
      id: Date.now().toString(),
      date: newEntry.date!,
      weight: newEntry.weight!,
      bodyFat: newEntry.bodyFat!,
      muscleMass: newEntry.muscleMass!,
      notes: newEntry.notes || ''
    };

    setEntries(prev => [...prev, entry].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()));
    setNewEntry({
      date: new Date().toISOString().split('T')[0],
      weight: 0,
      bodyFat: 0,
      muscleMass: 0,
      notes: ''
    });
  };

  // Edit entry
  const startEditEntry = (entry: BodyCompositionEntry) => {
    setEditingEntry({ ...entry });
  };

  const saveEditEntry = () => {
    if (!editingEntry) return;

    setEntries(prev => 
      prev.map(entry => 
        entry.id === editingEntry.id ? editingEntry : entry
      ).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    );
    setEditingEntry(null);
  };

  const cancelEditEntry = () => {
    setEditingEntry(null);
  };

  // Delete entry
  const deleteEntry = (id: string) => {
    if (confirm('Are you sure you want to delete this entry?')) {
      setEntries(prev => prev.filter(entry => entry.id !== id));
    }
  };

  // Calculate progress analysis
  const calculateProgress = () => {
    if (entries.length < 2) {
      alert('You need at least 2 entries to analyze progress');
      return;
    }

    const sortedEntries = [...entries].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    const firstEntry = sortedEntries[0];
    const lastEntry = sortedEntries[sortedEntries.length - 1];
    
    const weightChange = lastEntry.weight - firstEntry.weight;
    const bodyFatChange = lastEntry.bodyFat - firstEntry.bodyFat;
    const muscleMassChange = lastEntry.muscleMass - firstEntry.muscleMass;
    
    const daysBetween = Math.ceil((new Date(lastEntry.date).getTime() - new Date(firstEntry.date).getTime()) / (1000 * 60 * 60 * 24));
    const weeksBetween = daysBetween / 7;
    
    // Calculate trends
    const weightTrend = weightChange / weeksBetween;
    const bodyFatTrend = bodyFatChange / weeksBetween;
    const muscleMassTrend = muscleMassChange / weeksBetween;
    
    // Calculate body composition changes
    const fatMassChange = (lastEntry.weight * lastEntry.bodyFat / 100) - (firstEntry.weight * firstEntry.bodyFat / 100);
    const leanMassChange = weightChange - fatMassChange;
    
    // Determine progress quality
    let progressQuality = 'neutral';
    if (muscleMassChange > 0 && bodyFatChange < 0) {
      progressQuality = 'excellent';
    } else if (muscleMassChange > 0 || bodyFatChange < 0) {
      progressQuality = 'good';
    } else if (muscleMassChange < 0 && bodyFatChange > 0) {
      progressQuality = 'concerning';
    }

    const analysis = {
      timeframe: {
        days: daysBetween,
        weeks: weeksBetween.toFixed(1)
      },
      changes: {
        weight: weightChange,
        bodyFat: bodyFatChange,
        muscleMass: muscleMassChange,
        fatMass: fatMassChange,
        leanMass: leanMassChange
      },
      trends: {
        weightPerWeek: weightTrend,
        bodyFatPerWeek: bodyFatTrend,
        muscleMassPerWeek: muscleMassTrend
      },
      progressQuality,
      recommendations: getRecommendations(progressQuality, weightChange, bodyFatChange, muscleMassChange)
    };

    setAnalysisResults(analysis);
    setShowAnalysis(true);
  };

  // Get recommendations based on progress
  const getRecommendations = (quality: string, weightChange: number, bodyFatChange: number, muscleMassChange: number) => {
    const recommendations: string[] = [];

    if (quality === 'excellent') {
      recommendations.push('Excellent progress! You\'re gaining muscle while losing fat.');
      recommendations.push('Continue your current training and nutrition plan.');
    } else if (quality === 'good') {
      if (muscleMassChange > 0) {
        recommendations.push('Good muscle gain! Consider optimizing nutrition to reduce body fat.');
      }
      if (bodyFatChange < 0) {
        recommendations.push('Great fat loss! Focus on strength training to preserve/build muscle.');
      }
    } else if (quality === 'concerning') {
      recommendations.push('Consider reviewing your training and nutrition plan.');
      if (muscleMassChange < 0) {
        recommendations.push('Focus on resistance training and adequate protein intake.');
      }
      if (bodyFatChange > 0) {
        recommendations.push('Consider creating a moderate caloric deficit through diet and exercise.');
      }
    }

    if (Math.abs(weightChange) > 1 * (analysisResults?.timeframe.weeks || 1)) {
      recommendations.push('Weight change is quite rapid. Consider adjusting your approach for sustainable results.');
    }

    return recommendations;
  };

  // Get progress color
  const getProgressColor = (value: number, isBodyFat: boolean = false) => {
    if (isBodyFat) {
      if (value < 0) return 'text-green-600';
      if (value > 0) return 'text-red-600';
      return 'text-gray-600';
    } else {
      if (value > 0) return 'text-green-600';
      if (value < 0) return 'text-red-600';
      return 'text-gray-600';
    }
  };

  // Print functionality
  const handlePrint = () => {
    window.print();
  };

  // Share functionality
  const handleShare = async () => {
    const url = window.location.href;
    const title = 'Body Composition Progress Tracker';
    const text = 'Check out this Body Composition Progress Tracker';

    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
      } catch (error) {
        console.log('Error sharing:', error);
        fallbackShare(url);
      }
    } else {
      fallbackShare(url);
    }
  };

  const fallbackShare = (url: string) => {
    navigator.clipboard.writeText(url).then(() => {
      alert('Link copied to clipboard!');
    }).catch(() => {
      alert(`Share this link: ${url}`);
    });
  };

  // Save functionality
  const handleSave = async () => {
    if (entries.length === 0) {
      alert('Please add at least one entry before saving');
      return;
    }

    // Get token from localStorage first
    const token = localStorage.getItem('authToken');
    
    // Check if user is authenticated - check both context and token
    if (!isAuthenticated || !user || !token) {
      // Redirect to login page
      router.push('/signin?redirect=' + encodeURIComponent(router.asPath));
      return;
    }

    try {
      const calculationData = {
        date: new Date().toISOString(),
        entries,
        weightUnit,
        analysisResults,
        totalEntries: entries.length
      };

      const response = await fetch('/api/calculations/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          calculatorType: 'body-composition-progress-tracker',
          calculationData,
          title: `Body Composition Progress (${entries.length} entries)`
        })
      });

      const result = await response.json();

      if (response.ok) {
        alert('Progress data saved successfully!');
        // Refresh the saved calculations list
        if (savedCalculationsRef.current) {
          savedCalculationsRef.current.refresh();
        }
      } else {
        if (response.status === 401) {
          router.push('/signin?redirect=' + encodeURIComponent(router.asPath));
        } else {
          alert(result.error || 'Failed to save progress data');
        }
      }
    } catch (error) {
      console.error('Error saving calculation:', error);
      alert('Failed to save progress data');
    }
  };

  // Load saved calculation
  const handleLoadSavedCalculation = (data: any) => {
    if (data.entries) {
      setEntries(data.entries);
    }
    if (data.weightUnit) {
      setWeightUnit(data.weightUnit);
    }
    if (data.analysisResults) {
      setAnalysisResults(data.analysisResults);
      setShowAnalysis(true);
    }
  };

  // Refs for the result section
  const resultRef = useRef<HTMLDivElement>(null);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>Body Composition Progress Tracker | Modern Calculator</title>
        <meta name="description" content="Track your body composition progress over time. Monitor weight, body fat, and muscle mass changes with detailed analysis and trends." />
        <meta name="keywords" content="body composition tracker, progress tracker, weight tracking, body fat tracking, muscle mass tracking, fitness progress" />
        <link rel="canonical" href="https://calculatorhub.com/calculator/body-composition-progress-tracker" />
        <link rel="icon" href="/favicon.svg" />
      </Head>

      <Header calculators={calculatorsData as Calculator[]} />

      <main className="flex-grow pt-24 pb-16">
        <div className="container-custom">
          {/* Breadcrumb Navigation */}
          <Breadcrumb 
            items={getCalculatorBreadcrumbs('body-composition-progress-tracker')} 
          />

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Left Column - Calculator UI */}
            <div className="w-full lg:w-2/3">
              <h1 className="text-3xl md:text-4xl font-bold mb-6">Body Composition Progress Tracker</h1>

              {/* Calculator Card */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8 relative">
                <div className="absolute top-4 right-4">
                  <button 
                    onClick={handleSave}
                    className="text-neutral-400 hover:text-primary transition-colors"
                    aria-label="Save this calculation"
                    disabled={entries.length === 0}
                  >
                    <FiBookmark className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-6">
                  <p className="text-neutral-600 mb-6">
                    Track your body composition changes over time. Monitor weight, body fat percentage, and muscle mass to see your fitness progress and identify trends.
                  </p>

                  {/* Unit Tabs */}
                  <div className="border-b border-neutral-200 mb-6">
                    <div className="flex">
                      <button
                        className={`px-4 py-3 text-sm font-medium ${weightUnit === 'kg' ? 'text-primary border-b-2 border-primary' : 'text-neutral-600 hover:text-primary'}`}
                        onClick={() => setWeightUnit('kg')}
                      >
                        Metric (kg)
                      </button>
                      <button
                        className={`px-4 py-3 text-sm font-medium ${weightUnit === 'lbs' ? 'text-primary border-b-2 border-primary' : 'text-neutral-600 hover:text-primary'}`}
                        onClick={() => setWeightUnit('lbs')}
                      >
                        Imperial (lbs)
                      </button>
                    </div>
                  </div>

                  {/* Add New Entry Form */}
                  <div className="bg-neutral-50 p-6 rounded-lg border border-neutral-200 mb-6">
                    <h3 className="text-lg font-semibold mb-4 flex items-center text-neutral-900">
                      <FiPlus className="mr-2 text-primary" />
                      Add New Entry
                    </h3>
                  
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                      <div>
                        <label className="block text-sm font-medium text-neutral-700 mb-2">
                          Date *
                        </label>
                        <input
                          type="date"
                          value={newEntry.date || ''}
                          onChange={(e) => setNewEntry(prev => ({ ...prev, date: e.target.value }))}
                          className="w-full px-3 py-2 border border-neutral-300 rounded focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-neutral-700 mb-2">
                          Weight ({weightUnit}) *
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="0.1"
                          value={newEntry.weight || ''}
                          onChange={(e) => setNewEntry(prev => ({ ...prev, weight: Number(e.target.value) }))}
                          className="w-full px-3 py-2 border border-neutral-300 rounded focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
                          placeholder="Enter weight"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-neutral-700 mb-2">
                          Body Fat (%) *
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="50"
                          step="0.1"
                        value={newEntry.bodyFat || ''}
                        onChange={(e) => setNewEntry(prev => ({ ...prev, bodyFat: Number(e.target.value) }))}
                        className="w-full px-3 py-2 border border-neutral-300 rounded focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
                        placeholder="Enter body fat %"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-2">
                        Muscle Mass ({weightUnit}) *
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.1"
                        value={newEntry.muscleMass || ''}
                        onChange={(e) => setNewEntry(prev => ({ ...prev, muscleMass: Number(e.target.value) }))}
                        className="w-full px-3 py-2 border border-neutral-300 rounded focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
                        placeholder="Enter muscle mass"
                        required
                      />
                    </div>
                  </div>

                  <div className="mb-4">
                    <label className="block text-sm font-medium text-neutral-700 mb-2">
                      Notes (optional)
                    </label>
                    <input
                      type="text"
                      value={newEntry.notes || ''}
                      onChange={(e) => setNewEntry(prev => ({ ...prev, notes: e.target.value }))}
                      className="w-full px-3 py-2 border border-neutral-300 rounded focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
                      placeholder="Add any notes about this measurement"
                    />
                  </div>

                  <button
                    onClick={addEntry}
                    className="bg-primary text-white py-2 px-4 rounded-lg font-medium hover:bg-primary-dark transition-colors"
                  >
                    Add Entry
                  </button>
                </div>

                {/* Entries List */}
                {entries.length > 0 && (
                  <div className="mb-8">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-lg font-semibold flex items-center">
                        <FiBarChart className="mr-2 text-primary" />
                        Your Progress Entries ({entries.length})
                      </h3>
                      {entries.length >= 2 && (
                        <button
                          onClick={calculateProgress}
                          className="bg-green-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-green-700 transition-colors"
                        >
                          Analyze Progress
                        </button>
                      )}
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse border border-neutral-300">
                        <thead>
                          <tr className="bg-neutral-50">
                            <th className="border border-neutral-300 px-4 py-2 text-left">Date</th>
                            <th className="border border-neutral-300 px-4 py-2 text-left">Weight ({weightUnit})</th>
                            <th className="border border-neutral-300 px-4 py-2 text-left">Body Fat (%)</th>
                            <th className="border border-neutral-300 px-4 py-2 text-left">Muscle Mass ({weightUnit})</th>
                            <th className="border border-neutral-300 px-4 py-2 text-left">Notes</th>
                            <th className="border border-neutral-300 px-4 py-2 text-left">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {entries.map((entry) => (
                            <tr key={entry.id} className="hover:bg-neutral-50">
                              {editingEntry?.id === entry.id ? (
                                <>
                                  <td className="border border-neutral-300 px-4 py-2">
                                    <input
                                      type="date"
                                      value={editingEntry.date}
                                      onChange={(e) => setEditingEntry(prev => prev ? { ...prev, date: e.target.value } : null)}
                                      className="w-full px-2 py-1 border border-neutral-300 rounded"
                                    />
                                  </td>
                                  <td className="border border-neutral-300 px-4 py-2">
                                    <input
                                      type="number"
                                      step="0.1"
                                      value={editingEntry.weight}
                                      onChange={(e) => setEditingEntry(prev => prev ? { ...prev, weight: Number(e.target.value) } : null)}
                                      className="w-full px-2 py-1 border border-neutral-300 rounded"
                                    />
                                  </td>
                                  <td className="border border-neutral-300 px-4 py-2">
                                    <input
                                      type="number"
                                      step="0.1"
                                      value={editingEntry.bodyFat}
                                      onChange={(e) => setEditingEntry(prev => prev ? { ...prev, bodyFat: Number(e.target.value) } : null)}
                                      className="w-full px-2 py-1 border border-neutral-300 rounded"
                                    />
                                  </td>
                                  <td className="border border-neutral-300 px-4 py-2">
                                    <input
                                      type="number"
                                      step="0.1"
                                      value={editingEntry.muscleMass}
                                      onChange={(e) => setEditingEntry(prev => prev ? { ...prev, muscleMass: Number(e.target.value) } : null)}
                                      className="w-full px-2 py-1 border border-neutral-300 rounded"
                                    />
                                  </td>
                                  <td className="border border-neutral-300 px-4 py-2">
                                    <input
                                      type="text"
                                      value={editingEntry.notes || ''}
                                      onChange={(e) => setEditingEntry(prev => prev ? { ...prev, notes: e.target.value } : null)}
                                      className="w-full px-2 py-1 border border-neutral-300 rounded"
                                    />
                                  </td>
                                  <td className="border border-neutral-300 px-4 py-2">
                                    <div className="flex gap-2">
                                      <button
                                        onClick={saveEditEntry}
                                        className="text-green-600 hover:text-green-800"
                                        title="Save"
                                      >
                                        ✓
                                      </button>
                                      <button
                                        onClick={cancelEditEntry}
                                        className="text-red-600 hover:text-red-800"
                                        title="Cancel"
                                      >
                                        ✕
                                      </button>
                                    </div>
                                  </td>
                                </>
                              ) : (
                                <>
                                  <td className="border border-neutral-300 px-4 py-2">{entry.date}</td>
                                  <td className="border border-neutral-300 px-4 py-2">{entry.weight.toFixed(1)}</td>
                                  <td className="border border-neutral-300 px-4 py-2">{entry.bodyFat.toFixed(1)}%</td>
                                  <td className="border border-neutral-300 px-4 py-2">{entry.muscleMass.toFixed(1)}</td>
                                  <td className="border border-neutral-300 px-4 py-2">{entry.notes || '-'}</td>
                                  <td className="border border-neutral-300 px-4 py-2">
                                    <div className="flex gap-2">
                                      <button
                                        onClick={() => startEditEntry(entry)}
                                        className="text-blue-600 hover:text-blue-800"
                                        title="Edit"
                                      >
                                        <FiEdit3 size={16} />
                                      </button>
                                      <button
                                        onClick={() => deleteEntry(entry.id)}
                                        className="text-red-600 hover:text-red-800"
                                        title="Delete"
                                      >
                                        <FiTrash2 size={16} />
                                      </button>
                                    </div>
                                  </td>
                                </>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>

                {/* Progress Analysis */}
                {showAnalysis && analysisResults && (
                  <div ref={resultRef} className="mt-8 p-6 bg-neutral-50 rounded-lg border border-neutral-200">
                    <h3 className="text-xl font-bold mb-6 flex items-center text-neutral-900">
                      <FiTrendingUp className="mr-2 text-primary" />
                      Progress Analysis
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                      <div className="bg-white p-4 rounded-lg text-center border border-neutral-200">
                        <h4 className="font-semibold text-neutral-700 mb-2">Timeframe</h4>
                        <p className="text-2xl font-bold text-primary">{analysisResults.timeframe.weeks}</p>
                        <p className="text-sm text-neutral-600">weeks ({analysisResults.timeframe.days} days)</p>
                      </div>
                      
                      <div className="bg-white p-4 rounded-lg text-center border border-neutral-200">
                        <h4 className="font-semibold text-neutral-700 mb-2">Weight Change</h4>
                        <p className={`text-2xl font-bold ${getProgressColor(analysisResults.changes.weight)}`}>
                          {analysisResults.changes.weight > 0 ? '+' : ''}{analysisResults.changes.weight.toFixed(1)} {weightUnit}
                        </p>
                        <p className="text-sm text-neutral-600">total change</p>
                      </div>

                      <div className="bg-white p-4 rounded-lg text-center border border-neutral-200">
                        <h4 className="font-semibold text-neutral-700 mb-2">Body Fat Change</h4>
                        <p className={`text-2xl font-bold ${getProgressColor(analysisResults.changes.bodyFat, true)}`}>
                          {analysisResults.changes.bodyFat > 0 ? '+' : ''}{analysisResults.changes.bodyFat.toFixed(1)}%
                        </p>
                        <p className="text-sm text-neutral-600">total change</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                      <div className="bg-white p-4 rounded-lg border border-neutral-200">
                        <h4 className="font-semibold text-neutral-700 mb-3">Body Composition Changes</h4>
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span className="text-neutral-600">Muscle Mass:</span>
                            <span className={getProgressColor(analysisResults.changes.muscleMass)}>
                              {analysisResults.changes.muscleMass > 0 ? '+' : ''}{analysisResults.changes.muscleMass.toFixed(1)} {weightUnit}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-neutral-600">Fat Mass:</span>
                            <span className={getProgressColor(analysisResults.changes.fatMass, true)}>
                              {analysisResults.changes.fatMass > 0 ? '+' : ''}{analysisResults.changes.fatMass.toFixed(1)} {weightUnit}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-neutral-600">Lean Mass:</span>
                            <span className={getProgressColor(analysisResults.changes.leanMass)}>
                              {analysisResults.changes.leanMass > 0 ? '+' : ''}{analysisResults.changes.leanMass.toFixed(1)} {weightUnit}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="bg-white p-4 rounded-lg border border-neutral-200">
                        <h4 className="font-semibold text-neutral-700 mb-3">Weekly Trends</h4>
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span className="text-neutral-600">Weight:</span>
                            <span className={getProgressColor(analysisResults.trends.weightPerWeek)}>
                              {analysisResults.trends.weightPerWeek > 0 ? '+' : ''}{analysisResults.trends.weightPerWeek.toFixed(2)} {weightUnit}/week
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-neutral-600">Body Fat:</span>
                            <span className={getProgressColor(analysisResults.trends.bodyFatPerWeek, true)}>
                              {analysisResults.trends.bodyFatPerWeek > 0 ? '+' : ''}{analysisResults.trends.bodyFatPerWeek.toFixed(2)}%/week
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-neutral-600">Muscle Mass:</span>
                            <span className={getProgressColor(analysisResults.trends.muscleMassPerWeek)}>
                              {analysisResults.trends.muscleMassPerWeek > 0 ? '+' : ''}{analysisResults.trends.muscleMassPerWeek.toFixed(2)} {weightUnit}/week
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Progress Quality */}
                    <div className="bg-white p-4 rounded-lg mb-6 border border-neutral-200">
                      <h4 className="font-semibold text-neutral-700 mb-3">Progress Quality</h4>
                      <div className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                        analysisResults.progressQuality === 'excellent' ? 'bg-green-100 text-green-800' :
                        analysisResults.progressQuality === 'good' ? 'bg-blue-100 text-blue-800' :
                        analysisResults.progressQuality === 'concerning' ? 'bg-red-100 text-red-800' :
                        'bg-neutral-100 text-neutral-800'
                      }`}>
                        {analysisResults.progressQuality.charAt(0).toUpperCase() + analysisResults.progressQuality.slice(1)}
                      </div>
                    </div>

                    {/* Recommendations */}
                    {analysisResults.recommendations.length > 0 && (
                      <div className="bg-white p-4 rounded-lg border border-neutral-200">
                        <h4 className="font-semibold text-primary mb-3">Recommendations</h4>
                        <ul className="space-y-2">
                          {analysisResults.recommendations.map((recommendation: string, index: number) => (
                            <li key={index} className="flex items-start">
                              <span className="text-primary mr-2">•</span>
                              <span className="text-neutral-700">{recommendation}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex flex-wrap gap-3 mt-6">
                      <button
                        onClick={handlePrint}
                        className="flex items-center px-4 py-2 bg-neutral-600 text-white rounded-lg hover:bg-neutral-700 transition-colors"
                      >
                        <FiPrinter className="mr-2" />
                        Print
                      </button>
                      <button
                        onClick={handleSave}
                        className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                      >
                        <FiSave className="mr-2" />
                        Save
                      </button>
                      <button
                        onClick={handleShare}
                        className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        <FiShare2 className="mr-2" />
                        Share
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Column - Sidebar */}
            <div className="w-full lg:w-1/3 space-y-6">
              {/* Related Calculators */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200">
                <div className="p-4 border-b border-neutral-200">
                  <h3 className="text-lg font-semibold text-neutral-800">Related Calculators</h3>
                </div>
                <div className="p-4">
                  <RelatedCalculators 
                    calculators={relatedCalculators} 
                    currentCalculatorId="body-composition-progress-tracker" 
                  />
                </div>
              </div>

              {/* Advertisement */}
              <div className="bg-neutral-100 p-6 rounded-lg border border-neutral-200 text-center">
                <p className="text-neutral-500 text-sm">Advertisement</p>
                <div className="mt-2 h-32 bg-neutral-200 rounded flex items-center justify-center">
                  <span className="text-neutral-400 text-xs">Ad Space</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer 
        categories={getCategoriesWithCounts(calculatorsData as Calculator[])} 
        popularCalculators={popularCalculators.map(calc => ({ 
          title: calc.title, 
          slug: calc.slug 
        }))}
      />
    </div>
  );
};

export const getStaticProps: GetStaticProps = async () => {
  const calculator = calculatorsData.find(calc => calc.slug === 'body-composition-progress-tracker');
  
  if (!calculator) {
    return { notFound: true };
  }

  const relatedCalculatorSlugs = [
    'bmi-calculator', 'body-fat-percentage-calculator', 'ideal-weight-calculator',
    'calorie-calculator', 'health-age-biological-age-calculator'
  ];
  
  const relatedCalculators = calculatorsData.filter(calc => 
    relatedCalculatorSlugs.includes(calc.slug)
  ).slice(0, 6);

  const popularCalculators = getPopularCalculators(calculatorsData as Calculator[], 6);

  return {
    props: {
      calculator,
      relatedCalculators,
      popularCalculators
    }
  };
};

export default BodyCompositionTracker;
