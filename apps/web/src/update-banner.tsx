// smoke-fixes R4.2 to R4.6 (D144 c): a small calm notice that a new version is ready, with a "Reload" button. It shows
// only when a new version is waiting, and the page reloads only when the person taps the button. It uses existing
// classes and token colours only, and sits above the footer, so the helpline bar is untouched.
import { useSyncExternalStore } from 'react';
import type { Translate } from './i18n/translate';
import { updateStore, type UpdateStore } from './update-ready';

export function UpdateBannerView({
  t,
  onReload,
}: {
  readonly t: Translate;
  readonly onReload: () => void;
}) {
  return (
    <section className="notice-box" role="status" data-testid="update-banner">
      <p>{t('app.update.message')}</p>
      <button type="button" className="button button-secondary" onClick={onReload}>
        {t('app.update.reload')}
      </button>
    </section>
  );
}

export function UpdateBanner({
  t,
  store = updateStore,
}: {
  readonly t: Translate;
  readonly store?: UpdateStore;
}) {
  const ready = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  if (!ready) return null;
  return (
    <UpdateBannerView
      t={t}
      onReload={() => {
        store.apply(navigator.serviceWorker, () => {
          window.location.reload();
        });
      }}
    />
  );
}
