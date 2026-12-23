import { Link } from 'react-router';
import {
  Box,
  Button,
  Card,
  CardActionArea,
  Stack,
  Typography,
} from '@mui/material';

import CodeIcon from '@mui/icons-material/Code';
import ScienceIcon from '@mui/icons-material/Science';
import MenuBookIcon from '@mui/icons-material/MenuBook';

import {
  CapacityMeter,
  CreatorRow,
  SkillChips,
  StatusChip,
} from './projectParts';

import { ProjectImage } from './ProjectImage';
import './discovery.css';

const NAVY = '#071739';

const TYPES = {
  startup: { label: 'استارتاپ', Icon: CodeIcon },
  development: { label: 'توسعه نرم‌افزار', Icon: CodeIcon },
  learning: { label: 'یادگیری', Icon: MenuBookIcon },
  research: { label: 'پژوهش و علم', Icon: ScienceIcon },
  academic: { label: 'دانشگاهی', Icon: MenuBookIcon },
  personal: { label: 'پروژه شخصی', Icon: CodeIcon },
};

export default function ExploreProjectCard({
  project,
  note,
  originTrail,
  showGoal = false,
}) {
  const {
    id,
    title,
    type = project.project_type,
    description = '',
    requiredSkills = [],
    capacity = 0,
    accepted = 0,
    remaining,
    openRoles = [],
    status,
    creator,
  } = project;

  const available =
    remaining == null
      ? Math.max(
          Number(project.remaining_capacity ?? capacity) -
            Number(accepted),
          0
        )
      : Math.max(Number(remaining) || 0, 0);

  const typeInfo = TYPES[type];
  const kind =
    project.customType ||
    project.custom_project_type ||
    typeInfo?.label ||
    'پروژه';

  const goal = project.goal || '';

  return (
    <Card
      variant="outlined"
      sx={{
        height: '100%',
        borderRadius: 3,
        overflow: 'hidden',
        transition: 'box-shadow .2s',
        '&:hover': {
          boxShadow: '0 12px 30px rgba(7,23,57,.12)',
        },
      }}
    >
      <CardActionArea
        component={Link}
        to={`/projects/${encodeURIComponent(id)}`}
        state={originTrail ? { trail: originTrail } : undefined}
        sx={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'stretch',
          justifyContent: 'flex-start',
        }}
      >
        <Box sx={{ width: '100%' }}>
          <ProjectImage
            project={project}
            src={project.image}
            title={title}
          >
            <span
              className={
                'td-status' +
                (status === 'open' && available > 0 ? ' active' : '')
              }
            >
              {status === 'open' && available > 0
                ? 'در حال جذب عضو'
                : available > 0
                  ? 'جذب عضو بسته است'
                  : 'تیم تکمیل است'}
            </span>
          </ProjectImage>
        </Box>

        <Box sx={{ p: 2.5, width: '100%', boxSizing: 'border-box' }}>
          <Stack spacing={1} sx={{ mb: 2 }}>
            <CreatorRow creator={creator} />
            <Box>
              <StatusChip status={status} full={available === 0} />
            </Box>
          </Stack>

          {typeInfo ? (
            <Stack
              direction="row"
              spacing={1}
              sx={{
                alignItems: 'center',
                color: 'text.secondary',
                mb: 1,
              }}
            >
              <typeInfo.Icon fontSize="small" />
              <Typography
                variant="overline"
                sx={{ letterSpacing: 0, fontWeight: 600 }}
              >
                {kind}
              </Typography>
            </Stack>
          ) : (
            <Typography
              variant="overline"
              color="text.secondary"
              sx={{ fontWeight: 600 }}
            >
              {kind}
            </Typography>
          )}

          <Typography
            variant="h6"
            dir="auto"
            sx={{
              fontWeight: 700,
              color: NAVY,
              lineHeight: 1.5,
              mb: 1,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {title}
          </Typography>

          {showGoal && goal && goal !== description && (
            <Typography
              variant="body2"
              dir="auto"
              color="text.secondary"
              sx={{ mb: 1 }}
            >
              {goal}
            </Typography>
          )}

          {(description || (!showGoal && goal)) && (
            <Typography
              variant="body2"
              dir="auto"
              color="text.secondary"
              sx={{
                lineHeight: 1.9,
                mb: 2,
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              {description || goal}
            </Typography>
          )}

          <SkillChips skills={requiredSkills} max={4} />

          <Box sx={{ mt: 'auto', pt: 2 }}>
            {note && (
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mb: 1 }}
              >
                {note}
              </Typography>
            )}

            <CapacityMeter
              accepted={accepted}
              capacity={capacity}
              sx={{ mb: 2 }}
            />

            {available > 0 && openRoles.length > 0 && (
              <Typography
                variant="body2"
                color="text.secondary"
                noWrap
                sx={{ mb: 2 }}
              >
                {openRoles.join('، ')}
              </Typography>
            )}

            <Button
              component="span"
              fullWidth
              variant="outlined"
              sx={{
                color: NAVY,
                borderColor: NAVY,
                textTransform: 'none',
                fontSize: 15,
              }}
            >
              مشاهده جزئیات
            </Button>
          </Box>
        </Box>
      </CardActionArea>
    </Card>
  );
}
