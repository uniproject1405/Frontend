import ExploreProjectCard from "./ExploreProjectCard";
import { Box, Button } from "@mui/material";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import PeopleOutlineRoundedIcon from "@mui/icons-material/PeopleOutlineRounded";
import { fa } from "../utils/fa";

const NAVY = "#071739";

export default function ProjectCard({ project, onEdit, onClose, onRequests, viewMode = "grid" }) {
  const isClosed = project.status === "closed";
  const pending = Number(project.pending) || 0;
  const actions = (
    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, "& .MuiButton-root": { flex: "1 1 auto", whiteSpace: "nowrap" } }}>
      <Button
        variant="outlined" size="small" onClick={() => onEdit?.(project)} startIcon={<EditOutlinedIcon />}
        sx={{ color: NAVY, borderColor: NAVY }}
      >
        ویرایش
      </Button>
      {/* The count in brackets is how many people are waiting for an answer. */}
      <Button
        variant="outlined" size="small" color="secondary" onClick={() => onRequests?.(project)}
        startIcon={<PeopleOutlineRoundedIcon />}
      >
        درخواست‌ها{pending ? ` (${fa(pending)})` : ""}
      </Button>
      {/* A closed project cannot be closed again, so show a muted disabled indicator to keep card rows aligned. */}
      {!isClosed ? (
        <Button variant="text" size="small" color="error" onClick={() => onClose?.(project)} startIcon={<LockOutlinedIcon />}>
          بستن پروژه
        </Button>
      ) : (
        <Button variant="text" size="small" disabled startIcon={<LockOutlinedIcon />}>
          پروژه بسته شده
        </Button>
      )}
    </Box>
  );

  return (
    <article className={viewMode === "list" ? "td-managed td-view1" : viewMode === "compact" ? "td-managed td-view2" : "td-managed"}>
      <ExploreProjectCard project={project} showGoal originTrail={[{ label: "پروژه‌های من", to: "/my-projects" }]} />
      <div className="td-actions">{actions}</div>
    </article>
  );
}
