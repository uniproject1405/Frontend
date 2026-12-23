import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router';
import {
  Avatar,
  Badge,
  Box,
  Button,
  Container,
  Divider,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  Typography,
} from '@mui/material';
import SendOutlinedIcon from '@mui/icons-material/SendOutlined';
import FolderOpenOutlinedIcon from '@mui/icons-material/FolderOpenOutlined';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import PersonOutlineIcon from '@mui/icons-material/PersonOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import MenuIcon from '@mui/icons-material/Menu';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import TribeLogo from './TribeLogo';
import SiteLink from './SiteLink';
import { LOGIN_PATH } from '../services/currentUser';
import { useHeaderIdentity } from '../services/profileService';
import { useNotifications, markAllRead, markRead } from '../services/notificationService';
import { fetchConversations, fetchUnreadCount, useChatList } from '../services/chatService';
import NotificationRow from './NotificationRow';
import { useMyStats } from '../services/membershipService';
import { fa, faCount } from '../utils/fa';
import { useAuth } from '../hooks/useAuth.js';
import { useLogout } from '../hooks/useLogout.js';

const NAVY = '#071739';
const ICON_COLOR = '#4B6382';
const BACK_BUBBLE = '#A4B5C4';
const filled = { bgcolor: NAVY, textTransform: 'none', '&:hover': { bgcolor: '#0E2452' } };

const NAV_PUBLIC = [
  ['کاوش پروژه‌ها', '/explore', false],
  ['تبادل مهارت', '/skill-swap', false],
  ['یافتن افراد', null, false],
];

const NAV_AUTH = [
  ['پروژه‌های من', '/my-projects', true],
];

// آیکون حباب دوگانه کامل با رنگ‌های پالت Tribe
function TelegramChatIcon({ size = 24, frontColor = NAVY, backColor = BACK_BUBBLE }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'block' }}
    >
      {/* حباب عقبی (کامل و بدون بریدگی) */}
      <path
        d="M15 5.2C11.13 5.2 8 7.89 8 11.2C8 14.51 11.13 17.2 15 17.2C16.12 17.2 17.18 16.97 18.12 16.56L21.3 17.7L20.42 15.05C21.41 13.99 22 12.65 22 11.2C22 7.89 18.87 5.2 15 5.2Z"
        fill={backColor}
      />
      {/* حباب جلویی */}
      <path
        d="M9.2 6.8C5.22 6.8 2 9.58 2 13C2 14.48 2.61 15.84 3.63 16.91L2.7 19.6L5.98 18.43C6.95 18.92 8.04 19.2 9.2 19.2C13.18 19.2 16.4 16.42 16.4 13C16.4 9.58 13.18 6.8 9.2 6.8Z"
        fill={frontColor}
      />
    </svg>
  );
}

function HeaderNavLink({ label, to, end }) {
  if (!to) return <SiteLink label={label} to={null} sx={{ fontSize: 14.5 }} />;
  return (
    <Box
      component={NavLink}
      to={to}
      end={end}
      sx={{
        position: 'relative',
        py: 1.5,
        textDecoration: 'none',
        fontSize: 14.5,
        color: ICON_COLOR,
        fontWeight: 500,
        whiteSpace: 'nowrap',
        borderBottom: '2px solid transparent',
        transition: 'color .15s ease',
        '&:hover': { color: NAVY },
        '&.active': { color: NAVY, fontWeight: 700, borderBottomColor: NAVY },
      }}
    >
      {label}
    </Box>
  );
}

