import { useEffect, useRef, useState } from "react";
import { useSearchParams, useNavigate, Link as RouterLink } from "react-router";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  InputAdornment,
  List,
  ListItemAvatar,
  ListItemButton,
  ListItemText,
  Menu,
  MenuItem,
  Popover,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import SendOutlinedIcon from "@mui/icons-material/SendOutlined";
import SearchIcon from "@mui/icons-material/Search";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import DoneIcon from "@mui/icons-material/Done";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import FolderOpenOutlinedIcon from "@mui/icons-material/FolderOpenOutlined";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import BlockIcon from "@mui/icons-material/Block";
import SentimentSatisfiedAltIcon from "@mui/icons-material/SentimentSatisfiedAlt";
import GroupAddOutlinedIcon from "@mui/icons-material/GroupAddOutlined";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import PersonAddOutlinedIcon from "@mui/icons-material/PersonAddOutlined";
import ExitToAppIcon from "@mui/icons-material/ExitToApp";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutlined";
import CloseIcon from "@mui/icons-material/Close";
import NotificationsOffOutlinedIcon from "@mui/icons-material/NotificationsOffOutlined";
import NotificationsActiveOutlinedIcon from "@mui/icons-material/NotificationsActiveOutlined";
import AdminPanelSettingsOutlinedIcon from "@mui/icons-material/AdminPanelSettingsOutlined";
import PersonRemoveOutlinedIcon from "@mui/icons-material/PersonRemoveOutlined";

import ChatBubbleIcon from "../components/ChatBubbleIcon";

import {
  useChatList,
  fetchConversations,
  fetchMessages,
  sendMessage,
  deleteMessage,
  deleteConversation,
  blockUser,
  unblockUser,
  startOrGetConversation,
  createGroup,
  inviteToGroup,
  respondToGroupInvitation,
  leaveGroup,
  formatChatTime,
  toggleMuteConversation,
  removeGroupMember,
  toggleGroupAdmin,
} from "../services/chatService";
import { useAuth } from "../hooks/useAuth.js";
import { searchUsers, useHeaderIdentity } from "../services/profileService";
import { fa } from "../utils/fa";

const cleanAvatar = (url) =>
  url && !String(url).includes("default-avatar") ? url : undefined;

const NAVY = "#071739";
const NAVY_HOVER = "#0E2452";
const BEIGE = "#E3C39D";
const MUTED = "#4B6382";
const BORDER = "#CDD5DB";

const POLL_MS = 5000;

const EMOJIS = [
  "😀", "😃", "😄", "😁", "😆", "😅", "🤣", "😂",
  "🙂", "😉", "😊", "😇", "🥰", "😍", "🤩", "😘",
  "😋", "😜", "🤪", "🤔", "🤗", "🤭", "🤫", "🤐",
  "😐", "😑", "😶", "😏", "😒", "🙄", "😬", "😴",
  "😔", "😕", "🙁", "😮", "😲", "😳", "🥺", "😢",
  "😭", "😤", "😠", "😡", "😎", "🤓", "🧐", "🥳",
  "👍", "👎", "👌", "✌️", "🤞", "🙏", "👏", "🙌",
  "🤝", "💪", "❤️", "🧡", "💛", "💚", "💙", "💜",
  "🔥", "✨", "🎉", "🎊", "✅", "❌", "⭐", "💯",
];

