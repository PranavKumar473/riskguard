const axios = require('axios');

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:5001/predict';

/**
 * Send feature vector to the Flask ML service and get an anomaly score and predicted risk back.
 * Fails gracefully: returns 0 if the ML service is unreachable.
 * @param {Object} features
 * @returns {Promise<Object>} { anomalyScore: number, predictedRisk: number }
 */
async function getAnomalyScore(features) {
  try {
    const response = await axios.post(ML_SERVICE_URL, features, { timeout: 4000 });
    const anomalyScore = response.data?.anomalyScore || 0;
    const predictedRisk = response.data?.predictedRisk || 0;
    
    return { anomalyScore, predictedRisk };
  } catch (err) {
    console.warn('ML service unavailable, defaulting scores to 0:', err.message);
    return { anomalyScore: 0, predictedRisk: 0 };
  }
}

module.exports = { getAnomalyScore };
