import { useRef, useState } from 'react';
import {
  Alert, Autocomplete, Avatar, Box, Button, Chip, CircularProgress,
  Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle,
  Divider, FormControlLabel, Stack, Switch, TextField, Typography,
} from '@mui/material';
import { isUrl } from '../utils/links';
import { fa } from '../utils/fa';
import { useLogout } from '../hooks/useLogout.js';
import { deleteMyAccount } from '../services/profileService';

const NAVY = '#071739';
const MAX_AVATAR_MB = 2;

const initials = (name = '') => name.trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2);

const toForm = p => ({
  ...p,
  username: p.username || '',
  headline: p.headline || '',
  summary: p.summary || '',
  about: p.about || p.summary || '',
  avatarUrl: p.avatarUrl || '',
  avatarFile: null,
  skills: Array.isArray(p.skills) ? p.skills : [],
  links: { github: '', linkedin: '', email: '', ...p.links },
  openToCollab: { enabled: false, note: '', ...p.openToCollab },
  availableToHelp: { enabled: false, note: '', ...p.availableToHelp },
  helpTopics: (Array.isArray(p.helpTopics) ? p.helpTopics : []).join('\n'),
});

// Latin text (URLs / usernames) inside an RTL form
const ltrInput = { htmlInput: { dir: 'ltr', style: { textAlign: 'left' } } };

// استایل دکمه‌های خروج و حذف حساب کاربری (کادر سفید، حاشیه و نوشته قرمز)
const redOutlineButtonSx = {
  backgroundColor: '#FFFFFF',
  color: '#D32F2F',
  border: '1px solid #D32F2F',
  borderRadius: '12px',
  py: 1.5,
  fontSize: '0.95rem',
  fontWeight: 600,
  boxShadow: 'none',
  textTransform: 'none',
  '&:hover': {
    backgroundColor: '#FFFFFF',
    border: '1px solid #B71C1C',
    color: '#B71C1C',
    boxShadow: 'none',
  },
};

