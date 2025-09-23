import React, { useState, useEffect } from 'react';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const PredictionHistory = () => {
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchPredictions();
  }, []);

  const fetchPredictions = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/predictions`);
      setPredictions(response.data);
    } catch (err) {
      setError('Failed to fetch prediction history');
      console.error('Error fetching predictions:', err);
    } finally {
      setLoading(false);
    }
  };

  const deletePrediction = async (id) => {
    if (!window.confirm('Are you sure you want to delete this prediction?')) return;
    
    try {
      await axios.delete(`${API}/predictions/${id}`);
      setPredictions(predictions.filter(pred => pred.id !== id));
    } catch (err) {
      console.error('Error deleting prediction:', err);
      alert('Failed to delete prediction');
    }
  };

  const getGradeColor = (grade) => {
    const colors = {
      0: 'emerald',
      1: 'yellow',
      2: 'orange',
      3: 'red',
      4: 'purple'
    };
    return colors[grade] || 'gray';
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
        <div className="flex items-center justify-center">
          <div className="loading-spinner mr-3"></div>
          <span className="text-slate-600">Loading prediction history...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.464 0L4.35 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <p className="text-lg font-medium text-slate-800 mb-2">Error Loading History</p>
          <p className="text-slate-600 mb-4">{error}</p>
          <button
            onClick={fetchPredictions}
            className="btn-primary"
            data-testid="retry-button"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (predictions.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
        <div className="text-center">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <p className="text-lg font-medium text-slate-800 mb-2">No Predictions Yet</p>
          <p className="text-slate-600">Upload and analyze your first X-ray image to see results here.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4" data-testid="prediction-history">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-slate-800">
          Recent Analyses ({predictions.length})
        </h3>
        <button
          onClick={fetchPredictions}
          className="flex items-center space-x-2 px-3 py-2 text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
          data-testid="refresh-button"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          <span className="text-sm">Refresh</span>
        </button>
      </div>

      <div className="grid gap-4">
        {predictions.map((prediction) => (
          <div
            key={prediction.id}
            className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 card-hover"
            data-testid={`prediction-item-${prediction.id}`}
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center space-x-3 mb-3">
                  <div className={`w-10 h-10 bg-${getGradeColor(prediction.predicted_class)}-100 rounded-lg flex items-center justify-center`}>
                    <span className={`text-${getGradeColor(prediction.predicted_class)}-700 font-bold text-sm`}>
                      KL{prediction.predicted_class}
                    </span>
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-800">{prediction.filename}</h4>
                    <p className="text-sm text-slate-500">{formatDate(prediction.timestamp)}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <p className="text-sm font-medium text-slate-700 mb-1">Diagnosis</p>
                    <p className={`text-${getGradeColor(prediction.predicted_class)}-700 font-medium`}>
                      {prediction.predicted_grade}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-700 mb-1">Confidence</p>
                    <div className="flex items-center space-x-2">
                      <div className="flex-1 bg-slate-200 rounded-full h-2">
                        <div 
                          className={`bg-${getGradeColor(prediction.predicted_class)}-400 h-2 rounded-full`}
                          style={{ width: `${(prediction.confidence * 100)}%` }}
                        ></div>
                      </div>
                      <span className="text-sm font-medium text-slate-600">
                        {(prediction.confidence * 100).toFixed(1)}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Probability distribution */}
                <div className="mb-4">
                  <p className="text-sm font-medium text-slate-700 mb-2">Grade Probabilities</p>
                  <div className="grid grid-cols-5 gap-2">
                    {prediction.probabilities.map((prob, index) => (
                      <div key={index} className="text-center">
                        <div className={`w-full bg-${getGradeColor(index)}-100 rounded-lg p-2 border ${prediction.predicted_class === index ? `border-${getGradeColor(index)}-400` : 'border-transparent'}`}>
                          <div className={`text-xs font-semibold text-${getGradeColor(index)}-700 mb-1`}>
                            KL{index}
                          </div>
                          <div className="text-xs text-slate-600">
                            {(prob * 100).toFixed(0)}%
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center space-x-4 text-xs text-slate-500">
                  <span className="flex items-center space-x-1">
                    <div className="status-indicator success"></div>
                    <span>Analysis Complete</span>
                  </span>
                  {prediction.gradcam_available && (
                    <span className="flex items-center space-x-1">
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                      <span>Grad-CAM Available</span>
                    </span>
                  )}
                  <span>ID: {prediction.id.slice(0, 8)}...</span>
                </div>
              </div>

              <div className="ml-4">
                <button
                  onClick={() => deletePrediction(prediction.id)}
                  className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  data-testid={`delete-prediction-${prediction.id}`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {predictions.length > 10 && (
        <div className="text-center pt-6">
          <p className="text-sm text-slate-500">
            Showing latest {predictions.length} predictions
          </p>
        </div>
      )}
    </div>
  );
};

export default PredictionHistory;