// Bell (notification popover) + avatar menu for signed-in users
function UserMenu() {
  const [bell, setBell] = useState(null);
  const [anchor, setAnchor] = useState(null);
  const { user } = useAuth();
  const logout = useLogout();
  const navigate = useNavigate();
  const stats = useMyStats();
  const { items: notes, unread } = useNotifications();
  const { totalUnread: localChatUnread } = useChatList();
  const [apiChatUnread, setApiChatUnread] = useState(null);
  const profile = useHeaderIdentity(user);

  const chatUnread = apiChatUnread !== null ? apiChatUnread : localChatUnread;

  useEffect(() => {
    fetchConversations().catch(() => {});

    const checkUnread = () => {
      if (document.visibilityState === 'visible') {
        fetchUnreadCount()
          .then((count) => setApiChatUnread(count))
          .catch(() => {});
      }
    };

    checkUnread();
    const timer = setInterval(checkUnread, 1000);

    window.addEventListener('focus', checkUnread);
    document.addEventListener('visibilitychange', checkUnread);

    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', checkUnread);
      document.removeEventListener('visibilitychange', checkUnread);
    };
  }, []);

  const closeBell = () => setBell(null);
  const close = () => setAnchor(null);
  const go = (to) => () => { close(); navigate(to); };
  const item = (to, Icon, label, note) => (
    <MenuItem onClick={go(to)}>
      <ListItemIcon><Icon fontSize="small" /></ListItemIcon>
      <ListItemText primary={label} secondary={note} slotProps={{ secondary: { sx: { whiteSpace: 'normal' } } }} />
    </MenuItem>
  );

  return (
    <>
      <IconButton onClick={() => navigate('/chat')} aria-label="گفت‌وگو و مذاکره" sx={{ color: NAVY }}>
        <Badge
          badgeContent={faCount(chatUnread)}
          invisible={!chatUnread}
          sx={{
            '& .MuiBadge-badge': {
              bgcolor: NAVY,
              color: '#fff',
              fontWeight: 700,
              fontSize: '0.68rem',
              minWidth: 18,
              height: 18,
              padding: '0 4px',
              borderRadius: '999px',
              border: '2px solid #fff',
              top: -2,
              right: -4,
              left: 'auto',
              transform: 'none',
            },
          }}
        >
          <TelegramChatIcon size={24} frontColor={NAVY} backColor={BACK_BUBBLE} />
        </Badge>
      </IconButton>
      <IconButton onClick={(e) => setBell(e.currentTarget)} aria-label="اعلان‌ها" sx={{ color: ICON_COLOR }}>
        <Badge badgeContent={faCount(unread)} invisible={!unread} color="error">
          <NotificationsNoneIcon />
        </Badge>
      </IconButton>

      <IconButton onClick={(e) => setAnchor(e.currentTarget)} aria-label="منوی کاربر" size="small">
        <Avatar
          src={profile.avatarUrl && !String(profile.avatarUrl).includes('default-avatar') ? profile.avatarUrl : undefined}
          sx={{ width: 36, height: 36, fontSize: 14, bgcolor: '#E3C39D', color: NAVY }}
        >
          {(profile.name || 'ک').trim()[0]}
        </Avatar>
      </IconButton>

      <Menu anchorEl={bell} open={Boolean(bell)} onClose={closeBell} slotProps={{ paper: { sx: { width: 360, maxWidth: 'calc(100vw - 24px)' } } }}>
        <Box sx={{ px: 2, py: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography sx={{ fontWeight: 700 }}>اعلان‌ها</Typography>
          <Button size="small" disabled={unread === 0} onClick={markAllRead}>خواندن همه</Button>
        </Box>
        <Divider />
        {notes.length === 0 && <Typography color="text.secondary" sx={{ p: 2 }}>اعلان تازه‌ای ندارید</Typography>}
        {notes.slice(0, 5).map((n) => (
          <NotificationRow key={n.id} item={n} dense onOpen={(x) => { markRead(x.id); closeBell(); navigate(x.link || '/my-projects'); }} />
        ))}
        <Divider />
        <MenuItem onClick={() => { closeBell(); navigate('/notifications'); }} sx={{ justifyContent: 'center', fontWeight: 600 }}>
          مشاهده همه اعلان‌ها
        </MenuItem>
      </Menu>

      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={close} slotProps={{ paper: { sx: { width: 260, maxWidth: 'calc(100vw - 24px)' } } }}>
        <Box sx={{ px: 2, py: 1.5 }}>
          <Typography sx={{ fontWeight: 700, wordBreak: 'break-word' }}>{profile.name}</Typography>
          {profile.headline && <Typography variant="body2" color="text.secondary">{profile.headline}</Typography>}
        </Box>
        <Divider />
        {item('/my-projects', FolderOpenOutlinedIcon, 'پروژه‌های من', stats.toReview > 0 ? `${fa(stats.toReview)} درخواست برای بررسی` : '')}
        {item('/create-project', AddRoundedIcon, 'ساخت پروژه جدید')}
        {item('/my-projects?tab=requests', SendOutlinedIcon, 'درخواست‌های ارسالی', stats.waiting > 0 ? `${fa(stats.waiting)} در انتظار` : '')}
        {item('/chat', () => <TelegramChatIcon size={20} frontColor={NAVY} backColor={BACK_BUBBLE} />, 'گفت‌وگو و مذاکره', chatUnread > 0 ? `${fa(chatUnread)} پیام جدید` : '')}
        {item('/notifications', NotificationsNoneIcon, 'اعلان‌ها', unread > 0 ? `${fa(unread)} خوانده‌نشده` : '')}
        {item('/profile', PersonOutlineIcon, 'پروفایل')}

        <Divider />
        <MenuItem onClick={() => { close(); logout(); }}>
          <ListItemIcon><LogoutIcon fontSize="small" /></ListItemIcon>
          خروج
        </MenuItem>
      </Menu>
    </>
  );
}

export default function SiteHeader() {
  const { isAuthenticated } = useAuth();
  const [mobileNav, setMobileNav] = useState(null);
  const navItems = isAuthenticated
    ? [NAV_PUBLIC[0], ...NAV_AUTH, NAV_PUBLIC[1], NAV_PUBLIC[2]]
    : NAV_PUBLIC;

  return (
    <Box component="header" sx={{ bgcolor: '#fff', borderBottom: '1px solid #E3E8EF', position: 'sticky', top: 0, zIndex: 20 }}>
      <Container
        maxWidth="lg"
        sx={{ py: 0.25, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5, flexWrap: 'nowrap' }}
      >
        <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', flexShrink: 0 }}>
          <IconButton
            aria-label="منوی ناوبری"
            onClick={(e) => setMobileNav(e.currentTarget)}
            sx={{ display: { xs: 'inline-flex', md: 'none' }, color: NAVY }}
          >
            <MenuIcon />
          </IconButton>
          <Box component={Link} to="/" aria-label="صفحه اصلی Tribe" sx={{ textDecoration: 'none', display: 'flex', alignItems: 'center' }}>
            <TribeLogo height={56} />
          </Box>
        </Stack>

        <Menu
          anchorEl={mobileNav}
          open={Boolean(mobileNav)}
          onClose={() => setMobileNav(null)}
          slotProps={{ paper: { sx: { width: 240, maxWidth: 'calc(100vw - 24px)' } } }}
        >
          {isAuthenticated && [
            ['داشبورد (پروژه‌های من)', '/my-projects'],
            ['ساخت پروژه جدید', '/create-project'],
            ['گفت‌وگو و مذاکره', '/chat'],
            ['پروفایل', '/profile'],
          ].map(([label, to]) => (
            <MenuItem key={to} component={Link} to={to} onClick={() => setMobileNav(null)} sx={{ fontWeight: 700, color: NAVY }}>
              {label}
            </MenuItem>
          ))}
          {isAuthenticated && <Divider />}
          {NAV_PUBLIC.map(([label, to]) =>
            to ? (
              <MenuItem key={label} component={Link} to={to} onClick={() => setMobileNav(null)}>
                {label}
              </MenuItem>
            ) : (
              <MenuItem key={label} disabled>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: 1 }}>
                  <span>{label}</span>
                  <Box component="span" sx={{ fontSize: 10, px: 0.75, py: 0.1, borderRadius: 1, bgcolor: '#F0F3F8', color: ICON_COLOR }}>به‌زودی</Box>
                </Box>
              </MenuItem>
            )
          )}
        </Menu>

        <Stack direction="row" spacing={3} sx={{ alignItems: 'center', display: { xs: 'none', md: 'flex' } }}>
          {navItems.map(([label, to, end]) => (
            <HeaderNavLink key={label} label={label} to={to} end={end} />
          ))}
        </Stack>

        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexShrink: 0 }}>
          {isAuthenticated ? (
            <>
              <Button
                component={Link}
                to="/create-project"
                variant="contained"
                size="small"
                startIcon={<AddRoundedIcon />}
                sx={{ ...filled, borderRadius: 2, px: 1.75, display: { xs: 'none', md: 'inline-flex' } }}
              >
                ساخت پروژه
              </Button>
              <UserMenu />
            </>
          ) : (
            <>
              <Button component={Link} to={LOGIN_PATH} sx={{ color: NAVY, fontWeight: 600, textTransform: 'none' }}>ورود</Button>
              <Button component={Link} to="/signup" variant="contained" sx={{ ...filled, whiteSpace: 'nowrap' }}>
                <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>عضویت در Tribe</Box>
                <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>عضویت</Box>
              </Button>
            </>
          )}
        </Stack>
      </Container>
    </Box>
  );
}
