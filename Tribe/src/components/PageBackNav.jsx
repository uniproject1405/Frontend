import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { Box, Breadcrumbs, Button, Stack, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router";

export default function PageBackNav({
  trail = [],
  currentLabel,
  fallback = { label: "کاوش پروژه‌ها", to: "/explore" },
}) {
  const safeTrail =
    Array.isArray(trail) && trail.length > 0 ? trail : [fallback];
  const prevStep = safeTrail[safeTrail.length - 1] || fallback;
  const prevTrail = safeTrail.slice(0, -1);

  return (
    <Stack
      direction="column"
      alignItems="flex-start"
      spacing={1.25}
      sx={{ mb: 2.5 }}
    >
      <Breadcrumbs
        aria-label="مسیر صفحه"
        separator="›"
        sx={{
          "& .MuiBreadcrumbs-separator": {
            color: "text.disabled",
            mx: 0.75,
          },
        }}
      >
        {safeTrail.map((step, idx) => (
          <Typography
            key={`${step.to}-${idx}`}
            component={RouterLink}
            to={step.to}
            state={{ trail: safeTrail.slice(0, idx) }}
            variant="body2"
            sx={{
              textDecoration: "none",
              color: "text.secondary",
              fontWeight: 600,
              "&:hover": { color: "primary.main", textDecoration: "underline" },
            }}
          >
            {step.label}
          </Typography>
        ))}

        {currentLabel ? (
          <Box
            component="span"
            sx={{
              fontSize: "0.875rem",
              fontWeight: 700,
              color: "text.primary",
            }}
          >
            {currentLabel}
          </Box>
        ) : null}
      </Breadcrumbs>

      <Button
        component={RouterLink}
        to={prevStep.to}
        state={{ trail: prevTrail }}
        variant="outlined"
        size="small"
        startIcon={<ArrowForwardIcon fontSize="small" />}
        sx={{
          width: "fit-content",
          alignSelf: "flex-start",
          borderRadius: 2.5,
          fontWeight: 700,
          borderColor: "divider",
          color: "text.primary",
          bgcolor: "background.paper",
          py: 0.75,
          px: 1.75,
        }}
      >
        {`بازگشت به ${prevStep.label}`}
      </Button>
    </Stack>
  );
}
