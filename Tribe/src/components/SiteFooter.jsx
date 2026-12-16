import { Box, Container, Divider, Stack, Typography } from '@mui/material';
import TribeLogo from './TribeLogo';
import SiteLink from './SiteLink';

const NAVY = '#071739';

// [label, route]. No route yet → rendered as a disabled "به‌زودی" link.
const COLUMNS = [
  ['کاوش', [['کاوش پروژه‌ها', '/explore'], ['یافتن افراد'], ['تبادل مهارت', '/skill-swap']]],
  ['جامعه', [['راهنمای استفاده', '/guide'], ['داستان ما', '/story'], ['قوانین و راهنما', '/terms']]],
  ['پشتیبانی', [['مرکز راهنما', '/help'], ['ارتباط با ما', '/contact'], ['ارسال بازخورد', '/feedback']]],
];

export default function SiteFooter() {
  return (
    <Box component="footer" dir="rtl" sx={{ bgcolor: '#fff', borderTop: '1px solid #E3E8EF', pt: 6, pb: 4 }}>
      <Container maxWidth="lg">
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', md: '1.6fr 1fr 1fr 1fr' },
            gap: { xs: 4, md: 5 },
            alignItems: 'start',
          }}
        >
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
            <TribeLogo height={52} />
            <Typography color="text.secondary" sx={{ mt: 2, maxWidth: 280, lineHeight: 1.9, fontSize: 14 }}>
              خانه‌ای برای کسانی که می‌سازند، یاد می‌گیرند و ایده‌ها را به واقعیت تبدیل می‌کنند.
            </Typography>
          </Box>

          {COLUMNS.map(([title, links]) => (
            <Box key={title} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
              <Typography
                component="h3"
                sx={{
                  fontWeight: 800,
                  fontSize: 16,
                  color: NAVY,
                  mb: 2,
                  lineHeight: 1.4,
                }}
              >
                {title}
              </Typography>
              <Stack spacing={1.25} sx={{ alignItems: 'flex-start' }}>
                {links.map(([label, to]) => (
                  <SiteLink key={label} label={label} to={to} sx={{ fontSize: 14.5 }} />
                ))}
              </Stack>
            </Box>
          ))}
        </Box>

        <Divider sx={{ my: 4 }} />

        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          sx={{ justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'center' } }}
        >
          <Typography variant="body2" color="text.secondary">
            © ۲۰۲۶ Tribe. بهتر، با هم.
          </Typography>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
            <SiteLink label="حریم خصوصی" to="/privacy" sx={{ fontSize: 13.5 }} />
            <Typography variant="body2" color="text.secondary">·</Typography>
            <SiteLink label="قوانین استفاده" to="/terms" sx={{ fontSize: 13.5 }} />
          </Stack>
        </Stack>
      </Container>
    </Box>
  );
}
