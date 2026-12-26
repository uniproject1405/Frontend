import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router";
import {
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Dialog,
  Stack,
  Typography,
} from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import CodeRoundedIcon from "@mui/icons-material/CodeRounded";
import HandshakeRoundedIcon from "@mui/icons-material/HandshakeRounded";
import PersonOutlineRoundedIcon from "@mui/icons-material/PersonOutlineRounded";
import LinkRoundedIcon from "@mui/icons-material/LinkRounded";
import GitHubIcon from "@mui/icons-material/GitHub";
import LinkedInIcon from "@mui/icons-material/LinkedIn";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import ChatBubbleOutlineRoundedIcon from "@mui/icons-material/ChatBubbleOutlineRounded";

import Link from "@mui/material/Link";
import { fetchPublicProfile } from "../services/profileService";
import { useAuth } from "../hooks/useAuth.js";

const COLORS = {
  navy: "#071739",
  blue: "#4B6382",
  blueGray: "#A4B5C4",
  lightGray: "#CDD5DB",
  brown: "#A68868",
  beige: "#E3C39D",
  background: "#F5F7FA",
};

export default function PublicProfile() {
  const { publicId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [profile, setProfile] = useState(null);
  const isMe = user && profile && user.username === profile.username;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [avatarOpen, setAvatarOpen] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        setLoading(true);
        const data = await fetchPublicProfile(publicId);

        if (active) {
          setProfile(data);
          setError("");
        }
      } catch (err) {
        if (active) {
          setError(err.message || "دریافت پروفایل ناموفق بود.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, [publicId]);

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", py: 10 }}>
        <CircularProgress sx={{ color: COLORS.navy }} />
      </Box>
    );
  }

  if (error || !profile) {
    return (
      <Container maxWidth="md" sx={{ py: 8, textAlign: "center" }}>
        <Typography color="error">
          {error || "پروفایل موردنظر پیدا نشد."}
        </Typography>
        <Button onClick={() => navigate(-1)} sx={{ mt: 2 }}>
          بازگشت
        </Button>
      </Container>
    );
  }

  const sections = {
    heading: {
      fontWeight: 700,
      color: COLORS.navy,
      fontSize: "1.15rem",
      mb: 2,
    },
    icon: {
      color: COLORS.blue,
      fontSize: 25,
    },
  };

  const hasMentoringInfo =
    profile.availableToHelp?.enabled &&
    (profile.mentoringSkills?.length > 0 || profile.helpTopics?.length > 0);

  return (
    <Box
      dir="rtl"
      sx={{
        minHeight: "100vh",
        bgcolor: COLORS.background,
        py: { xs: 3, sm: 5 },
        direction: "rtl",
        overflow: "hidden",
      }}
    >
      <Container maxWidth="md">

        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate(-1)}
          sx={{
            mb: 3,
            color: COLORS.navy,
            fontWeight: 600,
            "&:hover": {
              bgcolor: "rgba(75,99,130,0.08)",
            },
          }}
        >
          بازگشت
        </Button>

        <Box
          dir="rtl"
          sx={{
            position: "relative",
            bgcolor: "#fff",
            border: `1px solid ${COLORS.lightGray}`,
            borderRadius: 4,
            p: { xs: 2.5, sm: 4 },
            boxShadow: "0 8px 30px rgba(7,23,57,0.07)",
            overflow: "hidden",
          }}
        >
          {/* Decorative shapes */}
          <Box
            sx={{
              position: "absolute",
              width: 230,
              height: 230,
              borderRadius: "50%",
              bgcolor: "rgba(164,181,196,0.10)",
              top: -130,
              left: -60,
              pointerEvents: "none",
            }}
          />

          <Box
            sx={{
              position: "absolute",
              width: 170,
              height: 170,
              borderRadius: "50%",
              border: `2px solid ${COLORS.lightGray}55`,
              top: -80,
              left: -20,
              pointerEvents: "none",
            }}
          />

          <Box
            sx={{
              position: "absolute",
              width: 180,
              height: 180,
              borderRadius: "50%",
              bgcolor: "rgba(227,195,157,0.25)",
              bottom: -120,
              right: -80,
              pointerEvents: "none",
            }}
          />

          {/* Profile header */}
          <Stack
            dir="ltr"
            direction="row"
            spacing={3}
            alignItems="center"
            sx={{
              position: "relative",
              mb: 4,
              width: "100%",
              flexWrap: "nowrap",
            }}
          >
            <Box
              sx={{
                p: "5px",
                borderRadius: "50%",
                border: `3px solid ${COLORS.brown}`,
                display: "flex",
                bgcolor: "#fff",
              }}
            >
              <Avatar
                src={profile.avatarUrl || undefined}
                onClick={() => {
                  if (profile.avatarUrl) setAvatarOpen(true);
                }}
                sx={{
                  width: { xs: 115, sm: 135 },
                  height: { xs: 115, sm: 135 },
                  fontSize: 42,
                  bgcolor: COLORS.navy,
                  cursor: profile.avatarUrl ? "pointer" : "default",
                  transition: "transform 0.25s",
                  "&:hover": {
                    transform: profile.avatarUrl ? "scale(1.04)" : "none",
                  },
                }}
              >
                {profile.name?.charAt(0)}
              </Avatar>
            </Box>

            <Box
              sx={{
                textAlign: "right",
                flex: 1,
                minWidth: 0,
              }}
            >
              <Typography
                variant="h4"
                fontWeight={800}
                color={COLORS.navy}
                sx={{ mb: 0.5, fontSize: { xs: 25, sm: 32 } }}
              >
                {profile.name}
              </Typography>

              <Typography
                color={COLORS.blue}
                sx={{ fontSize: 16, mb: 1.5 }}
              >
                @{profile.username}
              </Typography>

              {profile.headline && (
                <Box
                  sx={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 1,
                    bgcolor: "#F8F1E9",
                    color: COLORS.navy,
                    borderRadius: 5,
                    px: 2,
                    py: 0.8,
                  }}
                >
                  <CodeRoundedIcon sx={{ color: COLORS.brown }} />
                  <Typography fontWeight={600}>
                    {profile.headline}
                  </Typography>
                </Box>
              )}

              {!isMe && (
                <Box sx={{ mt: 2 }}>
                  <Button
                    variant="contained"
                    startIcon={<ChatBubbleOutlineRoundedIcon />}
                    onClick={() => {
                      const params = new URLSearchParams({
                        user: profile.public_id || publicId,
                        userName: profile.name || profile.username,
                        username: profile.username,
                      });
                      navigate(`/chat?${params.toString()}`);
                    }}
                    sx={{
                      bgcolor: COLORS.navy,
                      color: "#fff",
                      borderRadius: 3,
                      px: 2.5,
                      py: 0.9,
                      fontWeight: 600,
                      boxShadow: "none",
                      "&:hover": {
                        bgcolor: "#0E2452",
                        boxShadow: "0 4px 12px rgba(7,23,57,0.18)",
                      },
                    }}
                  >
                    ارسال پیام
                  </Button>
                </Box>
              )}
            </Box>
          </Stack>

          {/* Avatar Dialog */}
          <Dialog
            open={avatarOpen}
            onClose={() => setAvatarOpen(false)}
            maxWidth="sm"
            fullWidth
            PaperProps={{
              sx: {
                borderRadius: 4,
                overflow: "hidden",
                bgcolor: COLORS.navy,
              },
            }}
          >
            <Box
              component="img"
              src={profile.avatarUrl}
              alt={profile.name}
              sx={{
                width: "100%",
                maxHeight: "80vh",
                objectFit: "contain",
                display: "block",
              }}
            />
          </Dialog>

          {/* Bio */}
          {profile.bio && (
            <Box
              sx={{
                position: "relative",
                py: 3,
                borderTop: `1px solid ${COLORS.lightGray}`,
              }}
            >
              <Stack direction="row" alignItems="center" spacing={1} mb={2}>
                <PersonOutlineRoundedIcon sx={sections.icon} />
                <Typography sx={sections.heading}>
                  معرفی کوتاه
                </Typography>
              </Stack>

              <Typography
                sx={{
                  color: COLORS.blue,
                  lineHeight: 2.2,
                  whiteSpace: "pre-wrap",
                }}
              >
                {profile.bio}
              </Typography>
            </Box>
          )}

          {/* Skills & Skills Description */}
          {profile.skills?.length > 0 && (
            <Box
              sx={{
                position: "relative",
                py: 3,
                borderTop: `1px solid ${COLORS.lightGray}`,
              }}
            >
              <Stack direction="row" alignItems="center" spacing={1} mb={2}>
                <CodeRoundedIcon sx={sections.icon} />
                <Typography sx={sections.heading}>
                  مهارت‌ها و علایق
                </Typography>
              </Stack>

              <Stack direction="row" flexWrap="wrap" gap={1}>
                {profile.skills.map((skill) => (
                  <Chip
                    key={skill}
                    label={skill}
                    sx={{
                      bgcolor: "#E9EEF3",
                      color: COLORS.navy,
                      fontWeight: 600,
                      borderRadius: 3,
                      px: 0.5,
                      py: 2.2,
                      "&:hover": {
                        bgcolor: COLORS.lightGray,
                      },
                    }}
                  />
                ))}
              </Stack>

              {profile.skillsDescription?.trim() && (
                <Box
                  sx={{
                    mt: 2,
                    bgcolor: "#F8FAFC",
                    borderRight: `3px solid ${COLORS.blue}`,
                    borderRadius: 2,
                    p: 2,
                  }}
                >
                  <Typography
                    sx={{
                      color: COLORS.blue,
                      lineHeight: 2.2,
                      whiteSpace: "pre-wrap",
                    }}
                  >
                    {profile.skillsDescription}
                  </Typography>
                </Box>
              )}
            </Box>
          )}

          {/* Mentoring & Help Topics */}
          {hasMentoringInfo && (
            <Box
              sx={{
                position: "relative",
                py: 3,
                borderTop: `1px solid ${COLORS.lightGray}`,
              }}
            >
              <Stack direction="row" alignItems="center" spacing={1} mb={2}>
                <HandshakeRoundedIcon sx={{ ...sections.icon, color: COLORS.brown }} />
                <Typography sx={sections.heading}>
                  منتورینگ و تبادل مهارت
                </Typography>
              </Stack>

              {profile.mentoringSkills?.length > 0 && (
                <Stack direction="row" flexWrap="wrap" gap={1} mb={profile.helpTopics?.length > 0 ? 2 : 0}>
                  {profile.mentoringSkills.map((skill) => (
                    <Chip
                      key={skill}
                      label={skill}
                      sx={{
                        bgcolor: "#F8F1E9",
                        color: COLORS.navy,
                        border: `1px solid ${COLORS.beige}`,
                        fontWeight: 600,
                        borderRadius: 3,
                        px: 0.5,
                        py: 2.2,
                      }}
                    />
                  ))}
                </Stack>
              )}

              {profile.helpTopics?.length > 0 && (
                <Box
                  sx={{
                    bgcolor: "#FAF6F1",
                    borderRight: `3px solid ${COLORS.brown}`,
                    borderRadius: 2,
                    p: 2,
                  }}
                >
                  <Typography
                    sx={{
                      color: COLORS.blue,
                      lineHeight: 2.2,
                      whiteSpace: "pre-wrap",
                    }}
                  >
                    {profile.helpTopics.join("\n")}
                  </Typography>
                </Box>
              )}
            </Box>
          )}

          {/* Contact links */}
          {(profile.links?.github ||
            profile.links?.linkedin ||
            profile.links?.email) && (
            <Box
              sx={{
                position: "relative",
                pt: 3,
                borderTop: `1px solid ${COLORS.lightGray}`,
              }}
            >
              <Stack direction="row" alignItems="center" spacing={1} mb={2}>
                <LinkRoundedIcon sx={{ ...sections.icon, color: COLORS.brown }} />
                <Typography sx={sections.heading}>
                  راه‌های ارتباطی
                </Typography>
              </Stack>

              <Stack spacing={1.5}>
                {profile.links?.github && (
                  <Link
                    href={profile.links.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    underline="none"
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 1.5,
                      color: COLORS.blue,
                      width: "fit-content",
                      "&:hover": { color: COLORS.navy },
                    }}
                  >
                    <GitHubIcon />
                    GitHub
                  </Link>
                )}

                {profile.links?.linkedin && (
                  <Link
                    href={profile.links.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    underline="none"
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 1.5,
                      color: COLORS.blue,
                      width: "fit-content",
                      "&:hover": { color: COLORS.navy },
                    }}
                  >
                    <LinkedInIcon />
                    LinkedIn
                  </Link>
                )}

                {profile.links?.email && (
                  <Link
                    href={`mailto:${profile.links.email}`}
                    underline="none"
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 1.5,
                      color: COLORS.blue,
                      width: "fit-content",
                      "&:hover": { color: COLORS.navy },
                    }}
                  >
                    <EmailOutlinedIcon />
                    {profile.links.email}
                  </Link>
                )}
              </Stack>
            </Box>
          )}
        </Box>
      </Container>
    </Box>
  );
}
