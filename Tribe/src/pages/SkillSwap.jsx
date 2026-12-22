import { useCallback, useEffect, useMemo, useState } from "react";
import { Link as RouterLink, useLocation, useSearchParams } from "react-router";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  ListItemText,
  MenuItem,
  Select,
  Snackbar,
  Stack,
  Switch,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import SwapHorizRoundedIcon from "@mui/icons-material/SwapHorizRounded";
import ForumOutlinedIcon from "@mui/icons-material/ForumOutlined";

import { useAuth } from "../hooks/useAuth.js";
import { LOGIN_PATH } from "../services/currentUser";
import {
  createSkillSwapEntry,
  deleteSkillSwapEntry,
  getMySkillSwapEntries,
  getSkillSwapPeople,
  updateSkillSwapEntry,
} from "../services/skillSwapService";
import { fa } from "../utils/fa";
import { BASE_URL } from "../services/apiClient";

const NAVY = "#071739";
const BLUE = "#4B6382";
const BORDER = "#E3E8EF";
const BEIGE = "#E3C39D";

const TYPE_OPTIONS = [
  { value: "all", label: "همه افراد" },
  { value: "mentor", label: "آماده منتورینگ" },
  { value: "seeker", label: "جویای یادگیری" },
];

const EMPTY_FORM = { skill_name: "", title: "", description: "", is_active: true };

function getAvatarUrl(avatar) {
  if (!avatar) return undefined;

  if (avatar.startsWith("http://") || avatar.startsWith("https://")) {
    return avatar;
  }

  return `${BASE_URL}${avatar.startsWith("/") ? "" : "/"}${avatar}`;
}

function PersonCard({ person, onOpen }) {
  const name = person.name || `@${person.username}`;
  const isMentor = person.types?.includes("mentor");
  const isSeeker = person.types?.includes("seeker");

  return (
    <Card
      variant="outlined"
      sx={{
        borderRadius: 3,
        borderColor: BORDER,
        p: 2.5,
        height: "100%",
        display: "flex",
        flexDirection: "column",
        gap: 1.75,
        transition: "box-shadow .2s, transform .2s",
        "&:hover": { boxShadow: "0 12px 30px rgba(7,23,57,.10)", transform: "translateY(-2px)" },
      }}
    >
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
        <Avatar
          component={person.public_id ? RouterLink : "div"}
          to={person.public_id ? `/users/${person.public_id}/profile` : undefined}
          src={getAvatarUrl(person.avatar)}
          sx={{
            width: 46,
            height: 46,
            bgcolor: isMentor ? BEIGE : "#CDD5DB",
            color: NAVY,
            fontWeight: 700,
            cursor: person.public_id ? "pointer" : "default",
            textDecoration: "none",
          }}
        >
          {(name || "ک").trim()[0]}
        </Avatar>

        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography
            component={person.public_id ? RouterLink : "span"}
            to={person.public_id ? `/users/${person.public_id}/profile` : undefined}
            dir="auto"
            sx={{
              fontWeight: 700,
              color: NAVY,
              textDecoration: "none",
              cursor: person.public_id ? "pointer" : "default",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              "&:hover": { textDecoration: person.public_id ? "underline" : "none" },
            }}
          >
            {name}
          </Typography>

          <Typography dir="auto" variant="body2" color="text.secondary" sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {person.job_title || `@${person.username}`}
          </Typography>
        </Box>
</Stack>
      <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
        {isMentor && <Chip size="small" label="منتور" sx={{ bgcolor: "#F0E7DC", color: NAVY, fontWeight: 600 }} />}
        {isSeeker && <Chip size="small" label="جویای یادگیری" sx={{ bgcolor: "#E8EEF3", color: BLUE, fontWeight: 600 }} />}
      </Stack>

      {person.bio && (
        <Typography
          variant="body2"
          dir="auto"
          color="text.secondary"
          sx={{
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
            lineHeight: 1.7,
          }}
        >
          {person.bio}
        </Typography>
      )}

      {person.mentoring_skills?.length > 0 && (
        <Box>
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 0.75, fontWeight: 600 }}>
            مهارت‌هایی که آموزش می‌دهد
          </Typography>
          <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: "wrap" }}>
            {person.mentoring_skills.slice(0, 4).map((skill) => (
              <Chip key={skill} size="small" label={skill} sx={{ bgcolor: "#F0F3F8", color: BLUE }} />
            ))}
            {person.mentoring_skills.length > 4 && (
              <Chip size="small" label={`+${fa(person.mentoring_skills.length - 4)}`} sx={{ bgcolor: "#F0F3F8", color: BLUE }} />
            )}
          </Stack>
        </Box>
      )}

      {person.learning_needs?.length > 0 && (
        <Box>
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 0.5, fontWeight: 600 }}>
            علاقه‌مند به یادگیری
          </Typography>
          <Typography variant="body2" sx={{ color: NAVY, fontWeight: 600 }} noWrap>
            {person.learning_needs[0].skill_name} — {person.learning_needs[0].title}
          </Typography>
        </Box>
      )}

      <Box sx={{ mt: "auto", pt: 1 }}>
        <Button fullWidth variant="outlined" onClick={() => onOpen(person)} sx={{ borderColor: BORDER, color: NAVY }}>
          مشاهده جزئیات
        </Button>
      </Box>
    </Card>
  );
}

