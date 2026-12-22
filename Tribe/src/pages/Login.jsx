import { useCallback, useState } from "react";
import { Link as RouterLink } from "react-router";
import {
  Box,
  Divider,
  Link,
  Stack,
  TextField,
} from "@mui/material";

import { useAuth } from "../hooks/useAuth.js";
import { getErrorMessage } from "../utils/errorMessages.js";
import { EMPTY_MSG } from "../utils/validation.js";
import { useFieldError } from "../hooks/useFieldError.js";

import AuthLayout from "../layouts/AuthLayout.jsx";
import FormField from "../components/FormField.jsx";
import FormMessage from "../components/FormMessage.jsx";
import { useGoogleReturn } from "../hooks/useGoogleReturn.js";
import GoogleButton from "../components/GoogleButton.jsx";
import PasswordField from "../components/PasswordField.jsx";
import SubmitButton from "../components/SubmitButton.jsx";

export default function Login() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("error");

  const { login } = useAuth();
  const { errorFor, fail, onInput } = useFieldError();

  function showError(text) {
    setMessage(text);
    setMessageType("error");
  }

  const showInfo = useCallback((text) => {
    setMessage(text);
    setMessageType("info");
  }, []);
  const showGoogleError = useCallback((text) => {
    setMessage(text);
    setMessageType("error");
  }, []);
  const startGoogle = useGoogleReturn("login", showGoogleError, showInfo);

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading) return;

    const form = event.currentTarget;
    const data = new FormData(form);
    const identifier = String(data.get("identifier") ?? "").trim();
    const password = String(data.get("password") ?? "");

    if (!identifier) return fail(form, "identifier", EMPTY_MSG);
    if (!password) return fail(form, "password", EMPTY_MSG);

    setMessage("");
    setLoading(true);

    try {
      await login(identifier, password);
      // بعد از موفقیت، PublicOnlyRoute کاربر را خودکار منتقل می‌کند
    } catch (error) {
      showError(getErrorMessage(error, "login"));
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      switchPrompt="حساب کاربری ندارید؟"
      switchLabel="ثبت‌نام کنید"
      switchTo="/signup"
      title="ورود به Tribe"
      showcase={{
        kicker: "جایی برای شکل‌گرفتن اتفاق‌های تازه",
        line1: "هر مهارت،",
        line2: "یک تکه از پازل.",
      }}
    >
      <GoogleButton label="ورود با گوگل" onClick={startGoogle} />

      <Divider className="auth-divider">
        یا
      </Divider>

      <Box component="form" onSubmit={handleSubmit} onInput={onInput} noValidate>
        <Stack spacing={2.2}>
          <FormField id="login-identifier" label="ایمیل یا نام کاربری" error={errorFor("identifier")}>
            <TextField
              id="login-identifier"
              name="identifier"
              type="text"
              autoComplete="username"
              placeholder="ایمیل یا نام کاربری خود را وارد کنید"
              error={Boolean(errorFor("identifier"))}
              slotProps={{ htmlInput: {
                dir: "auto", autoCapitalize: "none", spellCheck: false,
                "aria-describedby": errorFor("identifier") ? "login-identifier-error" : undefined,
              } }}
            />
          </FormField>

          <PasswordField
            id="login-password"
            error={errorFor("password")}
            autoComplete="current-password"
            action={
              <Link
                component={RouterLink}
                to="/forgot-password"
                underline="hover"
                className="auth-forgot"
              >
                فراموشی رمز عبور؟
              </Link>
            }
          />

          <FormMessage
            message={message}
            type={messageType}
          />

          <SubmitButton
            loading={loading}
            loadingText="در حال ورود…"
          >
            ورود
          </SubmitButton>
        </Stack>
      </Box>
    </AuthLayout>
  );
}
