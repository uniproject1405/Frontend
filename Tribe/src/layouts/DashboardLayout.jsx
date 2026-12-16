import { useLocation } from "react-router";
import { Box, Container } from "@mui/material";

import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";

// Signed-in shell shares the exact unified top header & footer with public pages.
function DashboardLayout({ children }) {
  const onChat = useLocation().pathname.startsWith("/chat");

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#F4F6F8", display: "flex", flexDirection: "column" }}>
      <SiteHeader />

      <Container
        maxWidth={onChat ? false : "lg"}
        sx={{
          py: onChat ? { xs: 1.5, md: 2 } : { xs: 2.5, md: 3.5 },
          px: onChat ? { xs: 1.5, sm: 2.5, md: 3.5 } : undefined,
          flex: 1,
        }}
      >
        {children}
      </Container>

      <Box sx={{ display: { xs: onChat ? "none" : "block", md: "block" } }}>
        <SiteFooter />
      </Box>
    </Box>
  );
}

export default DashboardLayout;
