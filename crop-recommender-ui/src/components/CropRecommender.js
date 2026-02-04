import React, { useState } from 'react';
import axios from 'axios';
import {
  Container, Typography, CircularProgress, Alert, Grid, Box, Paper, Fade
} from '@mui/material';
import AgricultureIcon from '@mui/icons-material/Agriculture';
import PredictionForm from './PredictionForm';
import PredictionCard from './PredictionCard';

// 🎨 Custom Styles for a Glass-like effect
const styles = {
  pageContainer: {
    minHeight: '80vh',
    background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)', // Subtle gradient
    paddingBottom: '50px',
    borderRadius: '20px'
  },
  heroSection: {
    textAlign: 'center',
    padding: '40px 20px',
    color: '#2e7d32'
  },
  formContainer: {
    padding: '30px',
    borderRadius: '20px',
    background: 'rgba(255, 255, 255, 0.9)', // Glass effect
    boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.15)',
    marginBottom: '40px'
  }
};

function CropRecommender() {
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handlePredict = async (formData) => {
    setLoading(true);
    setError('');
    setPredictions([]);
    try {
      const response = await axios.post('http://127.0.0.1:5000/predict', formData);
      setPredictions(response.data);
    } catch (err) {
      console.error("API Error:", err);
      setError('Backend connection failed. Is python application.py running?');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box style={styles.pageContainer}>
      <Container maxWidth="lg">
        {/* 1. Hero Header */}
        <Box sx={styles.heroSection}>
          <Typography variant="h3" fontWeight="bold" gutterBottom>
            Smart Yield Forecasting
          </Typography>
          <Typography variant="h6" color="textSecondary">
            Enter your soil data below to get AI-powered planting schedules & yield estimates.
          </Typography>
        </Box>

        {/* 2. The Form (Elevated Paper) */}
        <Container maxWidth="md">
          <Paper elevation={0} sx={styles.formContainer}>
            <PredictionForm onPredict={handlePredict} isLoading={loading} />
          </Paper>
        </Container>

        {/* 3. Loading State */}
        {loading && (
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', my: 4 }}>
            <CircularProgress color="success" size={60} />
            <Typography variant="body1" sx={{ mt: 2, color: '#555' }}>
              Analyzing soil composition & forecasting yield...
            </Typography>
          </Box>
        )}

        {error && <Alert severity="error" sx={{ my: 2 }}>{error}</Alert>}

        {/* 4. Results Section */}
        {predictions.length > 0 && (
          <Fade in={true} timeout={1000}>
            <Box sx={{ mt: 5 }}>
              <Box display="flex" alignItems="center" justifyContent="center" mb={3}>
                <AgricultureIcon color="primary" sx={{ fontSize: 40, mr: 1 }} />
                <Typography variant="h4" fontWeight="bold" color="primary">
                  Best Crops for Your Farm
                </Typography>
              </Box>
              
              <Grid container spacing={3} justifyContent="center">
                {predictions.map((pred, index) => (
                  <Grid item xs={12} md={4} key={index}>
                    <PredictionCard prediction={pred} rank={index + 1} />
                  </Grid>
                ))}
              </Grid>
            </Box>
          </Fade>
        )}
      </Container>
    </Box>
  );
}

export default CropRecommender;