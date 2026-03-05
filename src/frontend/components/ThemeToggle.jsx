import React from 'react';
import { IconButton } from '@mui/material';
import DarkMode from '@mui/icons-material/DarkMode';
import LightMode from '@mui/icons-material/LightMode';
import { useTranslation } from 'react-i18next';
import { useThemeMode } from '../context/ThemeContext';

export default function ThemeToggle() {
  const { t } = useTranslation();
  const { mode, toggleTheme } = useThemeMode();

  return (
    <IconButton
      onClick={toggleTheme}
      size="small"
      aria-label={mode === 'dark' ? t('theme.dark') : t('theme.light')}
      sx={{
        color: 'text.secondary',
        '&:hover': { color: 'text.primary', bgcolor: 'action.hover' },
      }}
    >
      {mode === 'dark' ? (
        <LightMode fontSize="small" />
      ) : (
        <DarkMode fontSize="small" />
      )}
    </IconButton>
  );
}
