import React, { useState, useEffect } from 'react';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const TrainingDashboard = () => {
  const [trainingStatus, setTrainingStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchTrainingStatus();
    const interval = setInterval(fetchTrainingStatus, 2000); // Poll every 2 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchTrainingStatus = async () => {
    try {
      const response = await axios.get(`${API}/train/status`);
      setTrainingStatus(response.data);
    } catch (err) {
      setError('Failed to fetch training status');
      console.error('Error fetching training status:', err);
    } finally {
      setLoading(false);
    }
  };

  const startTraining = async () => {
    try {
      await axios.post(`${API}/train/start`);
      // Training started, status will be updated by polling
      setTimeout(fetchTrainingStatus, 1000); // Fetch status after 1 second
    } catch (err) {
      console.error('Error starting training:', err);
      alert('Failed to start training');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'training':
        return 'blue';
      case 'completed':
        return 'emerald';
      case 'error':
        return 'red';
      default:
        return 'slate';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'training':
        return '⚡';
      case 'completed':
        return '✅';
      case 'error':
        return '❌';
      default:
        return '⏸️';
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
        <div className="flex items-center justify-center">
          <div className="loading-spinner mr-3"></div>
          <span className="text-slate-600">Loading training status...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="training-dashboard">
      {/* Training Status Card */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-slate-800 flex items-center">
            <span className="mr-2">🎯</span>
            Training Status
          </h3>
          
          {trainingStatus && (
            <div className={`flex items-center space-x-2 px-3 py-1 bg-${getStatusColor(trainingStatus.status)}-100 text-${getStatusColor(trainingStatus.status)}-700 rounded-full`}>
              <span>{getStatusIcon(trainingStatus.status)}</span>
              <span className="text-sm font-medium capitalize">{trainingStatus.status}</span>
            </div>
          )}
        </div>

        {trainingStatus ? (
          <div className="space-y-4">
            {/* Progress Bar */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-slate-700">Training Progress</span>
                <span className="text-sm font-medium text-slate-600">{trainingStatus.progress.toFixed(1)}%</span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-3">
                <div 
                  className={`progress-bar h-3 rounded-full transition-all duration-1000`}
                  style={{ width: `${trainingStatus.progress}%` }}
                ></div>
              </div>
            </div>

            {/* Current Message */}
            <div className={`p-4 bg-${getStatusColor(trainingStatus.status)}-50 border border-${getStatusColor(trainingStatus.status)}-200 rounded-lg`}>
              <p className={`text-${getStatusColor(trainingStatus.status)}-800 font-medium mb-1`}>
                Current Status
              </p>
              <p className={`text-${getStatusColor(trainingStatus.status)}-700 text-sm`}>
                {trainingStatus.message}
              </p>
              <p className={`text-${getStatusColor(trainingStatus.status)}-600 text-xs mt-2`}>
                Last updated: {new Date(trainingStatus.timestamp).toLocaleString()}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex space-x-4 pt-4">
              {trainingStatus.status !== 'training' && (
                <button
                  onClick={startTraining}
                  className="btn-primary flex items-center"
                  data-testid="start-training-button"
                >
                  <span className="mr-2">🚀</span>
                  Start Training
                </button>
              )}
              
              <button
                onClick={fetchTrainingStatus}
                className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors flex items-center"
                data-testid="refresh-status-button"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Refresh
              </button>
            </div>
          </div>
        ) : (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="text-lg font-medium text-slate-800 mb-2">No Training Data</p>
            <p className="text-slate-600 mb-4">Start your first training session to see progress here.</p>
            <button onClick={startTraining} className="btn-primary">
              Start Training
            </button>
          </div>
        )}
      </div>

      {/* Training Information */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Dataset Information */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h4 className="text-lg font-semibold text-slate-800 mb-4 flex items-center">
            <span className="mr-2">📊</span>
            Dataset Information
          </h4>
          
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
              <span className="text-sm font-medium text-slate-700">Dataset Type</span>
              <span className="text-sm font-medium text-slate-600">OAI X-ray Images</span>
            </div>
            
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
              <span className="text-sm font-medium text-slate-700">Classes</span>
              <span className="text-sm font-medium text-slate-600">5 KL Grades (0-4)</span>
            </div>
            
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
              <span className="text-sm font-medium text-slate-700">Image Size</span>
              <span className="text-sm font-medium text-slate-600">224 × 224 pixels</span>
            </div>
            
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
              <span className="text-sm font-medium text-slate-700">Data Split</span>
              <span className="text-sm font-medium text-slate-600">70/15/15 (Train/Val/Test)</span>
            </div>
          </div>
        </div>

        {/* Training Configuration */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h4 className="text-lg font-semibold text-slate-800 mb-4 flex items-center">
            <span className="mr-2">⚙️</span>
            Training Configuration
          </h4>
          
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
              <span className="text-sm font-medium text-slate-700">Architecture</span>
              <span className="text-sm font-medium text-slate-600">CNN</span>
            </div>
            
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
              <span className="text-sm font-medium text-slate-700">Optimizer</span>
              <span className="text-sm font-medium text-slate-600">Adam (lr=0.001)</span>
            </div>
            
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
              <span className="text-sm font-medium text-slate-700">Loss Function</span>
              <span className="text-sm font-medium text-slate-600">Categorical Crossentropy</span>
            </div>
            
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
              <span className="text-sm font-medium text-slate-700">Batch Size</span>
              <span className="text-sm font-medium text-slate-600">32</span>
            </div>
          </div>
        </div>
      </div>

      {/* Training Tips */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200 p-6">
        <h4 className="text-lg font-semibold text-blue-800 mb-4 flex items-center">
          <span className="mr-2">💡</span>
          Training Tips
        </h4>
        
        <div className="grid md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <h5 className="font-medium text-blue-700">Data Preparation</h5>
            <ul className="text-sm text-blue-600 space-y-1">
              <li>• Ensure consistent image quality</li>
              <li>• Balance dataset across KL grades</li>
              <li>• Apply data augmentation</li>
              <li>• Normalize pixel values</li>
            </ul>
          </div>
          
          <div className="space-y-2">
            <h5 className="font-medium text-blue-700">Training Process</h5>
            <ul className="text-sm text-blue-600 space-y-1">
              <li>• Monitor validation accuracy</li>
              <li>• Use early stopping</li>
              <li>• Save model checkpoints</li>
              <li>• Track loss convergence</li>
            </ul>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-start space-x-2">
            <svg className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.464 0L4.35 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
            <div className="text-sm text-red-700">
              <p className="font-medium mb-1">Training Error</p>
              <p>{error}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TrainingDashboard;