// hero-path R1.1, R1.7, R2.3 to R2.8 (task 3.2): the hero path. It holds the country and the route as state of
// their own, so switching language or country never resets the ritual session (i18n.md rule 4). The session is
// created once here and handed to RitualApp. It adds no main and no h1 (the shell has them, foundation R13.1).
import { getPack, type CountryCode } from '@clawback/packs';
import { Button, Notice } from '@clawback/ui-kit';
import { useMemo, useState } from 'react';
import { chooseScreen, type Route } from './app-screen';
import { countryOptions } from './country/country-list';
import { CountryPreview } from './country/country-preview';
import { PauseGate } from './gate/pause-gate';
import { pauseVerdict, type PauseRuleId, type PauseVerdict } from './gate/pause-check';
import { PauseCheck } from './gate/pause-check-screen';
import type { AppLocale, Translate } from './i18n/translate';
import { browserStorage } from './ritual/browser-storage';
import type { RitualContext } from './ritual/ritual-context';
import { RitualApp } from './ritual/ritual-app';
import { StartScreen } from './ritual/start-screen';
import { useSession } from './ritual/use-session';

export function HeroApp({
  t,
  locale,
  context,
}: {
  readonly t: Translate;
  readonly locale: AppLocale;
  readonly context: RitualContext;
}) {
  const [country, setCountry] = useState<CountryCode>('IN');
  const [route, setRoute] = useState<Route>('gate');
  const [ticked, setTicked] = useState<readonly PauseRuleId[]>([]);
  const [result, setResult] = useState<PauseVerdict | null>(null);
  const options = useMemo(() => countryOptions(), []);
  // The browser storage is reached only when it is used, so rendering never touches `window`.
  const storage = useMemo(
    () =>
      browserStorage({
        get localStorage() {
          return window.localStorage;
        },
      }),
    [],
  );
  const controller = useSession(context.init, storage);

  const fullFlow = options.find((option) => option.code === country)?.full ?? false;
  const screen = chooseScreen({ fullFlow, opened: controller.view.opened, route });
  const previewPack = useMemo(() => (fullFlow ? null : getPack(country)), [fullFlow, country]);

  const backToIndia = () => {
    setCountry('IN');
    setRoute('gate');
  };

  if (screen === 'preview') {
    if (previewPack?.ok === true) {
      return (
        <CountryPreview
          t={t}
          locale={locale}
          pack={previewPack.value}
          country={country}
          options={options}
          onCountry={setCountry}
          onBack={backToIndia}
        />
      );
    }
    return (
      <Notice>
        <p>{t('ritual.error.generic')}</p>
        <Button variant="secondary" onClick={backToIndia}>
          {t('preview.back')}
        </Button>
      </Notice>
    );
  }

  return (
    <RitualApp
      t={t}
      locale={locale}
      context={context}
      controller={controller}
      preOpen={(send) => {
        if (route === 'check') {
          return (
            <PauseCheck
              t={t}
              ticked={ticked}
              onToggle={(id) => {
                setResult(null);
                setTicked((previous) =>
                  previous.includes(id)
                    ? previous.filter((item) => item !== id)
                    : [...previous, id],
                );
              }}
              result={result}
              onCheck={() => {
                setResult(pauseVerdict(ticked));
              }}
              onBack={() => {
                setResult(null);
                setRoute('gate');
              }}
            />
          );
        }
        if (route === 'ritual-start') {
          return (
            <StartScreen
              t={t}
              onStart={() => {
                send({ type: 'open' });
              }}
            />
          );
        }
        return (
          <PauseGate
            t={t}
            country={country}
            options={options}
            onCountry={setCountry}
            onYes={() => {
              setRoute('ritual-start');
            }}
            onNo={() => {
              setRoute('check');
            }}
          />
        );
      }}
    />
  );
}
