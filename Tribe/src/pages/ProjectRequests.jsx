
import { ProjectImage } from "../components/ProjectImage";
import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import { useLocation, useParams } from 'react-router';

import {
  getProjectById,
  getProjectRequests,
  updateRequestStatus,
} from '../services/projectService';
import {
  getProjectMembers,
  removeProjectMember,
} from '../services/membershipService';

import { fa } from '../utils/fa';

import JoinRequestCard from '../components/JoinRequestCard';
import PageBackNav from '../components/PageBackNav';
import TeamGlance from '../components/TeamGlance';
import DecisionToast from '../components/DecisionToast';

const NAVY = '#071739';

function EmptyState({ tab, hasRequests }) {
  const content = {
    pending: hasRequests
      ? ['درخواست در انتظاری وجود ندارد', 'همه درخواست‌های عضویت بررسی شده‌اند.']
      : ['هنوز درخواستی دریافت نکرده‌اید', 'وقتی کسی برای عضویت در پروژه درخواست بدهد، اینجا نمایش داده می‌شود.'],
    accepted: ['هنوز عضوی پذیرفته نشده است', 'درخواست‌های پذیرفته‌شده در این بخش نمایش داده می‌شوند.'],
    rejected: ['درخواستی رد نشده است', 'درخواست‌هایی که رد می‌کنید در این بخش قرار می‌گیرند.'],
  };

  return (
    <Box
      sx={{
        bgcolor: '#fff',
        border: '1px solid #E3E8EF',
        borderRadius: 3,
        p: 4,
        textAlign: 'center',
      }}
    >
      <Typography color={NAVY} sx={{ fontWeight: 700, mb: 1 }}>
        {content[tab][0]}
      </Typography>
      <Typography color="text.secondary" variant="body2">
        {content[tab][1]}
      </Typography>
    </Box>
  );
}

