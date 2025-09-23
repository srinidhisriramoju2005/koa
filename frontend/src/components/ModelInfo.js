import React from 'react';

const ModelInfo = ({ modelInfo }) => {
  if (!modelInfo) return null;

  const formatNumber = (num) => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num?.toString() || 'N/A';
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mt-6" data-testid="model-info">
      <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center">
        <span className="mr-2">⚙️</span>
        Model Information
      </h3>

      <div className="space-y-4">
        {/* Model Status */}
        <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
          <span className="text-sm font-medium text-slate-700">Status</span>
          <div className="flex items-center space-x-2">
            <div className={`status-indicator ${modelInfo.model_loaded ? 'success' : 'error'}`}></div>
            <span className={`text-sm font-medium ${modelInfo.model_loaded ? 'text-emerald-700' : 'text-red-700'}`}>
              {modelInfo.model_loaded ? 'Loaded & Ready' : 'Not Loaded'}
            </span>
          </div>
        </div>

        {/* Model Type */}
        <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
          <span className="text-sm font-medium text-slate-700">Model Type</span>
          <span className="text-sm font-medium text-slate-800 px-2 py-1 bg-blue-100 text-blue-700 rounded-md">
            {modelInfo.model_type || 'Unknown'}
          </span>
        </div>

        {/* Input Shape */}
        <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
          <span className="text-sm font-medium text-slate-700">Input Shape</span>
          <span className="text-sm font-medium text-slate-600 font-mono">
            {modelInfo.input_shape && modelInfo.input_shape.length > 0 
              ? `[${modelInfo.input_shape.join(', ')}]` 
              : 'Not Available'}
          </span>
        </div>

        {/* Number of Classes */}
        <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
          <span className="text-sm font-medium text-slate-700">Classes</span>
          <span className="text-sm font-medium text-slate-600">
            {modelInfo.num_classes} KL Grades (0-4)
          </span>
        </div>

        {/* Model Parameters */}
        {modelInfo.total_params && (
          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
            <span className="text-sm font-medium text-slate-700">Parameters</span>
            <span className="text-sm font-medium text-slate-600">
              {formatNumber(modelInfo.total_params)} params
            </span>
          </div>
        )}

        {/* Model Architecture Info */}
        <div className="mt-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
          <h4 className="font-semibold text-blue-800 mb-2">Architecture Details</h4>
          <div className="text-sm text-blue-700 space-y-1">
            <p>• Convolutional Neural Network (CNN)</p>
            <p>• Designed for medical image classification</p>
            <p>• Trained on knee X-ray images</p>
            <p>• Outputs Kellgren-Lawrence grades (0-4)</p>
          </div>
        </div>

        {/* Performance Info */}
        <div className="mt-4 p-4 bg-gradient-to-r from-emerald-50 to-teal-50 rounded-lg border border-emerald-200">
          <h4 className="font-semibold text-emerald-800 mb-2">Capabilities</h4>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
              <span className="text-sm text-emerald-700">Image Classification</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
              <span className="text-sm text-emerald-700">Confidence Scoring</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
              <span className="text-sm text-emerald-700">Grad-CAM Visualization</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
              <span className="text-sm text-emerald-700">Real-time Inference</span>
            </div>
          </div>
        </div>

        {/* Technical Specs */}
        <div className="mt-4 p-4 bg-slate-100 rounded-lg border border-slate-200">
          <h4 className="font-semibold text-slate-800 mb-2">Technical Specifications</h4>
          <div className="grid grid-cols-1 gap-2 text-sm text-slate-600">
            <div className="flex justify-between">
              <span>Framework:</span>
              <span className="font-medium">TensorFlow/Keras</span>
            </div>
            <div className="flex justify-between">
              <span>Preprocessing:</span>
              <span className="font-medium">Normalization + CLAHE</span>
            </div>
            <div className="flex justify-between">
              <span>Activation:</span>
              <span className="font-medium">Softmax (Multi-class)</span>
            </div>
            <div className="flex justify-between">
              <span>Optimizer:</span>
              <span className="font-medium">Adam</span>
            </div>
          </div>
        </div>

        {!modelInfo.model_loaded && (
          <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-start space-x-2">
              <svg className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.464 0L4.35 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
              <div className="text-sm text-red-700">
                <p className="font-medium mb-1">Model Not Loaded</p>
                <p>The AI model is currently not available. Please try refreshing the page or contact support if the issue persists.</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ModelInfo;