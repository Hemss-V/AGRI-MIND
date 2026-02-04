import React, { useState } from 'react';
import {
  Grid, TextField, Button, Box, InputAdornment
} from '@mui/material';
import ThermostatIcon from '@mui/icons-material/Thermostat';
import OpacityIcon from '@mui/icons-material/Opacity';
import WbSunnyIcon from '@mui/icons-material/WbSunny';
import WaterDropIcon from '@mui/icons-material/WaterDrop';
import ScienceIcon from '@mui/icons-material/Science';
import GrassIcon from '@mui/icons-material/Grass';
import AnalyticsIcon from '@mui/icons-material/Analytics';

const PredictionForm = ({ onPredict, isLoading }) => {
  const [formData, setFormData] = useState({
    temperature: '',
    humidity: '',
    sunlight_hours: '',
    ph: '',
    rainfall: '',
    soil_moisture: ''
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onPredict(formData);
  };

  return (
    <Box component="form" onSubmit={handleSubmit} sx={{ mt: 1 }}>
      {/* MUI v6 Grid: Use 'container' and 'size' props */}
      <Grid container spacing={3}>
        
        {/* Temperature */}
        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField
            required
            fullWidth
            label="Temperature"
            name="temperature"
            type="number"
            value={formData.temperature}
            onChange={handleChange}
            InputProps={{
              endAdornment: <InputAdornment position="end">°C</InputAdornment>,
              startAdornment: (
                <InputAdornment position="start">
                  <ThermostatIcon color="action" />
                </InputAdornment>
              ),
            }}
          />
        </Grid>

        {/* Humidity */}
        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField
            required
            fullWidth
            label="Humidity"
            name="humidity"
            type="number"
            value={formData.humidity}
            onChange={handleChange}
            InputProps={{
              endAdornment: <InputAdornment position="end">%</InputAdornment>,
              startAdornment: (
                <InputAdornment position="start">
                  <OpacityIcon color="action" />
                </InputAdornment>
              ),
            }}
          />
        </Grid>

        {/* Sunlight Hours */}
        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField
            required
            fullWidth
            label="Sunlight Hours"
            name="sunlight_hours"
            type="number"
            value={formData.sunlight_hours}
            onChange={handleChange}
            InputProps={{
              endAdornment: <InputAdornment position="end">hrs</InputAdornment>,
              startAdornment: (
                <InputAdornment position="start">
                  <WbSunnyIcon color="warning" />
                </InputAdornment>
              ),
            }}
          />
        </Grid>

        {/* pH Level */}
        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField
            required
            fullWidth
            label="Soil pH"
            name="ph"
            type="number"
            inputProps={{ step: "0.1", min: "0", max: "14" }}
            value={formData.ph}
            onChange={handleChange}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <ScienceIcon color="action" />
                </InputAdornment>
              ),
            }}
          />
        </Grid>

        {/* Rainfall */}
        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField
            required
            fullWidth
            label="Rainfall"
            name="rainfall"
            type="number"
            value={formData.rainfall}
            onChange={handleChange}
            InputProps={{
              endAdornment: <InputAdornment position="end">mm</InputAdornment>,
              startAdornment: (
                <InputAdornment position="start">
                  <WaterDropIcon color="primary" />
                </InputAdornment>
              ),
            }}
          />
        </Grid>

        {/* Soil Moisture */}
        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField
            required
            fullWidth
            label="Soil Moisture"
            name="soil_moisture"
            type="number"
            value={formData.soil_moisture}
            onChange={handleChange}
            InputProps={{
              endAdornment: <InputAdornment position="end">%</InputAdornment>,
              startAdornment: (
                <InputAdornment position="start">
                  <GrassIcon color="success" />
                </InputAdornment>
              ),
            }}
          />
        </Grid>

        {/* Submit Button */}
        <Grid size={{ xs: 12 }}>
          <Button
            type="submit"
            fullWidth
            variant="contained"
            size="large"
            disabled={isLoading}
            startIcon={<AnalyticsIcon />}
            sx={{
              mt: 2,
              height: 56,
              fontSize: '1.1rem',
              borderRadius: '12px',
              textTransform: 'none',
              background: 'linear-gradient(45deg, #2e7d32 30%, #66bb6a 90%)',
              boxShadow: '0 3px 5px 2px rgba(46, 125, 50, .3)',
            }}
          >
            {isLoading ? 'Analyzing Soil Data...' : 'Get Recommendation'}
          </Button>
        </Grid>

      </Grid>
    </Box>
  );
};

export default PredictionForm;