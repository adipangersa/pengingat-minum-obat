'use strict';
/* Jembatan ke fitur native Android (Capacitor). Di browser biasa semua fungsi ini tidak aktif. */
const Native = (() => {
  const C = window.Capacitor;
  const isNative = !!(C && C.isNativePlatform && C.isNativePlatform());
  const P = isNative ? C.Plugins : {};
  const LN = P.LocalNotifications, FS = P.Filesystem, SH = P.Share;
  const api = { isNative, perm: { display: 'prompt', exact: 'unknown' } };
  if (!isNative) return api;

  api.init = async onTaken => {
    try {
      await LN.createChannel({ id: 'obat', name: 'Pengingat obat & jurnal', description: 'Alarm waktu minum obat dan isi jurnal', importance: 5, visibility: 1, vibration: true, lights: true });
      await LN.registerActionTypes({ types: [{ id: 'DOSE', actions: [{ id: 'taken', title: 'Sudah minum', foreground: true }] }] });
      LN.addListener('localNotificationActionPerformed', ev => {
        const keys = (ev.notification && ev.notification.extra && ev.notification.extra.keys) || [];
        if (ev.actionId === 'taken' && keys.length) onTaken(keys);
      });
    } catch (e) { console.warn('native init', e); }
    return api.refreshPerm();
  };
  api.refreshPerm = async () => {
    try { api.perm.display = (await LN.checkPermissions()).display; } catch (e) { }
    try { api.perm.exact = (await LN.checkExactNotificationSetting()).exact_alarm; } catch (e) { api.perm.exact = 'granted'; }
    return api.perm;
  };
  api.requestPerm = async () => { try { await LN.requestPermissions(); } catch (e) { } return api.refreshPerm(); };
  api.openExactSettings = async () => { try { await LN.changeExactNotificationSetting(); } catch (e) { } return api.refreshPerm(); };

  // Ganti seluruh jadwal notifikasi dengan daftar baru: [{id, at:Date, title, body, keys:[...]}]
  let chain = Promise.resolve();
  api.replaceAll = list => chain = chain.then(async () => {
    try {
      if (api.perm.display !== 'granted') return;
      const pend = await LN.getPending();
      if (pend.notifications.length) await LN.cancel({ notifications: pend.notifications.map(n => ({ id: n.id })) });
      if (!list.length) return;
      await LN.schedule({ notifications: list.map(n => ({
        id: n.id, title: n.title, body: n.body, channelId: 'obat', smallIcon: 'ic_stat_icon',
        schedule: { at: n.at, allowWhileIdle: true },
        actionTypeId: n.keys && n.keys.length ? 'DOSE' : undefined, extra: { keys: n.keys || [] },
      })) });
    } catch (e) { console.warn('schedule', e); }
  });

  api.saveFile = async (name, text, mime) => {
    const w = await FS.writeFile({ path: name, data: text, directory: 'CACHE', encoding: 'utf8' });
    await SH.share({ title: name, files: [w.uri], dialogTitle: 'Simpan / bagikan ' + name });
  };
  api.shareText = async (title, text) => { await SH.share({ title, text, dialogTitle: title }); };
  return api;
})();
