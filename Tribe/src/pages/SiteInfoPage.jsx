import { useEffect, useState } from "react";
import { Link as RouterLink } from "react-router";
import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  CircularProgress,
  Stack,
  Typography,
} from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import ForumOutlinedIcon from "@mui/icons-material/ForumOutlined";

import { getSitePage } from "../services/siteService";

const NAVY = "#071739";
const BLUE = "#4B6382";
const BORDER = "#DBE5F0";

export default function SiteInfoPage({ slug }) {
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getSitePage(slug)
      .then((data) => {
        if (active) setPage(data);
      })
      .catch((err) => {
        if (active) setError(err?.message || "بارگذاری محتوای صفحه با خطا مواجه شد.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <Box sx={{ display: "grid", placeItems: "center", py: 10 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !page) {
    return (
      <Box sx={{ maxWidth: 860, mx: "auto", py: 4 }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          {error || "صفحه موردنظر در پایگاه‌داده پیدا نشد."}
        </Alert>
        <Button component={RouterLink} to="/" startIcon={<ArrowForwardIcon />} sx={{ color: NAVY }}>
          بازگشت به صفحه اصلی
        </Button>
      </Box>
    );
  }

  const sections = Array.isArray(page.sections) ? page.sections : [];

  return (
    <Box dir="rtl" sx={{ maxWidth: 920, mx: "auto", py: { xs: 1, sm: 2 } }}>
      <Button component={RouterLink} to="/" startIcon={<ArrowForwardIcon />} sx={{ mb: 2, color: NAVY, fontWeight: 700 }}>
        بازگشت به خانه
      </Button>

      <Card
        variant="outlined"
        sx={{
          borderRadius: 4,
          borderColor: BORDER,
          p: { xs: 3, sm: 4 },
          mb: 3,
          bgcolor: "#FFFFFF",
        }}
      >
        {page.badge && (
          <Chip
            label={page.badge}
            size="small"
            sx={{ mb: 2, bgcolor: "#EEF4FC", color: "#1E4C9A", fontWeight: 700 }}
          />
        )}
        <Typography component="h1" sx={{ fontSize: { xs: 26, sm: 34 }, fontWeight: 800, color: NAVY, mb: 1.5 }}>
          {page.title}
        </Typography>
        {page.subtitle && (
          <Typography sx={{ color: BLUE, fontSize: { xs: 14, sm: 16 }, lineHeight: 2 }}>
            {page.subtitle}
          </Typography>
        )}
      </Card>

      <Stack spacing={2.5}>
        {sections.map((section, idx) => (
          <Card
            key={section.heading || idx}
            variant="outlined"
            sx={{
              borderRadius: 3,
              borderColor: BORDER,
              p: { xs: 2.5, sm: 3.5 },
              bgcolor: "#FFFFFF",
            }}
          >
            {section.heading && (
              <Typography component="h2" sx={{ fontSize: { xs: 17, sm: 19 }, fontWeight: 800, color: NAVY, mb: 1 }}>
                {section.heading}
              </Typography>
            )}
            <Typography sx={{ color: BLUE, fontSize: { xs: 14, sm: 15 }, lineHeight: 2.05, whiteSpace: "pre-line" }}>
              {section.body}
            </Typography>
          </Card>
        ))}
      </Stack>

      <Card
        variant="outlined"
        sx={{
          mt: 3,
          borderRadius: 3,
          borderColor: BORDER,
          p: { xs: 2.5, sm: 3 },
          bgcolor: "#F8FAFC",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
        }}
      >
        <Box>
          <Typography sx={{ fontWeight: 700, color: NAVY }}>پیشنهاد یا پرسشی دارید؟</Typography>
          <Typography variant="body2" color="text.secondary">
            پیام شما مستقیماً در پایگاه‌داده سامانه ثبت و بررسی می‌شود.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5}>
          <Button
            component={RouterLink}
            to="/feedback"
            variant="contained"
            startIcon={<ForumOutlinedIcon />}
            sx={{ bgcolor: NAVY, "&:hover": { bgcolor: "#0E2452" } }}
          >
            ارسال بازخورد
          </Button>
          <Button component={RouterLink} to="/explore" variant="outlined">
            کاوش پروژه‌ها
          </Button>
        </Stack>
      </Card>
    </Box>
  );
}