export default function ProfileEditDialog({ open, profile, onClose, onSave }) {
  const logout = useLogout();
  const [form, setForm] = useState(() => toForm(profile));
  const [errors, setErrors] = useState({});
  const [avatarError, setAvatarError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const fileRef = useRef(null);

  const set = (key, value) => setForm(f => ({ ...f, [key]: value }));
  const setIn = (group, key, value) => setForm(f => ({ ...f, [group]: { ...f[group], [key]: value } }));

  const onPickAvatar = e => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return setAvatarError('فقط فایل تصویری انتخاب کنید.');
    if (file.size > MAX_AVATAR_MB * 1024 * 1024) return setAvatarError(`حجم تصویر باید کمتر از ${MAX_AVATAR_MB} مگابایت باشد.`);
    setAvatarError('');
    setForm(f => ({ ...f, avatarUrl: URL.createObjectURL(file), avatarFile: file }));
  };

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = 'نام را وارد کنید.';
    if (!isUrl(form.links.github.trim())) next.github = 'آدرس معتبر نیست (با https:// شروع شود).';
    if (!isUrl(form.links.linkedin.trim())) next.linkedin = 'آدرس معتبر نیست (با https:// شروع شود).';
    const email = (form.links.email || '').trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = 'ایمیل معتبر نیست.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async e => {
    e.preventDefault();

    setSaveError('');

    if (
      form.availableToHelp.enabled &&
      !form.availableToHelp.note.trim()
    ) {
      setSaveError('لطفاً حداقل یک مورد از زمینه‌هایی که می‌توانید کمک کنید وارد کنید.');
      return;
    }

    if (!validate()) return;

    setSaving(true);
    try {
      await onSave({
        ...form,
        name: form.name.trim(),
        headline: form.headline.trim(),
        summary: form.summary.trim(),
        about: form.about.trim(),
        avatarFile: form.avatarFile || null,
        links: Object.fromEntries(Object.entries(form.links).map(([k, v]) => [k, v.trim()])),
        openToCollab: { ...form.openToCollab, note: form.openToCollab.note.trim() },
        availableToHelp: { ...form.availableToHelp, note: form.availableToHelp.note.trim() },
        helpTopics: form.helpTopics.split('\n').map(s => s.trim()).filter(Boolean),
      });
    } catch (err) {
      setSaveError(err.message || 'ذخیره‌ی تغییرات با خطا مواجه شد.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmLogout = () => {
    setLogoutDialogOpen(false);
    onClose?.();
    logout();
  };

  const handleConfirmDeleteAccount = async () => {
    setSaveError('');
    setIsDeleting(true);
    try {
      await deleteMyAccount();
      setDeleteDialogOpen(false);
      onClose?.();
      logout();
    } catch (err) {
      setDeleteDialogOpen(false);
      setSaveError(err.message || 'حذف حساب کاربری با خطا مواجه شد.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <Dialog open={open} onClose={saving || isDeleting ? undefined : onClose} fullWidth maxWidth="sm" scroll="paper">
        <Box component="form" onSubmit={submit} noValidate sx={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <DialogTitle sx={{ fontWeight: 800, color: NAVY }}>ویرایش پروفایل</DialogTitle>

          <DialogContent dividers>
            <Stack spacing={3} sx={{ pt: 0.5 }}>
              {/* Avatar */}
              <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                <Avatar src={form.avatarUrl || undefined} sx={{ width: 72, height: 72, fontSize: 24, bgcolor: '#CDD5DB', color: NAVY }}>
                  {initials(form.name)}
                </Avatar>
                <Box>
                  <Stack direction="row" spacing={1}>
                    <Button size="small" variant="outlined" onClick={() => fileRef.current?.click()} sx={{ color: NAVY, borderColor: NAVY }}>
                      تغییر تصویر
                    </Button>
                    {form.avatarUrl && (
                      <Button size="small" color="inherit" onClick={() => setForm(f => ({ ...f, avatarUrl: '', avatarFile: null }))}>حذف تصویر</Button>
                    )}
                  </Stack>
                  <Typography variant="caption" color={avatarError ? 'error' : 'text.secondary'} sx={{ display: 'block', mt: 0.5 }}>
                    {avatarError || `فرمت تصویر، حداکثر ${MAX_AVATAR_MB} مگابایت`}
                  </Typography>
                  <input ref={fileRef} type="file" accept="image/*" hidden onChange={onPickAvatar} />
                </Box>
              </Stack>

              <TextField
                label="نام و نام خانوادگی" required value={form.name} error={!!errors.name} helperText={errors.name}
                onChange={e => set('name', e.target.value)} slotProps={{ htmlInput: { maxLength: 60 } }}
              />
              <TextField
                label="نام کاربری"
                value={form.username}
                onChange={e => set('username', e.target.value)}
                placeholder="مثلاً: niusha_dev"
                helperText="نام کاربری شما در Tribe (حداکثر ۲۰ کاراکتر)"
                slotProps={{
                  htmlInput: {
                    dir: 'ltr',
                    style: { textAlign: 'left' },
                    maxLength: 20,
                  },
                }}
              />
              <TextField
                label="عنوان کوتاه" value={form.headline} onChange={e => set('headline', e.target.value)}
                helperText="مثلاً: توسعه‌دهنده‌ی فول‌استک · در حال ساخت وبی دسترس‌پذیرتر"
                slotProps={{ htmlInput: { maxLength: 100 } }}
              />
              <TextField
                label="جمله‌ی معرفی" multiline minRows={2} value={form.summary} onChange={e => set('summary', e.target.value)}
                helperText={`${fa(form.summary.length)} از ۱۶۰ نویسه`} slotProps={{ htmlInput: { maxLength: 160 } }}
              />

              <Autocomplete
                multiple freeSolo autoSelect options={[]} value={form.skills}
                onChange={(_, value) => set('skills', [...new Set(value.map(v => v.trim()).filter(Boolean))].slice(0, 15))}
                renderValue={(value, getItemProps) => value.map((option, index) => {
                  const { key, ...itemProps } = getItemProps({ index });
                  return <Chip key={key} label={option} size="small" {...itemProps} />;
                })}
                renderInput={params => (
                  <TextField {...params} label="مهارت‌ها و علایق" helperText="بعد از نوشتن هر مورد Enter بزنید (حداکثر ۱۵ مورد)" />
                )}
              />

              {/* Optional links */}
              <Box>
                <Typography color={NAVY} sx={{ fontWeight: 700, mb: 1.5 }}>لینک‌ها (اختیاری)</Typography>
                <Stack spacing={2}>
                  <TextField
                    label="گیت‌هاب" placeholder="https://github.com/username" value={form.links.github}
                    onChange={e => setIn('links', 'github', e.target.value)} error={!!errors.github} helperText={errors.github}
                    slotProps={ltrInput}
                  />
                  <TextField
                    label="لینکدین" placeholder="https://linkedin.com/in/username" value={form.links.linkedin}
                    onChange={e => setIn('links', 'linkedin', e.target.value)} error={!!errors.linkedin} helperText={errors.linkedin}
                    slotProps={ltrInput}
                  />
                  <TextField
                    label="ایمیل"
                    placeholder="example@gmail.com"
                    value={form.links.email}
                    onChange={e => setIn('links', 'email', e.target.value)}
                    error={!!errors.email}
                    helperText={errors.email}
                    slotProps={ltrInput}
                  />
                </Stack>
              </Box>

              {/* Collaboration status */}
              <Box>
                <Typography color={NAVY} sx={{ fontWeight: 700, mb: 1 }}>وضعیت همکاری</Typography>
                <FormControlLabel
                  control={<Switch checked={form.availableToHelp.enabled} onChange={e => setIn('availableToHelp', 'enabled', e.target.checked)} />}
                  label="آماده‌ی کمک به دیگران هستم"
                />
                <Autocomplete
                  multiple
                  freeSolo
                  options={[]}
                  value={
                    form.availableToHelp.note
                      ? form.availableToHelp.note.split('\n').filter(Boolean)
                      : []
                  }
                  disabled={!form.availableToHelp.enabled}
                  onChange={(_, value) =>
                    setIn(
                      'availableToHelp',
                      'note',
                      [...new Set(value.map(v => v.trim()).filter(Boolean))].join('\n')
                    )
                  }
                  renderValue={(value, getItemProps) =>
                    value.map((option, index) => {
                      const { key, ...itemProps } = getItemProps({ index });
                      return (
                        <Chip
                          key={key}
                          label={option}
                          size="small"
                          {...itemProps}
                        />
                      );
                    })
                  }
                  renderInput={params => (
                    <TextField
                      {...params}
                      fullWidth
                      size="small"
                      label="در چه زمینه‌هایی می‌توانم کمک کنم؟"
                      placeholder="عبارت را وارد کنید و Enter بزنید"
                      helperText="برای ثبت هر مورد Enter بزنید."
                    />
                  )}
                />
              </Box>

              {/* آخرین کادر: منتقل شده به زیر بخش «آماده‌ی کمک به دیگران هستم» */}
              <TextField
                label="می‌توانم در این موارد کمک کنم"
                multiline
                minRows={3}
                value={form.helpTopics}
                onChange={e => set('helpTopics', e.target.value)}
                helperText="هر مورد را در یک خط جدید بنویسید"
              />

              {/* دو دکمه خروج و پاک کردن حساب کاربری */}
              <Box>
                <Divider sx={{ mb: 2.5 }} />
                <Stack spacing={1.5}>
                  <Button
                    type="button"
                    fullWidth
                    variant="outlined"
                    disabled={saving || isDeleting}
                    onClick={() => setLogoutDialogOpen(true)}
                    sx={redOutlineButtonSx}
                  >
                    خروج از حساب کاربری
                  </Button>
                  <Button
                    type="button"
                    fullWidth
                    variant="outlined"
                    disabled={saving || isDeleting}
                    onClick={() => setDeleteDialogOpen(true)}
                    sx={redOutlineButtonSx}
                  >
                    پاک کردن حساب کاربری
                  </Button>
                </Stack>
              </Box>

              {saveError && <Alert severity="error">{saveError}</Alert>}
            </Stack>
          </DialogContent>

          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button onClick={onClose} disabled={saving || isDeleting} sx={{ color: NAVY }}>
              انصراف
            </Button>

            <Button
              type="submit"
              variant="contained"
              disabled={saving || isDeleting}
              sx={{ bgcolor: NAVY, px: 3, '&:hover': { bgcolor: '#0E2452' } }}
            >
              {saving ? 'در حال ذخیره...' : 'ذخیره‌ی تغییرات'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      {/* دیالوگ تأیید خروج از حساب کاربری */}
      <Dialog
        open={logoutDialogOpen}
        onClose={() => setLogoutDialogOpen(false)}
        dir="rtl"
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle sx={{ fontWeight: 800, color: '#D32F2F' }}>
          خروج از حساب کاربری
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            آیا مطمئن هستید که می‌خواهید از حساب کاربری خود خارج شوید؟
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
          <Button onClick={() => setLogoutDialogOpen(false)} color="inherit">
            انصراف
          </Button>
          <Button
            onClick={handleConfirmLogout}
            variant="outlined"
            sx={{
              ...redOutlineButtonSx,
              py: 0.75,
              px: 2.5,
              borderRadius: '10px',
            }}
          >
            بله، خارج شو
          </Button>
        </DialogActions>
      </Dialog>

      {/* دیالوگ تأیید حذف حساب کاربری */}
      <Dialog
        open={deleteDialogOpen}
        onClose={() => !isDeleting && setDeleteDialogOpen(false)}
        dir="rtl"
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle sx={{ fontWeight: 800, color: '#D32F2F' }}>
          حذف دائمی حساب کاربری
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            آیا مطمئن هستید که می‌خواهید حساب کاربری خود را پاک کنید؟ این عملیات غیرقابل بازگشت است و تمام پروژه‌های ساخته‌شده و اطلاعات شما حذف خواهد شد.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
          <Button
            onClick={() => setDeleteDialogOpen(false)}
            disabled={isDeleting}
            color="inherit"
          >
            انصراف
          </Button>
          <Button
            onClick={handleConfirmDeleteAccount}
            variant="outlined"
            disabled={isDeleting}
            startIcon={isDeleting ? <CircularProgress size={16} color="inherit" /> : null}
            sx={{
              ...redOutlineButtonSx,
              py: 0.75,
              px: 2.5,
              borderRadius: '10px',
            }}
          >
            {isDeleting ? 'در حال حذف...' : 'بله، حساب را حذف کن'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
