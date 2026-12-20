import { useEffect, useRef, useState } from "react";
import { useSearchParams, useNavigate } from "react-router";
import {
  Alert,
  Avatar,
  Badge,
  Box,
  Button,
  Card,
  Chip,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import SendOutlinedIcon from "@mui/icons-material/SendOutlined";
import SearchIcon from "@mui/icons-material/Search";
import ForumOutlinedIcon from "@mui/icons-material/ForumOutlined";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import DoneIcon from "@mui/icons-material/Done";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import FolderOpenOutlinedIcon from "@mui/icons-material/FolderOpenOutlined";

import {
  useChatList,
  fetchConversations,
  fetchMessages,
  sendMessage,
  startOrGetConversation,
  formatChatTime,
} from "../services/chatService";
import { useAuth } from "../hooks/useAuth.js";
import { useHeaderIdentity } from "../services/profileService";
import { fa, faCount } from "../utils/fa";
import { Link as RouterLink } from "react-router";

const cleanAvatar = (url) =>
  url && !String(url).includes("default-avatar") ? url : undefined;

const NAVY = "#071739";
const NAVY_HOVER = "#0E2452";
const BEIGE = "#E3C39D";
const MUTED = "#4B6382";
const BORDER = "#CDD5DB";

const POLL_MS = 5000;

export default function Chat() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const { conversations, totalUnread } = useChatList();
  const { user } = useAuth();
  const myProfile = useHeaderIdentity(user);
  const [selectedConvId, setSelectedConvId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [chatError, setChatError] = useState("");
  const [showMobileList, setShowMobileList] = useState(true);

  const messagesEndRef = useRef(null);

  const targetUserId = searchParams.get("user");
  const targetUserName = searchParams.get("userName");
  const targetProjectId = searchParams.get("project");
  const targetProjectTitle = searchParams.get("projectTitle");

  const activeConvId =
    selectedConvId ?? (!isMobile && conversations.length > 0 ? conversations[0].id : null);

  // Initial load of conversations
  useEffect(() => {
    fetchConversations().catch((err) => {
      setChatError(err?.message || "دریافت گفت‌وگوها ممکن نشد.");
    });
  }, []);

  // Handle URL query parameters (?user=...&project=...)
  useEffect(() => {
    if (!targetUserId) return;
    let cancelled = false;
    startOrGetConversation(
      targetUserId,
      targetProjectId,
      targetUserName
        ? {
            id: targetUserId,
            username: targetUserId,
            display_name: targetUserName,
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
  }, [targetUserId, targetProjectId, targetUserName, targetProjectTitle]);

  // Load messages when active conversation changes
  useEffect(() => {
    if (!activeConvId) return;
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
  }, [activeConvId]);

  // Lightweight REST polling (no WebSockets) when talking to real Backend
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === "hidden") return;
      fetchConversations().catch(() => {});
      if (activeConvId) {
        fetchMessages(activeConvId)
          .then((data) => setMessages(data || []))
          .catch(() => {});
      }
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [activeConvId]);

  // Newest message stays in view: jump straight to it when a chat opens,
  // glide only when a new message arrives in the chat already open.
  const lastScrolledConv = useRef(null);
  useEffect(() => {
    // Scroll only the message list, never the whole page.
    const list = messagesEndRef.current?.parentElement;
    if (!list || !messages.length) return;
    const opened = lastScrolledConv.current !== activeConvId;
    lastScrolledConv.current = activeConvId;
    list.scrollTo({ top: list.scrollHeight, behavior: opened ? "auto" : "smooth" });
  }, [messages, activeConvId]);

  const activeConversation = conversations.find((c) => String(c.id) === String(activeConvId));

  const filteredConversations = conversations.filter((c) => {
    if (!searchQuery.trim()) return true;
    const name = c.other_participant?.display_name || c.other_participant?.username || "";
    const projectTitle = c.project?.title || "";
    const query = searchQuery.toLowerCase();
    return name.toLowerCase().includes(query) || projectTitle.toLowerCase().includes(query);
  })
    // Most recent conversation first, like any messaging app.
    .sort((a, b) => new Date(b.updated_at || 0) - new Date(a.updated_at || 0));

  const handleSend = async (e) => {
    e?.preventDefault();
    if (!inputText.trim() || !activeConvId) return;

    const text = inputText;
    setInputText("");
    setChatError("");

    try {
      const newMsg = await sendMessage(activeConvId, text);
      if (newMsg) {
        setMessages((prev) => [...prev, newMsg]);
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
    // Re-clicking the open chat must not show "loading" (the load effect would not run again).
    if (String(id) !== String(activeConvId)) {
      setSelectedConvId(id);
      setLoadingMessages(true);
    }
    if (isMobile) {
      setShowMobileList(false);
    }
  };

  return (
    <Box sx={{ width: "100%", pb: { xs: 0, md: 0.5 } }}>
      {/* Slim Header */}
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
        {/* Own pill: a "·" before Persian digits reads like the digit zero (۰). */}
        {totalUnread > 0 && (
          <Chip
            size="small"
            label={`${fa(totalUnread)} پیام خوانده‌نشده`}
            sx={{ fontWeight: 700, bgcolor: "rgba(7, 23, 57, 0.08)", color: NAVY }}
          />
        )}
      </Stack>

      {chatError && (
        <Alert severity="error" onClose={() => setChatError("")} sx={{ mb: 1.5 }}>
          {chatError}
        </Alert>
      )}

      {/* Main Chat Card */}
      <Card
        sx={{
          // Fill nearly full viewport cleanly without leaving empty margins before footer.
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
        {/* Conversations List Panel */}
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
            {/* Search Input */}
            <Box sx={{ p: 2, borderBottom: `1px solid ${BORDER}` }}>
              <TextField
                size="small"
                fullWidth
                placeholder="جست‌وجوی گفت‌وگوها..."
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

            {/* List */}
            <Box sx={{ flex: 1, overflowY: "auto" }}>
              {filteredConversations.length === 0 ? (
                <Box sx={{ textAlign: "center", py: 6, px: 2 }}>
                  <ForumOutlinedIcon sx={{ fontSize: 40, color: MUTED, mb: 1, opacity: 0.6 }} />
                  <Typography variant="body2" color="text.secondary">
                    گفت‌وگویی یافت نشد
                  </Typography>
                </Box>
              ) : (
                filteredConversations.map((conv) => {
                  const isSelected = String(conv.id) === String(activeConvId);
                  const name = conv.other_participant?.display_name || conv.other_participant?.username || "همکار";
                  const initial = name.trim()[0] || "ت";
                  const lastMsg = conv.last_message?.content || "مکالمه آغاز نشده است";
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
                        <Badge badgeContent={faCount(unread)} invisible={!unread} color="error" overlap="circular">
                          <Avatar
                            src={cleanAvatar(conv.other_participant?.avatar_display)}
                            sx={{
                              width: 44,
                              height: 44,
                              bgcolor: BEIGE,
                              color: NAVY,
                              fontWeight: 700,
                              fontSize: 17,
                            }}
                          >
                            {initial}
                          </Avatar>
                        </Badge>

                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Stack direction="row" spacing={1} sx={{ justifyContent: "space-between", alignItems: "baseline", mb: 0.4 }}>
                            <Typography sx={{ fontWeight: isSelected || unread > 0 ? 700 : 600, fontSize: 14.5, color: NAVY }} noWrap>
                              {name}
                            </Typography>
                            <Typography sx={{ fontSize: 11, color: MUTED, flexShrink: 0, mr: 0.5 }}>
                              {time}
                            </Typography>
                          </Stack>

                          {conv.project && (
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
                              color: unread > 0 ? NAVY : MUTED,
                              fontWeight: unread > 0 ? 600 : 400,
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
            </Box>
          </Box>
        )}

        {/* Active Chat Conversation Area */}
        {(!isMobile || !showMobileList) && (
          <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", bgcolor: "#F5F8FA" }}>
            {activeConversation ? (
              <>
                {/* Chat Header */}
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

                    {activeConversation.other_participant?.public_id ? (
                      <Avatar
                        component={RouterLink}
                        to={`/users/${activeConversation.other_participant.public_id}/profile`}
                        src={cleanAvatar(activeConversation.other_participant?.avatar_display)}
                        sx={{ cursor: "pointer" }}
                      >
                        {(activeConversation.other_participant?.display_name || "ت").trim()[0]}
                      </Avatar>
                    ) : (
                      <Avatar
                        src={cleanAvatar(activeConversation.other_participant?.avatar_display)}
                      >
                        {(activeConversation.other_participant?.display_name || "ت").trim()[0]}
                      </Avatar>
                    )}

                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        noWrap
                        onClick={() => {
                          const publicId = activeConversation.other_participant?.public_id;
                          if (publicId) navigate(`/users/${publicId}/profile`);
                        }}
                        sx={{
                          fontWeight: 700,
                          fontSize: 15.5,
                          color: NAVY,
                          cursor: "pointer",
                        }}
                      >
                        {activeConversation.other_participant?.display_name ||
                          activeConversation.other_participant?.username}
                      </Typography>

                      <Typography variant="caption" sx={{ color: MUTED, display: "block" }}>
                        <bdi dir="ltr">
                          @{activeConversation.other_participant?.username || "همکار"}
                        </bdi>
                      </Typography>
                    </Box>
                  </Stack>

                  {/* Project negotiation chip */}
                  {activeConversation.project && (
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
                </Box>

                {/* Messages Body */}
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
                  {loadingMessages ? (
                    <Box sx={{ textAlign: "center", py: 8 }}>
                      <Typography color="text.secondary" sx={{ fontSize: 14 }}>
                        در حال بارگذاری پیام‌ها...
                      </Typography>
                    </Box>
                  ) : messages.length === 0 ? (
                    <Box sx={{ textAlign: "center", py: 8, px: 2 }}>
                      <ForumOutlinedIcon sx={{ fontSize: 48, color: MUTED, opacity: 0.4, mb: 1 }} />
                      <Typography sx={{ fontWeight: 600, color: NAVY, mb: 0.5 }}>
                        آغاز گفت‌وگو و مذاکره
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        پیامی بنویسید تا تبادل نظر درباره این همکاری آغاز شود.
                      </Typography>
                    </Box>
                  ) : (
                    messages.map((msg, idx) => {
                      const isMine = Boolean(msg.is_mine);
                      const prevSame = idx > 0 && Boolean(messages[idx - 1].is_mine) === isMine;
                      const nextSame = idx < messages.length - 1 && Boolean(messages[idx + 1].is_mine) === isMine;
                      const isFirstInGroup = !prevSame;
                      const isLastInGroup = !nextSame;

                      const senderAvatar = isMine
                        ? cleanAvatar(msg.sender?.avatar_display || myProfile?.avatarUrl)
                        : cleanAvatar(msg.sender?.avatar_display || activeConversation.other_participant?.avatar_display);
                      const senderName = isMine
                        ? (msg.sender?.display_name || myProfile?.name || user?.username || "من")
                        : (msg.sender?.display_name || activeConversation.other_participant?.display_name || "همکار");
                      const senderInitial = String(senderName || "ک").trim()[0] || "ک";

                      const avatarSlot = isLastInGroup ? (
                        <Avatar
                          src={senderAvatar}
                          alt={senderName}
                          sx={{
                            width: 34,
                            height: 34,
                            fontSize: 13.5,
                            fontWeight: 700,
                            bgcolor: isMine ? NAVY : BEIGE,
                            color: isMine ? "#fff" : NAVY,
                            boxShadow: "0 2px 6px rgba(7, 23, 57, 0.14)",
                            flexShrink: 0,
                          }}
                        >
                          {senderInitial}
                        </Avatar>
                      ) : (
                        <Box sx={{ width: 34, flexShrink: 0 }} />
                      );

                      return (
                        <Box
                          key={msg.id}
                          sx={{
                            mt: idx === 0 ? 0 : isFirstInGroup ? 1.5 : 0.45,
                            display: "flex",
                            flexDirection: "row",
                            alignItems: "flex-end",
                            // In RTL, flex-start aligns to RIGHT (sent), flex-end aligns to LEFT (received).
                            justifyContent: isMine ? "flex-start" : "flex-end",
                            gap: 1.25,
                            maxWidth: "100%",
                          }}
                        >
                          {isMine && avatarSlot}
                          <Box
                            sx={{
                              position: "relative",
                              minWidth: 96,
                              maxWidth: { xs: "80%", sm: "70%", md: "60%" },
                              px: 2,
                              py: 1.1,
                              // Logical radii stay consistent across RTL/LTR without plugin mirroring bugs.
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
                            {isLastInGroup && (
                              <Box
                                component="svg"
                                viewBox="0 0 10 16"
                                aria-hidden="true"
                                sx={{
                                  position: "absolute",
                                  bottom: isMine ? 0 : -1,
                                  insetInlineStart: isMine ? "-7px" : "auto",
                                  insetInlineEnd: !isMine ? "-8px" : "auto",
                                  width: 10,
                                  height: 16,
                                  transform: isMine ? "none" : "scaleX(-1)",
                                  pointerEvents: "none",
                                  display: "block",
                                }}
                              >
                                <path
                                  d="M0 0 C0 9 4 14 10 16 L0 16 Z"
                                  fill={isMine ? NAVY : "#FFFFFF"}
                                />
                                {!isMine && (
                                  <path
                                    d="M0.5 0 C0.5 9 4 14 10 15.5 L0 15.5"
                                    fill="none"
                                    stroke="#D7E0EA"
                                    strokeWidth="1"
                                  />
                                )}
                              </Box>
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
                          {!isMine && avatarSlot}
                        </Box>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </Box>

                {/* Input Area */}
                <Box
                  component="form"
                  onSubmit={handleSend}
                  sx={{
                    p: 2,
                    bgcolor: "#FFFFFF",
                    borderTop: `1px solid ${BORDER}`,
                    display: "flex",
                    gap: 1.5,
                    alignItems: "flex-end",
                  }}
                >
                  <TextField
                    multiline
                    maxRows={4}
                    fullWidth
                    size="small"
                    placeholder="پیام بنویسید..."
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    sx={{
                      bgcolor: "#F5F8FA",
                      "& .MuiOutlinedInput-root": {
                        borderRadius: 2,
                        fontSize: 14.5,
                        lineHeight: 1.5,
                      },
                    }}
                  />

                  <Button
                    type="submit"
                    variant="contained"
                    aria-label="ارسال پیام"
                    disabled={!inputText.trim()}
                    sx={{
                      bgcolor: NAVY,
                      color: "#FFFFFF",
                      height: 40,
                      minWidth: 44,
                      px: 2,
                      borderRadius: 2,
                      "&:hover": { bgcolor: NAVY_HOVER },
                      "&.Mui-disabled": { bgcolor: "rgba(7, 23, 57, 0.2)", color: "#FFFFFF" },
                    }}
                  >
                    <SendOutlinedIcon sx={{ fontSize: 20, transform: "scaleX(-1)" }} />
                  </Button>
                </Box>
              </>
            ) : (
              <Box
                sx={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  p: 3,
                  textAlign: "center",
                }}
              >
                <ForumOutlinedIcon sx={{ fontSize: 64, color: MUTED, opacity: 0.35, mb: 2 }} />
                <Typography variant="h6" sx={{ color: NAVY, fontWeight: 700, mb: 1 }}>
                  صفحه گفت‌وگو و مذاکره پروژه
                </Typography>
                <Typography color="text.secondary" sx={{ maxWidth: 400, fontSize: 14 }}>
                  برای شروع، یکی از مخاطبین را از فهرست انتخاب کنید یا از صفحه جزئیات پروژه‌ها، گفت‌وگوی جدیدی با صاحب پروژه آغاز نمایید.
                </Typography>
              </Box>
            )}
          </Box>
        )}
      </Card>
    </Box>
  );
}
