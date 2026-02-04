import React, { useState } from 'react';
import {
  Card, CardContent, Typography, Box, Chip, Divider, 
  Collapse, Button, Grid, Avatar, LinearProgress, Tooltip
} from '@mui/material';
import { styled } from '@mui/system';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import OpacityIcon from '@mui/icons-material/Opacity';
import LocalFloristIcon from '@mui/icons-material/LocalFlorist';
import BarChartIcon from '@mui/icons-material/BarChart';

// 🎨 Styled Components
const StyledCard = styled(Card)(({ theme }) => ({
  borderRadius: '16px',
  transition: 'transform 0.3s ease-in-out, box-shadow 0.3s ease-in-out',
  background: '#ffffff',
  position: 'relative',
  overflow: 'visible',
  border: '1px solid rgba(0,0,0,0.05)',
  '&:hover': {
    transform: 'translateY(-8px)', 
    boxShadow: '0 12px 30px rgba(46, 125, 50, 0.25)', 
  },
}));

const RankBadge = styled(Box)({
  position: 'absolute',
  top: -15,
  right: 20,
  background: 'linear-gradient(45deg, #2e7d32, #66bb6a)',
  color: 'white',
  padding: '5px 15px',
  borderRadius: '20px',
  fontWeight: 'bold',
  boxShadow: '0 4px 10px rgba(0,0,0,0.2)',
  zIndex: 2,
});

function PredictionCard({ prediction, rank }) {
  const [expanded, setExpanded] = useState(false);
  const { cropDetails, waterIrrigation, actionableRecommendations, shapChartData } = prediction;

  return (
    <StyledCard elevation={3}>
      <RankBadge>Rank #{rank}</RankBadge>

      <CardContent>
        {/* --- HEADER --- */}
        <Box sx={{ textAlign: 'center', mb: 2, mt: 1 }}>
            <Avatar 
              sx={{ width: 60, height: 60, margin: '0 auto', bgcolor: '#e8f5e9', color: '#2e7d32' }}
            >
              <LocalFloristIcon fontSize="large" />
            </Avatar>
            <Typography variant="h5" fontWeight="800" sx={{ mt: 1, color: '#333' }}>
              {cropDetails.CropName}
            </Typography>
            <Chip 
              label={`Match Confidence: ${cropDetails.Confidence}`} 
              size="small" 
              color="success" 
              variant="outlined" 
              sx={{ mt: 0.5, fontWeight: 'bold' }}
            />
        </Box>

        <Divider sx={{ my: 2 }} />

        {/* Quick Stats - FIXED GRID SYNTAX */}
        <Grid container spacing={2} sx={{ mb: 2 }}>
            {/* Replaced 'item xs={6}' with 'size={{ xs: 6 }}' */}
            <Grid size={{ xs: 6 }}> 
                <Typography variant="caption" display="block" color="textSecondary">Water Need</Typography>
                <Box display="flex" alignItems="center">
                    <OpacityIcon fontSize="small" sx={{ color: '#039be5', mr: 0.5 }} />
                    <Typography variant="body2">{waterIrrigation["Total Water Use"]}</Typography>
                </Box>
            </Grid>
            <Grid size={{ xs: 6 }}>
                <Typography variant="caption" display="block" color="textSecondary">Fertilizer</Typography>
                <Typography variant="body2">{actionableRecommendations.Fertilizer}</Typography>
            </Grid>
        </Grid>

        {/* --- EXPAND BUTTON --- */}
        <Button 
          fullWidth 
          variant={expanded ? "text" : "outlined"} 
          color="success"
          endIcon={<ExpandMoreIcon sx={{ transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)', transition: '0.3s' }} />}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "Show Less" : "View Analysis & SHAP Chart"}
        </Button>

        {/* --- EXPANDABLE CONTENT --- */}
        <Collapse in={expanded} timeout="auto" unmountOnExit>
          <Box sx={{ mt: 2, p: 2, bgcolor: '#fafafa', borderRadius: 2 }}>
            
            {/* 1. SHAP CHART VISUALIZATION */}
            {shapChartData && shapChartData.length > 0 && (
              <Box sx={{ mb: 3 }}>
                <Box display="flex" alignItems="center" gap={1} mb={1}>
                  <BarChartIcon color="primary" />
                  <Typography variant="subtitle2" fontWeight="bold" color="primary">
                    Feature Impact (Why this crop?)
                  </Typography>
                </Box>
                
                {shapChartData.map((item, index) => {
                  const isNegative = item.contribution < 0;
                  const absValue = Math.abs(item.contribution);
                  const barColor = isNegative ? '#d32f2f' : '#2e7d32'; 
                  
                  return (
                    <Box key={index} sx={{ mb: 1.5 }}>
                      <Box display="flex" justifyContent="space-between" mb={0.5}>
                        <Typography variant="caption" fontWeight="bold">
                          {item.name}
                        </Typography>
                        <Typography 
                          variant="caption" 
                          sx={{ color: barColor, fontWeight: 'bold' }}
                        >
                          {item.contribution > 0 ? '+' : ''}{item.contribution.toFixed(1)}% 
                          {isNegative ? ' (Negative)' : ''}
                        </Typography>
                      </Box>
                      
                      <Tooltip title={`${item.contribution.toFixed(2)}% impact on decision`}>
                        <LinearProgress 
                          variant="determinate" 
                          value={absValue} 
                          sx={{ 
                            height: 8, 
                            borderRadius: 5,
                            backgroundColor: '#e0e0e0',
                            '& .MuiLinearProgress-bar': {
                              backgroundColor: barColor 
                            }
                          }} 
                        />
                      </Tooltip>
                    </Box>
                  );
                })}
              </Box>
            )}
            
            <Divider sx={{ my: 2 }} />

            {/* 2. TEXT DETAILS */}
            <Typography variant="subtitle2" gutterBottom color="primary">🌱 Nutrient Management</Typography>
            <Typography variant="body2" color="textSecondary" paragraph>
              {actionableRecommendations["Nutrient Application"]}
            </Typography>
            
            <Typography variant="subtitle2" gutterBottom color="primary">💧 Irrigation Strategy</Typography>
            <Typography variant="body2" color="textSecondary" paragraph>
              {actionableRecommendations["Irrigation Strategy"]} - Efficiency: {waterIrrigation["Irrigation Efficiency"]}
            </Typography>

          </Box>
        </Collapse>

      </CardContent>
    </StyledCard>
  );
}

export default PredictionCard;