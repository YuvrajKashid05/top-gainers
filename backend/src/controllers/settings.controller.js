import { getSettings, updateSettings } from '../services/settings.service.js';
import { invalidateMarketCache } from '../services/market.service.js';

export async function getSettingsController(_req, res) {
  return res.json({ success: true, settings: await getSettings() });
}
export async function putSettingsController(req, res) {
  const settings = await updateSettings(req.validated.body);
  invalidateMarketCache();
  return res.json({
    success: true,
    settings,
    message: 'Settings saved. The new values will be used by the next refresh.',
  });
}
