import DeepAlert, { type AlertOptions } from 'deep-alert';
const o: AlertOptions = { type: 'success', title: 'x', look: 'glass', onConfirm: async v => ({ title: v ?? '' }) };
const { ok, reason } = await DeepAlert.alert(o);
const n: number = await DeepAlert.promise(Promise.resolve(3), { loading: 'a', success: x => `${x.toFixed()}`, error: 'c' });
DeepAlert.config({ lang: 'en', text: { ok: 'Dale' } });
// @ts-expect-error estilo inexistente
DeepAlert.alert({ look: 'otro' });
export { ok, reason, n };
