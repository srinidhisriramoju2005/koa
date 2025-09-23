import React, { useState } from 'react';

const GradCAMVisualization = ({ gradcamData }) => {
  const [activeView, setActiveView] = useState('superimposed');

  if (!gradcamData) return null;

  const ViewToggle = () => (
    <div className="flex bg-slate-100 rounded-lg p-1 mb-4">
      {[
        { id: 'original', label: 'Original', icon: '🖼️' },
        { id: 'heatmap', label: 'Heatmap', icon: '🔥' },
        { id: 'superimposed', label: 'Overlay', icon: '🎯' }
      ].map(view => (
        <button
          key={view.id}
          onClick={() => setActiveView(view.id)}
          className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-colors ${
            activeView === view.id
              ? 'bg-white text-slate-800 shadow-sm'
              : 'text-slate-600 hover:text-slate-800'
          }`}
          data-testid={`view-toggle-${view.id}`}
        >
          <span className="mr-2">{view.icon}</span>
          {view.label}
        </button>
      ))}
    </div>
  );

  const getCurrentImage = () => {
    switch (activeView) {
      case 'original':
        return gradcamData.original_base64;
      case 'heatmap':
        return gradcamData.heatmap_base64;
      case 'superimposed':
      default:
        return gradcamData.superimposed_base64;
    }
  };

  const getViewDescription = () => {
    switch (activeView) {
      case 'original':
        return 'Original X-ray image as input to the AI model';
      case 'heatmap':
        return 'Grad-CAM heatmap showing areas of focus (red = high attention)';
      case 'superimposed':
      default:
        return 'Original image with Grad-CAM overlay highlighting decision regions';
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 card-hover fade-in" data-testid="gradcam-visualization">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-slate-800 flex items-center">
          <span className="mr-2">🔍</span>
          AI Visual Explanation
        </h3>
        <div className="flex items-center space-x-2">
          <div className="status-indicator success"></div>
          <span className="text-sm text-emerald-600 font-medium">Grad-CAM Ready</span>
        </div>
      </div>

      <ViewToggle />

      <div className="relative mb-4">
        <img
          src={getCurrentImage()}
          alt={`Grad-CAM ${activeView} view`}
          className="w-full h-auto rounded-lg shadow-sm fade-in"
          data-testid="gradcam-image"
        />
        
        {activeView === 'superimposed' && (
          <div className="absolute top-2 right-2 bg-black bg-opacity-70 text-white px-2 py-1 rounded text-xs">
            Overlay Mode
          </div>
        )}
      </div>

      <p className="text-sm text-slate-600 mb-4 italic">{getViewDescription()}</p>

      {/* Prediction Summary */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 border border-blue-200 mb-4">
        <div className="flex items-center justify-between mb-2">
          <h4 className="font-semibold text-blue-800">AI Prediction</h4>
          <span className="text-sm text-blue-600">
            Confidence: {(gradcamData.confidence * 100).toFixed(1)}%
          </span>
        </div>
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
            <span className="text-blue-700 font-bold">KL{gradcamData.predicted_class}</span>
          </div>
          <div>
            <p className="font-medium text-blue-800">{gradcamData.predicted_grade}</p>
            <p className="text-sm text-blue-600">Grade {gradcamData.predicted_class}</p>
          </div>
        </div>
      </div>

      {/* Interpretation Guide */}
      <div className="space-y-3">
        <h5 className="font-semibold text-slate-800 text-sm uppercase tracking-wide">
          How to Read Grad-CAM
        </h5>
        
        <div className="grid grid-cols-1 gap-3">
          <div className="flex items-start space-x-3 p-3 bg-red-50 rounded-lg border border-red-200">
            <div className="w-4 h-4 bg-red-500 rounded mt-1"></div>
            <div>
              <p className="text-sm font-medium text-red-800">Red/Hot Areas</p>
              <p className="text-xs text-red-600">High attention - key features for decision</p>
            </div>
          </div>
          
          <div className="flex items-start space-x-3 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
            <div className="w-4 h-4 bg-yellow-400 rounded mt-1"></div>
            <div>
              <p className="text-sm font-medium text-yellow-800">Yellow/Warm Areas</p>
              <p className="text-xs text-yellow-600">Moderate attention - supporting features</p>
            </div>
          </div>
          
          <div className="flex items-start space-x-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
            <div className="w-4 h-4 bg-blue-400 rounded mt-1"></div>
            <div>
              <p className="text-sm font-medium text-blue-800">Blue/Cool Areas</p>
              <p className="text-xs text-blue-600">Low attention - less relevant for decision</p>
            </div>
          </div>
        </div>

        <div className="mt-4 p-3 bg-slate-50 rounded-lg border border-slate-200">
          <div className="flex items-start space-x-2">
            <svg className="w-4 h-4 text-slate-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div className="text-xs text-slate-600">
              <p className="font-medium mb-1">About Grad-CAM</p>
              <p>
                Gradient-weighted Class Activation Mapping shows which parts of the X-ray 
                the AI model focused on when making its prediction. Red areas indicate the 
                most important regions for the classification decision.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Download Options */}
      <div className="mt-6 flex space-x-3">
        <button
          onClick={() => {
            const link = document.createElement('a');
            link.href = gradcamData.superimposed_base64;
            link.download = `gradcam_${gradcamData.filename}_overlay.png`;
            link.click();
          }}
          className="flex-1 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-medium transition-colors flex items-center justify-center"
          data-testid="download-overlay-button"
        >
          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          Download Overlay
        </button>
        
        <button
          onClick={() => {
            const link = document.createElement('a');
            link.href = gradcamData.heatmap_base64;
            link.download = `gradcam_${gradcamData.filename}_heatmap.png`;
            link.click();
          }}
          className="flex-1 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-medium transition-colors flex items-center justify-center"
          data-testid="download-heatmap-button"
        >
          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          Download Heatmap
        </button>
      </div>
    </div>
  );
};

export default GradCAMVisualization;