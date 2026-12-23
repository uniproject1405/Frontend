import { coverIndex, covers, coverUrl } from "../utils/projectCover";
import { useEffect, useState } from "react";
import { Alert, Box, Button, Stack, TextField, Typography } from "@mui/material";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import "./discovery.css";
import { BASE_URL } from "../services/apiClient";
import { PROJECT_TYPES } from "../utils/projectTypes";

function imageUrl(src) {
  if (!src) return "";
  return src.startsWith("/") && BASE_URL ? BASE_URL + src : src;
}

export function ProjectImage({ project, src, title, sx, fit = "cover", children, className = "" }) {
  const url = imageUrl(src);
  const [failed, setFailed] = useState("");
  const cover = coverIndex(project?.cover_id);
  const tone = cover % 4;
  const [missing, setMissing] = useState(undefined);
  return (
    <Box component="span" className={`td-cover td-tone${tone} ${className}`} sx={sx}>
      {url && failed !== url ? (
        <img className="td-photo" src={url} loading="lazy" alt={title || "تصویر پروژه"}
          style={{objectFit: fit}} onError={() => setFailed(url)} />
      ) : missing !== cover ? (
        <img className="td-photo" alt="" loading="lazy" decoding="async"
          src={coverUrl(cover)}
          style={{ objectFit: "contain", background: "#bfcbdd", boxSizing: "border-box" }} onError={() => setMissing(cover)} />
      ) : (
        <span className="td-art" aria-hidden="true">
          {Array.from({length: 20}, (_, i) => <i key={i} style={{"--i": i}} />)}
        </span>
      )}
      {children}
    </Box>
  );
}

export function ProjectTypeField({ value, onChange, disabled, custom = "", error = "" }) {
  return (
    <Stack spacing={1.5}>
      <TextField select fullWidth size="small" label="دسته‌بندی پروژه (اختیاری)" name="project_type"
        value={value} onChange={onChange} disabled={disabled}
        slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}>
        <option value="">مشخص نشده</option>
        {PROJECT_TYPES.map(option => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </TextField>
      {value === "other" && (
        <TextField fullWidth size="small" name="custom_project_type"
          label="نوع دیگر پروژه" value={custom} onChange={onChange}
          disabled={disabled} required error={Boolean(error)}
          helperText={error || "نوع پروژه را به انگلیسی وارد کنید (مثلاً Art یا Open Source)."}
          slotProps={{ htmlInput: { maxLength: 100, dir: "ltr" } }} />
      )}
    </Stack>
  );
}

export function ProjectImagePicker({ title, value, existing, existingCover, onChange, disabled = false }) {
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!(value instanceof File)) return;
    const reader = new FileReader();
    reader.onload = () => setPreview({ file: value, url: reader.result });
    reader.onerror = () => setError("خواندن تصویر انجام نشد.");
    reader.readAsDataURL(value);
    return () => reader.abort();
  }, [value]);
  const [expanded, setExpanded] = useState(false);
  const src = value === undefined ? existing : preview?.file === value ? preview.url : "";
  const selected = value === undefined ? existingCover : Number.isInteger(value) ? value : null;
  function select(id) {
    setError("");
    onChange(id);
  }
  function choose(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
        file.size > 5 * 1024 * 1024) {
      setError("تصویر JPG، PNG یا WebP با حداکثر حجم ۵ مگابایت انتخاب کنید.");
      return;
    }
    setError("");
    onChange(file);
  }
  return (
    <Stack spacing={1}>
      <Typography sx={{ fontWeight: 700, color: "#071739", fontSize: 14 }}>تصویر پروژه (اختیاری)</Typography>
      <ProjectImage project={{ cover_id: selected }} src={src} title={title} fit="contain" sx={{ height: { xs: 140, sm: 200 } }}>
        {!src && <span className="td-status">{selected == null ? "کاور پیش‌فرض" : covers[selected]}</span>}
      </ProjectImage>
      <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
        <Button type="button" variant="outlined" disabled={disabled} aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}>گالری کاورها</Button>
        <Button type="button" disabled={disabled || (!src && selected == null)}
          onClick={() => select(null)}>کاور پیش‌فرض</Button>
      </Stack>
      {expanded && <Box role="group" aria-label="انتخاب کاور پروژه"
        sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(3,1fr)", sm: "repeat(4,1fr)" }, gap: 1 }}>
        {covers.map((label, id) => (
          <Box component="button" type="button" key={id} disabled={disabled}
            aria-pressed={selected === id} onClick={() => select(id)}
            sx={{ p: 0, pb: .5, overflow: "hidden", borderRadius: 2, font: "inherit",
              cursor: "pointer", fontSize: 12, color: "#071739", bgcolor: "#f4f6f9",
              border: "2px solid", borderColor: selected === id ? "#071739" : "transparent",
              "&:focus-visible": { outline: "2px solid #997346", outlineOffset: 2 } }}>
            <img src={coverUrl(id)} alt="" style={{ display: "block", width: "100%", marginBottom: 4 }} />
            {selected === id ? "✓ " : ""}{label}
          </Box>
        ))}
      </Box>}
      {!src && <Typography variant="caption" color="text.secondary">
        {selected != null ? "کاور انتخابی شما در همهٔ صفحات نمایش داده می‌شود." :
          "تا وقتی تصویری انتخاب نکنید، کاور عمومی نمایش داده می‌شود."}
      </Typography>}
      {existing && value !== undefined && !(value instanceof File) &&
        <Alert severity="info">با ذخیرهٔ تغییرات، عکس آپلودشده حذف می‌شود.</Alert>}
      <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
        <Button component="label" variant="outlined" disabled={disabled} startIcon={<ImageOutlinedIcon />}>
          {src ? "تغییر تصویر" : "انتخاب تصویر"}
          <input hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={choose} disabled={disabled} />
        </Button>
        {(src || value instanceof File) && <Button type="button" color="error" disabled={disabled}
          onClick={() => { setError(""); onChange(existing ? null : undefined); }}>حذف تصویر</Button>}
        {(existing || existingCover != null) && value !== undefined && <Button type="button" disabled={disabled}
          onClick={() => { setError(""); onChange(undefined); }}>بازگرداندن انتخاب قبلی</Button>}
      </Stack>
      <Typography variant="caption" color="text.secondary">JPG، PNG یا WebP · حداکثر ۵ مگابایت</Typography>
      {error && <Alert severity="error">{error}</Alert>}
    </Stack>
  );
}
