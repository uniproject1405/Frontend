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

      <Container maxWidth={onChat ? "xl" : "lg"} sx={{ py: { xs: 2.5, md: 3.5 }, flex: 1 }}>
        {children}
      </Container>

      <Box sx={{ display: { xs: onChat ? "none" : "block", md: "block" } }}>
        <SiteFooter />
      </Box>
    </Box>
  );
}

export default DashboardLayout;
