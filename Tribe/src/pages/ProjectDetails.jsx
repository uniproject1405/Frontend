import ProjectOverview from "../components/ProjectOverview";
import { ProjectImage } from "../components/ProjectImage";
import { useEffect, useState } from "react";
import { Link as RouterLink, useLocation, useNavigate, useParams } from "react-router";
import {
  Alert, Avatar, Box, Button, Card, Chip, CircularProgress,
  Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle,
  Snackbar, Stack, Typography,
} from "@mui/material";
import ForumOutlinedIcon from "@mui/icons-material/ForumOutlined";

import { LOGIN_PATH } from "../services/currentUser";
import { useAuth } from "../hooks/useAuth.js";
import { getProjectDetails, removeProjectMember } from "../services/membershipService";
import JoinRequestDialog from "../components/JoinRequestDialog";
import PageBackNav from "../components/PageBackNav";
import { CapacityMeter, SkillChips } from "../components/projectParts";
import { fa } from "../utils/fa";

const NAVY = "#071739";
const MEMBERS_SHOWN = 5;
const panel = {
  borderRadius: "20px", borderColor: "#dee5ee", p: { xs: 2.25, sm: 3 },
  color: NAVY, boxShadow: "0 4px 16px #07173904", overflowWrap: "anywhere",
};

function JoinArea({ details, relation, signedIn, onJoin, onLeave, detailsTrail }) {
  const { project, owner, spotsLeft, meProfilePublicId } = details;
  const closed = project.status !== "open";
  const full = spotsLeft === 0;

  if (relation === "owner") {
    return (
      <Stack spacing={1.25}>
        <Button
          fullWidth
          variant="contained"
          component={RouterLink}
          to={`/my-projects/${project.id}/requests`}
          state={detailsTrail ? { trail: detailsTrail } : undefined}
        >
          مدیریت پروژه
        </Button>
        <Button
          fullWidth
          variant="outlined"
          component={RouterLink}
          to={`/my-projects/${project.id}/edit`}
          state={detailsTrail ? { trail: detailsTrail } : undefined}
        >
          ویرایش پروژه
        </Button>
      </Stack>
    );
  }
  if (closed && relation === "none") {
    return (
      <>
        <Typography sx={{ fontWeight: 600, mb: 1.5 }}>این پروژه بسته شده است</Typography>
        <Button fullWidth variant="outlined" component={RouterLink} to="/explore">بازگشت به کاوش پروژه‌ها</Button>
      </>
    );
  }

  let label = "درخواست عضویت";
  let hint = "";
  if (relation === "member") label = "شما عضو این تیم هستید";
  else if (relation === "pending") { label = "درخواست ارسال شد"; hint = "در انتظار پاسخ مالک پروژه"; }
  else if (closed) label = "پروژه بسته شده";
  else if (full) label = "ظرفیت تکمیل است";
  else if (!signedIn) hint = "برای ارسال درخواست باید وارد شوید.";
  const disabled = relation !== "none" || closed || full;

  const chatOwnerId = owner?.chatTargetId !== undefined ? owner.chatTargetId : (owner?.id || owner?.username || "");
  const chatOwnerName = owner?.name || project.creator?.display_name || "مالک پروژه";

  return (
    <>
      <Button fullWidth variant="contained" disabled={disabled} onClick={onJoin}>{label}</Button>
      {relation === "member" && meProfilePublicId && (
        <Button
          fullWidth
          variant="outlined"
          color="error"
          onClick={() => onLeave({ public_id: meProfilePublicId, name: "شما", isSelf: true })}
          sx={{ mt: 1.25, fontWeight: 600 }}
        >
          خروج از پروژه
        </Button>
      )}
      {relation !== "owner" && chatOwnerId && (
        <Button
          fullWidth
          variant="outlined"
          component={RouterLink}
          to={`/chat?user=${encodeURIComponent(chatOwnerId)}&userName=${encodeURIComponent(chatOwnerName)}&project=${encodeURIComponent(project.id)}&projectTitle=${encodeURIComponent(project.title)}`}
          sx={{
            mt: 1.5,
            borderColor: "#CDD5DB",
            color: NAVY,
            fontWeight: 600,
            "&:hover": { borderColor: NAVY, bgcolor: "rgba(7, 23, 57, 0.04)" },
          }}
          startIcon={<ForumOutlinedIcon />}
        >
          گفت‌وگو و مذاکره با {chatOwnerName}
        </Button>
      )}
      {hint && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1, textAlign: "center" }}>{hint}</Typography>
      )}
    </>
  );
}


