import React from 'react';
import { Box, Typography, Alert, CircularProgress, IconButton } from '@mui/material';
import { useTranslation } from 'react-i18next';
import ChevronLeft from '@mui/icons-material/ChevronLeft';
import ChevronRight from '@mui/icons-material/ChevronRight';
import DirectoryToolbar from './DirectoryToolbar';
import DirectoryTable from './DirectoryTable';
import { useIsoEditor } from '../context/IsoEditorContext';

export default function DirectoryView() {
  const { t } = useTranslation();
  const {
    filePath,
    directory,
    directoryError,
    loading,
    saving,
    exportResult,
    setExportResult,
    saveResult,
    setSaveResult,
    importError,
    setImportError,
    currentPathInIso,
    backHistory,
    forwardHistory,
    handleBackInBrowser,
    handleForwardInBrowser,
  } = useIsoEditor();

  const canBack = backHistory.length > 0 || currentPathInIso !== '';
  const canForward = forwardHistory.length > 0;
  const pathLabel = currentPathInIso ? t('directory.rootWithPath', { path: currentPathInIso }) : t('directory.root');

  return (
    <Box
      sx={{
        flex: 1,
        minHeight: 0,
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        p: 1.5,
        width: '100%',
        boxSizing: 'border-box',
      }}
    >
      <Box sx={{ overflowX: 'auto', overflowY: 'hidden', flexShrink: 0, minWidth: 0 }}>
        <DirectoryToolbar />
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.25, flexShrink: 0 }}>
        <IconButton
          aria-label={t('directory.back')}
          onClick={handleBackInBrowser}
          disabled={!canBack}
          size="small"
          sx={{
            color: canBack ? 'text.primary' : 'action.disabled',
            p: 0.25,
            '&:hover': canBack ? { bgcolor: 'action.hover' } : {},
          }}
        >
          <ChevronLeft fontSize="small" />
        </IconButton>
        <IconButton
          aria-label={t('directory.forward')}
          onClick={handleForwardInBrowser}
          disabled={!canForward}
          size="small"
          sx={{
            color: canForward ? 'text.primary' : 'action.disabled',
            p: 0.25,
            '&:hover': canForward ? { bgcolor: 'action.hover' } : {},
          }}
        >
          <ChevronRight fontSize="small" />
        </IconButton>
        <Typography variant="body2" color="text.secondary">
          {pathLabel}
        </Typography>
      </Box>

      {filePath && (
        <Typography
          variant="caption"
          color="text.secondary"
          noWrap
          component="div"
          sx={{ mb: 0.5, flexShrink: 0 }}
        >
          {filePath}
        </Typography>
      )}

      {(loading || saving) && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 2, flexShrink: 0 }}>
          <CircularProgress size={24} />
          <Typography variant="body2">
            {saving ? t('saving') : t('directory.loading')}
          </Typography>
        </Box>
      )}

      {directoryError && !loading && (
        <Alert severity="error" sx={{ mt: 1, flexShrink: 0 }}>
          {directoryError}
        </Alert>
      )}

      {exportResult && (
        <Alert
          severity={exportResult.success ? 'success' : 'error'}
          sx={{ mt: 1, flexShrink: 0 }}
          onClose={() => setExportResult(null)}
        >
          {exportResult.message}
        </Alert>
      )}

      {saveResult && (
        <Alert
          severity={saveResult.success ? 'success' : 'error'}
          sx={{ mt: 1, flexShrink: 0 }}
          onClose={() => setSaveResult(null)}
        >
          {saveResult.message}
        </Alert>
      )}

      {importError && (
        <Alert severity="error" sx={{ mt: 1, flexShrink: 0 }} onClose={() => setImportError(null)}>
          {importError}
        </Alert>
      )}

      {directory && !loading && !saving && <DirectoryTable />}
    </Box>
  );
}
