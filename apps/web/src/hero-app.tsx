// hero-path R1.1, R1.7, R2.3 to R2.8 (task 3.2): the hero path. It holds the country and the route as state of
// their own, so switching language or country never resets the ritual session (i18n.md rule 4). The session is
// created once here and handed to RitualApp. It adds no main and no h1 (the shell has them, foundation R13.1).
// inclusive-ui R3.3, R6.1 to R6.4 (tasks 6.1, 6.2): focus moves to the new screen heading, and the preview error
// screen keeps the India helpline, Read aloud and one way back.
import { getPack, type CountryCode, type Pack } from '@clawback/packs';
import type { Helpline } from '@clawback/core';
import { Button } from '@clawback/ui-kit';
import { ArrowLeftIcon } from '@clawback/ui-kit/icons/arrow-left-icon';
import { useMemo, useState, type ReactNode } from 'react';
import { HeadingRefProvider, ScreenHeading } from './a11y/screen-heading';
import { useScreenFocus } from './a11y/use-screen-focus';
import { chooseScreen, type Route } from './app-screen';
import { CaseCard, incidentDateOf } from './case/case-card';
import { copyToBrowserClipboard } from './case/copy-port';
import { packetRows } from './case/packet-rows';
import { PacketScreen } from './case/packet-screen';
import { SealScreen } from './case/seal-screen';
import { sealView } from './case/seal-view';
import { runTamperDemo, type TamperDemo } from './case/tamper-copy';
import { countryOptions } from './country/country-list';
import { CountryPreview } from './country/country-preview';
import { PauseGate } from './gate/pause-gate';
import { pauseVerdict, type PauseRuleId, type PauseVerdict } from './gate/pause-check';
import { PauseCheck } from './gate/pause-check-screen';
import type { AppLocale, Translate } from './i18n/translate';
import { ReadAloud } from './read-aloud/read-aloud';
import { browserStorage } from './ritual/browser-storage';
import { HelplineBar } from './ritual/helpline-bar';
import type { RitualContext } from './ritual/ritual-context';
import { RitualApp } from './ritual/ritual-app';
import { StartScreen } from './ritual/start-screen';
import { useSession } from './ritual/use-session';

function PreviewError({
  t,
  helpline,
  pack,
  onBack,
}: {
  readonly t: Translate;
  readonly helpline: Helpline;
  readonly pack: Pack;
  readonly onBack: () => void;
}) {
  return (
    <>
      <section aria-labelledby="preview-error-title">
        <ScreenHeading id="preview-error-title">{t('preview.error.title')}</ScreenHeading>
        <ReadAloud t={t} screen={{ id: 'preview-error' }} />
        <p>{t('ritual.error.generic')}</p>
        <p>{t('preview.error.next')}</p>
        <Button variant="secondary" onClick={onBack} icon={<ArrowLeftIcon size={20} />}>
          {t('preview.back')}
        </Button>
      </section>
      <HelplineBar t={t} helpline={helpline} pack={pack} />
    </>
  );
}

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
  const [copied, setCopied] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [demo, setDemo] = useState<TamperDemo | null>(null);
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
  const screen = chooseScreen({
    fullFlow,
    opened: controller.view.opened,
    bound: controller.view.bound,
    route,
  });
  const previewPack = useMemo(() => (fullFlow ? null : getPack(country)), [fullFlow, country]);

  // One id per victim screen. A change moves focus to the new heading (the Check result keeps its screen id).
  const screenId =
    screen === 'preview'
      ? previewPack?.ok === true
        ? 'preview'
        : 'preview-error'
      : screen === 'card' || screen === 'packet' || screen === 'seal'
        ? screen
        : controller.view.opened
          ? controller.view.next === null
            ? 'finale'
            : `step:${controller.view.next.id}`
          : route;
  const headingRef = useScreenFocus(screenId, t);

  const backToIndia = () => {
    setCountry('IN');
    setRoute('gate');
  };

  let content: ReactNode;
  if (screen === 'preview') {
    content =
      previewPack?.ok === true ? (
        <CountryPreview
          t={t}
          locale={locale}
          pack={previewPack.value}
          country={country}
          options={options}
          onCountry={setCountry}
          onBack={backToIndia}
        />
      ) : (
        <PreviewError
          t={t}
          helpline={controller.view.helpline}
          pack={context.pack}
          onBack={backToIndia}
        />
      );
  } else if (screen === 'card') {
    content = (
      <CaseCard
        t={t}
        locale={locale}
        pack={context.pack}
        helpline={controller.view.helpline}
        nextStepId={controller.view.next?.id ?? null}
        incidentDate={incidentDateOf(controller.view.details)}
        onOpenPacket={() => {
          setCopied(null);
          setFailed(null);
          setRoute('packet');
        }}
        onOpenSeal={() => {
          setChecked(false);
          setDemo(null);
          setRoute('seal');
        }}
      />
    );
  } else if (screen === 'packet') {
    const rows = packetRows(context.pack, controller.view.details, controller.view.ackRef);
    content = (
      <PacketScreen
        t={t}
        pack={context.pack}
        helpline={controller.view.helpline}
        rows={rows}
        copied={copied}
        failed={failed}
        onCopy={(caseField) => {
          const row = rows.find((entry) => entry.caseField === caseField);
          if (row === undefined || row.value === null) return;
          void copyToBrowserClipboard(row.value).then((result) => {
            setCopied(result.ok ? caseField : null);
            setFailed(result.ok ? null : caseField);
          });
        }}
        onBack={() => {
          setRoute('card');
        }}
      />
    );
  } else if (screen === 'seal') {
    content = (
      <SealScreen
        t={t}
        pack={context.pack}
        helpline={controller.view.helpline}
        view={sealView(controller.session.log)}
        checked={checked}
        demo={demo}
        onCheck={() => {
          setChecked(true);
        }}
        onDemo={() => {
          setDemo(runTamperDemo(controller.session.log));
        }}
        onBack={() => {
          setRoute('card');
        }}
      />
    );
  } else {
    content = (
      <RitualApp
        t={t}
        locale={locale}
        context={context}
        controller={controller}
        onOpenCard={() => {
          setRoute('card');
        }}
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

  return <HeadingRefProvider value={headingRef}>{content}</HeadingRefProvider>;
}