function Member({ name, headline, owner, publicId, avatarUrl, canRemove, onRemove }) {
  const safeName = (name || "کاربر").trim() || "کاربر";

  const profilePath = publicId
    ? `/users/${publicId}/profile`
    : undefined;

  return (
    <Stack
      direction="row"
      spacing={1.5}
      sx={{
        alignItems: "center",
        justifyContent: "space-between",
      }}
    >
      <Stack
        direction="row"
        spacing={1.5}
        sx={{ alignItems: "center", minWidth: 0 }}
      >
        <Avatar
          src={avatarUrl || undefined}
          component={profilePath ? RouterLink : "div"}
          to={profilePath}
          sx={{
            width: 36,
            height: 36,
            fontSize: 14,
            bgcolor: owner ? "#E3C39D" : "#CDD5DB",
            color: NAVY,
            cursor: profilePath ? "pointer" : "default",
          }}
        >
          {safeName[0]}
        </Avatar>

        <Box sx={{ minWidth: 0 }}>
          <Typography
            component={profilePath ? RouterLink : "div"}
            to={profilePath}
            sx={{
              fontSize: 14,
              fontWeight: 600,
              color: "inherit",
              textDecoration: "none",
              "&:hover": profilePath
                ? { color: "#4B6382", textDecoration: "underline" }
                : {},
            }}
          >
            {safeName}
            {owner && (
              <Chip
                size="small"
                label="مالک"
                sx={{
                  bgcolor: "#E3C39D",
                  color: NAVY,
                  ml: 1,
                  height: 20,
                }}
              />
            )}
          </Typography>

          {headline && (
            <Typography variant="caption" color="text.secondary">
              {headline}
            </Typography>
          )}
        </Box>
      </Stack>

      {canRemove && (
        <Button
          size="small"
          color="error"
          variant="text"
          onClick={onRemove}
          sx={{
            minWidth: "auto",
            px: 1,
            fontWeight: 600,
            flexShrink: 0,
          }}
        >
          حذف عضو
        </Button>
      )}
    </Stack>
  );
}


