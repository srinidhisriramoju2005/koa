import React from 'react';

const PredictionResults = ({ prediction }) => {
  if (!prediction) return null;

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

  const getGradeIcon = (grade) => {
    const icons = {
      0: '✅',
      1: '⚠️',
      2: '🟠',
      3: '🔴',
      4: '🟣'
    };
    return icons[grade] || '❓';
  };

  const formatConfidence = (confidence) => {
    return (confidence * 100).toFixed(1);
  };

  const getSeverityDescription = (grade) => {
    const descriptions = {
      0: 'No signs of osteoarthritis detected',
      1: 'Minimal changes that may indicate early osteoarthritis',
      2: 'Mild osteoarthritis with detectable joint changes',
      3: 'Moderate osteoarthritis with significant joint damage',
      4: 'Severe osteoarthritis with extensive joint degeneration'
    };
    return descriptions[grade] || 'Unable to determine severity';
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 card-hover fade-in">
      <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center">
        <span className="mr-2">🎯</span>
        Prediction Results
      </h3>

      {/* Main Result */}
      <div className={`bg-${getGradeColor(prediction.predicted_class)}-50 border border-${getGradeColor(prediction.predicted_class)}-200 rounded-lg p-6 mb-6`}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className={`w-12 h-12 bg-${getGradeColor(prediction.predicted_class)}-100 rounded-full flex items-center justify-center text-2xl`}>
              {getGradeIcon(prediction.predicted_class)}
            </div>
            <div>
              <h4 className={`text-xl font-bold text-${getGradeColor(prediction.predicted_class)}-800`}>
                KL Grade {prediction.predicted_class}
              </h4>
              <p className={`text-${getGradeColor(prediction.predicted_class)}-600 font-medium`}>
                {prediction.predicted_grade}
              </p>
            </div>
          </div>
          <div className="text-right">
            <div className={`text-2xl font-bold text-${getGradeColor(prediction.predicted_class)}-700`}>
              {formatConfidence(prediction.confidence)}%
            </div>
            <div className={`text-sm text-${getGradeColor(prediction.predicted_class)}-600`}>
              Confidence
            </div>
          </div>
        </div>

        <div className="confidence-bar mb-3">
          <div 
            className="confidence-fill"
            style={{ width: `${formatConfidence(prediction.confidence)}%` }}
          ></div>
        </div>

        <p className={`text-${getGradeColor(prediction.predicted_class)}-700 text-sm`}>
          {getSeverityDescription(prediction.predicted_class)}
        </p>
      </div>

      {/* Detailed Probabilities */}
      <div className="space-y-3">
        <h5 className="font-semibold text-slate-800 text-sm uppercase tracking-wide">
          All Grade Probabilities
        </h5>
        
        {prediction.probabilities.map((prob, index) => (
          <div key={index} className="flex items-center justify-between py-2 px-3 bg-slate-50 rounded-lg">
            <div className="flex items-center space-x-3">
              <span className={`w-8 h-8 bg-${getGradeColor(index)}-100 rounded-lg flex items-center justify-center text-sm font-semibold text-${getGradeColor(index)}-700`}>
                {index}
              </span>
              <span className="text-sm font-medium text-slate-700">
                KL Grade {index}
              </span>
            </div>
            <div className="flex items-center space-x-3">
              <div className="w-24 bg-slate-200 rounded-full h-2">
                <div 
                  className={`bg-${getGradeColor(index)}-400 h-2 rounded-full transition-all duration-1000`}
                  style={{ width: `${(prob * 100)}%` }}
                ></div>
              </div>
              <span className="text-sm font-medium text-slate-600 w-12 text-right">
                {(prob * 100).toFixed(1)}%
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Additional Information */}
      <div className="mt-6 grid grid-cols-2 gap-4">
        <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
          <div className="flex items-center space-x-2 mb-2">
            <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-sm font-semibold text-blue-700">Analysis Info</span>
          </div>
          <p className="text-xs text-blue-600">
            File: {prediction.filename}
          </p>
          <p className="text-xs text-blue-600">
            Analyzed: {new Date(prediction.timestamp).toLocaleString()}
          </p>
        </div>

        <div className="bg-emerald-50 rounded-lg p-4 border border-emerald-200">
          <div className="flex items-center space-x-2 mb-2">
            <svg className="w-5 h-5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-sm font-semibold text-emerald-700">Grad-CAM</span>
          </div>
          <p className="text-xs text-emerald-600">
            {prediction.gradcam_available ? 'Visual explanation available' : 'Not available'}
          </p>
          <p className="text-xs text-emerald-600">
            ID: {prediction.id.slice(0, 8)}...
          </p>
        </div>
      </div>

      {/* Clinical Notes */}
      <div className="mt-6 p-4 bg-slate-100 rounded-lg border-l-4 border-slate-400">
        <h6 className="font-semibold text-slate-800 mb-2 text-sm">Clinical Interpretation</h6>
        <div className="text-xs text-slate-600 space-y-1">
          {prediction.predicted_class === 0 && (
            <p>• Normal joint appearance with no radiographic signs of osteoarthritis</p>
          )}
          {prediction.predicted_class === 1 && (
            <p>• Questionable changes that may warrant monitoring and follow-up imaging</p>
          )}
          {prediction.predicted_class >= 2 && (
            <p>• Definite osteoarthritic changes present requiring clinical correlation</p>
          )}
          <p>• This AI analysis should be reviewed by a qualified radiologist</p>
          <p>• Clinical symptoms and patient history should guide treatment decisions</p>
        </div>
      </div>
    </div>
  );
};

export default PredictionResults;