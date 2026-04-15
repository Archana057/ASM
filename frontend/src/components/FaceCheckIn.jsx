/**
 * Example: Face Check-in Integration Component
 * Shows how to integrate face recognition into attendance marking
 */
import React, { useRef, useState, useEffect } from 'react';
import Webcam from 'react-webcam';
import * as faceapi from '@vladmandic/face-api';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Loader, Check, AlertCircle } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const FaceCheckIn = ({ classId, subjectId, token }) => {
  const webcamRef = useRef(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [result, setResult] = useState(null);
  const [threshold, setThreshold] = useState(0.6);

  // Initialize face-api models
  useEffect(() => {
    const loadModels = async () => {
      try {
        const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/';
        await faceapi.nets.tinyFaceDetector.load(MODEL_URL);
        await faceapi.nets.faceLandmark68Net.load(MODEL_URL);
        await faceapi.nets.faceRecognitionNet.load(MODEL_URL);
        await faceapi.nets.faceExpressionNet.load(MODEL_URL);
        console.log('✅ Face-API models loaded');
      } catch (error) {
        console.error('❌ Failed to load models:', error);
        toast.error('Failed to load face recognition models');
      }
    };

    loadModels();
  }, []);

  /**
   * Capture and process face from webcam
   */
  const handleFaceCheckIn = async () => {
    if (!webcamRef.current) {
      toast.error('Webcam not available');
      return;
    }

    setIsLoading(true);
    setIsCapturing(true);

    try {
      const imageSrc = webcamRef.current.getScreenshot();
      const img = new Image();
      img.src = imageSrc;

      img.onload = async () => {
        try {
          // Detect face
          const detections = await faceapi
            .detectAllFaces(img, new faceapi.TinyFaceDetectorOptions())
            .withFaceLandmarks()
            .withFaceDescriptors()
            .withFaceExpressions();

          if (detections.length === 0) {
            toast.error('No face detected. Please try again.');
            setIsCapturing(false);
            setIsLoading(false);
            return;
          }

          if (detections.length > 1) {
            toast.error('Multiple faces detected. Please show only your face.');
            setIsCapturing(false);
            setIsLoading(false);
            return;
          }

          // Get face descriptor (128-dimensional array)
          const embedding = detections[0].descriptor;

          // Send to backend
          const response = await axios.post(
            `${API_URL}/api/attendance/face/check-in`,
            {
              classId,
              subjectId,
              embeddings: Array.from(embedding),
              threshold
            },
            {
              headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json'
              }
            }
          );

          if (response.data.success) {
            setResult({
              success: true,
              status: response.data.data.attendance.status,
              message: response.data.message,
              matchScore: response.data.data.verification.matchScore
            });
            toast.success('✅ ' + response.data.message);
          } else {
            setResult({
              success: false,
              status: 'REJECTED',
              message: response.data.message,
              matchScore: response.data.data?.verification?.matchScore || 0
            });
            toast.error('❌ ' + response.data.message);
          }
        } catch (error) {
          console.error('Face detection error:', error);
          toast.error('Error processing face: ' + error.message);
          setResult({
            success: false,
            status: 'ERROR',
            message: error.response?.data?.message || 'Face processing failed'
          });
        }

        setIsLoading(false);
        setIsCapturing(false);
      };
    } catch (error) {
      console.error('Capture error:', error);
      toast.error('Failed to capture face');
      setIsLoading(false);
      setIsCapturing(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto bg-white rounded-lg shadow-lg p-6">
      <h2 className="text-2xl font-bold text-gray-900 mb-4">Face Check-In</h2>

      {/* Webcam Feed */}
      <div className="mb-6 rounded-lg overflow-hidden border-2 border-gray-300">
        <Webcam
          ref={webcamRef}
          screenshotFormat="image/jpeg"
          width={400}
          height={300}
          mirrored
          videoConstraints={{
            width: { ideal: 1280 },
            height: { ideal: 720 },
            facingMode: 'user'
          }}
        />
      </div>

      {/* Threshold Slider */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Match Threshold: {threshold.toFixed(2)}
        </label>
        <input
          type="range"
          min="0.3"
          max="0.9"
          step="0.05"
          value={threshold}
          onChange={(e) => setThreshold(parseFloat(e.target.value))}
          className="w-full"
        />
        <p className="text-xs text-gray-500 mt-1">
          Lower = stricter matching (fewer false positives)
        </p>
      </div>

      {/* Check-In Button */}
      <button
        onClick={handleFaceCheckIn}
        disabled={isLoading}
        className={`w-full py-3 px-4 rounded-lg font-semibold text-white transition-all ${
          isLoading
            ? 'bg-gray-400 cursor-not-allowed'
            : 'bg-blue-600 hover:bg-blue-700 active:scale-95'
        }`}
      >
        {isLoading ? (
          <span className="flex items-center justify-center gap-2">
            <Loader size={20} className="animate-spin" />
            Processing...
          </span>
        ) : (
          'Mark Attendance'
        )}
      </button>

      {/* Result Display */}
      {result && (
        <div
          className={`mt-6 p-4 rounded-lg border-2 ${
            result.success
              ? 'bg-green-50 border-green-300'
              : 'bg-red-50 border-red-300'
          }`}
        >
          <div className="flex items-start gap-3">
            {result.success ? (
              <Check size={24} className="text-green-600 flex-shrink-0" />
            ) : (
              <AlertCircle size={24} className="text-red-600 flex-shrink-0" />
            )}
            <div>
              <p
                className={`font-semibold ${
                  result.success ? 'text-green-900' : 'text-red-900'
                }`}
              >
                {result.status}
              </p>
              <p
                className={`text-sm mt-1 ${
                  result.success ? 'text-green-700' : 'text-red-700'
                }`}
              >
                {result.message}
              </p>
              {result.matchScore !== undefined && (
                <p className="text-xs mt-2 text-gray-600">
                  Match Score: {typeof result.matchScore === 'string' 
                    ? result.matchScore 
                    : result.matchScore.toFixed(4)}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tips */}
      <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
        <h4 className="font-semibold text-blue-900 text-sm mb-2">Tips:</h4>
        <ul className="text-xs text-blue-800 space-y-1">
          <li>✓ Ensure good lighting on your face</li>
          <li>✓ Look directly at the camera</li>
          <li>✓ Remove any face coverings</li>
          <li>✓ Position face centered in frame</li>
        </ul>
      </div>
    </div>
  );
};

export default FaceCheckIn;
