import React, { useState } from 'react';
import axios from 'axios';
import { 
  Container, Typography, Box, Button, Card, CardContent, 
  CircularProgress, Alert, CardMedia 
} from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import './DiseaseModel.css'; 

const DiseaseModel = () => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedFile(file);
      setPreview(URL.createObjectURL(file));
      setResult(null);
      setError('');
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setError('Please select an image first.');
      return;
    }

    const formData = new FormData();
    formData.append('file', selectedFile);

    setLoading(true);
    setError('');

    try {
      // Calling the backend API we created earlier
      const response = await axios.post('http://127.0.0.1:5000/predict-disease', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      setResult(response.data);
    } catch (err) {
      console.error("Error detecting disease:", err);
      setError('Failed to analyze the image. Make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" align="center" gutterBottom color="primary" sx={{ fontWeight: 'bold' }}>
        Plant Disease Detector
      </Typography>
      <Typography variant="body1" align="center" color="textSecondary" paragraph>
        Upload a photo of your crop leaf to detect diseases and get treatment advice.
      </Typography>

      <Card sx={{ p: 3, textAlign: 'center', mb: 3, border: '1px dashed #ccc' }}>
        <input
          accept="image/*"
          style={{ display: 'none' }}
          id="raised-button-file"
          type="file"
          onChange={handleFileChange}
        />
        <label htmlFor="raised-button-file">
          <Button variant="contained" component="span" startIcon={<CloudUploadIcon />}>
            Upload Leaf Image
          </Button>
        </label>

        {preview && (
          <Box sx={{ mt: 2, display: 'flex', justifyContent: 'center' }}>
            <CardMedia
              component="img"
              image={preview}
              alt="Leaf Preview"
              sx={{ maxHeight: 300, maxWidth: '100%', objectFit: 'contain', borderRadius: 2 }}
            />
          </Box>
        )}
      </Card>

      <Box textAlign="center" mb={4}>
        <Button 
          variant="contained" 
          color="secondary" 
          onClick={handleUpload} 
          disabled={!selectedFile || loading}
          size="large"
        >
          {loading ? <CircularProgress size={24} /> : 'Analyze Disease'}
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {result && (
        <Card sx={{ mt: 4, bgcolor: '#f1f8e9' }}>
          <CardContent>
            <Typography variant="h5" color="primary" gutterBottom>
              Diagnosis Result
            </Typography>
            
            <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
              Detected Disease: {result.disease}
            </Typography>
            
            {result.confidence && (
              <Typography variant="body2" color="textSecondary" gutterBottom>
                Confidence: {(result.confidence * 100).toFixed(2)}%
              </Typography>
            )}

            <Box sx={{ mt: 2, p: 2, bgcolor: 'white', borderRadius: 1 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 'bold', color: '#2e7d32' }}>
                Recommended Action:
              </Typography>
              <Typography variant="body1">
                {result.advice}
              </Typography>
            </Box>
          </CardContent>
        </Card>
      )}
    </Container>
  );
};

export default DiseaseModel;