function ProjectDetailsView({ projectId }) {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [details, setDetails] = useState(null);
  const [error, setError] = useState("");
  const [joining, setJoining] = useState(false);
  const [sent, setSent] = useState(false);
  const [reload, setReload] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const [removeTarget, setRemoveTarget] = useState(null);
  const [removing, setRemoving] = useState(false);
  const [memberError, setMemberError] = useState("");
  const [memberNotice, setMemberNotice] = useState("");

  useEffect(() => {
    let cancelled = false;
    getProjectDetails(projectId)
      .then((d) => !cancelled && setDetails(d))
      .catch((e) => !cancelled && setError(e.message || "بارگذاری این پروژه ممکن نشد."));
    return () => { cancelled = true; };
  }, [projectId, reload]);

  const originTrail =
    Array.isArray(location.state?.trail) && location.state.trail.length > 0
      ? location.state.trail
      : [{ label: "کاوش پروژه‌ها", to: "/explore" }];
  const back = (
    <PageBackNav
      trail={originTrail}
      currentLabel={details?.project?.title || "جزئیات پروژه"}
    />
  );

  if (error) {
    return (
      <Box>
        {back}
        <Card variant="outlined" sx={{ ...panel, textAlign: "center" }}>
          <Typography variant="h6" component="h1" sx={{ fontWeight: 600, mb: 0.5 }}>این پروژه پیدا نشد</Typography>
          <Typography color="text.secondary" sx={{ mb: 2 }}>ممکن است حذف شده باشد.</Typography>
          <Button variant="contained" component={RouterLink} to="/explore">کاوش پروژه‌ها</Button>
        </Card>
      </Box>
    );
  }
  if (!details) {
    return <Box sx={{ display: "grid", placeItems: "center", py: 10 }}><CircularProgress /></Box>;
  }

  const { project, owner, members, spotsLeft } = details;
  // A signed-out visitor is just a visitor, whatever the mock user owns.
  const relation = isAuthenticated ? details.relation : "none";
  const shown = showAll ? members : members.slice(0, MEMBERS_SHOWN);
  const onJoin = () =>
    isAuthenticated ? setJoining(true) : navigate(`${LOGIN_PATH}?next=${encodeURIComponent(location.pathname)}`);

  async function confirmRemoveMember() {
    if (!removeTarget || removing) return;
    setRemoving(true);
    setMemberError("");
    try {
      await removeProjectMember(project.id, removeTarget.public_id);
      setMemberNotice(
        removeTarget.isSelf
          ? "از تیم پروژه خارج شدید."
          : `${removeTarget.name} از تیم پروژه حذف شد.`
      );
      setRemoveTarget(null);
      setReload((n) => n + 1);
    } catch (err) {
      setMemberError(err?.message || "حذف عضو انجام نشد.");
    } finally {
      setRemoving(false);
    }
  }

  return (
    <Box>
      <Snackbar open={sent} autoHideDuration={6000} onClose={() => setSent(false)} anchorOrigin={{ vertical: "bottom", horizontal: "center" }}>
        <Alert
          severity="success"
          variant="filled"
          onClose={() => setSent(false)}
          action={
            <Button color="inherit" size="small" component={RouterLink} to="/my-projects?tab=requests">
              درخواست‌های من
            </Button>
          }
        >
          درخواست ارسال شد.
        </Alert>
      </Snackbar>

      <Snackbar open={Boolean(memberNotice)} autoHideDuration={3500} onClose={() => setMemberNotice("")} anchorOrigin={{ vertical: "bottom", horizontal: "center" }}>
        <Alert severity="success" variant="filled" onClose={() => setMemberNotice("")}>{memberNotice}</Alert>
      </Snackbar>

      <Dialog open={Boolean(removeTarget)} onClose={() => !removing && setRemoveTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle>
          {removeTarget?.isSelf ? "خروج از تیم پروژه" : "حذف عضو از پروژه"}
        </DialogTitle>
        <DialogContent>
          <ProjectImage project={project} src={project.image} title={project.title} sx={{ height: 120, mb: 2 }} />
          {memberError && <Alert severity="error" sx={{ mb: 2 }}>{memberError}</Alert>}
          <DialogContentText>
            {removeTarget?.isSelf
              ? `آیا مطمئن هستید که می‌خواهید از پروژه «${project.title}» خارج شوید؟`
              : `آیا مطمئن هستید که می‌خواهید «${removeTarget?.name || "این عضو"}» را از تیم پروژه حذف کنید؟`}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRemoveTarget(null)} disabled={removing}>انصراف</Button>
          <Button color="error" variant="contained" onClick={confirmRemoveMember} disabled={removing}>
            {removing ? "در حال انجام..." : removeTarget?.isSelf ? "بله، خروج از پروژه" : "بله، حذف عضو"}
          </Button>
        </DialogActions>
      </Dialog>

      {back}

      <ProjectOverview project={project} owner={owner} spotsLeft={spotsLeft} />

      <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "minmax(0,1fr)", md: "minmax(0,1fr) 340px" }, alignItems: "start" }}>
        <Stack spacing={3} sx={{ order: { xs: 2, md: 1 }, minWidth: 0 }}>
          <Card variant="outlined" sx={panel}>
            {project.description && <>
            <Typography variant="h6" component="h2" sx={{ fontWeight: 800, mb: 1 }}>درباره پروژه</Typography>
            <Typography dir="auto" sx={{ whiteSpace: "pre-line", wordBreak: "break-word", color: "#465a74", lineHeight: 2.1 }}>{project.description}</Typography>
            </>}
            {project.requiredSkills.length > 0 && <Typography component="h2" sx={{ fontWeight: 700, mb: 1.5, ...(project.description && { mt: 2.5, pt: 2.5, borderTop: "1px solid #e8edf4" }) }}>مهارت‌های موردنیاز</Typography>}
            <SkillChips skills={project.requiredSkills} />
          </Card>
          {(project.commitment || project.lookingFor?.length > 0 || project.milestones?.length > 0) && (
            <Card variant="outlined" sx={panel}>
              <Stack spacing={2.5}>
                {project.commitment && (
                  <Box>
                    <Typography variant="h6" component="h2" sx={{ fontWeight: 700, mb: 0.5 }}>شیوه کار تیم</Typography>
                    <Typography>{project.commitment}</Typography>
                  </Box>
                )}
                {project.lookingFor?.length > 0 && (
                  <Box>
                    <Typography variant="h6" component="h2" sx={{ fontWeight: 700, mb: 0.5 }}>به دنبال چه کسی هستیم</Typography>
                    <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
                      {project.lookingFor.map((t) => <li key={t}><Typography>{t}</Typography></li>)}
                    </Box>
                  </Box>
                )}
                {project.milestones?.length > 0 && (
                  <Box>
                    <Typography variant="h6" component="h2" sx={{ fontWeight: 700, mb: 0.5 }}>نقشه راه</Typography>
                    <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
                      {project.milestones.map((t) => <li key={t}><Typography>{t}</Typography></li>)}
                    </Box>
                  </Box>
                )}
              </Stack>
            </Card>
          )}
        </Stack>

        <Box sx={{ display: { xs: "contents", md: "flex" }, flexDirection: "column", gap: 3, order: { md: 2 }, minWidth: 0, position: { md: "sticky" }, top: { md: 24 } }}>
          <Card variant="outlined" sx={{ ...panel, order: { xs: 1, md: 0 } }}>
            <Typography component="h2" sx={{ fontWeight: 800, fontSize: 18, mb: 2 }}>ظرفیت تیم</Typography>
            <CapacityMeter accepted={Math.max(project.accepted_count ?? 0, members.length)} capacity={project.capacity} sx={{ mb: 2.5 }} />
            <JoinArea
              details={details}
              relation={relation}
              signedIn={isAuthenticated}
              onJoin={onJoin}
              onLeave={(target) => { setMemberError(""); setRemoveTarget(target); }}
              detailsTrail={[
                ...originTrail,
                {
                  label: project.title || "جزئیات پروژه",
                  to: `/projects/${project.id}`,
                },
              ]}
            />
            <JoinRequestDialog
              project={project}
              open={joining}
              onClose={() => setJoining(false)}
              onSent={() => { setJoining(false); setSent(true); setReload((n) => n + 1); }}
            />
          </Card>

          <Card variant="outlined" sx={{ ...panel, order: { xs: 3, md: 0 } }}>
            <Typography variant="h6" component="h2" sx={{ fontWeight: 700, mb: 1.5 }}>اعضای تیم</Typography>
            <Stack spacing={1.5}>
              <Member
                name={owner.name}
                headline={owner.headline}
                owner
                publicId={owner.public_id}
                avatarUrl={owner.avatarUrl}
              />
              {owner.bio && <Typography variant="body2" sx={{ color: "text.secondary", pl: 6.5, mt: -0.5 }}>{owner.bio}</Typography>}
              {shown.map((m) => (
                <Member
                  key={m.id}
                  name={m.name}
                  headline={m.headline}
                  publicId={m.public_id}
                  avatarUrl={m.avatarUrl}
                  canRemove={relation === "owner" && Boolean(m.public_id)}
                  onRemove={() => {
                    setMemberError("");
                    setRemoveTarget({
                      public_id: m.public_id,
                      name: m.name,
                      isSelf: false
                    });
                  }}
                />
              ))}
              {members.length > MEMBERS_SHOWN && (
                <Button size="small" onClick={() => setShowAll((v) => !v)} sx={{ alignSelf: "flex-start" }}>
                  {showAll ? "نمایش کمتر" : `نمایش ${fa(members.length - MEMBERS_SHOWN)} عضو دیگر`}
                </Button>
              )}
              {members.length === 0 && project.status === "open" && relation === "none" && (
                <Typography color="text.secondary">هنوز عضوی نیست. اولین نفر باشید.</Typography>
              )}
            </Stack>
          </Card>
        </Box>
      </Box>
    </Box>
  );
}

// key resets loading/error state when the id changes
function ProjectDetails() {
  const { projectId } = useParams();
  return <ProjectDetailsView key={projectId} projectId={projectId} />;
}

export default ProjectDetails;
