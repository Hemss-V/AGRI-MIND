import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import {
  CssBaseline, AppBar, Toolbar, Fab, Typography, Button, Box
} from '@mui/material';
import SpaIcon from '@mui/icons-material/Spa';
import ChatBubbleIcon from '@mui/icons-material/ChatBubble';
import CoronavirusIcon from '@mui/icons-material/Coronavirus'; // Icon for disease

// Import Components
import CropRecommender from './components/CropRecommender'; // The file you just created
import DiseaseModel from './DiseasePrediction/DiseaseModel'; // The new feature
import Chatbot from './Chatbot';
import './App.css';

// Define your theme
const theme = createTheme({
  palette: {
    primary: { main: '#2e7d32' },
    secondary: { main: '#81c784' },
    background: { default: '#f4f6f8' },
  },
  typography: {
    fontFamily: 'Roboto, sans-serif',
    h4: { fontWeight: 600 },
  },
});

function App() {
  // Chatbot state stays here so it works on every page
  const [isChatbotOpen, setIsChatbotOpen] = useState(false);
  const handleOpenChatbot = () => setIsChatbotOpen(true);
  const handleCloseChatbot = () => setIsChatbotOpen(false);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Router>
        {/* Navigation Bar */}
        <AppBar position="static" elevation={1}>
          <Toolbar>
            <SpaIcon sx={{ mr: 2 }} />
            <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
              AgriMind
            </Typography>
            
            {/* Navigation Buttons */}
            <Box sx={{ display: 'flex', gap: 2 }}>
              <Button color="inherit" component={Link} to="/" startIcon={<SpaIcon />}>
                Crop Recommend
              </Button>
              <Button color="inherit" component={Link} to="/disease" startIcon={<CoronavirusIcon />}>
                Disease Check
              </Button>
            </Box>
          </Toolbar>
        </AppBar>

        {/* Route Configuration */}
        <Routes>
          <Route path="/" element={<CropRecommender />} />
          <Route path="/disease" element={<DiseaseModel />} />
        </Routes>

        {/* Global Chatbot (Visible on all pages) */}
        <Fab
          color="primary"
          aria-label="chat"
          onClick={handleOpenChatbot}
          sx={{ position: 'fixed', bottom: 16, right: 16 }}
        >
          <ChatBubbleIcon />
        </Fab>
        <Chatbot isOpen={isChatbotOpen} onClose={handleCloseChatbot} />
        
      </Router>
    </ThemeProvider>
  );
}

export default App;