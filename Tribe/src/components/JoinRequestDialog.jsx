import { ProjectImage } from "./ProjectImage";
import { useState } from "react";
import { Link as RouterLink } from "react-router";
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, TextField } from "@mui/material";

import { createJoinRequest } from "../services/membershipService";
import { fa } from "../utils/fa";

const MAX = 300;

function JoinRequestDialog({ project, open, onClose, onSent }) {
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [needsProfile, setNeedsProfile] = useState(false);

  function handleClose() {
    if (sending) return;
    setMessage("");
    setError("");
    setNeedsProfile(false);
    onClose();
  }

  async function send() {
    if (sending) return;
    setSending(true);
    setError("");
    setNeedsProfile(false);
    try {
      await createJoinRequest(project.id, message);
      setMessage("");
      setError("");
      setNeedsProfile(false);
      onSent();
    } catch (e) {
      setError(e.message || "ارسال درخواست انجام نشد. لطفاً دوباره تلاش کنید.");
      setNeedsProfile(Boolean(e?.profileIncomplete));
    } finally {
      setSending(false);
    }
  }

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ fontWeight: 700 }}>پیوستن به {project.title}</DialogTitle>
      <DialogContent>
        <ProjectImage project={project} src={project.image} title={project.title} sx={{ height: 140, mb: 2 }} />
        <DialogContentText sx={{ mb: 1 }}>مالک پروژه درخواست شما را بررسی می‌کند.</DialogContentText>
        {error && (
          <Alert
            severity="error"
            sx={{ mb: 2 }}
            action={
              needsProfile ? (
                <Button color="inherit" size="small" component={RouterLink} to="/profile">
                  تکمیل پروفایل
                </Button>
              ) : null
            }
          >
            {error}
          </Alert>
        )}
        <TextField
          autoFocus
          fullWidth
          multiline
          minRows={3}
          margin="dense"
          placeholder="یک پیام کوتاه بنویسید (اختیاری)"
          value={message}
          onChange={(e) => setMessage(e.target.value.slice(0, MAX))}
          helperText={message.length > 240 ? `${fa(message.length)}/${fa(MAX)}` : " "}
        />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={handleClose} disabled={sending}>انصراف</Button>
        <Button variant="contained" onClick={send} disabled={sending}>ارسال درخواست</Button>
      </DialogActions>
    </Dialog>
  );
}

export default JoinRequestDialog;
