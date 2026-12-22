import { Button } from "@mui/material";
import { Link } from 'react-router';
import { fa } from '../utils/fa';
import { ProjectImage } from './ProjectImage';
import './discovery.css';

const types = { startup:'استارتاپ', learning:'یادگیری', research:'پژوهش و علم', personal:'پروژه شخصی', academic:'دانشگاهی', development:'توسعه نرم‌افزار' };

export default function ExploreProjectCard({ project, note, originTrail, showGoal = false }) {
  const { id, title, type = project.project_type, creator, status, capacity = 0, accepted = 0, requiredSkills = [], openRoles = [] } = project;
  const left = Math.max(0, project.remaining ?? project.remaining_capacity ?? (capacity - accepted));
  const open = status === 'open' && left > 0;
  const name = creator?.name || creator?.username || 'عضو Tribe';
  const kind = project.customType || project.custom_project_type || types[type] || 'پروژه';
  const badge = <span className={'td-status'+(open?' active':'')}>{open?'در حال جذب عضو':left?'جذب عضو بسته است':'تیم تکمیل است'}</span>;
  return (
    <Link className="td-card" to={`/projects/${encodeURIComponent(id)}`} state={originTrail ? {trail:originTrail} : undefined}>
      <ProjectImage project={project} src={project.image} title={title}>{badge}</ProjectImage>
      <div className="td-body">
        <div className="td-meta">{badge}<span>{kind}</span></div>
        <h3 dir="auto">{title}</h3>
        {showGoal && project.goal && project.goal !== project.description && <p dir="auto">{project.goal}</p>}
        {(project.description || (!showGoal && project.goal)) && <p dir="auto">{project.description || project.goal}</p>}
        {requiredSkills.length > 0 && (
          <div className="td-tags">
            {requiredSkills.slice(0,4).map(s => <bdi key={s}>{s}</bdi>)}
            {requiredSkills.length > 4 && <bdi dir="ltr" title={requiredSkills.slice(4).join('، ')}>+{fa(requiredSkills.length-4)}</bdi>}
          </div>
        )}
        {note && <small>{note}</small>}
        {left > 0 && openRoles.length > 0 && <small>{openRoles.join('، ')}</small>}
        <div className="td-capacity">
          <div><span>{fa(accepted)} نفر از {fa(capacity)} ظرفیت</span><strong>{fa(left)} جایگاه خالی</strong></div>
          <progress aria-label="ظرفیت پرشده" max={Math.max(1,capacity)} value={accepted} />
        </div>
        <div className="td-foot">
          <span className="td-initial">{name.trim().split(/\s+/).map(w => w[0]).join('').slice(0,2)}</span>
          <span className="td-owner"><bdi>{name}</bdi>
            <small>{creator?.username ? <bdi dir="ltr">@{creator.username}</bdi> : creator?.role || 'ایجادکننده‌ی پروژه'}</small>
          </span>
        </div>
        {!showGoal && <div style={{marginTop: 16}}>
          <Button
            component="span"
            fullWidth
            variant="outlined"
            sx={{
              color: "#071739",
              borderColor: "#071739",
              textTransform: 'none',
              fontSize: 15,
            }}
          >
            مشاهده جزئیات
          </Button>
        </div>}
      </div>
    </Link>
  );
}
