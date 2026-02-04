import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Box, IconButton, TextField, CircularProgress, Typography,
  List, ListItem, ListItemText, InputAdornment, Button, Alert,
  Dialog, DialogContent, DialogTitle, Slide
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import MicIcon from '@mui/icons-material/Mic';
import MicOffIcon from '@mui/icons-material/MicOff';
import CloseIcon from '@mui/icons-material/Close';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';
import StopIcon from '@mui/icons-material/Stop';

// 🔴 STEP 1: PASTE YOUR REAL API KEY HERE
const API_KEY = "YOUR_REAL_API_KEY_HERE"; 

const Transition = React.forwardRef(function Transition(props, ref) {
  return <Slide direction="up" ref={ref} {...props} />;
});

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

const Chatbot = ({ isOpen, onClose }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  
  const chatEndRef = useRef(null);
  const recognitionRef = useRef(null);

  // Fix: Removed 'setUser' to solve "assigned but never used" warning
  const [user] = useState({
    username: 'Farmer',
    context: 'friendly and conversational',
  });

  // --- 1. ROBUST TEXT-TO-SPEECH ---
  const handleTextToSpeech = (text) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel(); 
      if (isSpeaking) {
        setIsSpeaking(false);
        return;
      }
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    }
  };

  // --- 2. SEND MESSAGE (WITH FALLBACK) ---
  const handleSendMessage = useCallback(async (text = input) => {
    if (!text.trim()) return;

    window.speechSynthesis.cancel();
    setIsSpeaking(false);

    const userMessage = { role: 'user', content: text };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);
    setError('');

    try {
      if (!API_KEY || API_KEY.includes("YOUR_REAL_API_KEY") || API_KEY.length < 10) {
        throw new Error("Invalid API Key. Please edit Chatbot.jsx line 15.");
      }

      // Try gemini-pro (Stable) first
      let currentModel = "gemini-pro";
      let apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${currentModel}:generateContent?key=${API_KEY}`;
      
      const payload = {
        contents: [{ parts: [{ text: `You are AgriMind. Context: ${user.context}. Query: "${text}"` }] }]
      };

      let response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      // Fallback: If 404, try gemini-1.5-flash
      if (response.status === 404) {
        console.warn("gemini-pro not found, switching to gemini-1.5-flash...");
        currentModel = "gemini-1.5-flash";
        apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${currentModel}:generateContent?key=${API_KEY}`;
        
        response = await fetch(apiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      }

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Model (${currentModel}) Error ${response.status}: ${errorText}`);
      }

      const result = await response.json();
      const botResponse = result?.candidates?.[0]?.content?.parts?.[0]?.text;

      if (botResponse) {
        setMessages(prev => [...prev, { role: 'bot', content: botResponse }]);
      } else {
        throw new Error('Bot response was empty.');
      }
    } catch (err) {
      console.error('Gemini Error:', err);
      setError(err.message); // Set error state to display in Alert
      setMessages(prev => [...prev, { role: 'bot', content: `⚠️ Error: ${err.message}` }]);
    } finally {
      setLoading(false);
    }
  }, [input, user]); 

  // --- 3. SPEECH SETUP ---
  useEffect(() => {
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.lang = 'en-US';
      
      recognition.onstart = () => setIsListening(true);
      
      // Fix: 'handleSendMessage' is now a stable dependency due to useCallback
      recognition.onresult = (e) => {
        const transcript = e.results[0][0].transcript;
        setInput(transcript);
        handleSendMessage(transcript);
      };
      
      recognition.onend = () => setIsListening(false);
      recognitionRef.current = recognition;
    }
  }, [handleSendMessage]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleToggleListening = () => {
    if (isListening) recognitionRef.current?.stop();
    else {
      setError('');
      try { recognitionRef.current?.start(); } catch (e) { setError("Mic blocked"); }
    }
  };

  const handleClose = () => {
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    onClose();
  };

  return (
    <Dialog
      open={isOpen}
      onClose={handleClose}
      fullWidth
      maxWidth="sm"
      TransitionComponent={Transition}
      keepMounted={false}
      sx={{ '& .MuiDialog-paper': { height: '80vh', display: 'flex', flexDirection: 'column' } }}
    >
      <DialogTitle sx={{ m: 0, p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', bgcolor: '#2e7d32', color: 'white' }}>
        {/* Fix: Use component="div" to prevent HTML nesting error */}
        <Typography variant="h6" component="div" sx={{ fontWeight: 'bold' }}>
          Ask AgriMind
        </Typography>
        <IconButton onClick={handleClose} sx={{ color: 'white' }}><CloseIcon /></IconButton>
      </DialogTitle>
      
      <DialogContent dividers sx={{ p: 2, display: 'flex', flexDirection: 'column', flexGrow: 1, bgcolor: '#f4f6f8' }}>
        <List sx={{ flexGrow: 1, overflowY: 'auto', p: 0 }}>
          {messages.length === 0 && (
            <Box sx={{ p: 4, textAlign: 'center', color: 'text.secondary', mt: 4 }}>
              <Typography>Hello! Ask me anything about your crops!</Typography>
            </Box>
          )}
          {messages.map((msg, index) => (
            <ListItem key={index} sx={{ justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start', mb: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexDirection: msg.role === 'user' ? 'row-reverse' : 'row', maxWidth: '85%' }}>
                <Box sx={{ bgcolor: msg.role === 'user' ? '#2e7d32' : '#ffffff', color: msg.role === 'user' ? 'white' : 'text.primary', borderRadius: '16px', p: 2, boxShadow: 1 }}>
                  <ListItemText primary={msg.content} />
                </Box>
                {msg.role === 'bot' && !msg.content.startsWith('⚠️') && (
                  <IconButton size="small" onClick={() => handleTextToSpeech(msg.content)}>
                    {isSpeaking ? <StopIcon color="error" /> : <VolumeUpIcon color="action" />}
                  </IconButton>
                )}
              </Box>
            </ListItem>
          ))}
          <div ref={chatEndRef} />
        </List>
        
        {/* Fix: Properly use loading and error states to remove "unused" warnings */}
        {loading && <Box sx={{ display: 'flex', justifyContent: 'center', my: 2 }}><CircularProgress size={24} /></Box>}
        {error && <Alert severity="error" sx={{ my: 2 }}>{error}</Alert>}
        
      </DialogContent>

      <Box sx={{ p: 2, display: 'flex', alignItems: 'center', borderTop: '1px solid #e0e0e0', bgcolor: 'white' }}>
        <TextField
          fullWidth placeholder="Type or speak..." value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                <IconButton onClick={handleToggleListening} color={isListening ? 'error' : 'primary'}>
                  {isListening ? <MicOffIcon /> : <MicIcon />}
                </IconButton>
              </InputAdornment>
            ),
            sx: { borderRadius: '24px' }
          }}
          sx={{ mr: 1 }}
        />
        <Button variant="contained" onClick={() => handleSendMessage()} disabled={loading || !input.trim()} sx={{ borderRadius: '50%', minWidth: '50px', height: '50px', p: 0, bgcolor: '#2e7d32' }}>
          <SendIcon />
        </Button>
      </Box>
    </Dialog>
  );
};

export default Chatbot;