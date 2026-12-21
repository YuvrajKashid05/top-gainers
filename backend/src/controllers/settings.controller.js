import { getSettings, updateSettings } from '../services/settings.service.js';
import { scheduleWithCurrentSettings } from '../jobs/scheduler.js';

export async function getSettingsController(_req, res) {
  return res.json({ success: true, settings: await getSettings() });
}
export async function putSettingsController(req, res) {
  const settings = await updateSettings(req.validated.body);
  scheduleWithCurrentSettings();
  return res.json({
    success: true,
    settings,
    message: 'Settings saved. The new values will be used by the next refresh.',
  });
}
