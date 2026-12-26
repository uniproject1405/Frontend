import { useRef } from "react";
import { Box, IconButton } from "@mui/material";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";

// Match the existing project carousels on phones; keep the original grid at sm+.
export default function MobileCardCarousel({ id, labelledBy, columns, gap, children }) {
  const sliderRef = useRef(null);

  function moveSlider(direction) {
    const slider = sliderRef.current;
    const card = slider?.firstElementChild;
    if (!card) return;

    const columnGap = parseFloat(window.getComputedStyle(slider).columnGap) || 0;
    slider.scrollBy({
      left: direction * (card.getBoundingClientRect().width + columnGap),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  }

  return (
    <>
      <Box
        dir="rtl"
        sx={{
          display: { xs: "flex", sm: "none" },
          justifyContent: "flex-end",
          gap: 1,
          mb: 1.5,
        }}
      >
        <IconButton
          aria-label="کارت قبلی"
          aria-controls={id}
          onClick={() => moveSlider(1)}
          sx={{ border: "1px solid #DBE5F0" }}
        >
          <ChevronRightRoundedIcon />
        </IconButton>
        <IconButton
          aria-label="کارت بعدی"
          aria-controls={id}
          onClick={() => moveSlider(-1)}
          sx={{ border: "1px solid #DBE5F0" }}
        >
          <ChevronLeftRoundedIcon />
        </IconButton>
      </Box>

      <Box
        id={id}
        ref={sliderRef}
        dir="rtl"
        role="region"
        aria-labelledby={labelledBy}
        sx={{
          display: "grid",
          gridTemplateColumns: columns,
          gridAutoFlow: { xs: "column", sm: "row" },
          gridAutoColumns: { xs: "calc(100% - 44px)", sm: "auto" },
          gap,
          minWidth: 0,
          maxWidth: "100%",
          overflowX: { xs: "auto", sm: "visible" },
          scrollSnapType: { xs: "x mandatory", sm: "none" },
          scrollbarWidth: { xs: "none", sm: "auto" },
          pt: { xs: 0.5, sm: 0 },
          pb: { xs: 1.5, sm: 0 },
          "&::-webkit-scrollbar": {
            display: { xs: "none", sm: "initial" },
          },
          "& > *": {
            scrollSnapAlign: { xs: "start", sm: "none" },
          },
        }}
      >
        {children}
      </Box>
    </>
  );
}
