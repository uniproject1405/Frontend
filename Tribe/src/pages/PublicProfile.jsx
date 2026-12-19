import { useEffect, useState } from "react";
import { useParams } from "react-router";
import {
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Stack,
  Typography,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { useNavigate } from "react-router";
import { fetchPublicProfile } from "../services/profileService";
import Link from "@mui/material/Link";

export default function PublicProfile() {
  const { publicId } = useParams();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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
        <CircularProgress />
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

  return (
    <Container maxWidth="md" sx={{ py: 5, direction: "rtl" }}>
      <Button
        startIcon={<ArrowBackIcon />}
        onClick={() => navigate(-1)}
        sx={{ mb: 3 }}
      >
        بازگشت
      </Button>

      <Box
        sx={{
          bgcolor: "#fff",
          border: "1px solid #E3E8EF",
          borderRadius: 3,
          p: { xs: 2.5, sm: 4 },
        }}
      >
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={2.5}
          alignItems="center"
        >
          <Avatar
            src={profile.avatarUrl || undefined}
            sx={{ width: 100, height: 100, fontSize: 36 }}
          >
            {profile.name?.charAt(0)}
          </Avatar>

          <Box sx={{ textAlign: { xs: "center", sm: "right" } }}>
            <Typography variant="h5" fontWeight={700} color="#071739">
              {profile.name}
            </Typography>

            <Typography color="text.secondary">
              @{profile.username}
            </Typography>

            {profile.headline && (
              <Typography sx={{ mt: 1 }}>
                {profile.headline}
              </Typography>
            )}
          </Box>
        </Stack>

        {profile.bio && (
          <Box sx={{ mt: 4 }}>
            <Typography variant="h6" fontWeight={700}>
              درباره من
            </Typography>
            <Typography sx={{ mt: 1, lineHeight: 2 }}>
              {profile.bio}
            </Typography>
          </Box>
        )}

        {profile.skills?.length > 0 && (
          <Box sx={{ mt: 4 }}>
            <Typography variant="h6" fontWeight={700}>
              مهارت‌ها
            </Typography>
            <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mt: 1.5 }}>
              {profile.skills.map((skill) => (
                <Chip key={skill} label={skill} />
              ))}
            </Stack>
          </Box>
        )}

        {profile.mentoringSkills?.length > 0 && (
          <Box sx={{ mt: 4 }}>
            <Typography variant="h6" fontWeight={700}>
              مهارت‌های منتورینگ
            </Typography>
            <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mt: 1.5 }}>
              {profile.mentoringSkills.map((skill) => (
                <Chip key={skill} label={skill} variant="outlined" />
              ))}
            </Stack>
          </Box>
        )}

        {(profile.links?.github ||
            profile.links?.linkedin ||
            profile.links?.email) && (
            <Box sx={{ mt: 4 }}>
                <Typography variant="h6" fontWeight={700}>
                راه‌های ارتباطی
                </Typography>

                <Stack spacing={1} sx={{ mt: 1.5 }}>
                {profile.links?.github && (
                    <Link
                    href={profile.links.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    underline="hover"
                    >
                    GitHub
                    </Link>
                )}

                {profile.links?.linkedin && (
                    <Link
                    href={profile.links.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    underline="hover"
                    >
                    LinkedIn
                    </Link>
                )}

                {profile.links?.email && (
                    <Link
                    href={`mailto:${profile.links.email}`}
                    underline="hover"
                    >
                    {profile.links.email}
                    </Link>
                )}
                </Stack>
            </Box>
            )}

        {profile.openToCollab.enabled && (
          <Box sx={{ mt: 4 }}>
            <Typography variant="h6" fontWeight={700}>
              آمادگی برای همکاری
            </Typography>
            <Typography sx={{ mt: 1 }}>
              {profile.openToCollab.note || "آماده همکاری در پروژه‌ها"}
            </Typography>
          </Box>
        )}

        {profile.availableToHelp.enabled && (
          <Box sx={{ mt: 4 }}>
            <Typography variant="h6" fontWeight={700}>
              آمادگی برای منتورینگ
            </Typography>
            <Typography sx={{ mt: 1 }}>
              {profile.availableToHelp.note || "آماده کمک به دیگران"}
            </Typography>
          </Box>
        )}
      </Box>
    </Container>
  );
}