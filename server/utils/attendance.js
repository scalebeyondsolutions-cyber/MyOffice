/**
 * Parse HH:MM (24-hour) to total minutes from midnight.
 */
function toMinutes(timeStr) {
  if (!timeStr || typeof timeStr !== 'string') return null;
  const parts = timeStr.trim().split(':');
  if (parts.length < 2) return null;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

/**
 * Calculate attendance remark, late flag, and early flag.
 * Default shift: 09:00 to 16:00 (04:00 PM) = 7 hours (420 mins).
 * - Absent => 'Absent'
 * - OD => 'On Duty'
 * - Present:
 *   - Duration < 4.5 hours (270 mins) => 'Half Day', else 'Full Day'
 *   - in_time > 09:15 (555 mins) => 'Late Attendance'
 *   - out_time < 15:45 (945 mins) => 'Early Attendance'
 */
export function computeAttendanceRemarks(status, inTime, outTime) {
  const normalized = (status || 'Present').trim();
  if (normalized === 'Absent') {
    return { remark: 'Absent', is_late: 0, is_early: 0 };
  }
  if (normalized === 'OD') {
    return { remark: 'On Duty', is_late: 0, is_early: 0 };
  }

  const inMins = toMinutes(inTime || '09:00');
  const outMins = toMinutes(outTime || '16:00');

  const isLate = inMins !== null && inMins > 9 * 60 + 15 ? 1 : 0;
  const isEarly = outMins !== null && outMins < 15 * 60 + 45 ? 1 : 0;

  let durationLabel = 'Full Day';
  if (inMins !== null && outMins !== null && outMins > inMins) {
    const duration = outMins - inMins;
    if (duration < 270) {
      durationLabel = 'Half Day';
    }
  }

  const parts = [durationLabel];
  if (isLate) parts.push('Late Attendance');
  if (isEarly) parts.push('Early Attendance');

  return {
    remark: parts.join(', '),
    is_late: isLate,
    is_early: isEarly,
  };
}

export function currentTimeHHMM() {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function todayYYYYMMDD() {
  return new Date().toISOString().slice(0, 10);
}
