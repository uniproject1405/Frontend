import { useState, useRef, useLayoutEffect } from "react";
import { Link } from "react-router";
import { Avatar, Dialog, IconButton } from "@mui/material";
import Close from "@mui/icons-material/Close";
import ZoomIn from "@mui/icons-material/ZoomIn";
import ZoomOut from "@mui/icons-material/ZoomOut";
import OpenInFull from "@mui/icons-material/OpenInFull";
import { ProjectImage } from "./ProjectImage";
import { BASE_URL } from "../services/apiClient";
import "./projectOverview.css";

const types = {
  startup: "استارتاپ", learning: "یادگیری", research: "پژوهش و علم",
  personal: "پروژه شخصی", development: "توسعه نرم‌افزار", academic: "دانشگاهی",
};
const media = path => path?.startsWith("/") && !path.startsWith("//") ? BASE_URL + path : path;

function Cover({ title, image, project }) {
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const stage = useRef(null);
  const center = useRef([.5,.5]);
  function resize(next) {
    const box = stage.current;
    if (box) center.current = [
      (box.scrollLeft + box.clientWidth / 2) / box.scrollWidth,
      (box.scrollTop + box.clientHeight / 2) / box.scrollHeight,
    ];
    setZoom(Math.max(1,Math.min(4,next)));
  }
  useLayoutEffect(() => {
    const box = stage.current;
    if (!box) return;
    box.scrollLeft = center.current[0] * box.scrollWidth - box.clientWidth / 2;
    box.scrollTop = center.current[1] * box.scrollHeight - box.clientHeight / 2;
  }, [zoom]);
  if (!image || failed) {
    return <ProjectImage project={project} title={title} className="pd-visual" />;
  }
  const url = media(image);
  const close = () => { setOpen(false); setZoom(1); };
  return (
    <>
      <button type="button" className="pd-visual pd-expand" onClick={() => setOpen(true)}
        aria-label="بزرگ‌نمایی تصویر پروژه" aria-haspopup="dialog">
        <img src={url} alt="" aria-hidden="true" className="pd-blur" />
        <img src={url} alt={title} className="pd-main-photo" onError={() => setFailed(true)} />
        <span><OpenInFull fontSize="small" /></span>
      </button>
      <Dialog open={open} onClose={close} fullScreen aria-label={`تصویر پروژه ${title}`}
        slotProps={{ paper: { sx: { background: "#08132a", color: "white" } } }}>
        <div className="pd-toolbar" dir="rtl">
          <IconButton color="inherit" onClick={close} aria-label="بستن تصویر"><Close /></IconButton>
          <strong>{title}</strong>
          <IconButton color="inherit" disabled={zoom <= 1} aria-label="کوچک‌نمایی"
            onClick={() => resize(zoom-.5)}><ZoomOut /></IconButton>
          <button type="button" aria-label="بازگشت به اندازه اولیه" onClick={() => setZoom(1)}>
            {(zoom*100).toLocaleString("fa-IR")}٪
          </button>
          <IconButton color="inherit" disabled={zoom >= 4} aria-label="بزرگ‌نمایی"
            onClick={() => resize(zoom+.5)}><ZoomIn /></IconButton>
        </div>
        <div ref={stage} className="pd-stage" dir="ltr" tabIndex={0} aria-label="نمای کامل تصویر">
          <img alt={title} src={url} style={{width: zoom*100+"%", height: zoom*100+"%"}} />
        </div>
      </Dialog>
    </>
  );
}

export default function ProjectOverview({ project, owner, spotsLeft }) {
  const recruiting = project.status === "open" && spotsLeft > 0;
  const kind = project.customType || types[project.type];
  const person = (
    <>
      <Avatar src={media(owner.avatarUrl)} sx={{width:42,height:42,bgcolor:"#f6e6d2",color:"#684325"}}>
        {owner.name?.[0]}
      </Avatar>
      <span><bdi>{owner.name}</bdi>
        {owner.username && <small><bdi dir="ltr">@{owner.username}</bdi></small>}
      </span>
    </>
  );
  return (
    <header className="pd-overview" dir="rtl">
      <div className="pd-copy">
        <div className="pd-meta">
          <span className={recruiting ? "pd-state recruiting" : "pd-state"}>
            {recruiting ? "در حال جذب عضو" : spotsLeft === 0 ? "تیم تکمیل است" : "جذب عضو بسته است"}
          </span>
          {kind && <span>{kind}</span>}
        </div>
        <h1 dir="auto">{project.title}</h1>
        {project.goal && <p dir="auto">{project.goal}</p>}
        <div className="pd-byline">
          {owner.public_id
            ? <Link className="pd-person" to={`/users/${owner.public_id}/profile`}>{person}</Link>
            : <div className="pd-person">{person}</div>}
          <span>سازنده پروژه</span>
        </div>
      </div>
      <Cover project={project} key={project.image || project.id} image={project.image} title={project.title} />
    </header>
  );
}
