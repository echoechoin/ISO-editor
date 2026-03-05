import React, { useState, useEffect } from 'react';
import { Box, Paper, Typography, Alert, CircularProgress } from '@mui/material';
import CloudUpload from '@mui/icons-material/CloudUpload';
import { useTranslation } from 'react-i18next';
import LanguageSelector from './LanguageSelector';
import ThemeToggle from './ThemeToggle';
import { useIsoEditor } from '../context/IsoEditorContext';

export default function MainView() {
  const { t } = useTranslation();
  const [xorrisoCheck, setXorrisoCheck] = useState({ available: null, platform: null });

  useEffect(() => {
    if (window.electronAPI?.checkXorriso) {
      window.electronAPI.checkXorriso().then((result) => {
        setXorrisoCheck({ available: result?.available ?? false, platform: result?.platform ?? '' });
      });
    } else {
      setXorrisoCheck({ available: true, platform: '' });
    }
  }, []);

  const {
    filePath,
    loading,
    validateResult,
    directoryError,
    handleSelectClick,
    handleDrop,
    handleDragOver,
    handleDragLeave,
    dragOver,
  } = useIsoEditor();

  const xorrisoAvailable = xorrisoCheck.available !== false;
  const platform = xorrisoCheck.platform || '';
  const installKey = platform === 'darwin' ? 'darwin' : platform === 'win32' ? 'win32' : platform === 'linux' ? 'linux' : 'other';

  return (
    <Box
      sx={{
        flex: 1,
        minHeight: 0,
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        p: 2,
        width: '100%',
        boxSizing: 'border-box',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1, flexShrink: 0 }}>
        <Typography variant="h5" sx={{ fontSize: { xs: '1rem', sm: '1.25rem' } }}>
          ISO Editor
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }}>
          <ThemeToggle />
          <LanguageSelector />
        </Box>
      </Box>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {t('main.subtitle')}
      </Typography>

      {xorrisoCheck.available === null ? (
        <Paper variant="outlined" sx={{ flex: 1, minHeight: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', p: 3 }}>
          <CircularProgress size={24} />
        </Paper>
      ) : xorrisoAvailable ? (
        <Paper
          variant="outlined"
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          sx={{
            flex: 1,
            minHeight: 200,
            minWidth: 0,
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            p: 3,
            textAlign: 'center',
            bgcolor: dragOver ? 'action.hover' : 'background.paper',
            cursor: 'pointer',
            border: '2px dashed',
            borderColor: dragOver ? 'primary.main' : 'divider',
          }}
          onClick={handleSelectClick}
        >
          <CloudUpload sx={{ fontSize: 48, color: 'text.secondary', mb: 1 }} />
          <Typography color="text.secondary" gutterBottom>
            {t('main.dropHint')}
          </Typography>
          {filePath && (
            <Typography variant="body2" sx={{ mt: 1 }} noWrap>
              {filePath}
            </Typography>
          )}
        </Paper>
      ) : (
        <Paper
          variant="outlined"
          sx={{
            flex: 1,
            minHeight: 200,
            minWidth: 0,
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            justifyContent: 'center',
            p: 3,
          }}
        >
          <Alert severity="warning" sx={{ mb: 2 }}>
            {t('main.xorrisoRequired')}
          </Alert>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>
            {t('main.xorrisoInstall.title')}
          </Typography>
          <Typography variant="body2" color="text.secondary" component="pre" sx={{ whiteSpace: 'pre-wrap', fontFamily: 'monospace' }}>
            {t(`main.xorrisoInstall.${installKey}`)}
          </Typography>
        </Paper>
      )}

      {loading && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 2 }}>
          <CircularProgress size={20} />
          <Typography variant="body2">{t('main.validating')}</Typography>
        </Box>
      )}

      {validateResult && !loading && !validateResult.valid && (
        <Alert severity="warning" sx={{ mt: 2 }}>
          {validateResult.message}
        </Alert>
      )}

      {directoryError && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {directoryError}
        </Alert>
      )}

      {validateResult && validateResult.valid && !loading && (
        <Alert severity="success" sx={{ mt: 2 }}>
          {validateResult.message}
        </Alert>
      )}
    </Box>
  );
}
