
import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";

import { Link, useLocation, useNavigate, useParams } from "react-router";
import { ProjectImage, ProjectImagePicker, ProjectTypeField } from "../components/ProjectImage";
import PageBackNav from "../components/PageBackNav";
import { validateCustomProjectType } from "../utils/projectTypes";

import {
  deleteProject,
  getProjectById,
  updateProject,
} from "../services/projectService";

function EditProject() {
  const { projectId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const originTrail =
    Array.isArray(location.state?.trail) && location.state.trail.length > 0
      ? location.state.trail
      : [{ label: "پروژه‌های من", to: "/my-projects" }];

  const [formData, setFormData] = useState({
    project_type: "",
    custom_project_type: "",
    title: "",
    goal: "",
    description: "",
    capacity: "",
    status: "open",
  });
  const [coverProject, setCoverProject] = useState(null);
  const [existingImage, setExistingImage] = useState(null);
  const [image, setImage] = useState(undefined);
  const [acceptedCount, setAcceptedCount] = useState(0);

  const [skills, setSkills] = useState([]);
  const [skillInput, setSkillInput] = useState("");
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProject() {
      try {
        const project = await getProjectById(projectId);

        if (!active) return;

        setCoverProject(project);
        setExistingImage(project.image);
        setImage(undefined);
        setFormData({
          project_type: project.project_type || "",
          custom_project_type: project.custom_project_type || "",
          title: project.title ?? "",
          goal: project.goal ?? "",
          description: project.description ?? "",
          capacity: String(project.capacity ?? ""),
          status: project.status === "closed" ? "closed" : "open",
        });
        setAcceptedCount(Number(project.accepted_count ?? project.accepted ?? 0) || 0);

        setSkills(
          Array.isArray(project.requiredSkills)
            ? project.requiredSkills
            : []
        );
      } catch (error) {
        if (active) {
          setMessage(error.message || "بارگذاری پروژه انجام نشد.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProject();

    return () => {
      active = false;
    };
  }, [projectId]);

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: "",
    }));
  }

  function addSkill() {
    const value = skillInput.replace(/[,،]/g, "").trim();

    if (
      value &&
      !skills.some(
        (skill) => skill.toLowerCase() === value.toLowerCase()
      )
    ) {
      setSkills((previous) => [...previous, value]);
    }

    setSkillInput("");
  }

  function handleSkillKeyDown(event) {
    if (event.key === "Enter" || event.key === "," || event.key === "،") {
      event.preventDefault();
      addSkill();
    }
  }

  function removeSkill(skillToRemove) {
    setSkills((previous) =>
      previous.filter((skill) => skill !== skillToRemove)
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const finalSkills = [...skills];
    const pendingSkill = skillInput.replace(/[,،]/g, "").trim();

    if (
      pendingSkill &&
      !finalSkills.some(
        (skill) => skill.toLowerCase() === pendingSkill.toLowerCase()
      )
    ) {
      finalSkills.push(pendingSkill);
    }

    const nextErrors = {};
    const categoryError = validateCustomProjectType(formData.project_type, formData.custom_project_type);
    if (categoryError) nextErrors.custom_project_type = categoryError;

    if (!formData.title.trim()) {
      nextErrors.title = "وارد کردن عنوان پروژه الزامی است.";
    }

    if (!formData.goal.trim()) {
      nextErrors.goal = "وارد کردن هدف پروژه الزامی است.";
    }

    if (!formData.description.trim()) {
      nextErrors.description = "وارد کردن توضیحات پروژه الزامی است.";
    }

    if (finalSkills.length === 0) {
      nextErrors.requiredSkills = "حداقل یک مهارت اضافه کنید.";
    }

    const capacity = Number(formData.capacity);

    if (
      formData.capacity === "" ||
      !Number.isInteger(capacity) ||
      capacity < 1
    ) {
      nextErrors.capacity = "یک عدد صحیح بزرگ‌تر از صفر وارد کنید.";
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    setMessage("");

    try {
      await updateProject(projectId, {
        ...formData,
        custom_project_type: formData.project_type === "other" ? formData.custom_project_type.trim() : "",
        image,
        capacity,
        requiredSkills: finalSkills,
      });

      navigate("/my-projects", {
        state: { message: "پروژه با موفقیت به‌روزرسانی شد." },
      });
    } catch (error) {
      setMessage(error.message || "به‌روزرسانی پروژه انجام نشد.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (deleting || saving) return;
    setDeleting(true);
    setMessage("");
    try {
      await deleteProject(projectId);
      setConfirmDelete(false);
      navigate("/my-projects", {
        state: { message: "پروژه با موفقیت حذف شد." },
      });
    } catch (error) {
      setConfirmDelete(false);
      setMessage(error.message || "حذف پروژه انجام نشد.");
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <Box sx={{ display: "grid", placeItems: "center", py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (message && !formData.title && !loading) {
    return (
      <Stack spacing={2}>
        <Alert severity="error">{message}</Alert>
        <Button component={Link} to="/my-projects">
          بازگشت به پروژه‌های من
        </Button>
      </Stack>
    );
  }

  return (
    <Box sx={{ width: "100%", maxWidth: 1200, mx: "auto", minWidth: 0, px: { xs: 0, sm: 1 } }}>
      <PageBackNav
        trail={originTrail}
        currentLabel={formData.title ? `ویرایش ${formData.title}` : "ویرایش پروژه"}
      />

      <Stack spacing={1} sx={{ mb: 3 }}>
        <Typography
          component="h1"
          sx={{
            fontSize: { xs: "30px", sm: "36px" },
            fontWeight: 800,
            letterSpacing: "-1px",
            lineHeight: 1.2,
            color: "#071739",
          }}
        >
          ویرایش پروژه
        </Typography>
      </Stack>

      <Card
        sx={{
          borderRadius: "16px",
          border: "1px solid rgba(7, 23, 57, 0.08)",
          boxShadow: "0 8px 28px rgba(7, 23, 57, 0.05)",
          overflow: "hidden",
        }}
      >
        <CardContent sx={{ p: { xs: 3, sm: 4, md: 5 }, "&:last-child": { pb: { xs: 3, sm: 4, md: 5 } } }}>
          <Box component="form" onSubmit={handleSubmit} noValidate>
            <Stack
              spacing={3}
              sx={{
                "& .MuiOutlinedInput-root": { borderRadius: "8px" },
                "& .MuiFormHelperText-root": { ml: 0.5 },
              }}
            >
              <Stack spacing={0.5}>
                <Typography variant="h6" sx={{ fontWeight: 700, color: "#071739" }}>
                  اطلاعات پروژه
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  اطلاعات پروژه و نیازمندی‌های تیم را به‌روزرسانی کنید.
                </Typography>
              </Stack>

              <ProjectTypeField value={formData.project_type} onChange={handleChange}
                disabled={saving || deleting} custom={formData.custom_project_type} error={errors.custom_project_type} />
              <ProjectImagePicker existingCover={coverProject?.cover_id} title={formData.title} value={image} existing={existingImage} onChange={setImage} disabled={saving || deleting} />

              <TextField
                label="عنوان پروژه"
                name="title"
                value={formData.title}
                onChange={handleChange}
                error={Boolean(errors.title)}
                helperText={errors.title}
                required
                slotProps={{ htmlInput: { maxLength: 80 } }}
              />

              <TextField
                label="هدف پروژه"
                name="goal"
                value={formData.goal}
                onChange={handleChange}
                error={Boolean(errors.goal)}
                helperText={errors.goal}
                required
                slotProps={{ htmlInput: { maxLength: 160 } }}
              />

              <TextField
                label="توضیحات"
                name="description"
                multiline
                minRows={4}
                value={formData.description}
                onChange={handleChange}
                error={Boolean(errors.description)}
                helperText={errors.description}
                required
                slotProps={{ htmlInput: { maxLength: 1000 } }}
              />

              <Box>
                <TextField
                  label="مهارت‌های موردنیاز"
                  value={skillInput}
                  onChange={(event) => setSkillInput(event.target.value)}
                  onKeyDown={handleSkillKeyDown}
                  onBlur={addSkill}
                  error={Boolean(errors.requiredSkills)}
                  helperText={
                    errors.requiredSkills ||
                    "برای افزودن هر مهارت، کلید Enter یا ویرگول را فشار دهید."
                  }
                />

                <Stack
                  direction="row"
                  spacing={1}
                  useFlexGap
                  sx={{ flexWrap: "wrap", mt: 2, maxWidth: "100%", overflowWrap: "anywhere" }}
                >
                  {skills.map((skill) => (
                    <Chip
                      key={skill}
                      label={skill}
                      onDelete={() => removeSkill(skill)}
                      sx={{
                        borderRadius: "8px",
                        bgcolor: "#F0F3F8",
                        color: "#4B6382",
                        fontWeight: 600,
                      }}
                    />
                  ))}
                </Stack>
              </Box>

              <TextField
                label="ظرفیت تیم"
                name="capacity"
                type="number"
                value={formData.capacity}
                onChange={handleChange}
                error={Boolean(errors.capacity)}
                helperText={errors.capacity}
                slotProps={{ htmlInput: { min: 1, step: 1 } }}
                required
              />

              <TextField
                select
                label="وضعیت جذب عضو"
                name="status"
                value={formData.status}
                onChange={handleChange}
                helperText={
                  acceptedCount >= (Number(formData.capacity) || 0)
                    ? "ظرفیت تیم تکمیل است؛ برای باز کردن دوباره، ابتدا ظرفیت را افزایش دهید."
                    : "می‌توانید جذب عضو پروژه را باز یا بسته کنید."
                }
              >
                <MenuItem
                  value="open"
                  disabled={acceptedCount >= (Number(formData.capacity) || 0)}
                >
                  در حال جذب عضو (باز)
                </MenuItem>
                <MenuItem value="closed">جذب عضو بسته</MenuItem>
              </TextField>

              {message && (
                <Alert severity="error">{message}</Alert>
              )}

              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={2}
                sx={{ justifyContent: "space-between", alignItems: { sm: "center" }, pt: 1 }}
              >
                <Button
                  color="error"
                  variant="text"
                  startIcon={<DeleteOutlineRoundedIcon />}
                  disabled={saving || deleting}
                  onClick={() => setConfirmDelete(true)}
                  sx={{ borderRadius: "8px", minHeight: 42, alignSelf: { xs: "flex-start", sm: "auto" } }}
                >
                  حذف پروژه
                </Button>

                <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                  <Button
                    component={Link}
                    to="/my-projects"
                    variant="outlined"
                    disabled={saving || deleting}
                    sx={{ borderRadius: "8px", px: 3, minHeight: 42 }}
                  >
                    انصراف
                  </Button>

                  <Button
                    type="submit"
                    variant="contained"
                    startIcon={<SaveOutlinedIcon />}
                    disabled={saving || deleting}
                    sx={{
                      borderRadius: "8px",
                      px: 3,
                      minHeight: 42,
                      bgcolor: "#071739",
                      "&:hover": { bgcolor: "#142A50" },
                    }}
                  >
                    {saving ? "در حال ذخیره‌سازی..." : "ذخیره تغییرات"}
                  </Button>
                </Stack>
              </Stack>
            </Stack>
          </Box>
        </CardContent>
      </Card>

      <Dialog
        open={confirmDelete}
        onClose={() => !deleting && setConfirmDelete(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 700 }}>حذف پروژه؟</DialogTitle>
        <DialogContent>
          <ProjectImage project={coverProject} src={existingImage} title={formData.title} sx={{ height: 120, mb: 2 }} />
          <DialogContentText>
            پروژه «{formData.title}» و اطلاعات مرتبط با آن برای همیشه حذف می‌شود و قابل بازگشت نیست.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmDelete(false)} disabled={deleting}>
            انصراف
          </Button>
          <Button color="error" variant="contained" onClick={handleDelete} disabled={deleting}>
            {deleting ? "در حال حذف..." : "بله، حذف شود"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default EditProject;
