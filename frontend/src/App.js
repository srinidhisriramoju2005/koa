import React, { useState, useEffect } from "react";
import "./App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import axios from "axios";

// Components
import ImageUpload from "./components/ImageUpload";
import PredictionResults from "./components/PredictionResults";
import GradCAMVisualization from "./components/GradCAMVisualization";
import PredictionHistory from "./components/PredictionHistory";
import ModelInfo from "./components/ModelInfo";
import TrainingDashboard from "./components/TrainingDashboard";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = () => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [prediction, setPrediction] = useState(null);
  const [gradcamData, setGradcamData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [modelInfo, setModelInfo] = useState(null);
  const [activeTab, setActiveTab] = useState('upload');

  // Fetch model info on component mount
  useEffect(() => {
    fetchModelInfo();
  }, []);

  const fetchModelInfo = async () => {
    try {
      const response = await axios.get(`${API}/model/info`);
      setModelInfo(response.data);
    } catch (error) {
      console.error('Error fetching model info:', error);
    }
  };

  const handleFileSelect = (file) => {
    setSelectedFile(file);
    setPrediction(null);
    setGradcamData(null);
  };

  const handlePrediction = async () => {
    if (!selectedFile) return;

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      const response = await axios.post(`${API}/predict`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setPrediction(response.data);
      
      // Also generate Grad-CAM visualization
      if (response.data.gradcam_available) {
        await generateGradCAM(selectedFile);
      }
    } catch (error) {
      console.error('Error making prediction:', error);
      alert('Error making prediction. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const generateGradCAM = async (file) => {
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await axios.post(`${API}/predict/gradcam`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setGradcamData(response.data);
    } catch (error) {
      console.error('Error generating Grad-CAM:', error);
    }
  };

  const Navigation = () => (
    <nav className="bg-white shadow-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-lg">KOA</span>
            </div>
            <div>
              <h1 className="text-xl font-semibold text-slate-800">Knee Osteoarthritis Detection</h1>
              <p className="text-sm text-slate-500">AI-powered KL grading system</p>
            </div>
          </div>
          
          {modelInfo && (
            <div className="flex items-center space-x-3 text-sm">
              <div className={`px-3 py-1 rounded-full ${modelInfo.model_loaded ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                {modelInfo.model_loaded ? 'Model Ready' : 'Model Loading'}
              </div>
            </div>
          )}
        </div>
      </div>
    </nav>
  );

  const TabNavigation = () => (
    <div className="bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex space-x-8">
          {[
            { id: 'upload', label: 'Upload & Analyze', icon: '📁' },
            { id: 'history', label: 'History', icon: '📊' },
            { id: 'training', label: 'Training', icon: '🎯' },
            { id: 'about', label: 'About KL Grading', icon: 'ℹ️' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-4 px-2 border-b-2 font-medium text-sm transition-colors ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
              }`}
            >
              <span className="mr-2">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  const KLGradingInfo = () => (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
        <h2 className="text-2xl font-bold text-slate-800 mb-6">Kellgren-Lawrence Grading System</h2>
        
        <div className="prose max-w-none">
          <p className="text-slate-600 mb-8">
            The Kellgren-Lawrence (KL) grading system is the most widely used method for assessing 
            the severity of knee osteoarthritis from plain radiographs. It provides a standardized 
            approach to classify joint changes on a scale from 0 to 4.
          </p>
          
          <div className="grid gap-6">
            {[
              {
                grade: 0,
                title: "Normal",
                description: "No osteoarthritis. Joint space appears normal with no visible abnormalities.",
                color: "emerald"
              },
              {
                grade: 1,
                title: "Doubtful",
                description: "Questionable joint space narrowing. Possible osteophytic lipping.",
                color: "yellow"
              },
              {
                grade: 2,
                title: "Minimal",
                description: "Definite joint space narrowing with possible osteophytes. Clear signs of early OA.",
                color: "orange"
              },
              {
                grade: 3,
                title: "Moderate",
                description: "Multiple osteophytes, definite joint space narrowing, some sclerosis.",
                color: "red"
              },
              {
                grade: 4,
                title: "Severe",
                description: "Large osteophytes, severe joint space narrowing, marked sclerosis, and bone deformity.",
                color: "purple"
              }
            ].map(grade => (
              <div key={grade.grade} className={`border-l-4 border-${grade.color}-400 bg-${grade.color}-50 p-6 rounded-r-lg`}>
                <div className="flex items-start space-x-4">
                  <div className={`w-12 h-12 bg-${grade.color}-100 rounded-lg flex items-center justify-center`}>
                    <span className={`text-${grade.color}-700 font-bold text-lg`}>KL{grade.grade}</span>
                  </div>
                  <div>
                    <h3 className={`text-lg font-semibold text-${grade.color}-800 mb-2`}>
                      Grade {grade.grade}: {grade.title}
                    </h3>
                    <p className={`text-${grade.color}-700`}>{grade.description}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
          
          <div className="mt-8 p-6 bg-blue-50 rounded-lg border border-blue-200">
            <h3 className="text-lg font-semibold text-blue-800 mb-2">Clinical Significance</h3>
            <p className="text-blue-700">
              The KL grading system helps clinicians assess disease progression, plan treatment strategies, 
              and make informed decisions about patient care. Higher grades typically correlate with 
              increased pain, functional limitations, and the need for more aggressive interventions.
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <Navigation />
      <TabNavigation />
      
      <main className="py-8">
        <div className="max-w-7xl mx-auto px-6">
          {activeTab === 'upload' && (
            <div className="space-y-8">
              <div className="text-center">
                <h2 className="text-3xl font-bold text-slate-800 mb-4">
                  Upload X-ray Image for Analysis
                </h2>
                <p className="text-lg text-slate-600 max-w-2xl mx-auto">
                  Upload a knee X-ray image to get instant KL grading assessment with AI-powered 
                  analysis and visual explanations using Grad-CAM technology.
                </p>
              </div>

              <div className="grid lg:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <ImageUpload 
                    onFileSelect={handleFileSelect}
                    onPredict={handlePrediction}
                    selectedFile={selectedFile}
                    loading={loading}
                  />
                  
                  {prediction && (
                    <PredictionResults prediction={prediction} />
                  )}
                </div>

                <div>
                  {gradcamData && (
                    <GradCAMVisualization gradcamData={gradcamData} />
                  )}
                  
                  {modelInfo && (
                    <ModelInfo modelInfo={modelInfo} />
                  )}
                </div>
              </div>
            </div>
          )}
          
          {activeTab === 'history' && (
            <div className="space-y-6">
              <div className="text-center">
                <h2 className="text-3xl font-bold text-slate-800 mb-4">Prediction History</h2>
                <p className="text-lg text-slate-600">
                  Review your previous X-ray analyses and predictions
                </p>
              </div>
              <PredictionHistory />
            </div>
          )}
          
          {activeTab === 'training' && (
            <div className="space-y-6">
              <div className="text-center">
                <h2 className="text-3xl font-bold text-slate-800 mb-4">Model Training</h2>
                <p className="text-lg text-slate-600">
                  Monitor model training progress and performance metrics
                </p>
              </div>
              <TrainingDashboard />
            </div>
          )}
          
          {activeTab === 'about' && <KLGradingInfo />}
        </div>
      </main>
    </div>
  );
};

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Dashboard />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;