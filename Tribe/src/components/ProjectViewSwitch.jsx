import { IconButton, Stack, Tooltip } from "@mui/material";
import Grid from "@mui/icons-material/GridViewRounded";
import List from "@mui/icons-material/ViewListRounded";
import Compact from "@mui/icons-material/FormatAlignJustifyRounded";

const modes = [
  ["grid", "نمای کارتی", Grid],
  ["list", "نمای فهرستی", List],
  ["compact", "نمای فشرده", Compact],
];

export default function ProjectViewSwitch({ value, onChange }) {
  return (
    <Stack direction="row" spacing={0.5} role="group" aria-label="نحوه نمایش پروژه‌ها">
      {modes.map(([mode, label, Icon]) => (
        <Tooltip key={mode} title={label}>
          <IconButton type="button" aria-label={label} aria-pressed={value === mode}
            onClick={() => onChange(mode)}
            sx={{ borderRadius: "11px", color: "#071739", bgcolor: value === mode ? "#DEEAF7" : "transparent" }}>
            <Icon />
          </IconButton>
        </Tooltip>
      ))}
    </Stack>
  );
}
