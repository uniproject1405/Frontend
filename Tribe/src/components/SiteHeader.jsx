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
        d="M
