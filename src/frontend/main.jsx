import React from 'react';
import { createRoot } from 'react-dom/client';
import { Box, CssBaseline } from '@mui/material';
import './i18n';
import { AppThemeProvider } from './context/ThemeContext';
import App from './App.jsx';
import watermarkImg from '../assets/iso-editor.png';

const root = document.getElementById('root');
createRoot(root).render(
  <AppThemeProvider>
    <CssBaseline />
    <Box sx={{ position: 'relative', flex: 1, minHeight: 0, width: '100%', display: 'flex', flexDirection: 'column' }}>
      <App />
    <Box
      component="img"
      src={watermarkImg}
      alt=""
      sx={{
        position: 'absolute',
        right: 12,
        bottom: 12,
        width: 48,
        height: 48,
        opacity: 0.25,
        pointerEvents: 'none',
      }}
    />
  </Box>
  </AppThemeProvider>
);