export default function ProjectRequests() {
  const { projectId } = useParams();
  const location = useLocation();
  const fromCreated = location.state?.from === 'created';
  const originTrail =
    Array.isArray(location.state?.trail) && location.state.trail.length > 0
      ? location.state.trail
      : [
          {
            label: fromCreated ? 'پروژه‌های من' : 'درخواست‌های بررسی',
            to: fromCreated ? '/my-projects' : '/my-projects?tab=review',
          },
        ];

  const [project, setProject] = useState(null);
  const [requests, setRequests] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [tab, setTab] = useState('pending');
  const [recent, setRecent] = useState(() => new Set());
  const [busyId, setBusyId] = useState(null);
  const [removeTarget, setRemoveTarget] = useState(null);
  const [removing, setRemoving] = useState(false);
  const [toast, setToast] = useState(null);

  // Fetch and apply are split so the effect only sets state inside promise callbacks.
  const loadData = useCallback(
    () =>
      Promise.all([
        getProjectById(projectId),
        getProjectRequests(projectId),
        getProjectMembers(projectId).catch(() => []),
      ])
        .then(([projectData, requestData, memberData]) => {
          if (!Array.isArray(requestData)) {
            throw new Error('داده‌های درخواست‌ها نامعتبر است.');
          }
          setProject(projectData);
          setRequests(requestData);
          setMembers(Array.isArray(memberData) ? memberData : []);
        })
        .catch((error) => {
          setLoadError(error.message || 'بارگذاری درخواست‌ها ممکن نشد.');
          setProject(null);
          setRequests([]);
          setMembers([]);
        })
        .finally(() => setLoading(false)),
    [projectId],
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  const retry = () => {
    setLoading(true);
    setLoadError('');
    loadData();
  };

  const activeMemberMap = new Map(
    members.filter((m) => m.public_id).map((m) => [String(m.public_id), m])
  );

  const accepted = Math.max(
    members.length,
    Number(project?.accepted_count ?? project?.accepted) || 0
  );

  const pendingCount = requests.filter(
    (request) => request.status === 'pending'
  ).length;

  const acceptedCount = requests.filter(
    (request) => request.status === 'accepted'
  ).length;

  const rejectedCount = requests.filter(
    (request) => request.status === 'rejected'
  ).length;

  const canAccept = project
    ? accepted < Number(project.capacity)
    : false;

  const visibleRequests = requests
    .filter((request) => {
      if (tab === 'pending') {
        return request.status === 'pending' || recent.has(request.id);
      }

      return request.status === tab;
    })
    .map((request) => {
      const member = request.applicantPublicId
        ? activeMemberMap.get(String(request.applicantPublicId))
        : null;

      return {
        ...request,
        id: request.id,
        name:
          member?.name ||
          request.applicantName ||
          request.userName ||
          request.applicant?.name ||
          (request.applicantUsername ? `@${request.applicantUsername}` : 'نام متقاضی نامشخص'),
        role: request.applicantUsername ? `@${request.applicantUsername}` : 'متقاضی عضویت',
        appliedAt: request.createdAt,
        skills: [],
        message: request.message || '',
        isActiveMember: Boolean(member),
      };
    });

  async function handleDecision(request, decision) {
    if (busyId !== null) return;

    setBusyId(request.id);
    setActionError('');

    try {
      const updated = await updateRequestStatus(request.id, decision);

      setRequests((previous) =>
        previous.map((item) =>
          String(item.id) === String(request.id)
            ? {
                ...item,
                status: updated?.status || decision,
                responseMessage: updated?.responseMessage ?? item.responseMessage,
              }
            : item
        )
      );

      if (decision === 'accepted') {
        await loadData();
      }

      setRecent((previous) => new Set([...previous, request.id]));

      setToast({
        title:
          decision === 'accepted'
            ? 'درخواست پذیرفته شد'
            : 'درخواست رد شد',
        text:
          decision === 'accepted'
            ? `درخواست ${request.name} با موفقیت پذیرفته شد.`
            : `درخواست ${request.name} رد شد.`,
      });
    } catch (error) {
      setActionError(
        error.message || 'ثبت تصمیم انجام نشد. دوباره تلاش کنید.'
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmRemoveMember() {
    if (!removeTarget || removing) return;
    setRemoving(true);
    setActionError('');
    try {
      await removeProjectMember(projectId, removeTarget.applicantPublicId);
      setToast({
        title: 'عضو حذف شد',
        text: `${removeTarget.name} از تیم پروژه حذف شد.`,
      });
      setRemoveTarget(null);
      await loadData();
    } catch (error) {
      setActionError(error.message || 'حذف عضو از پروژه انجام نشد.');
    } finally {
      setRemoving(false);
    }
  }

  return (
    <Box sx={{ width: '100%', maxWidth: 1200, mx: 'auto', pb: 4 }}>
      <DecisionToast
        toast={toast}
        onClose={() => setToast(null)}
      />

      <Dialog open={Boolean(removeTarget)} onClose={() => !removing && setRemoveTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle>حذف عضو از تیم</DialogTitle>
        <DialogContent>
          <ProjectImage project={project} src={project?.image} title={project?.title} sx={{ height: 110, mb: 2 }} />
          <DialogContentText>
            آیا مطمئن هستید که می‌خواهید «{removeTarget?.name || 'این عضو'}» را از تیم پروژه حذف کنید؟ در صورت آزاد شدن ظرفیت، پروژه دوباره باز می‌شود.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRemoveTarget(null)} disabled={removing}>انصراف</Button>
          <Button color="error" variant="contained" onClick={handleConfirmRemoveMember} disabled={removing}>
            {removing ? 'در حال حذف...' : 'بله، حذف عضو'}
          </Button>
        </DialogActions>
      </Dialog>

      <PageBackNav
        trail={originTrail}
        currentLabel={
          project?.title
            ? `مدیریت ${project.title}`
            : 'بررسی درخواست‌های عضویت'
        }
      />

      <Box sx={{ mb: 4 }}>
        <Typography
          component="h1"
          sx={{
            fontSize: { xs: 26, sm: 32 },
            fontWeight: 800,
            color: NAVY,
            mb: 1,
          }}
        >
          بررسی درخواست‌های عضویت
        </Typography>

        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", mb: 1 }}>
          {project && <ProjectImage project={project} src={project.image} title={project.title} sx={{ width: {xs: 88, sm: 136}, height: {xs: 64, sm: 90} }} />}
          <Typography sx={{fontWeight: 700, color: NAVY, overflowWrap: "anywhere"}}>{project?.title || 'درخواست‌های عضویت پروژه'}</Typography>
        </Stack>

        <Typography
          variant="body2"
          color="text.secondary"
          mt={1}
          sx={{ lineHeight: 2 }}
        >
          درخواست‌های عضویت را بررسی کنید و هم‌تیمی‌های مناسب را به پروژه خود اضافه کنید.
        </Typography>
      </Box>

      {loading && (
        <Box
          sx={{
            minHeight: 250,
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <Stack spacing={2} sx={{ alignItems: "center" }}>
            <CircularProgress />
            <Typography color="text.secondary">
              در حال بارگذاری درخواست‌ها...
            </Typography>
          </Stack>
        </Box>
      )}

      {!loading && loadError && (
        <Stack spacing={2}>
          <Alert severity="error">{loadError}</Alert>
          <Button
            variant="outlined"
            onClick={retry}
            sx={{ alignSelf: 'flex-start' }}
          >
            تلاش دوباره
          </Button>
        </Stack>
      )}

      {!loading && !loadError && project && (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: 'minmax(0, 1fr)',
              md: 'minmax(0, 2fr) minmax(260px, 1fr)',
            },
            gap: 3,
            alignItems: 'start',
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Box
              sx={{
                borderBottom: '1px solid #E3E8EF',
                mb: 3,
              }}
            >
              <Tabs
                value={tab}
                onChange={(_, value) => setTab(value)}
                variant="scrollable"
                scrollButtons="auto"
                sx={{
                  '& .MuiTab-root': {
                    fontWeight: 700,
                    minWidth: 'auto',
                  },
                  '& .Mui-selected': {
                    color: NAVY,
                  },
                  '& .MuiTabs-indicator': {
                    bgcolor: NAVY,
                  },
                }}
              >
                <Tab
                  value="pending"
                  label={`در انتظار (${fa(pendingCount)})`}
                />
                <Tab
                  value="accepted"
                  label={`پذیرفته‌شده (${fa(acceptedCount)})`}
                />
                <Tab
                  value="rejected"
                  label={`ردشده (${fa(rejectedCount)})`}
                />
              </Tabs>
            </Box>

            {actionError && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {actionError}
              </Alert>
            )}

            {visibleRequests.length === 0 ? (
              <EmptyState
                tab={tab}
                hasRequests={requests.length > 0}
              />
            ) : (
              <Stack spacing={2}>
                {visibleRequests.map((request) => (
                  <JoinRequestCard
                    key={request.id}
                    request={request}
                    busy={busyId === request.id || removing}
                    canAccept={canAccept}
                    isActiveMember={request.isActiveMember}
                    onDecide={handleDecision}
                    onRemoveMember={(req) => { setActionError(''); setRemoveTarget(req); }}
                  />
                ))}
              </Stack>
            )}
          </Box>

          <TeamGlance
            capacity={Number(project.capacity) || 0}
            accepted={accepted}
            hasRequests={requests.length > 0}
          />
        </Box>
      )}
    </Box>
  );
}