export default function Chat() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const { conversations, totalUnread } = useChatList();
  const { user } = useAuth();
  const myProfile = useHeaderIdentity(user);

  const [selectedConvId, setSelectedConvId] = useState(null);
  const [tempConversation, setTempConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchedUsers, setSearchedUsers] = useState([]);
  const [searchingUsers, setSearchingUsers] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [chatError, setChatError] = useState("");
  const [chatSuccess, setChatSuccess] = useState("");
  const [showMobileList, setShowMobileList] = useState(true);

  const [headerMenuAnchor, setHeaderMenuAnchor] = useState(null);
  const [msgMenuAnchor, setMsgMenuAnchor] = useState(null);
  const [selectedMsg, setSelectedMsg] = useState(null);
  const [emojiAnchor, setEmojiAnchor] = useState(null);
  const [confirmDeleteChat, setConfirmDeleteChat] = useState(null);

  // --- Group states ---
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [groupTitle, setGroupTitle] = useState("");
  const [groupAvatarFile, setGroupAvatarFile] = useState(null);
  const [creatingGroup, setCreatingGroup] = useState(false);

  const [groupProfileOpen, setGroupProfileOpen] = useState(false);
  const [inviteUsername, setInviteUsername] = useState("");
  const [inviting, setInviting] = useState(false);
  const [inviteError, setInviteError] = useState("");
  const [inviteSuccess, setInviteSuccess] = useState("");

  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);
  const [respondingInvite, setRespondingInvite] = useState(false);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const targetUserId = searchParams.get("user");
  const targetUserName = searchParams.get("userName");
  const targetUsername = searchParams.get("username");
  const targetProjectId = searchParams.get("project");
  const targetProjectTitle = searchParams.get("projectTitle");

  const activeConvId = selectedConvId;

  useEffect(() => {
    fetchConversations().catch((err) => {
      setChatError(err?.message || "دریافت گفت‌وگوها ممکن نشد.");
    });
  }, []);

  useEffect(() => {
    const q = searchQuery.trim().replace(/^@/, "");
    if (q.length < 2) {
      setSearchedUsers([]);
      setSearchingUsers(false);
      return;
    }

    let cancelled = false;
    setSearchingUsers(true);

    const timer = setTimeout(async () => {
      try {
        const list = await searchUsers(q);
        if (!cancelled) {
          const needle = q.toLowerCase();
          setSearchedUsers(
            list.filter(
              (p) =>
                p.username &&
                p.username !== user?.username &&
                p.username.toLowerCase().includes(needle)
            )
          );
        }
      } catch {
        if (!cancelled) setSearchedUsers([]);
      } finally {
        if (!cancelled) setSearchingUsers(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery, user?.username]);

  useEffect(() => {
    if (!targetUserId) return;
    let cancelled = false;
    setLoadingMessages(true);
    setMessages([]);

    startOrGetConversation(
      targetUserId,
      targetProjectId,
      targetUserName || targetUsername
        ? {
            id: targetUserId,
            username: targetUsername || undefined,
            display_name: targetUserName || targetUsername,
          }
        : null,
      targetProjectTitle
        ? {
            id: targetProjectId,
            title: targetProjectTitle,
            status: "open",
          }
        : null
    )
      .then((conv) => {
        if (!cancelled && conv) {
          setChatError("");
          setTempConversation(conv);
          setSelectedConvId(conv.id);
          setShowMobileList(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setChatError(err?.message || "شروع گفت‌وگو ممکن نشد.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [targetUserId, targetProjectId, targetUserName, targetUsername, targetProjectTitle]);

  const activeConversation =
    conversations.find((c) => String(c.id) === String(activeConvId)) ||
    (tempConversation && String(tempConversation.id) === String(activeConvId) ? tempConversation : null);

  const isGroup = Boolean(activeConversation?.is_group);
  const isGroupMember = !isGroup || Boolean(activeConversation?.is_member);
  const isMuted = Boolean(activeConversation?.is_muted);
  const isCreator = Boolean(activeConversation?.is_creator);
  const isAdmin = Boolean(activeConversation?.is_admin);
  const adminIds = activeConversation?.admin_ids || [];
  const myInvitation = isGroup ? activeConversation?.my_invitation : null;
  const isPendingInvite = isGroup && !isGroupMember && Boolean(myInvitation);

  useEffect(() => {
    if (!activeConvId) return;
    if (isPendingInvite) {
      setMessages([]);
      setLoadingMessages(false);
      return;
    }
    let cancelled = false;
    fetchMessages(activeConvId)
      .then((data) => {
        if (!cancelled) {
          setMessages(data || []);
          setLoadingMessages(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadingMessages(false);
          setChatError(err?.message || "دریافت پیام‌ها ممکن نشد.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [activeConvId, isPendingInvite]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === "hidden") return;
      fetchConversations().catch(() => {});
      if (activeConvId && !isPendingInvite) {
        fetchMessages(activeConvId)
          .then((data) => setMessages(data || []))
          .catch(() => {});
      }
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [activeConvId, isPendingInvite]);

  const lastScrolledConv = useRef(null);
  useEffect(() => {
    const list = messagesEndRef.current?.parentElement;
    if (!list || !messages.length) return;
    const opened = lastScrolledConv.current !== activeConvId;
    lastScrolledConv.current = activeConvId;
    list.scrollTo({ top: list.scrollHeight, behavior: opened ? "auto" : "smooth" });
  }, [messages, activeConvId]);

  const isBlockedByMe = Boolean(activeConversation?.is_blocked_by_me);
  const hasBlockedMe = Boolean(activeConversation?.has_blocked_me);
  const isChatBlocked = !isGroup && (isBlockedByMe || hasBlockedMe);

  const filteredConversations = conversations
    .filter((c) => {
      if (!searchQuery.trim()) return true;
      const query = searchQuery.toLowerCase();
      if (c.is_group) {
        return (c.title || "").toLowerCase().includes(query);
      }
      const name = c.other_participant?.display_name || c.other_participant?.username || "";
      const projectTitle = c.project?.title || "";
      return name.toLowerCase().includes(query) || projectTitle.toLowerCase().includes(query);
    })
    .sort((a, b) => new Date(b.updated_at || 0) - new Date(a.updated_at || 0));

  const handleSend = async (e) => {
    e?.preventDefault();
    if (!inputText.trim() || !activeConvId || isChatBlocked || isPendingInvite) return;

    const text = inputText;
    setInputText("");
    setChatError("");

    try {
      const newMsg = await sendMessage(activeConvId, text);
      if (newMsg) {
        setMessages((prev) => [...prev, newMsg]);
        setTempConversation(null);
      }
    } catch (err) {
      setInputText(text);
      setChatError(err?.message || "ارسال پیام انجام نشد.");
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSelectConv = (id) => {
    if (String(id) !== String(activeConvId)) {
      setSelectedConvId(id);
      setLoadingMessages(true);
      setChatError("");
      setChatSuccess("");
    }
    if (isMobile) {
      setShowMobileList(false);
    }
  };

  const handleStartChatWithUser = async (partner) => {
    setChatError("");
    try {
      const conv = await startOrGetConversation(
        partner.public_id,
        null,
        {
          username: partner.username,
          display_name: partner.name || partner.username,
        }
      );
      if (conv) {
        setTempConversation(conv);
        setSelectedConvId(conv.id);
        setShowMobileList(false);
        setSearchQuery("");
        setSearchedUsers([]);
      }
    } catch (err) {
      setChatError(err?.message || "شروع گفت‌وگو ممکن نشد.");
    }
  };

  const handleInsertEmoji = (emoji) => {
    const el = inputRef.current;
    if (el && typeof el.selectionStart === "number") {
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = inputText.slice(0, start) + emoji + inputText.slice(end);
      setInputText(next);
      window.requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(start + emoji.length, start + emoji.length);
      });
    } else {
      setInputText((prev) => prev + emoji);
    }
  };

  const handleDeleteMessage = async (scope) => {
    if (!selectedMsg || !activeConvId) return;
    const msgId = selectedMsg.id;
    setMsgMenuAnchor(null);
    setSelectedMsg(null);
    setChatError("");

    try {
      await deleteMessage(activeConvId, msgId, scope);
      setMessages((prev) => prev.filter((m) => String(m.id) !== String(msgId)));
    } catch (err) {
      setChatError(err?.message || "حذف پیام انجام نشد.");
    }
  };

  const handleDeleteConversation = async () => {
    if (!activeConvId || !confirmDeleteChat) return;
    const scope = confirmDeleteChat;
    const idToDelete = activeConvId;
    setConfirmDeleteChat(null);
    setHeaderMenuAnchor(null);
    setChatError("");

    try {
      await deleteConversation(idToDelete, scope);
      setMessages([]);
      setSelectedConvId(null);
      setTempConversation(null);
      if (isMobile) setShowMobileList(true);
    } catch (err) {
      setChatError(err?.message || "حذف گفت‌وگو انجام نشد.");
    }
  };

  const handleToggleBlock = async () => {
    const otherId = activeConversation?.other_participant?.id;
    if (!otherId) return;
    setHeaderMenuAnchor(null);
    setChatError("");

    try {
      if (isBlockedByMe) {
        await unblockUser(otherId);
      } else {
        await blockUser(otherId);
      }
    } catch (err) {
      setChatError(err?.message || "تغییر وضعیت مسدودیت انجام نشد.");
    }
  };

  // --- Group Handlers ---
  const handleCreateGroup = async (e) => {
    e?.preventDefault();
    if (!groupTitle.trim()) return;
    setCreatingGroup(true);
    setChatError("");
    try {
      const newGroup = await createGroup({
        title: groupTitle.trim(),
        maxMembers: 5000,
        avatarFile: groupAvatarFile,
      });
      setCreateGroupOpen(false);
      setGroupTitle("");
      setGroupAvatarFile(null);
      if (newGroup?.id) {
        setSelectedConvId(newGroup.id);
        setShowMobileList(false);
        setChatSuccess(`گروه «${newGroup.title}» با موفقیت ساخته شد.`);
      }
    } catch (err) {
      setChatError(err?.message || "ساخت گروه انجام نشد.");
    } finally {
      setCreatingGroup(false);
    }
  };

  const handleInviteMember = async (e) => {
    e?.preventDefault();
    if (!inviteUsername.trim() || !activeConvId) return;
    setInviting(true);
    setInviteError("");
    setInviteSuccess("");
    try {
      await inviteToGroup(activeConvId, inviteUsername.trim());
      setInviteSuccess(`دعوت‌نامه برای @${inviteUsername.trim()} ارسال شد.`);
      setInviteUsername("");
    } catch (err) {
      setInviteError(err?.message || "ارسال دعوت‌نامه انجام نشد.");
    } finally {
      setInviting(false);
    }
  };

  const handleRespondInvitation = async (action) => {
    if (!myInvitation?.id || !activeConvId) return;
    setRespondingInvite(true);
    setChatError("");
    try {
      await respondToGroupInvitation(myInvitation.id, action, activeConvId);
      if (action === "decline") {
        setMessages([]);
        setSelectedConvId(null);
        if (isMobile) setShowMobileList(true);
        setChatSuccess("دعوت‌نامه رد شد و گروه از لیست گفت‌وگوهای شما حذف شد.");
      } else {
        setChatSuccess("عضویت شما در گروه با موفقیت تایید شد.");
        const data = await fetchMessages(activeConvId);
        setMessages(data || []);
      }
    } catch (err) {
      setChatError(err?.message || "انجام عملیات ممکن نشد.");
    } finally {
      setRespondingInvite(false);
    }
  };

  const handleConfirmLeaveGroup = async () => {
    if (!activeConvId) return;
    setConfirmLeaveOpen(false);
    setGroupProfileOpen(false);
    setHeaderMenuAnchor(null);
    setChatError("");
    try {
      await leaveGroup(activeConvId);
      setMessages([]);
      setSelectedConvId(null);
      if (isMobile) setShowMobileList(true);
      setChatSuccess("شما از گروه خارج شدید.");
    } catch (err) {
      setChatError(err?.message || "خروج از گروه انجام نشد.");
    }
  };

  const handleToggleMute = async () => {
    if (!activeConvId) return;
    setHeaderMenuAnchor(null);
    setChatError("");
    try {
      await toggleMuteConversation(activeConvId, !isMuted);
      setChatSuccess(
        !isMuted
          ? "اعلان‌های این گفت‌وگو بی‌صدا شد."
          : "اعلان‌های این گفت‌وگو فعال شد."
      );
    } catch (err) {
      setChatError(err?.message || "تغییر وضعیت اعلان‌ها انجام نشد.");
    }
  };

  const handleRemoveMember = async (member) => {
    if (!activeConvId || !member?.id) return;
    setInviteError("");
    setInviteSuccess("");
    try {
      await removeGroupMember(activeConvId, member.id);
      setInviteSuccess(
        `${member.display_name || member.username} از گروه حذف شد.`
      );
    } catch (err) {
      setInviteError(err?.message || "حذف عضو انجام نشد.");
    }
  };

  const handleToggleAdmin = async (member, isMemberAdmin) => {
    if (!activeConvId || !member?.id) return;
    setInviteError("");
    setInviteSuccess("");
    try {
      const action = isMemberAdmin ? "demote" : "promote";
      await toggleGroupAdmin(activeConvId, member.id, action);
      setInviteSuccess(
        isMemberAdmin
          ? `دسترسی ادمین از ${member.display_name || member.username} برداشته شد.`
          : `${member.display_name || member.username} به عنوان ادمین انتخاب شد.`
      );
    } catch (err) {
      setInviteError(err?.message || "تغییر نقش عضو انجام نشد.");
    }
  };

  return (
    <Box sx={{ width: "100%", pb: { xs: 0, md: 0.5 } }}>
      <Stack
        direction="row"
        sx={{
          display: { xs: !showMobileList ? "none" : "flex", md: "flex" },
          alignItems: "center",
          justifyContent: "space-between",
          mb: { xs: 1.25, md: 1.5 },
          flexWrap: "wrap",
          gap: 1.5,
        }}
      >
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "baseline", flexWrap: "wrap" }}>
          <Typography variant="h5" component="h1" sx={{ fontWeight: 800, color: NAVY }}>
            گفت‌وگو و مذاکره
          </Typography>
          <Typography color="text.secondary" sx={{ fontSize: 13.5 }}>
            ارتباط مستقیم و تبادل نظر با اعضای تیم و مدیران پروژه‌ها
          </Typography>
        </Stack>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          {totalUnread > 0 && (
            <Chip
              size="small"
              label={`${fa(totalUnread)} پیام خوانده‌نشده`}
              sx={{ fontWeight: 700, bgcolor: "rgba(7, 23, 57, 0.08)", color: NAVY }}
            />
          )}
          <Button
            variant="contained"
            size="small"
            startIcon={<GroupAddOutlinedIcon />}
            onClick={() => setCreateGroupOpen(true)}
            sx={{
              bgcolor: NAVY,
              borderRadius: 2,
              textTransform: "none",
              fontWeight: 600,
              "&:hover": { bgcolor: NAVY_HOVER },
            }}
          >
            ساخت گروه
          </Button>
        </Stack>
      </Stack>

      {chatError && (
        <Alert severity="error" onClose={() => setChatError("")} sx={{ mb: 1.5 }}>
          {chatError}
        </Alert>
      )}
      {chatSuccess && (
        <Alert severity="success" onClose={() => setChatSuccess("")} sx={{ mb: 1.5 }}>
          {chatSuccess}
        </Alert>
      )}

      <Card
        sx={{
          height: { xs: !showMobileList ? "calc(100dvh - 102px)" : "calc(100dvh - 164px)", md: "calc(100dvh - 148px)" },
          minHeight: { xs: 380, md: 640 },
          maxHeight: { md: 860 },
          display: "flex",
          overflow: "hidden",
          border: `1px solid ${BORDER}`,
          borderRadius: 3,
          boxShadow: "0 10px 36px rgba(7, 23, 57, 0.06)",
          bgcolor: "#fff",
        }}
      >
        {(!isMobile || showMobileList) && (
          <Box
            sx={{
              width: { xs: "100%", md: 370, lg: 400 },
              borderLeft: `1px solid ${BORDER}`,
              display: "flex",
              flexDirection: "column",
              bgcolor: "#FFFFFF",
              flexShrink: 0,
            }}
          >
            <Box sx={{ p: 2, borderBottom: `1px solid ${BORDER}` }}>
              <TextField
                size="small"
                fullWidth
                placeholder="جست‌وجوی گفت‌وگو یا نام کاربری"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon sx={{ color: MUTED, fontSize: 20 }} />
                      </InputAdornment>
                    ),
                  },
                }}
                sx={{
                  bgcolor: "#F5F8FA",
                  "& .MuiOutlinedInput-root": {
                    borderRadius: 2,
                    fontSize: 14,
                  },
                }}
              />
            </Box>

            <Box sx={{ flex: 1, overflowY: "auto" }}>
              {filteredConversations.length === 0 &&
                (searchQuery.trim().length < 2 || (!searchingUsers && searchedUsers.length === 0)) && (
                  <Box sx={{ textAlign: "center", py: 6, px: 2 }}>
                    <Box sx={{ color: MUTED, opacity: 0.6, mb: 1, display: "flex", justifyContent: "center" }}>
                      <ChatBubbleIcon size={40} />
                    </Box>
                    <Typography variant="body2" color="text.secondary">
                      گفت‌وگویی یافت نشد
                    </Typography>
                  </Box>
                )}
                {filteredConversations.map((conv) => {
                  const isSelected = String(conv.id) === String(activeConvId);
                  const convIsGroup = Boolean(conv.is_group);
                  const convPending = convIsGroup && !conv.is_member && Boolean(conv.my_invitation);
                  const name = convIsGroup
                    ? conv.title || "گروه"
                    : conv.other_participant?.display_name || conv.other_participant?.username || "همکار";
                  const initial = name.trim()[0] || "گ";
                  const avatarSrc = convIsGroup
                    ? cleanAvatar(conv.avatar_url)
                    : cleanAvatar(conv.other_participant?.avatar_display);
                  const lastMsg = convPending
                    ? `دعوت‌نامه عضویت از طرف ${conv.my_invitation?.inviter?.display_name || conv.my_invitation?.inviter?.username || "کاربر"}`
                    : conv.last_message?.content || (convIsGroup ? "گروه ساخته شد" : "");
                  const time = formatChatTime(conv.last_message?.created_at || conv.updated_at);
                  const unread = conv.unread_count || 0;

                  return (
                    <Box
                      key={conv.id}
                      onClick={() => handleSelectConv(conv.id)}
                      sx={{
                        p: 2,
                        cursor: "pointer",
                        borderBottom: `1px solid ${BORDER}`,
                        bgcolor: isSelected ? "rgba(7, 23, 57, 0.04)" : "transparent",
                        borderRight: isSelected ? `4px solid ${NAVY}` : "4px solid transparent",
                        transition: "all 0.15s ease",
                        "&:hover": {
                          bgcolor: isSelected ? "rgba(7, 23, 57, 0.05)" : "#F8FAFC",
                        },
                      }}
                    >
                      <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start" }}>
                        <Avatar
                          src={avatarSrc}
                          sx={{
                            width: 44,
                            height: 44,
                            bgcolor: convIsGroup ? NAVY : BEIGE,
                            color: convIsGroup ? "#fff" : NAVY,
                            fontWeight: 700,
                            fontSize: 17,
                          }}
                        >
                          {convIsGroup && !avatarSrc ? <GroupsOutlinedIcon fontSize="small" /> : initial}
                        </Avatar>

                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Stack direction="row" spacing={1} sx={{ justifyContent: "space-between", alignItems: "center", mb: 0.4 }}>
                            <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", minWidth: 0 }}>
                              <Typography sx={{ fontWeight: isSelected || unread > 0 ? 700 : 600, fontSize: 14.5, color: NAVY }} noWrap>
                                {name}
                              </Typography>
                              {conv.is_muted && (
                                <NotificationsOffOutlinedIcon sx={{ fontSize: 15, color: MUTED, flexShrink: 0 }} />
                              )}
                            </Stack>
                            <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", flexShrink: 0 }}>
                              {unread > 0 && (
                                <Box
                                  sx={{
                                    minWidth: 20,
                                    height: 20,
                                    px: 0.75,
                                    borderRadius: 99,
                                    bgcolor: conv.is_muted ? "#CDD5DB" : NAVY,
                                    color: conv.is_muted ? NAVY : "#fff",
                                    fontSize: 11,
                                    fontWeight: 700,
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                  }}
                                >
                                  {fa(unread)}
                                </Box>
                              )}
                              <Typography sx={{ fontSize: 11, color: MUTED, mr: 0.5 }}>
                                {time}
                              </Typography>
                            </Stack>
                          </Stack>

                          {convPending && (
                            <Chip
                              label="دعوت به عضویت"
                              size="small"
                              sx={{
                                height: 20,
                                fontSize: 10.5,
                                fontWeight: 700,
                                mb: 0.5,
                                bgcolor: "rgba(227, 195, 157, 0.4)",
                                color: "#786045",
                              }}
                            />
                          )}

                          {!convIsGroup && conv.project && (
                            <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", mb: 0.5 }}>
                              <FolderOpenOutlinedIcon sx={{ fontSize: 13, color: "#786045" }} />
                              <Typography sx={{ fontSize: 11.5, color: "#786045", fontWeight: 500 }} noWrap>
                                {conv.project.title}
                              </Typography>
                            </Stack>
                          )}

                          <Typography
                            variant="body2"
                            sx={{
                              color: unread > 0 || convPending ? NAVY : MUTED,
                              fontWeight: unread > 0 || convPending ? 600 : 400,
                              fontSize: 13,
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {lastMsg}
                          </Typography>
                        </Box>
                      </Stack>
                    </Box>
                  );
                })
              )}
              {searchQuery.trim().length >= 2 && (searchingUsers || searchedUsers.length > 0) && (
                <Box sx={{ borderTop: filteredConversations.length > 0 ? `1px solid ${BORDER}` : "none", pt: 1 }}>
                  <Typography
                    variant="caption"
                    sx={{ px: 2, py: 0.5, display: "block", color: MUTED, fontWeight: 700 }}
                  >
                    کاربران پیدا شده
                  </Typography>

                  {searchingUsers ? (
                    <Typography variant="body2" color="text.secondary" sx={{ px: 2, py: 1.5 }}>
                      در حال جست‌وجو...
                    </Typography>
                  ) : (
                    searchedUsers.map((partner) => {
                      const displayName = partner.name || partner.username;
                      return (
                        <ListItemButton
                          key={partner.public_id || partner.username}
                          onClick={() => handleStartChatWithUser(partner)}
                          sx={{ px: 2, py: 1 }}
                        >
                          <ListItemAvatar>
                            <Avatar
                              src={cleanAvatar(partner.avatarUrl)}
                              sx={{ bgcolor: BEIGE, color: NAVY, fontWeight: 700 }}
                            >
                              {displayName.trim()[0] || "ک"}
                            </Avatar>
                          </ListItemAvatar>
                          <ListItemText
                            primary={
                              <Typography sx={{ fontWeight: 600, fontSize: 14, color: NAVY }} noWrap>
                                {displayName}
                              </Typography>
                            }
                            secondary={<bdi dir="ltr">@{partner.username}</bdi>}
                          />
                        </ListItemButton>
                      );
                    })
                  )}
                </Box>
              )}
            </Box>
          </Box>
        )}

        {(!isMobile || !showMobileList) && (
          <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", bgcolor: "#F5F8FA" }}>
            {activeConversation ? (
              <>
                <Box
                  sx={{
                    p: 2,
                    bgcolor: "#FFFFFF",
                    borderBottom: `1px solid ${BORDER}`,
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 1,
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", minWidth: 0 }}>
                    {isMobile && (
                      <IconButton
                        onClick={() => setShowMobileList(true)}
                        aria-label="بازگشت به فهرست گفت‌وگوها"
                        sx={{ color: NAVY, mr: 0.5 }}
                        size="small"
                      >
                        <ArrowForwardIcon />
                      </IconButton>
                    )}

                    {isGroup ? (
                      <Avatar
                        src={cleanAvatar(activeConversation.avatar_url)}
                        onClick={() => {
                          setInviteError("");
                          setInviteSuccess("");
                          setGroupProfileOpen(true);
                        }}
                        sx={{ bgcolor: NAVY, color: "#fff", cursor: "pointer" }}
                      >
                        {!cleanAvatar(activeConversation.avatar_url) ? (
                          <GroupsOutlinedIcon fontSize="small" />
                        ) : (
                          (activeConversation.title || "گ").trim()[0]
                        )}
                      </Avatar>
                    ) : activeConversation.other_participant?.public_id ? (
                      <Avatar
                        component={RouterLink}
                        to={`/users/${activeConversation.other_participant.public_id}/profile`}
                        src={cleanAvatar(activeConversation.other_participant?.avatar_display)}
                        sx={{ cursor: "pointer" }}
                      >
                        {(activeConversation.other_participant?.display_name || "ت").trim()[0]}
                      </Avatar>
                    ) : (
                      <Avatar src={cleanAvatar(activeConversation.other_participant?.avatar_display)}>
                        {(activeConversation.other_participant?.display_name || "ت").trim()[0]}
                      </Avatar>
                    )}

                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        noWrap
                        onClick={() => {
                          if (isGroup) {
                            setInviteError("");
                            setInviteSuccess("");
                            setGroupProfileOpen(true);
                          } else {
                            const publicId = activeConversation.other_participant?.public_id;
                            if (publicId) navigate(`/users/${publicId}/profile`);
                          }
                        }}
                        sx={{
                          fontWeight: 700,
                          fontSize: 15.5,
                          color: NAVY,
                          cursor: "pointer",
                        }}
                      >
                        {isGroup
                          ? activeConversation.title
                          : activeConversation.other_participant?.display_name ||
                            activeConversation.other_participant?.username}
                      </Typography>

                      <Typography variant="caption" sx={{ color: MUTED, display: "block" }}>
                        {isGroup ? (
                          `${fa(activeConversation.member_count || 0)} عضو`
                        ) : (
                          <bdi dir="ltr">@{activeConversation.other_participant?.username || "همکار"}</bdi>
                        )}
                      </Typography>
                    </Box>
                  </Stack>

                  <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                    {!isGroup && activeConversation.project && (
                      <Chip
                        icon={<FolderOpenOutlinedIcon sx={{ fontSize: 16 }} />}
                        label={`پروژه: ${activeConversation.project.title}`}
                        onClick={() => navigate(`/projects/${activeConversation.project.id}`)}
                        size="small"
                        sx={{
                          bgcolor: "rgba(227, 195, 157, 0.3)",
                          color: "#786045",
                          fontWeight: 600,
                          fontSize: 12,
                          maxWidth: "100%",
                          cursor: "pointer",
                          "&:hover": { bgcolor: "rgba(227, 195, 157, 0.5)" },
                        }}
                      />
                    )}
                    <IconButton
                      size="small"
                      aria-label="گزینه‌های گفت‌وگو"
                      onClick={(e) => setHeaderMenuAnchor(e.currentTarget)}
                      sx={{ color: NAVY }}
                    >
                      <MoreVertIcon fontSize="small" />
                    </IconButton>
                  </Stack>
                </Box>

                <Box
                  sx={{
                    flex: 1,
                    px: { xs: 2, md: 3 },
                    py: 2.5,
                    overflowY: "auto",
                    display: "flex",
                    flexDirection: "column",
                    bgcolor: "#EEF3F8",
                    backgroundImage:
                      "radial-gradient(circle at 20% 20%, rgba(255,255,255,0.45) 0%, transparent 45%), radial-gradient(circle at 80% 80%, rgba(227,195,157,0.12) 0%, transparent 50%)",
                  }}
                >
                  {isPendingInvite ? (
                    <Box sx={{ m: "auto", textAlign: "center", maxWidth: 420, p: 3, bgcolor: "#fff", borderRadius: 3, border: `1px solid ${BORDER}` }}>
                      <GroupsOutlinedIcon sx={{ fontSize: 48, color: NAVY, mb: 1 }} />
                      <Typography sx={{ fontWeight: 700, fontSize: 16, color: NAVY, mb: 0.75 }}>
                        دعوت به گروه «{activeConversation.title}»
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        شما توسط{" "}
                        <strong>
                          {myInvitation?.inviter?.display_name || myInvitation?.inviter?.username || "یک کاربر"}
                        </strong>{" "}
                        به این گروه دعوت شده‌اید. تا پیش از قبول عضویت، امکان ارسال پیام ندارید.
                      </Typography>
                      <Stack direction="row" spacing={1.5} sx={{ justifyContent: "center" }}>
                        <Button
                          variant="contained"
                          startIcon={<CheckCircleOutlineIcon />}
                          disabled={respondingInvite}
                          onClick={() => handleRespondInvitation("accept")}
                          sx={{ bgcolor: NAVY, "&:hover": { bgcolor: NAVY_HOVER } }}
                        >
                          قبول عضویت
                        </Button>
                        <Button
                          variant="outlined"
                          color="error"
                          startIcon={<CloseIcon />}
                          disabled={respondingInvite}
                          onClick={() => handleRespondInvitation("decline")}
                        >
                          رد و حذف گروه
                        </Button>
                      </Stack>
                    </Box>
                  ) : loadingMessages ? (
                    <Box sx={{ textAlign: "center", py: 8 }}>
                      <Typography color="text.secondary" sx={{ fontSize: 14 }}>
                        در حال بارگذاری پیام‌ها...
                      </Typography>
                    </Box>
                  ) : messages.length === 0 ? (
                    <Box sx={{ textAlign: "center", py: 8, px: 2 }}>
                      <Box sx={{ color: MUTED, opacity: 0.4, mb: 1, display: "flex", justifyContent: "center" }}>
                        <ChatBubbleIcon size={48} />
                      </Box>
                      <Typography sx={{ fontWeight: 600, color: NAVY, mb: 0.5 }}>
                        {isGroup ? "آغاز گفت‌وگو در گروه" : "آغاز گفت‌وگو و مذاکره"}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        پیامی بنویسید تا گفت‌وگو آغاز شود.
                      </Typography>
                    </Box>
                  ) : (
                    messages.map((msg, idx) => {
                      const isMine = Boolean(msg.is_mine);
                      const prevSame =
                        idx > 0 &&
                        Boolean(messages[idx - 1].is_mine) === isMine &&
                        String(messages[idx - 1].sender?.id) === String(msg.sender?.id);
                      const nextSame =
                        idx < messages.length - 1 &&
                        Boolean(messages[idx + 1].is_mine) === isMine &&
                        String(messages[idx + 1].sender?.id) === String(msg.sender?.id);
                      const isFirstInGroup = !prevSame;
                      const isLastInGroup = !nextSame;

                      const senderAvatar = isMine
                        ? cleanAvatar(msg.sender?.avatar_display || myProfile?.avatarUrl)
                        : cleanAvatar(msg.sender?.avatar_display || activeConversation.other_participant?.avatar_display);
                      const senderName = isMine
                        ? msg.sender?.display_name || myProfile?.name || user?.username || "من"
                        : msg.sender?.display_name || msg.sender?.username || activeConversation.other_participant?.display_name || "همکار";
                      const senderInitial = String(senderName || "ک").trim()[0] || "ک";

                      const avatarSlot = isLastInGroup ? (
                        <Avatar
                          src={senderAvatar}
                          alt={senderName}
                          onClick={() => {
                            if (!isMine && msg.sender?.public_id) {
                              navigate(`/users/${msg.sender.public_id}/profile`);
                            }
                          }}
                          sx={{
                            width: 34,
                            height: 34,
                            fontSize: 13.5,
                            fontWeight: 700,
                            bgcolor: isMine ? NAVY : BEIGE,
                            color: isMine ? "#fff" : NAVY,
                            boxShadow: "0 2px 6px rgba(7, 23, 57, 0.14)",
                            flexShrink: 0,
                            cursor: !isMine && msg.sender?.public_id ? "pointer" : "default",
                          }}
                        >
                          {senderInitial}
                        </Avatar>
                      ) : (
                        <Box sx={{ width: 34, flexShrink: 0 }} />
                      );

                      const msgMenuBtn = (
                        <IconButton
                          size="small"
                          className="msg-menu-btn"
                          aria-label="گزینه‌های پیام"
                          onClick={(e) => {
                            setMsgMenuAnchor(e.currentTarget);
                            setSelectedMsg(msg);
                          }}
                          sx={{
                            opacity: 0,
                            transition: "opacity 0.15s ease",
                            color: MUTED,
                            p: 0.4,
                            alignSelf: "center",
                          }}
                        >
                          <MoreVertIcon sx={{ fontSize: 16 }} />
                        </IconButton>
                      );

                      return (
                        <Box
                          key={msg.id}
                          sx={{
                            mt: idx === 0 ? 0 : isFirstInGroup ? 1.5 : 0.45,
                            display: "flex",
                            flexDirection: "row",
                            alignItems: "flex-end",
                            justifyContent: isMine ? "flex-start" : "flex-end",
                            gap: 1.25,
                            maxWidth: "100%",
                            "&:hover .msg-menu-btn": { opacity: 1 },
                          }}
                        >
                          {isMine && avatarSlot}
                          {!isMine && msgMenuBtn}
                          <Box
                            sx={{
                              position: "relative",
                              minWidth: 96,
                              maxWidth: { xs: "80%", sm: "70%", md: "60%" },
                              px: 2,
                              py: 1.1,
                              borderStartStartRadius: isMine && !isFirstInGroup ? "8px" : "20px",
                              borderStartEndRadius: !isMine && !isFirstInGroup ? "8px" : "20px",
                              borderEndStartRadius: isMine ? (isLastInGroup ? "4px" : "8px") : "20px",
                              borderEndEndRadius: !isMine ? (isLastInGroup ? "4px" : "8px") : "20px",
                              bgcolor: isMine ? NAVY : "#FFFFFF",
                              color: isMine ? "#FFFFFF" : NAVY,
                              border: isMine ? "none" : "1px solid #D7E0EA",
                              boxShadow: isMine
                                ? "0 3px 10px rgba(7, 23, 57, 0.16)"
                                : "0 2px 8px rgba(7, 23, 57, 0.06)",
                            }}
                          >
                            {isGroup && !isMine && isFirstInGroup && (
                              <Typography
                                variant="caption"
                                onClick={() => {
                                  if (msg.sender?.public_id) {
                                    navigate(`/users/${msg.sender.public_id}/profile`);
                                  }
                                }}
                                sx={{
                                  display: "block",
                                  fontWeight: 700,
                                  color: MUTED,
                                  mb: 0.3,
                                  cursor: msg.sender?.public_id ? "pointer" : "default",
                                }}
                              >
                                {senderName}
                              </Typography>
                            )}

                            <Typography
                              dir="auto"
                              sx={{
                                fontSize: 14.25,
                                lineHeight: 1.65,
                                whiteSpace: "pre-wrap",
                                wordBreak: "break-word",
                                overflowWrap: "anywhere",
                              }}
                            >
                              {msg.content}
                            </Typography>

                            <Stack
                              direction="row"
                              spacing={0.5}
                              dir="ltr"
                              sx={{
                                mt: 0.4,
                                alignItems: "center",
                                justifyContent: isMine ? "flex-end" : "flex-start",
                              }}
                            >
                              {isMine && (
                                msg.is_read ? (
                                  <DoneAllIcon sx={{ fontSize: 14, color: BEIGE }} />
                                ) : (
                                  <DoneIcon sx={{ fontSize: 14, color: "rgba(227, 195, 157, 0.85)" }} />
                                )
                              )}
                              <Typography
                                sx={{
                                  fontSize: 11,
                                  lineHeight: 1,
                                  color: isMine ? "rgba(227, 195, 157, 0.92)" : MUTED,
                                  fontWeight: 500,
                                }}
                              >
                                {formatChatTime(msg.created_at)}
                              </Typography>
                            </Stack>
                          </Box>
                          {isMine && msgMenuBtn}
                          {!isMine && avatarSlot}
                        </Box>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </Box>

                {isPendingInvite ? (
                  <Box
                    sx={{
                      p: 2,
                      bgcolor: "#fff",
                      borderTop: `1px solid ${BORDER}`,
                      textAlign: "center",
                    }}
                  >
                    <Typography variant="body2" color="text.secondary">
                      برای ارسال پیام، ابتدا درخواست عضویت در گروه را قبول کنید.
                    </Typography>
                  </Box>
                ) : isChatBlocked ? (
                  <Box
                    sx={{
                      p: 2,
                      bgcolor: "#fff",
                      borderTop: `1px solid ${BORDER}`,
                      textAlign: "center",
                    }}
                  >
                    <Typography variant="body2" color="error.main" sx={{ fontWeight: 600 }}>
                      {isBlockedByMe
                        ? "شما این کاربر را مسدود کرده‌اید."
                        : "امکان ارسال پیام در این گفت‌وگو وجود ندارد."}
                    </Typography>
                  </Box>
                ) : (
                  <Box
                    component="form"
                    onSubmit={handleSend}
                    sx={{
                      p: 1.5,
                      bgcolor: "#fff",
                      borderTop: `1px solid ${BORDER}`,
                      display: "flex",
                      alignItems: "flex-end",
                      gap: 1,
                    }}
                  >
                    <IconButton
                      size="small"
                      aria-label="ایموجی"
                      onClick={(e) => setEmojiAnchor(e.currentTarget)}
                      sx={{ color: MUTED, mb: 0.5 }}
                    >
                      <SentimentSatisfiedAltIcon />
                    </IconButton>

                    <TextField
                      inputRef={inputRef}
                      fullWidth
                      multiline
                      maxRows={4}
                      size="small"
                      placeholder="پیام خود را بنویسید..."
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      onKeyDown={handleKeyDown}
                      sx={{
                        "& .MuiOutlinedInput-root": {
                          borderRadius: 3,
                          bgcolor: "#F5F8FA",
                          fontSize: 14,
                        },
                      }}
                    />

                    <IconButton
                      type="submit"
                      disabled={!inputText.trim()}
                      aria-label="ارسال پیام"
                      sx={{
                        bgcolor: NAVY,
                        color: "#fff",
                        mb: 0.25,
                        "&:hover": { bgcolor: NAVY_HOVER },
                        "&.Mui-disabled": { bgcolor: "#E3E8EF", color: MUTED },
                      }}
                    >
                      <SendOutlinedIcon sx={{ fontSize: 20, transform: "scaleX(-1)" }} />
                    </IconButton>
                  </Box>
                )}
              </>
            ) : (
              <Box sx={{ m: "auto", textAlign: "center", p: 4 }}>
                <Box sx={{ color: MUTED, opacity: 0.4, mb: 1.5, display: "flex", justifyContent: "center" }}>
                  <ChatBubbleIcon size={56} />
                </Box>
                <Typography sx={{ fontWeight: 700, color: NAVY, mb: 0.5 }}>
                  یک گفت‌وگو یا گروه انتخاب کنید
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  یا از دکمه «ساخت گروه» یک گروه جدید بسازید.
                </Typography>
              </Box>
            )}
          </Box>
        )}
      </Card>

      {/* --- Header Menu --- */}
      <Menu
        anchorEl={headerMenuAnchor}
        open={Boolean(headerMenuAnchor)}
        onClose={() => setHeaderMenuAnchor(null)}
      >
        {isGroup ? (
          [
            <MenuItem key="mute" onClick={handleToggleMute}>
              {isMuted ? (
                <NotificationsActiveOutlinedIcon fontSize="small" sx={{ ml: 1 }} />
              ) : (
                <NotificationsOffOutlinedIcon fontSize="small" sx={{ ml: 1 }} />
              )}
              {isMuted ? "فعال کردن اعلان‌ها" : "بی‌صدا کردن"}
            </MenuItem>,
            <MenuItem
              key="group-profile"
              onClick={() => {
                setHeaderMenuAnchor(null);
                setInviteError("");
                setInviteSuccess("");
                setGroupProfileOpen(true);
              }}
            >
              <GroupsOutlinedIcon fontSize="small" sx={{ ml: 1 }} />
              پروفایل و اعضای گروه
            </MenuItem>,
            isGroupMember && (
              <MenuItem
                key="leave-group"
                onClick={() => {
                  setHeaderMenuAnchor(null);
                  setConfirmLeaveOpen(true);
                }}
                sx={{ color: "error.main" }}
              >
                <ExitToAppIcon fontSize="small" sx={{ ml: 1 }} />
                خروج از گروه
              </MenuItem>
            ),
          ]
        ) : (
          [
            <MenuItem key="mute" onClick={handleToggleMute}>
              {isMuted ? (
                <NotificationsActiveOutlinedIcon fontSize="small" sx={{ ml: 1 }} />
              ) : (
                <NotificationsOffOutlinedIcon fontSize="small" sx={{ ml: 1 }} />
              )}
              {isMuted ? "فعال کردن اعلان‌ها" : "بی‌صدا کردن"}
            </MenuItem>,
            <MenuItem key="block" onClick={handleToggleBlock}>
              <BlockIcon fontSize="small" sx={{ ml: 1 }} />
              {isBlockedByMe ? "رفع مسدودیت کاربر" : "مسدود کردن کاربر"}
            </MenuItem>,
            <MenuItem
              key="delete-me"
              onClick={() => {
                setHeaderMenuAnchor(null);
                setConfirmDeleteChat("me");
              }}
              sx={{ color: "error.main" }}
            >
              <DeleteOutlineIcon fontSize="small" sx={{ ml: 1 }} />
              حذف گفت‌وگو برای من
            </MenuItem>,
          ]
        )}
      </Menu>

      {/* --- Message Menu --- */}
      <Menu
        anchorEl={msgMenuAnchor}
        open={Boolean(msgMenuAnchor)}
        onClose={() => {
          setMsgMenuAnchor(null);
          setSelectedMsg(null);
        }}
      >
        <MenuItem onClick={() => handleDeleteMessage("me")}>
          <DeleteOutlineIcon fontSize="small" sx={{ ml: 1 }} />
          حذف برای من
        </MenuItem>
        {selectedMsg?.is_mine && (
          <MenuItem onClick={() => handleDeleteMessage("everyone")} sx={{ color: "error.main" }}>
            <DeleteOutlineIcon fontSize="small" sx={{ ml: 1 }} />
            حذف برای همه
          </MenuItem>
        )}
      </Menu>

      {/* --- Emoji Popover --- */}
      <Popover
        open={Boolean(emojiAnchor)}
        anchorEl={emojiAnchor}
        onClose={() => setEmojiAnchor(null)}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
        transformOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Box sx={{ p: 1.5, width: 280, display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gap: 0.5 }}>
          {EMOJIS.map((em) => (
            <IconButton key={em} size="small" onClick={() => handleInsertEmoji(em)} sx={{ fontSize: 18 }}>
              {em}
            </IconButton>
          ))}
        </Box>
      </Popover>

      {/* --- Confirm Delete Private Chat --- */}
      <Dialog open={Boolean(confirmDeleteChat)} onClose={() => setConfirmDeleteChat(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, color: NAVY }}>حذف گفت‌وگو</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            آیا از حذف این گفت‌وگو مطمئن هستید؟
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmDeleteChat(null)}>انصراف</Button>
          <Button variant="contained" color="error" onClick={handleDeleteConversation}>
            حذف
          </Button>
        </DialogActions>
      </Dialog>

      {/* --- Create Group Dialog --- */}
      <Dialog open={createGroupOpen} onClose={() => setCreateGroupOpen(false)} maxWidth="xs" fullWidth>
        <Box component="form" onSubmit={handleCreateGroup}>
          <DialogTitle sx={{ fontWeight: 700, color: NAVY }}>ساخت گروه جدید</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField
                label="نام گروه"
                required
                fullWidth
                value={groupTitle}
                onChange={(e) => setGroupTitle(e.target.value)}
              />
              <Button variant="outlined" component="label" fullWidth sx={{ textTransform: "none" }}>
                {groupAvatarFile ? `عکس انتخاب شده: ${groupAvatarFile.name}` : "انتخاب عکس پروفایل گروه (اختیاری)"}
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => setGroupAvatarFile(e.target.files?.[0] || null)}
                />
              </Button>
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setCreateGroupOpen(false)}>انصراف</Button>
            <Button
              type="submit"
              variant="contained"
              disabled={creatingGroup || !groupTitle.trim()}
              sx={{ bgcolor: NAVY, "&:hover": { bgcolor: NAVY_HOVER } }}
            >
              {creatingGroup ? "در حال ساخت..." : "ساخت گروه"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      {/* --- Group Profile & Members Dialog --- */}
      <Dialog open={groupProfileOpen && isGroup} onClose={() => setGroupProfileOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", pb: 1 }}>
          <Typography sx={{ fontWeight: 700, fontSize: 18, color: NAVY }}>پروفایل گروه</Typography>
          <IconButton size="small" onClick={() => setGroupProfileOpen(false)}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <Divider />
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
              <Avatar
                src={cleanAvatar(activeConversation?.avatar_url)}
                sx={{ width: 64, height: 64, bgcolor: NAVY, color: "#fff", fontSize: 24 }}
              >
                {!cleanAvatar(activeConversation?.avatar_url) ? (
                  <GroupsOutlinedIcon fontSize="large" />
                ) : (
                  (activeConversation?.title || "گ").trim()[0]
                )}
              </Avatar>
              <Box>
                <Typography sx={{ fontWeight: 800, fontSize: 18, color: NAVY }}>
                  {activeConversation?.title}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {fa(activeConversation?.member_count || 0)} عضو
                </Typography>
              </Box>
            </Stack>

            {isGroupMember && isAdmin && (
              <Box component="form" onSubmit={handleInviteMember}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: NAVY, mb: 1 }}>
                  دعوت عضو جدید با نام کاربری
                </Typography>
                <Stack direction="row" spacing={1}>
                  <TextField
                    size="small"
                    fullWidth
                    placeholder="مثال: ali_rezaei"
                    value={inviteUsername}
                    onChange={(e) => setInviteUsername(e.target.value)}
                    dir="ltr"
                  />
                  <Button
                    type="submit"
                    variant="contained"
                    startIcon={<PersonAddOutlinedIcon />}
                    disabled={inviting || !inviteUsername.trim()}
                    sx={{ bgcolor: NAVY, whiteSpace: "nowrap", "&:hover": { bgcolor: NAVY_HOVER } }}
                  >
                    ارسال دعوت
                  </Button>
                </Stack>
                {inviteError && <Alert severity="error" sx={{ mt: 1 }}>{inviteError}</Alert>}
                {inviteSuccess && <Alert severity="success" sx={{ mt: 1 }}>{inviteSuccess}</Alert>}
              </Box>
            )}

            <Divider />

            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: NAVY, mb: 1 }}>
                اعضای گروه ({fa((activeConversation?.members || []).length)})
              </Typography>
              <List sx={{ maxHeight: 280, overflowY: "auto", p: 0 }}>
                {(activeConversation?.members || []).map((member) => {
                  const isMemberCreator = member.id === activeConversation?.creator;
                  const isMemberAdmin = !isMemberCreator && adminIds.includes(member.id);
                  const canRemove =
                    isAdmin && !isMemberCreator && String(member.id) !== String(user?.id);
                  const canToggleAdmin = isCreator && !isMemberCreator;

                  return (
                    <ListItemButton
                      key={member.id}
                      onClick={() => {
                        if (member.public_id) {
                          setGroupProfileOpen(false);
                          navigate(`/users/${member.public_id}/profile`);
                        }
                      }}
                      sx={{ borderRadius: 2 }}
                    >
                      <ListItemAvatar>
                        <Avatar src={cleanAvatar(member.avatar_display)} sx={{ bgcolor: BEIGE, color: NAVY }}>
                          {(member.display_name || member.username || "ک").trim()[0]}
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText
                        primary={
                          <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", flexWrap: "wrap" }}>
                            <Typography sx={{ fontWeight: 600, color: NAVY }}>
                              {member.display_name || member.username}
                            </Typography>
                            {isMemberCreator && (
                              <Chip
                                label="مدیر گروه"
                                size="small"
                                sx={{
                                  bgcolor: NAVY,
                                  color: "#E3C39D",
                                  fontSize: 10.5,
                                  fontWeight: 700,
                                  height: 20,
                                  mr: 1,
                                }}
                              />
                            )}
                            {isMemberAdmin && (
                              <Chip
                                label="ادمین"
                                size="small"
                                sx={{
                                  bgcolor: "#4B6382",
                                  color: "#E3C39D",
                                  fontSize: 10.5,
                                  fontWeight: 700,
                                  height: 20,
                                  mr: 1,
                                }}
                              />
                            )}
                          </Stack>
                        }
                        secondary={<bdi dir="ltr">@{member.username}</bdi>}
                      />
                      {(canToggleAdmin || canRemove) && (
                        <Stack
                          direction="row"
                          spacing={0.5}
                          sx={{ alignItems: "center", flexShrink: 0 }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          {canToggleAdmin && (
                            <IconButton
                              size="small"
                              title={isMemberAdmin ? "برداشتن ادمین" : "ادمین کردن"}
                              onClick={() => handleToggleAdmin(member, isMemberAdmin)}
                              sx={{ color: isMemberAdmin ? "#4B6382" : "text.secondary" }}
                            >
                              <AdminPanelSettingsOutlinedIcon fontSize="small" />
                            </IconButton>
                          )}
                          {canRemove && (
                            <IconButton
                              size="small"
                              title="حذف از گروه"
                              color="error"
                              onClick={() => handleRemoveMember(member)}
                            >
                              <PersonRemoveOutlinedIcon fontSize="small" />
                            </IconButton>
                          )}
                        </Stack>
                      )}
                    </ListItemButton>
                  );
                })}
              </List>
            </Box>
          </Stack>
        </DialogContent>
        {isGroupMember && (
          <>
            <Divider />
            <DialogActions sx={{ justifyContent: "space-between", px: 3, py: 1.5 }}>
              <Button
                color="error"
                startIcon={<ExitToAppIcon />}
                onClick={() => setConfirmLeaveOpen(true)}
              >
                خروج از گروه
              </Button>
              <Button onClick={() => setGroupProfileOpen(false)}>بستن</Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* --- Confirm Leave Group Dialog --- */}
      <Dialog open={confirmLeaveOpen} onClose={() => setConfirmLeaveOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, color: NAVY }}>خروج از گروه</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            آیا مطمئن هستید که می‌خواهید از گروه «{activeConversation?.title}» خارج شوید؟
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmLeaveOpen(false)}>انصراف</Button>
          <Button variant="contained" color="error" onClick={handleConfirmLeaveGroup}>
            بله، خارج شو
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
