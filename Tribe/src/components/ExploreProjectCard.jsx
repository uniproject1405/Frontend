import { BASE_URL } from '../services/apiClient';
import { Avatar, Button } from '@mui/material';
import { Link } from 'react-router';
import { fa } from '../utils/fa';
import { ProjectImage } from './ProjectImage';
import './discovery.css';

const types = {
  startup: 'استارتاپ',
  learning: 'یادگیری',
  research: 'پژوهش و علم',
  personal: 'پروژه شخصی',
  academic: 'دانشگاهی',
  development: 'توسعه نرم‌افزار',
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
    creator,
    status,
    capacity = 0,
    accepted = 0,
    requiredSkills = [],
    openRoles = [],
  } = project;

  const left = Math.max(
    0,
    Number(
      project.remaining ??
      project.remaining_capacity ??
      (capacity - accepted)
    ) || 0
  );

  const open = status === 'open' && left > 0;

  const name =
    creator?.name ||
    creator?.username ||
    'عضو Tribe';

  const avatar =
    creator?.avatar ||
    creator?.avatarUrl ||
    creator?.avatar_url;

  const avatarUrl =
    typeof avatar === 'string'
      ? avatar.startsWith('/') && !avatar.startsWith('//')
        ? `${BASE_URL.replace(/\/$/, '')}${avatar}`
        : avatar
      : undefined;

  const kind =
    project.customType ||
    project.custom_project_type ||
    types[type] ||
    'پروژه';

  const category = (
    <span className="td-kind" title={kind}>
      <bdi>{kind}</bdi>
    </span>
  );

  const badge = (
    <span className={'td-status' + (open ? ' active' : '')}>
      {open
        ? 'در حال جذب عضو'
        : left > 0
          ? 'جذب عضو بسته است'
          : 'تیم تکمیل است'}
    </span>
  );

  return (
    <Link
      className="td-card"
      to={`/projects/${encodeURIComponent(id)}`}
      state={originTrail ? { trail: originTrail } : undefined}
    >
      <ProjectImage
        project={project}
        src={project.image}
        title={title}
      >
        <span className="td-badges">
          {badge}
          {category}
        </span>
      </ProjectImage>

      <div className="td-body">
        <div className="td-foot">
          <Avatar
            src={avatarUrl}
            alt={name}
            sx={{
              width: 32,
              height: 32,
              fontSize: 13,
              bgcolor: '#f8e9d8',
              color: '#79512f',
              flexShrink: 0,
            }}
          >
            {name
              .trim()
              .split(/\s+/)
              .map(w => w[0])
              .join('')
              .slice(0, 2)}
          </Avatar>

          <span className="td-owner">
            <bdi>{name}</bdi>

            <small>
              {creator?.username ? (
                <bdi dir="ltr">@{creator.username}</bdi>
              ) : (
                creator?.role || 'ایجادکننده‌ی پروژه'
              )}
            </small>
          </span>
        </div>

        <div className="td-meta">
          {badge}
          {category}
        </div>

        <h3 dir="auto">{title}</h3>

        {showGoal &&
          project.goal &&
          project.goal !== project.description && (
            <p dir="auto">{project.goal}</p>
          )}

        {(project.description ||
          (!showGoal && project.goal)) && (
          <p dir="auto">
            {project.description || project.goal}
          </p>
        )}

        {requiredSkills.length > 0 && (
          <div className="td-tags">
            {requiredSkills.slice(0, 4).map(s => (
              <bdi key={s}>{s}</bdi>
            ))}

            {requiredSkills.length > 4 && (
              <bdi
                dir="ltr"
                title={requiredSkills.slice(4).join('، ')}
              >
                +{fa(requiredSkills.length - 4)}
              </bdi>
            )}
          </div>
        )}

        {note && <small>{note}</small>}

        {left > 0 && openRoles.length > 0 && (
          <small>{openRoles.join('، ')}</small>
        )}

        <div className="td-capacity">
          <div>
            <span>
              {fa(accepted)} نفر از {fa(capacity)} ظرفیت
            </span>

            <strong>
              {fa(left)} جایگاه خالی
            </strong>
          </div>

          <progress
            aria-label="ظرفیت پرشده"
            max={Math.max(1, Number(capacity) || 0)}
            value={Math.max(0, Number(accepted) || 0)}
          />
        </div>

        <div style={{ marginTop: 10 }}>
          <Button
            component="span"
            fullWidth
            variant="contained"
            disableElevation
            sx={{
              color: '#fff',
              bgcolor: '#0B2141',
              borderRadius: '10px',
              fontWeight: 700,
              minHeight: 40,
              textTransform: 'none',
              fontSize: 15,
              '&:hover, .td-card:focus-visible &': {
                bgcolor: '#16365F',
              },
            }}
          >
            مشاهده جزئیات
          </Button>
        </div>
      </div>
    </Link>
  );
}
