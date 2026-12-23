import ProjectViewSwitch from "../components/ProjectViewSwitch";

import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  Snackbar,
  Stack,
  Typography,
} from '@mui/material';
import ArrowOutwardIcon from '@mui/icons-material/ArrowOutward';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';

import ExploreProjectCard from '../components/ExploreProjectCard';
import ProfileEditDialog from '../components/ProfileEditDialog';

import { useAuth } from '../hooks/useAuth.js';
import { useLogout } from '../hooks/useLogout.js';
import { fetchMyProfile, saveMyProfile, deleteMyAccount } from '../services/profileService';
import { getJoinedProjects } from '../services/membershipService';
import { getMyProjects } from '../services/projectService';
import { fa } from '../utils/fa';

const NAVY = '#071739';
const BEIGE = '#E3C39D';

const initials = (name = '') =>
  name.trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2);

const cardSx = {
  bgcolor: '#fff',
  border: '1px solid #E3E8EF',
  borderRadius: 3,
  p: 3,
};

const OutArrow = props => (
  <ArrowOutwardIcon
    {...props}
    sx={{ transform: 'scaleX(-1)', ...props.sx }}
  />
);

function Section({ title, children }) {
  return (
    <Box sx={cardSx}>
      <Typography variant="h6" color={NAVY} sx={{ fontWeight: 800, mb: 2 }}>
        {title}
      </Typography>
      {children}
    </Box>
  );
}

function StatusBadge({ children, color }) {
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 1,
        px: 1.75,
        py: 0.75,
        borderRadius: 1.5,
        fontSize: 13,
        color: NAVY,
        bgcolor: color,
      }}
    >
      <Box
        component="span"
        sx={{
          width: 6,
          height: 6,
          borderRadius: '50%',
          bgcolor: NAVY,
        }}
      />
      {children}
    </Box>
  );
}

const BADGE_COLLAB = '#E3E8F0';
const BADGE_HELP = '#F1E6D8';

function ProjectsSection({ title, projects }) {
  const [viewMode, setViewMode] = useState("grid");
  return (
    <Box>
      <Stack
        direction="row"
        spacing={2}
        sx={{ justifyContent: 'space-between', alignItems: 'baseline', mb: 2 }}
      >
        <Typography variant="h5" color={NAVY} sx={{ fontWeight: 800 }}>
          {title}
        </Typography>

        <Typography color="text.secondary" sx={{ fontSize: 14, flexShrink: 0 }}>
          {fa(projects.length)} پروژه
        </Typography>
      </Stack>

      {projects.length === 0 ? (
        <Box sx={{ ...cardSx, py: 2.5 }}>
          <Typography color="text.secondary">
            هنوز پروژه‌ای در این بخش نیست.
          </Typography>
        </Box>
      ) : (
        <>
          <Box sx={{ display: "flex", justifyContent: "flex-end", mb: 1.5 }}>
            <ProjectViewSwitch value={viewMode} onChange={setViewMode} />
          </Box>
          <Box
            className={viewMode === "list" ? "td-view1" : viewMode === "compact" ? "td-view2" : undefined}
            sx={{
              display: 'grid',
              gridTemplateColumns: viewMode !== "grid" ? "minmax(0,1fr)" : {
                xs: '1fr',
                sm: 'repeat(2, 1fr)',
              },
              gap: 2.5,
            }}
          >
            {projects.map(project => (
              <ExploreProjectCard
                key={project.id}
                project={project}
                originTrail={[{ label: 'پروفایل', to: '/profile' }]}
              />
            ))}
          </Box>
        </>
      )}
    </Box>
  );
}

// Adapt Tribe project data to the props expected by ExploreProjectCard.
function prepareProject(project, owner, accepted = 0) {
  return {
    ...project,
    type: project.type || project.project_type || 'development',
    accepted,
    openRoles: project.openRoles || [],
    creator: {
      ...project.creator,
      name: owner?.name || project.creator?.name || 'نامشخص',
      role: owner?.headline || '',
    },
  };
}

