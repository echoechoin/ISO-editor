import React, { useState } from 'react';
import { IconButton, Menu, MenuItem } from '@mui/material';
import Translate from '@mui/icons-material/Translate';
import { useTranslation } from 'react-i18next';

export default function LanguageSelector() {
  const { i18n, t } = useTranslation();
  const [anchorEl, setAnchorEl] = useState(null);
  const open = Boolean(anchorEl);

  const handleClick = (e) => setAnchorEl(e.currentTarget);
  const handleClose = () => setAnchorEl(null);
  const handleSelect = (lang) => {
    i18n.changeLanguage(lang);
    handleClose();
  };

  return (
    <>
      <IconButton
        onClick={handleClick}
        size="small"
        aria-label={t('lang.ariaLabel')}
        sx={{
          color: 'text.secondary',
          '&:hover': { color: 'text.primary', bgcolor: 'action.hover' },
        }}
      >
        <Translate fontSize="small" />
      </IconButton>
      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { mt: 1.5 } } }}
      >
        <MenuItem onClick={() => handleSelect('zh')} selected={i18n.language === 'zh'}>
          {t('lang.zh')}
        </MenuItem>
        <MenuItem onClick={() => handleSelect('en')} selected={i18n.language === 'en'}>
          {t('lang.en')}
        </MenuItem>
      </Menu>
    </>
  );
}