export default function SkillSwap() {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();
  const [params, setParams] = useSearchParams();

  const parseSkills = (raw) =>
    String(raw || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

  const activeTab = params.get("tab") === "mine" ? "mine" : "explore";
  const [search, setSearch] = useState(params.get("search") || "");
  const [skillFilter, setSkillFilter] = useState(() => parseSkills(params.get("skill")));
  const [typeFilter, setTypeFilter] = useState(params.get("type") || "all");

  const [people, setPeople] = useState([]);
  const [knownSkills, setKnownSkills] = useState([]);
  const [peopleLoading, setPeopleLoading] = useState(true);
  const [peopleError, setPeopleError] = useState("");
  const [authNeeded, setAuthNeeded] = useState(false);

  const [entries, setEntries] = useState([]);
  const [entriesLoading, setEntriesLoading] = useState(false);
  const [entriesError, setEntriesError] = useState("");

  const [selectedPerson, setSelectedPerson] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState("");

  const [entriesTick, setEntriesTick] = useState(0);

  useEffect(() => {
    if (activeTab !== "explore") return undefined;
    let cancelled = false;
    Promise.resolve()
      .then(() => {
        if (!cancelled) {
          setPeopleLoading(true);
          setPeopleError("");
          setAuthNeeded(false);
        }
        return getSkillSwapPeople({
          search: params.get("search") || "",
          skill: params.get("skill") || "",
          type: params.get("type") || "all",
        });
      })
      .then((data) => {
        if (cancelled) return;
        setPeople(data);
        setKnownSkills((prev) => {
          const set = new Set(prev);
          data.forEach((p) => {
            p.mentoring_skills?.forEach((s) => set.add(s));
            p.learning_needs?.forEach((e) => e.skill_name && set.add(e.skill_name));
          });
          return [...set].sort();
        });
      })
      .catch((err) => {
        if (!cancelled) {
          setAuthNeeded(Boolean(err?.authRequired));
          setPeopleError(err?.message || "بارگذاری فهرست تبادل مهارت ممکن نشد.");
          setPeople([]);
        }
      })
      .finally(() => {
        if (!cancelled) setPeopleLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab, params]);

  useEffect(() => {
    if (activeTab !== "mine") return undefined;
    if (!isAuthenticated) return undefined;
    let cancelled = false;
    Promise.resolve()
      .then(() => {
        if (!cancelled) {
          setEntriesLoading(true);
          setEntriesError("");
        }
        return getMySkillSwapEntries();
      })
      .then((data) => {
        if (!cancelled) setEntries(data);
      })
      .catch((err) => {
        if (!cancelled) setEntriesError(err?.message || "دریافت درخواست‌های شما انجام نشد.");
      })
      .finally(() => {
        if (!cancelled) setEntriesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab, isAuthenticated, entriesTick]);

  const reloadEntries = () => setEntriesTick((t) => t + 1);

  const allSkills = useMemo(() => {
    const merged = new Set([...knownSkills, ...skillFilter]);
    return [...merged].sort();
  }, [knownSkills, skillFilter]);

  const hasActiveFilters = Boolean(
    search.trim() || params.get("search") || skillFilter.length > 0 || typeFilter !== "all"
  );

  const updateUrlParams = useCallback((patch) => {
    const next = {
      tab: activeTab === "mine" ? "mine" : "",
      search: params.get("search") || "",
      skill: params.get("skill") || "",
      type: params.get("type") || "",
      ...patch,
    };
    const cleaned = Object.fromEntries(
      Object.entries(next).filter(([, v]) => v && v !== "all")
    );
    setParams(cleaned, { replace: true });
  }, [activeTab, params, setParams]);

  // Filter live while typing without requiring a manual Search click.
  useEffect(() => {
    if (activeTab !== "explore") return undefined;
    const currentParam = params.get("search") || "";
    const trimmed = search.trim();
    if (trimmed === currentParam) return undefined;
    const timer = window.setTimeout(() => {
      updateUrlParams({ search: trimmed });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search, activeTab, params, updateUrlParams]);

  const handleClearFilters = () => {
    setSearch("");
    setSkillFilter([]);
    setTypeFilter("all");
    updateUrlParams({ search: "", skill: "", type: "" });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateUrlParams({
      search: search.trim(),
      skill: skillFilter.join(","),
      type: typeFilter,
    });
  };

  const openCreate = () => {
    setEditingEntry(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setDialogOpen(true);
  };

  const openEdit = (entry) => {
    setEditingEntry(entry);
    setForm({
      skill_name: entry.skill_name || "",
      title: entry.title || "",
      description: entry.description || "",
      is_active: Boolean(entry.is_active),
    });
    setFormError("");
    setDialogOpen(true);
  };

  const handleSaveEntry = async (e) => {
    e.preventDefault();
    if (!form.skill_name.trim() || !form.title.trim()) {
      setFormError("نام مهارت و عنوان درخواست الزامی است.");
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      if (editingEntry) {
        await updateSkillSwapEntry(editingEntry.public_id, form);
        setToast("درخواست یادگیری به‌روزرسانی شد.");
      } else {
        await createSkillSwapEntry(form);
        setToast("درخواست یادگیری جدید ثبت شد.");
      }
      setDialogOpen(false);
      reloadEntries();
    } catch (err) {
      setFormError(err?.message || "ذخیره درخواست انجام نشد.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (entry) => {
    try {
      await updateSkillSwapEntry(entry.public_id, { is_active: !entry.is_active });
      setToast(entry.is_active ? "درخواست غیرفعال شد." : "درخواست فعال شد.");
      reloadEntries();
    } catch (err) {
      setToast(err?.message || "تغییر وضعیت انجام نشد.");
    }
  };

  const handleDeleteEntry = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await deleteSkillSwapEntry(deleteTarget.public_id);
      setDeleteTarget(null);
      setToast("درخواست حذف شد.");
      reloadEntries();
    } catch (err) {
      setToast(err?.message || "حذف درخواست انجام نشد.");
    } finally {
      setDeleting(false);
    }
  };

  const selectedChatId = selectedPerson?.public_id || selectedPerson?.username || "";
  const selectedChatName = selectedPerson?.name || (selectedPerson?.username ? `@${selectedPerson.username}` : "کاربر");
  const isSelfSelected = Boolean(
    selectedPerson && (
      (user?.public_id && selectedPerson.public_id === user.public_id) ||
      (user?.username && selectedPerson.username === user.username)
    )
  );

  return (
    <Box>
      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={3500}
        onClose={() => setToast("")}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert severity="success" variant="filled" onClose={() => setToast("")}>
          {toast}
        </Alert>
      </Snackbar>

      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{ justifyContent: "space-between", alignItems: { sm: "center" }, mb: 3 }}
      >
        <Box>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
            <SwapHorizRoundedIcon sx={{ color: NAVY, fontSize: 30 }} />
            <Typography variant="h4" component="h1" sx={{ fontWeight: 800, color: NAVY }}>
              تبادل مهارت
            </Typography>
          </Stack>
          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            منتورهای آماده کمک را پیدا کنید یا مهارت‌هایی که می‌خواهید یاد بگیرید ثبت کنید.
          </Typography>
        </Box>
        {isAuthenticated ? (
          <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={openCreate}>
            ثبت درخواست یادگیری
          </Button>
        ) : (
          <Button variant="contained" component={RouterLink} to={`${LOGIN_PATH}?next=${encodeURIComponent("/skill-swap?tab=mine")}`}>
            ورود برای ثبت درخواست یادگیری
          </Button>
        )}
      </Stack>

      <Tabs
        value={activeTab}
        onChange={(_, v) => updateUrlParams({ tab: v === "mine" ? "mine" : "" })}
        sx={{ mb: 3, borderBottom: 1, borderColor: "divider" }}
      >
        <Tab value="explore" label="هم‌تیمی‌ها و منتورها" />
        <Tab value="mine" label="درخواست‌های یادگیری من" />
      </Tabs>

      {activeTab === "explore" && (
        <>
          <Box
            component="form"
            onSubmit={handleSearchSubmit}
            sx={{ bgcolor: "#fff", border: `1px solid ${BORDER}`, borderRadius: 3, p: 2, mb: 3 }}
          >
            <Stack direction={{ xs: "column", md: "row" }} spacing={2} sx={{ alignItems: { md: "center" } }}>
              <TextField
                fullWidth
                size="small"
                placeholder="جست‌وجوی نام یا مهارت..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                slotProps={{
                  input: { startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> },
                }}
              />
              <FormControl size="small" sx={{ minWidth: { md: 220 } }}>
                <InputLabel id="skill-multi-label" shrink>مهارت</InputLabel>
                <Select
                  labelId="skill-multi-label"
                  multiple
                  displayEmpty
                  value={skillFilter}
                  label="مهارت"
                  onChange={(e) => {
                    const value = e.target.value;
                    const next = typeof value === "string" ? parseSkills(value) : value;
                    setSkillFilter(next);
                    updateUrlParams({ skill: next.join(",") });
                  }}
                  renderValue={(selected) =>
                    selected.length === 0
                      ? "همه مهارت‌ها"
                      : selected.length <= 2
                        ? selected.join("، ")
                        : `${fa(selected.length)} مهارت انتخاب‌شده`
                  }
                >
                  {allSkills.length === 0 ? (
                    <MenuItem disabled>مهارتی ثبت نشده است</MenuItem>
                  ) : (
                    allSkills.map((s) => (
                      <MenuItem key={s} value={s}>
                        <Checkbox checked={skillFilter.includes(s)} size="small" />
                        <ListItemText primary={s} />
                      </MenuItem>
                    ))
                  )}
                </Select>
              </FormControl>
              <TextField
                select
                size="small"
                label="نوع"
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value);
                  updateUrlParams({ type: e.target.value });
                }}
                slotProps={{
                  inputLabel: { shrink: true },
                }}
                sx={{ minWidth: { md: 170 } }}
              >
                {TYPE_OPTIONS.map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
              </TextField>
              <Button type="submit" variant="contained" sx={{ bgcolor: BEIGE, color: NAVY, "&:hover": { bgcolor: "#D6B088" }, minWidth: 100 }}>
                جست‌وجو
              </Button>
              {hasActiveFilters && (
                <Button variant="text" onClick={handleClearFilters} sx={{ whiteSpace: "nowrap" }}>
                  پاک کردن
                </Button>
              )}
            </Stack>
          </Box>

          {peopleLoading ? (
            <Box sx={{ display: "grid", placeItems: "center", py: 8 }}><CircularProgress /></Box>
          ) : peopleError ? (
            <Alert
              severity={authNeeded ? "info" : "warning"}
              action={
                authNeeded ? (
                  <Button
                    color="inherit"
                    size="small"
                    component={RouterLink}
                    to={`${LOGIN_PATH}?next=${encodeURIComponent(location.pathname + location.search)}`}
                  >
                    ورود به حساب
                  </Button>
                ) : null
              }
            >
              {peopleError}
            </Alert>
          ) : people.length === 0 ? (
            <Alert severity="info">فردی با این مشخصات پیدا نشد.</Alert>
          ) : (
            <>
              <Typography color="text.secondary" sx={{ mb: 2 }}>
                {fa(people.length)} نفر برای تبادل مهارت
              </Typography>
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(3, 1fr)" }, gap: 2.5 }}>
                {people.map((person) => (
                  <PersonCard key={person.public_id || person.username} person={person} onOpen={setSelectedPerson} />
                ))}
              </Box>
            </>
          )}
        </>
      )}

      {activeTab === "mine" && (
        !isAuthenticated ? (
          <Card variant="outlined" sx={{ p: 4, borderRadius: 3, textAlign: "center" }}>
            <Typography sx={{ fontWeight: 700, color: NAVY, mb: 1 }}>
              برای مدیریت درخواست‌های یادگیری وارد حساب کاربری شوید
            </Typography>
            <Button
              variant="contained"
              component={RouterLink}
              to={`${LOGIN_PATH}?next=${encodeURIComponent("/skill-swap?tab=mine")}`}
            >
              ورود
            </Button>
          </Card>
        ) : entriesLoading ? (
          <Box sx={{ display: "grid", placeItems: "center", py: 8 }}><CircularProgress /></Box>
        ) : entriesError ? (
          <Alert severity="warning">{entriesError}</Alert>
        ) : entries.length === 0 ? (
          <Card variant="outlined" sx={{ p: 4, borderRadius: 3, textAlign: "center" }}>
            <Typography color="text.secondary" sx={{ mb: 2 }}>
              هنوز هیچ درخواست یادگیری ثبت نکرده‌اید.
            </Typography>
            <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={openCreate}>
              ثبت اولین درخواست
            </Button>
          </Card>
        ) : (
          <Stack spacing={2}>
            {entries.map((entry) => (
              <Card key={entry.public_id} variant="outlined" sx={{ borderRadius: 3, p: 2.5, borderColor: BORDER }}>
                <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}>
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 0.75, flexWrap: "wrap" }}>
                      <Chip size="small" label={entry.skill_name} sx={{ bgcolor: "#F0F3F8", color: BLUE, fontWeight: 600 }} />
                      <Chip
                        size="small"
                        label={entry.is_active ? "فعال" : "غیرفعال"}
                        color={entry.is_active ? "success" : "default"}
                        variant="outlined"
                      />
                    </Stack>
                    <Typography sx={{ fontWeight: 700, color: NAVY }}>{entry.title}</Typography>
                    {entry.description && (
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                        {entry.description}
                      </Typography>
                    )}
                  </Box>
                  <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                    <Switch
                      checked={Boolean(entry.is_active)}
                      onChange={() => handleToggleActive(entry)}
                      slotProps={{ input: { "aria-label": "فعال‌سازی درخواست" } }}
                    />
                    <IconButton aria-label="ویرایش" onClick={() => openEdit(entry)}>
                      <EditOutlinedIcon fontSize="small" />
                    </IconButton>
                    <IconButton aria-label="حذف" color="error" onClick={() => setDeleteTarget(entry)}>
                      <DeleteOutlineRoundedIcon fontSize="small" />
                    </IconButton>
                  </Stack>
                </Stack>
              </Card>
            ))}
          </Stack>
        )
      )}

      {/* Person detail modal */}
      <Dialog open={Boolean(selectedPerson)} onClose={() => setSelectedPerson(null)} fullWidth maxWidth="sm">
        {selectedPerson && (
          <>
            <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <Typography component="span" variant="h6" sx={{ fontWeight: 700 }}>
                {selectedPerson.name || `@${selectedPerson.username}`}
              </Typography>
              <IconButton aria-label="بستن" onClick={() => setSelectedPerson(null)} size="small">
                <CloseRoundedIcon fontSize="small" />
              </IconButton>
            </DialogTitle>
            <DialogContent dividers>
              <Stack spacing={2}>
                {selectedPerson.job_title && (
                  <Typography color="text.secondary">{selectedPerson.job_title}</Typography>
                )}
                {selectedPerson.bio && <Typography sx={{ lineHeight: 1.8 }}>{selectedPerson.bio}</Typography>}
                {selectedPerson.mentoring_skills?.length > 0 && (
                  <Box>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>مهارت‌های منتورینگ</Typography>
                    <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
                      {selectedPerson.mentoring_skills.map((s) => (
                        <Chip key={s} size="small" label={s} sx={{ bgcolor: "#F0F3F8", color: BLUE }} />
                      ))}
                    </Stack>
                  </Box>
                )}
                {selectedPerson.learning_needs?.length > 0 && (
                  <Box>
                    <Divider sx={{ my: 1 }} />
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>درخواست‌های یادگیری</Typography>
                    <Stack spacing={1.5}>
                      {selectedPerson.learning_needs.map((item) => (
                        <Box key={item.public_id || item.title} sx={{ p: 1.5, borderRadius: 2, bgcolor: "#F8FAFC", border: `1px solid ${BORDER}` }}>
                          <Chip size="small" label={item.skill_name} sx={{ mb: 0.75, bgcolor: "#E8EEF3", color: BLUE }} />
                          <Typography sx={{ fontWeight: 600 }}>{item.title}</Typography>
                          {item.description && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{item.description}</Typography>}
                        </Box>
                      ))}
                    </Stack>
                  </Box>
                )}
                {selectedPerson.additional_information && (
                  <Typography variant="body2" color="text.secondary">
                    توضیحات تکمیلی: {selectedPerson.additional_information}
                  </Typography>
                )}
              </Stack>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
              <Button onClick={() => setSelectedPerson(null)}>بستن</Button>
              {!isSelfSelected && selectedChatId && (
                <Button
                  variant="contained"
                  startIcon={<ForumOutlinedIcon />}
                  component={RouterLink}
                  to={isAuthenticated ? `/chat?user=${encodeURIComponent(selectedChatId)}&userName=${encodeURIComponent(selectedChatName)}` : `${LOGIN_PATH}?next=${encodeURIComponent(`/chat?user=${encodeURIComponent(selectedChatId)}&userName=${encodeURIComponent(selectedChatName)}`)}`}
                >
                  {isAuthenticated ? "گفت‌وگو و مذاکره" : "ورود برای گفت‌وگو"}
                </Button>
              )}
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* Delete entry confirmation dialog */}
      <Dialog open={Boolean(deleteTarget)} onClose={() => !deleting && setDeleteTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>حذف درخواست یادگیری؟</DialogTitle>
        <DialogContent>
          <DialogContentText>
            درخواست «{deleteTarget?.title}» برای همیشه حذف می‌شود.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)} disabled={deleting}>انصراف</Button>
          <Button color="error" variant="contained" onClick={handleDeleteEntry} disabled={deleting}>
            {deleting ? "در حال حذف..." : "حذف"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Create / Edit entry dialog */}
      <Dialog open={dialogOpen} onClose={() => !saving && setDialogOpen(false)} fullWidth maxWidth="sm">
        <Box component="form" onSubmit={handleSaveEntry}>
          <DialogTitle sx={{ fontWeight: 700 }}>
            {editingEntry ? "ویرایش درخواست یادگیری" : "ثبت درخواست یادگیری جدید"}
          </DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2}>
              {formError && <Alert severity="error">{formError}</Alert>}
              <TextField
                label="نام مهارت"
                placeholder="مثلاً Django یا Figma"
                value={form.skill_name}
                onChange={(e) => setForm((f) => ({ ...f, skill_name: e.target.value }))}
                required
                fullWidth
              />
              <TextField
                label="عنوان"
                placeholder="مثلاً مرور معماری API"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                required
                fullWidth
              />
              <TextField
                label="توضیحات (اختیاری)"
                multiline
                minRows={3}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                fullWidth
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDialogOpen(false)} disabled={saving}>انصراف</Button>
            <Button type="submit" variant="contained" disabled={saving}>
              {saving ? "در حال ذخیره..." : "ذخیره"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Box>
  );
}
