// hero-path R1.1, R1.7, R2.3 to R2.8 (task 3.2): the hero path. It holds the country and the route as state of
// their own, so switching language or country never resets the ritual session (i18n.md rule 4). The session is
// created once here and handed to RitualApp. It adds no main and no h1 (the shell has them, foundation R13.1).
// inclusive-ui R3.3, R6.1 to R6.4 (tasks 6.1, 6.2): focus moves to the new screen heading, and the preview error
// screen keeps the India helpline, Read aloud and one way back.
// F-046 (tech.md mobile budgets, judge-board R1.1 pattern): the screens after the Pause Gate come from a separate
// chunk (lazy-screens.tsx). Until it is ready the screen id is "loading", so focus moves to the real heading
// when it arrives; the 1930 call link is shown meanwhile, and a failed load shows the calm error with 1930.
import { getPack, type CountryCode, type Pack } from '@clawback/packs';
import type { Helpline } from '@clawback/core';
import { Button } from '@clawback/ui-kit';
import { ArrowLeftIcon } from '@clawback/ui-kit/icons/arrow-left-icon';
import { useMemo, useState, type ReactNode } from 'react';
import { HeadingRefProvider, ScreenHeading } from './a11y/screen-heading';
import { useScreenFocus } from './a11y/use-screen-focus';
import { chooseScreen, type Route } from './app-screen';
import type { TamperDemo } from './case/tamper-copy';
import { countryOptions } from './country/country-list';
import { PauseGate } from './gate/pause-gate';
import type { PauseRuleId, PauseVerdict } from './gate/pause-check';
import type { AppLocale, Translate } from './i18n/translate';
import { notReady, useAfterGate } from './lazy-screens';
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
  const after = useAfterGate();
  const screens = after.state.status === 'ready' ? after.state.screens : null;
  const needsAfterGate =
    screen === 'preview'
      ? previewPack?.ok === true
      : screen === 'card' || screen === 'packet' || screen === 'seal'
        ? true
        : controller.view.opened
          ? controller.view.next !== null
          : route === 'check';
  const pending = notReady(after.state, t, after.retry);

  // One id per victim screen. A change moves focus to the new heading (the Check result keeps its screen id).
  const screenId =
    needsAfterGate && screens === null
      ? after.state.status
      : screen === 'preview'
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
        screens === null ? (
          pending
        ) : (
          <screens.CountryPreview
            t={t}
            locale={locale}
            pack={previewPack.value}
            country={country}
            options={options}
            onCountry={setCountry}
            onBack={backToIndia}
          />
        )
      ) : (
        <PreviewError
          t={t}
          helpline={controller.view.helpline}
          pack={context.pack}
          onBack={backToIndia}
        />
      );
  } else if (screen === 'card') {
    content =
      screens === null ? (
        pending
      ) : (
        <screens.CardRoute
          t={t}
          locale={locale}
          pack={context.pack}
          helpline={controller.view.helpline}
          nextStepId={controller.view.next?.id ?? null}
          details={controller.view.details}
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
    content =
      screens === null ? (
        pending
      ) : (
        <screens.PacketRoute
          t={t}
          pack={context.pack}
          helpline={controller.view.helpline}
          details={controller.view.details}
          ackRef={controller.view.ackRef}
          copied={copied}
          failed={failed}
          onCopied={(copiedField, failedField) => {
            setCopied(copiedField);
            setFailed(failedField);
          }}
          onBack={() => {
            setRoute('card');
          }}
        />
      );
  } else if (screen === 'seal') {
    content =
      screens === null ? (
        pending
      ) : (
        <screens.SealRoute
          t={t}
          pack={context.pack}
          helpline={controller.view.helpline}
          log={controller.session.log}
          checked={checked}
          demo={demo}
          onCheck={() => {
            setChecked(true);
          }}
          onDemoResult={setDemo}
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
        {...(screens === null ? {} : { StepView: screens.StepScreen })}
        stepPending={pending}
        onOpenCard={() => {
          setRoute('card');
        }}
        preOpen={(send) => {
          if (route === 'check') {
            return screens === null ? (
              pending
            ) : (
              <screens.CheckRoute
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
                onResult={setResult}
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
