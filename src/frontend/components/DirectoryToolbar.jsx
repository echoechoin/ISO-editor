import React from 'react';
import { Box, Button, IconButton, Tooltip } from '@mui/material';
import Save from '@mui/icons-material/Save';
import UndoRounded from '@mui/icons-material/UndoRounded';
import RedoRounded from '@mui/icons-material/RedoRounded';
import Home from '@mui/icons-material/Home';
import FileUpload from '@mui/icons-material/FileUpload';
import CreateNewFolder from '@mui/icons-material/CreateNewFolder';
import { useTranslation } from 'react-i18next';
import LanguageSelector from './LanguageSelector';
import ThemeToggle from './ThemeToggle';
import { useIsoEditor } from '../context/IsoEditorContext';
import { useThemeMode } from '../context/ThemeContext';

export default function DirectoryToolbar() {
  const { t } = useTranslation();
  const { mode } = useThemeMode();
  const {
    saving,
    hasModifications,
    handleSave,
    handleImport,
    handleNewFolder,
    handleBackToMain,
    handleUndo,
    handleRedo,
    canUndo,
    canRedo,
  } = useIsoEditor();

  return (
    <Box
      sx={{
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'nowrap',
        gap: 0.5,
        mb: 0.5,
        pb: 0.5,
        borderBottom: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Button
        variant="contained"
        size="small"
        startIcon={<Save />}
        onClick={handleSave}
        disabled={saving || !hasModifications}
        sx={{ whiteSpace: 'nowrap', flexShrink: 0, overflow: 'hidden' }}
      >
        {saving ? t('saving') : t('toolbar.save')}
      </Button>
      <Button variant="outlined" size="small" startIcon={<FileUpload />} onClick={handleImport} sx={{ whiteSpace: 'nowrap', flexShrink: 0, overflow: 'hidden' }}>
        {t('toolbar.import')}
      </Button>
      <Button variant="outlined" size="small" startIcon={<CreateNewFolder />} onClick={handleNewFolder} sx={{ whiteSpace: 'nowrap', flexShrink: 0, overflow: 'hidden' }}>
        {t('toolbar.newFolder')}
      </Button>
      <Button variant="outlined" size="small" startIcon={<Home />} onClick={handleBackToMain} sx={{ whiteSpace: 'nowrap', flexShrink: 0, overflow: 'hidden' }}>
        {t('toolbar.backToMain')}
      </Button>
      <Box sx={{ flex: 1 }} />
      <Tooltip title={t('toolbar.undo')}>
        <Box component="span" sx={{ display: 'inline-flex' }}>
          <IconButton size="small" onClick={handleUndo} disabled={!canUndo} aria-label={t('toolbar.undo')}>
            <UndoRounded fontSize="small" />
          </IconButton>
        </Box>
      </Tooltip>
      <Tooltip title={t('toolbar.redo')}>
        <Box component="span" sx={{ display: 'inline-flex' }}>
          <IconButton size="small" onClick={handleRedo} disabled={!canRedo} aria-label={t('toolbar.redo')}>
            <RedoRounded fontSize="small" />
          </IconButton>
        </Box>
      </Tooltip>
      <Tooltip title={mode === 'dark' ? t('theme.dark') : t('theme.light')}>
        <Box component="span" sx={{ display: 'inline-flex' }}>
          <ThemeToggle />
        </Box>
      </Tooltip>
      <Tooltip title={t('lang.ariaLabel')}>
        <Box component="span" sx={{ display: 'inline-flex' }}>
          <LanguageSelector />
        </Box>
      </Tooltip>
    </Box>
  );
}
