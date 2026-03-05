import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Typography,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import { IsoEditorProvider, useIsoEditor } from './context/IsoEditorContext';
import MainView from './components/MainView';
import DirectoryView from './components/DirectoryView';

function AppContent() {
  const { t } = useTranslation();
  const {
    viewMode,
    newFolderDialogOpen,
    newFolderName,
    setNewFolderName,
    deleteConfirmEntry,
    handleNewFolderDialogClose,
    handleNewFolderDialogSubmit,
    handleDeleteConfirm,
    handleDeleteCancel,
  } = useIsoEditor();

  if (viewMode === 'directory') {
    return (
      <>
        <DirectoryView />
        <Dialog open={!!deleteConfirmEntry} onClose={handleDeleteCancel} PaperProps={{ sx: { maxWidth: 340 } }}>
          <DialogTitle sx={{ typography: 'subtitle2', py: 1.5 }}>{t('deleteConfirm.title')}</DialogTitle>
          <DialogContent sx={{ pt: 0 }}>
            {deleteConfirmEntry && (
              <Typography variant="body2">
                {t('deleteConfirm.message', {
                  name: deleteConfirmEntry.rawName ?? deleteConfirmEntry.name,
                })}
              </Typography>
            )}
          </DialogContent>
          <DialogActions sx={{ px: 2, pb: 1.5 }}>
            <Button size="small" onClick={handleDeleteCancel}>{t('deleteConfirm.cancel')}</Button>
            <Button size="small" onClick={handleDeleteConfirm} color="error" variant="contained">
              {t('deleteConfirm.confirm')}
            </Button>
          </DialogActions>
        </Dialog>
        <Dialog open={newFolderDialogOpen} onClose={handleNewFolderDialogClose} PaperProps={{ sx: { maxWidth: 340 } }}>
          <DialogTitle sx={{ typography: 'subtitle2', py: 1.5 }}>{t('dialog.newFolderTitle')}</DialogTitle>
          <DialogContent sx={{ pt: 0 }}>
            <TextField
              autoFocus
              size="small"
              margin="dense"
              label={t('dialog.folderNameLabel')}
              fullWidth
              variant="outlined"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleNewFolderDialogSubmit();
                } else if (e.key === 'Escape') {
                  handleNewFolderDialogClose();
                }
              }}
              error={/[\\/:*?"<>|]/.test(newFolderName)}
              helperText={/[\\/:*?"<>|]/.test(newFolderName) ? t('dialog.invalidChars') : ''}
            />
          </DialogContent>
          <DialogActions sx={{ px: 2, pb: 1.5 }}>
            <Button size="small" onClick={handleNewFolderDialogClose}>{t('dialog.cancel')}</Button>
            <Button size="small" onClick={handleNewFolderDialogSubmit} variant="contained" disabled={!newFolderName.trim()}>
              {t('dialog.confirm')}
            </Button>
          </DialogActions>
        </Dialog>
      </>
    );
  }

  return <MainView />;
}

export default function App() {
  return (
    <IsoEditorProvider>
      <AppContent />
    </IsoEditorProvider>
  );
}