export default function Profile() {
  const { user } = useAuth();
  const logout = useLogout();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const [profile, allProjects, joinedResults] = await Promise.all([
          fetchMyProfile(user),
          getMyProjects().catch(() => []),
          getJoinedProjects().catch(() => []),
        ]);

        const createdProjects = allProjects
          .filter(project => !project.role || project.role === 'creator')
          .map(project =>
            prepareProject(
              project,
              { name: profile.name, headline: profile.headline },
              Number(project.accepted_count ?? project.accepted ?? 0) || 0
            )
          );

        const joinedProjects = joinedResults.map(item =>
          prepareProject(
            item.project,
            item.owner,
            item.memberCount
          )
        );

        if (active) {
          setData({
            profile,
            createdProjects,
            joinedProjects,
          });
        }
      } catch (err) {
        if (active) {
          setError(
            err.message || 'دریافت پروفایل با خطا مواجه شد.'
          );
        }
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, [user]);

  const handleSave = async values => {
    const profile = await saveMyProfile(values, data?.profile);

    setData(previous => ({
      ...previous,
      profile,
    }));

    setEditing(false);
    setSaved(true);
  };

  const handleConfirmLogout = () => {
    setLogoutDialogOpen(false);
    logout();
  };

  const handleConfirmDeleteAccount = async () => {
    setError('');
    setIsDeleting(true);
    try {
      await deleteMyAccount();
      setDeleteDialogOpen(false);
      logout();
    } catch (err) {
      setDeleteDialogOpen(false);
      setError(err.message || 'حذف حساب کاربری با خطا مواجه شد.');
    } finally {
      setIsDeleting(false);
    }
  };

  const p = data?.profile;

  const contactLinks = p
    ? [
        ['GitHub', p.links.github, false],
        ['LinkedIn', p.links.linkedin, false],
        [p.links.email || 'ایمیل', p.links.email && `mailto:${p.links.email}`, true],
      ].filter(([, href]) => href)
    : [];

  return (
    <Box>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {!p && !error && (
        <Typography color="text.secondary">
          در حال بارگذاری پروفایل...
        </Typography>
      )}

      {p && (
        <>
          {p.exists === false && (
            <Alert
              severity="info"
              sx={{ mb: 3 }}
              action={
                <Button color="inherit" size="small" onClick={() => setEditing(true)}>
                  تکمیل پروفایل
                </Button>
              }
            >
              پروفایل شما هنوز تکمیل نشده است. برای ساخت پروژه یا ارسال درخواست عضویت، نام، عنوان شغلی و حداقل یک مهارت انگلیسی ثبت کنید.
            </Alert>
          )}

          <Box sx={{ ...cardSx, mb: 3.5 }}>
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              spacing={3}
              sx={{ justifyContent: 'space-between', alignItems: { xs: 'stretch', md: 'center' } }}
            >
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2.5} sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, flex: 1, minWidth: 0 }}>
                <Avatar
                  src={p.avatarUrl || undefined}
                  sx={{
                    width: 88,
                    height: 88,
                    fontSize: 32,
                    bgcolor: '#CDD5DB',
                    color: NAVY,
                    flexShrink: 0,
                  }}
                >
                  {initials(p.name)}
                </Avatar>

                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Stack direction="row" spacing={1.5} useFlexGap sx={{ alignItems: 'baseline', flexWrap: 'wrap' }}>
                    <Typography variant="h4" dir="auto" color={NAVY} sx={{ fontWeight: 800 }}>
                      {p.name}
                    </Typography>
                    {p.username && (
                      <Typography dir="ltr" sx={{ color: '#7A899B', fontSize: 14 }}>
                        @{p.username}
                      </Typography>
                    )}
                  </Stack>

                  {p.headline && (
                    <Typography dir="auto" color="#4B6382" sx={{ mt: 0.5, fontWeight: 500 }}>
                      {p.headline}
                    </Typography>
                  )}

                  {p.summary && (
                    <Typography dir="auto" color="text.secondary" sx={{ mt: 1, lineHeight: 1.8 }}>
                      {p.summary}
                    </Typography>
                  )}

                  {(contactLinks.length > 0 || p.availableToHelp.enabled) && (
                    <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center', mt: 2 }}>
                      {p.availableToHelp.enabled && <StatusBadge color={BADGE_HELP}>آماده‌ی کمک به دیگران</StatusBadge>}
                      {contactLinks.map(([label, href, isMail]) => (
                        <Button
                          key={label}
                          component="a"
                          href={href}
                          target={isMail ? undefined : '_blank'}
                          rel={isMail ? undefined : 'noopener noreferrer'}
                          size="small"
                          variant="outlined"
                          startIcon={isMail ? <EmailOutlinedIcon fontSize="small" /> : undefined}
                          endIcon={isMail ? undefined : <OutArrow fontSize="small" />}
                          sx={{
                            borderColor: '#E3E8EF',
                            color: NAVY,
                            bgcolor: '#FAFCFE',
                            textTransform: 'none',
                            borderRadius: 1.5,
                            '&:hover': { bgcolor: '#F0F3F8', borderColor: '#CDD5DB' },
                          }}
                        >
                          <bdi dir={isMail ? 'ltr' : 'auto'}>{label}</bdi>
                        </Button>
                      ))}
                    </Stack>
                  )}
                </Box>
              </Stack>

              <Divider orientation="vertical" flexItem sx={{ display: { xs: 'none', md: 'block' } }} />

              <Stack spacing={1.5} sx={{ minWidth: { md: 220 }, alignItems: { xs: 'stretch', md: 'flex-end' } }}>
                <Stack direction="row" spacing={3} sx={{ justifyContent: { xs: 'flex-start', md: 'flex-end' } }}>
                  <Box sx={{ textAlign: { xs: 'right', md: 'center' } }}>
                    <Typography variant="h5" color={NAVY} sx={{ fontWeight: 800 }}>
                      {fa(data.createdProjects.length)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      پروژه ساخته‌شده
                    </Typography>
                  </Box>
                  <Box sx={{ textAlign: { xs: 'right', md: 'center' } }}>
                    <Typography variant="h5" color={NAVY} sx={{ fontWeight: 800 }}>
                      {fa(data.joinedProjects.length)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      تیم عضوشده
                    </Typography>
                  </Box>
                </Stack>

                <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
                  <Button
                    variant="contained"
                    startIcon={<EditOutlinedIcon />}
                    onClick={() => setEditing(true)}
                    sx={{
                      bgcolor: NAVY,
                      color: '#FFFFFF',
                      px: 2.2,
                      fontWeight: 700,
                      '&:hover': { bgcolor: '#0B2454' },
                    }}
                  >
                    ویرایش پروفایل
                  </Button>
                  <Button component={RouterLink} to="/my-projects" variant="outlined" sx={{ borderColor: '#CDD5DB', color: NAVY }}>
                    مدیریت پروژه‌ها
                  </Button>
                </Stack>
              </Stack>
            </Stack>
          </Box>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr',
                md: '2fr 1fr',
              },
              gap: 3,
              alignItems: 'start',
            }}
          >
            <Stack spacing={3} sx={{ minWidth: 0 }}>
              <Section title="کمی درباره‌ی من">
                {p.about ? (
                  <Typography
                    dir="auto"
                    color="text.secondary"
                    sx={{ whiteSpace: 'pre-line', lineHeight: 2 }}
                  >
                    {p.about}
                  </Typography>
                ) : (
                  <Typography color="text.secondary">
                    هنوز چیزی درباره‌ی خودتان ننوشته‌اید.
                    از «ویرایش پروفایل» اضافه کنید.
                  </Typography>
                )}
              </Section>

              <Section title="مهارت‌ها و علایق">
                {p.skills.length ? (
                  <Stack
                    direction="row"
                    spacing={1}
                    useFlexGap
                    sx={{ flexWrap: 'wrap' }}
                  >
                    {p.skills.map(skill => (
                      <Box
                        key={skill}
                        component="span"
                        sx={{
                          px: 1.75,
                          py: 0.75,
                          borderRadius: 1.5,
                          fontSize: 13,
                          bgcolor: '#F0F3F8',
                          color: '#4B6382',
                        }}
                      >
                        {skill}
                      </Box>
                    ))}
                  </Stack>
                ) : (
                  <Typography color="text.secondary">
                    هنوز مهارتی اضافه نکرده‌اید.
                  </Typography>
                )}
              </Section>

              <Box sx={{ pt: 1 }}>
                <ProjectsSection
                  title="پروژه‌هایی که ایجاد کرده‌ام"
                  projects={data.createdProjects}
                />
              </Box>

              <ProjectsSection
                title="پروژه‌هایی که در آن‌ها عضو شده‌ام"
                projects={data.joinedProjects}
              />
            </Stack>

            <Stack spacing={3} sx={{ minWidth: 0 }}>
              <Section title="بیایید با هم بسازیم یا یاد بگیریم.">
                {!p.openToCollab.enabled &&
                !p.availableToHelp.enabled ? (
                  <Typography color="text.secondary">
                    وضعیت همکاری شما خاموش است. از «ویرایش پروفایل»
                    می‌توانید آن را فعال کنید.
                  </Typography>
                ) : (
                  <Stack spacing={2.5} sx={{ alignItems: 'flex-start' }}>
                    {p.availableToHelp.enabled && (
                      <Box>
                        <StatusBadge color={BADGE_HELP}>
                          آماده‌ی کمک به دیگران
                        </StatusBadge>

                        {p.availableToHelp.note && (
                          <Stack
                            direction="row"
                            spacing={1}
                            useFlexGap
                            flexWrap="wrap"
                            sx={{ mt: 1.25 }}
                          >
                            {p.availableToHelp.note
                              .split('\n')
                              .filter(Boolean)
                              .map((topic, index) => (
                                <Chip
                                  key={index}
                                  label={topic}
                                  size="small"
                                  variant="outlined"
                                  sx={{
                                    borderColor: BEIGE,
                                    color: NAVY,
                                    borderRadius: 2,
                                  }}
                                />
                              ))}
                          </Stack>
                        )}
                      </Box>
                    )}
                  </Stack>
                )}
              </Section>

              {p.helpTopics.length > 0 && (
                <Section title="می‌توانم در این موارد کمک کنم...">
                  <Box
                    component="ul"
                    sx={{
                      m: 0,
                      pl: 0,
                      pr: 2.5,
                      color: 'text.secondary',
                      lineHeight: 2.2,
                    }}
                  >
                    {p.helpTopics.map(topic => (
                      <li key={topic}>{topic}</li>
                    ))}
                  </Box>

                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mt: 2 }}
                  >
                    یک سؤال دقیق، بهترین نقطه‌ی شروع است.
                  </Typography>
                </Section>
              )}

              <Box
                sx={{
                  bgcolor: NAVY,
                  color: '#fff',
                  borderRadius: 3,
                  p: 3,
                }}
              >
                <Typography
                  variant="h6"
                  sx={{ fontWeight: 800, lineHeight: 1.7 }}
                >
                  یک سؤال خوب.
                  <br />
                  یک قدم بعدیِ مفید.
                </Typography>

                <Typography
                  variant="body2"
                  sx={{ lineHeight: 1.9, mt: 1.5, color: 'rgba(255,255,255,.75)' }}
                >
                  تبادل مهارت برای راهنمایی عملی است، نه یک مسیر طولانی.
                  آنچه امتحان کرده‌اید و جایی که گیر کرده‌اید را بنویسید.
                </Typography>

                <Button
                  component={RouterLink}
                  to="/skill-swap"
                  endIcon={<OutArrow fontSize="small" />}
                  sx={{
                    color: BEIGE,
                    px: 0,
                    mt: 2,
                    '&:hover': {
                      bgcolor: 'transparent',
                      textDecoration: 'underline',
                    },
                  }}
                >
                  راهنمایی بگیرید در تبادل مهارت
                </Button>
              </Box>

              {/* کادر مدیریت حساب - زیر کادر سرمه‌ای */}
              <Section title="مدیریت حساب">
                <Stack spacing={1.5}>
                  <Button
                    fullWidth
                    variant="outlined"
                    startIcon={<LogoutIcon fontSize="small" />}
                    onClick={() => setLogoutDialogOpen(true)}
                    sx={{
                      bgcolor: '#FFFFFF',
                      color: NAVY,
                      borderColor: '#CDD5DB',
                      borderRadius: '10px',
                      py: 1.25,
                      fontWeight: 600,
                      textTransform: 'none',
                      '&:hover': {
                        bgcolor: '#FFFFFF',
                        borderColor: NAVY,
                      },
                    }}
                  >
                    خروج از حساب
                  </Button>

                  <Button
                    fullWidth
                    variant="outlined"
                    startIcon={<DeleteOutlinedIcon fontSize="small" />}
                    onClick={() => setDeleteDialogOpen(true)}
                    sx={{
                      bgcolor: '#FFFFFF',
                      color: '#C62828',
                      borderColor: '#D89B9B',
                      borderRadius: '10px',
                      py: 1.25,
                      fontWeight: 600,
                      textTransform: 'none',
                      '&:hover': {
                        bgcolor: '#FFFFFF',
                        borderColor: '#B71C1C',
                        color: '#B71C1C',
                      },
                    }}
                  >
                    حذف حساب کاربری
                  </Button>
                </Stack>
              </Section>
            </Stack>
          </Box>

          {editing && (
            <ProfileEditDialog
              open
              profile={p}
              onClose={() => setEditing(false)}
              onSave={handleSave}
            />
          )}
        </>
      )}

      {/* دیالوگ تأیید خروج از حساب */}
      <Dialog
        open={logoutDialogOpen}
        onClose={() => setLogoutDialogOpen(false)}
        dir="rtl"
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle sx={{ fontWeight: 800, color: NAVY }}>
          خروج از حساب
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
              bgcolor: '#FFFFFF',
              color: NAVY,
              borderColor: NAVY,
              borderRadius: '10px',
              px: 2.5,
              '&:hover': { bgcolor: '#FFFFFF' },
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
        <DialogTitle sx={{ fontWeight: 800, color: '#C62828' }}>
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
              bgcolor: '#FFFFFF',
              color: '#C62828',
              borderColor: '#C62828',
              borderRadius: '10px',
              px: 2.5,
              '&:hover': { bgcolor: '#FFFFFF', borderColor: '#B71C1C' },
            }}
          >
            {isDeleting ? 'در حال حذف...' : 'بله، حساب را حذف کن'}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={saved}
        autoHideDuration={3000}
        onClose={() => setSaved(false)}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'center',
        }}
      >
        <Alert
          severity="success"
          variant="filled"
          onClose={() => setSaved(false)}
        >
          تغییرات پروفایل ذخیره شد.
        </Alert>
      </Snackbar>
    </Box>
  );
}
