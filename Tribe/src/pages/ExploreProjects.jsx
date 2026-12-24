import ProjectViewSwitch from "../components/ProjectViewSwitch";

import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControl,
  InputAdornment,
  InputLabel,
  ListItemText,
  MenuItem,
  OutlinedInput,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';

import SearchIcon from '@mui/icons-material/Search';
import ExploreProjectCard from '../components/ExploreProjectCard';
import { getExploreProjects } from '../services/exploreService';
import { fa } from '../utils/fa';
import { PROJECT_TYPES, PERSONAL_AND_OTHER } from '../utils/projectTypes';

const NAVY = '#071739';

const STATUS_OPTIONS = [
  { value: '', label: 'همه وضعیت‌ها' },
  { value: 'open', label: 'در حال جذب عضو' },
  { value: 'closed', label: 'جذب عضو بسته' },
];

const TYPE_OPTIONS = [
  { value: '', label: 'همه دسته‌بندی‌ها' },
  ...PROJECT_TYPES,
  { value: PERSONAL_AND_OTHER, label: 'پروژه‌های شخصی و سایر' },
];

// Filters live in the URL (?search=&skill=&status=&project_type=)
// so the back button and shared links work.
export default function ExploreProjects() {
  const [viewMode, setViewMode] = useState("grid");
  const [params, setParams] = useSearchParams();

  const urlSearch = params.get('search') || '';
  const urlSkill = params.get('skill') || '';
  const urlStatus = params.get('status') || '';
  const rawType = params.get('project_type') || '';
  const urlType = TYPE_OPTIONS.some(option => option.value === rawType) ? rawType : '';

  const selectedSkills = urlSkill
    ? urlSkill.split(',').map(item => item.trim()).filter(Boolean)
    : [];

  const [input, setInput] = useState(urlSearch);
  const [prevUrlSearch, setPrevUrlSearch] = useState(urlSearch);
  const [projects, setProjects] = useState([]);
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  if (urlSearch !== prevUrlSearch) {
    setPrevUrlSearch(urlSearch);
    setInput(urlSearch);
  }

  const setFilter = patch => {
    const next = {
      search: urlSearch,
      skill: urlSkill,
      status: urlStatus,
      project_type: urlType,
      ...patch,
    };

    setParams(
      Object.fromEntries(
        Object.entries(next).filter(([, value]) => value)
      ),
      { replace: true }
    );
  };

  // Filter live as the user types without waiting for Submit.
  useEffect(() => {
    const trimmed = input.trim();
    if (trimmed === urlSearch) return undefined;
    const timer = window.setTimeout(() => {
      const next = {
        search: trimmed,
        skill: urlSkill,
        status: urlStatus,
        project_type: urlType,
      };
      setParams(
        Object.fromEntries(
          Object.entries(next).filter(([, value]) => value)
        ),
        { replace: true }
      );
    }, 250);
    return () => window.clearTimeout(timer);
  }, [input, urlSearch, urlSkill, urlStatus, urlType, setParams]);

  // Load skill options once
  useEffect(() => {
    getExploreProjects()
      .then(all => {
        setSkills(
          [...new Set(
            all.flatMap(project => project.requiredSkills || [])
          )].sort()
        );
      })
      .catch(() => setSkills([]));
  }, []);

  // Reload projects whenever a filter changes
  const search = urlSearch;
  const skill = urlSkill;
  const status = urlStatus;
  const project_type = urlType;

  useEffect(() => {
    let active = true;

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    setError('');

    getExploreProjects({ search, skill, status, project_type })
      .then(data => {
        if (active) {
          setProjects(data);
        }
      })
      .catch(err => {
        if (active) {
          setError(err.message);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [search, skill, status, project_type]);

  const onSearch = event => {
    event.preventDefault();
    setFilter({ search: input.trim() });
  };

  const clearFilters = () => {
    setInput('');
    setParams({}, { replace: true });
  };

  return (
    <>
      <Box sx={{ mb: 3 }}>
        <Typography
          variant="h4"
          component="h1"
          color={NAVY}
          sx={{ fontWeight: 800 }}
        >
          کاوش پروژه‌ها
        </Typography>

        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
          هدفی مشترک پیدا کنید، مهارت‌هایتان را به اشتراک بگذارید و چیزی ارزشمند بسازید.
        </Typography>
      </Box>

      <Box
        component="form"
        onSubmit={onSearch}
        sx={{
          bgcolor: '#fff',
          border: '1px solid #E3E8EF',
          borderRadius: 3,
          p: 2,
          mb: 3,
        }}
      >
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={2}
          sx={{ alignItems: { md: 'center' } }}
        >
          <TextField
            fullWidth
            size="small"
            placeholder="جست‌وجوی عنوان پروژه"
            value={input}
            onChange={event => setInput(event.target.value)}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
              },
            }}
          />

          <Button
            type="submit"
            variant="contained"
            sx={{
              bgcolor: '#E3C39D',
              color: NAVY,
              '&:hover': { bgcolor: '#D6B088' },
              minWidth: 120,
              flexShrink: 0,
            }}
          >
            جست‌وجو
          </Button>
        </Stack>

        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={2}
          sx={{
            alignItems: { md: 'center' },
            mt: 2,
          }}
        >
          <FormControl size="small" sx={{ flex: 1, minWidth: 0 }}>
            <InputLabel id="explore-skills-label" shrink>
              مهارت‌های موردنیاز
            </InputLabel>
            <Select
              labelId="explore-skills-label"
              multiple
              displayEmpty
              value={selectedSkills}
              onChange={event => {
                const value = event.target.value;
                const nextList = typeof value === 'string' ? value.split(',') : value;
                setFilter({ skill: nextList.join(',') });
              }}
              input={<OutlinedInput notched label="مهارت‌های موردنیاز" />}
              renderValue={selected =>
                selected.length === 0 ? 'همه مهارت‌ها' : selected.join('، ')
              }
            >
              {skills.map(item => (
                <MenuItem key={item} value={item}>
                  <Checkbox size="small" checked={selectedSkills.includes(item)} />
                  <ListItemText primary={item} />
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            select
            size="small"
            label="دسته‌بندی پروژه"
            sx={{ flex: 1, minWidth: 0 }}
            value={urlType}
            onChange={event => setFilter({ project_type: event.target.value })}
          >
            {TYPE_OPTIONS.map(option => (
              <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
            ))}
          </TextField>

          <TextField
            select
            size="small"
            label="وضعیت جذب عضو"
            sx={{ flex: 1, minWidth: 0 }}
            value={urlStatus}
            onChange={event =>
              setFilter({ status: event.target.value })
            }
          >
            {STATUS_OPTIONS.map(option => (
              <MenuItem
                key={option.value}
                value={option.value}
              >
                {option.label}
              </MenuItem>
            ))}
          </TextField>

          <Button
            variant="text"
            onClick={clearFilters}
            sx={{
              whiteSpace: 'nowrap',
              color: NAVY,
              flexShrink: 0,
            }}
          >
            پاک کردن فیلترها
          </Button>
        </Stack>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Box sx={{ mb: 2, minHeight: 24, display: "flex", alignItems: "center", flexWrap: "wrap", justifyContent: "space-between" }}>
        {!loading && !error && (
          <Typography color="text.secondary">
            {fa(projects.length)} پروژه برای کشف
          </Typography>
        )}

        {loading && (
          <Typography color="text.secondary">
            در حال بارگذاری پروژه‌ها...
          </Typography>
        )}
        <ProjectViewSwitch value={viewMode} onChange={setViewMode} />
      </Box>

      {!loading && !error && projects.length === 0 && (
        <Alert severity="info">
          پروژه‌ای با این فیلترها پیدا نشد.
        </Alert>
      )}

      <Box className={viewMode === "list" ? "td-view1" : viewMode === "compact" ? "td-view2" : undefined}
        sx={{
          display: 'grid',
          gridTemplateColumns: viewMode !== "grid" ? "minmax(0,1fr)" : {
            xs: '1fr',
            sm: 'repeat(2, 1fr)',
            md: 'repeat(3, 1fr)',
          },
          gap: 2.5,
        }}
      >
        {!loading && !error && projects.map(project => (
          <ExploreProjectCard
            key={project.id}
            project={project}
            originTrail={[{ label: 'کاوش پروژه‌ها', to: `/explore${params.toString() ? `?${params.toString()}` : ''}` }]}
          />
        ))}
      </Box>
    </>
  );
}
