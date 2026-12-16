import { useState } from "react";
import { Link as RouterLink } from "react-router";
import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import SendRoundedIcon from "@mui/icons-material/SendRounded";

import { useAuth } from "../hooks/useAuth";
import { submitFeedback } from "../services/siteService";

const NAVY = "#071739";
const BLUE = "#4B6382";
const BORDER = "#DBE5F0";

export default function FeedbackPage({ category = "feedback" }) {
  const { user } = useAuth();
  const isContact = category === "contact";

  const [form, setForm] = useState({
    category,
    name: user?.username || "",
    email: user?.email || "",
    subject: "",
    message: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const onChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (error) setError("");
  };

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.name.trim()) {
      setError("لطفاً نام خود را وارد کنید.");
      return;
    }
    if (!form.email.trim() || !form.email.includes("@")) {
      setError("لطفاً یک ایمیل معتبر وارد کنید.");
      return;
    }
    if (form.message.trim().length < 5) {
      setError("متن پیام باید دست‌کم ۵ نویسه باشد.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      await submitFeedback(form);
      setSent(true);
      setForm((prev) => ({ ...prev, subject: "", message: "" }));
    } catch (err) {
      setError(err?.message || "ارسال پیام با خطا مواجه شد.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Box dir="rtl" sx={{ maxWidth: 760, mx: "auto", py: { xs: 1, sm: 2 } }}>
      <Button component={RouterLink} to="/" startIcon={<ArrowForwardIcon />} sx={{ mb: 2, color: NAVY, fontWeight: 700 }}>
        بازگشت به خانه
      </Button>

      <Card variant="outlined" sx={{ borderRadius: 4, borderColor: BORDER, p: { xs: 3, sm: 4 }, bgcolor: "#FFFFFF" }}>
        <Chip
          label={isContact ? "ارتباط با تیم Tribe" : "بهبود تجربه کاربری"}
          size="small"
          sx={{ mb: 2, bgcolor: "#EEF4FC", color: "#1E4C9A", fontWeight: 700 }}
        />
        <Typography component="h1" sx={{ fontSize: { xs: 25, sm: 32 }, fontWeight: 800, color: NAVY, mb: 1 }}>
          {isContact ? "ارتباط با ما" : "ارسال بازخورد"}
        </Typography>
        <Typography sx={{ color: BLUE, lineHeight: 2, mb: 3 }}>
          {isContact
            ? "پرسش، گزارش خطا یا درخواست همکاری با تیم Tribe را اینجا ثبت کنید."
            : "نظر یا پیشنهاد خود را بنویسید تا مستقیم در پایگاه‌داده سامانه ثبت و بررسی شود."}
        </Typography>

        {sent && (
          <Alert severity="success" sx={{ mb: 3 }} onClose={() => setSent(false)}>
            پیام شما با موفقیت در پایگاه‌داده ثبت شد. ممنون از همراهی‌تان.
          </Alert>
        )}

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        <Box component="form" onSubmit={handleSubmit} noValidate>
          <Stack spacing={2.5}>
            <TextField
              select
              label="نوع پیام"
              value={form.category}
              onChange={onChange("category")}
              fullWidth
            >
              <MenuItem value="feedback">ارسال بازخورد و پیشنهاد</MenuItem>
              <MenuItem value="contact">ارتباط با پشتیبانی</MenuItem>
            </TextField>

            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField
                required
                label="نام و نام کاربری"
                value={form.name}
                onChange={onChange("name")}
                fullWidth
              />
              <TextField
                required
                type="email"
                label="ایمیل"
                value={form.email}
                onChange={onChange("email")}
                fullWidth
                slotProps={{ htmlInput: { dir: "ltr" } }}
              />
            </Stack>

            <TextField
              label="موضوع"
              value={form.subject}
              onChange={onChange("subject")}
              fullWidth
            />

            <TextField
              required
              multiline
              minRows={4}
              label="متن پیام"
              value={form.message}
              onChange={onChange("message")}
              fullWidth
            />

            <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
              <Button
                type="submit"
                variant="contained"
                disabled={busy}
                startIcon={<SendRoundedIcon />}
                sx={{ bgcolor: NAVY, px: 3.5, py: 1.2, "&:hover": { bgcolor: "#0E2452" } }}
              >
                {busy ? "در حال ارسال..." : "ثبت پیام"}
              </Button>
            </Box>
          </Stack>
        </Box>
      </Card>
    </Box>
  );
}
