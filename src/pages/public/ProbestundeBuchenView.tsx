import { useEffect, useRef, type ReactNode } from 'react';
import { IconLoader2, IconMusic } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { tx } from '@/i18n';
import { formatDate } from '@/lib/formatters';
import { useProbestundeBuchenPage } from '@/lib/journey/pages/ProbestundeBuchen';
import { Bound } from '@/components/blocks/Bound';
import { ChoiceGroup } from '@/components/blocks/ChoiceGroup';
import { Field } from '@/components/blocks/Field';
import { FieldErrorSummary } from '@/components/blocks/FieldErrorSummary';
import { SuccessCard } from '@/components/blocks/SuccessStep';
import { PublicShell } from '@/components/PublicShell';
import { CustomSlot } from '@/components/public/CustomSlot';

const SLUG = 'probestunde-buchen';

export default function ProbestundeBuchenView() {
  const page = useProbestundeBuchenPage();
  const e = page.entry;
  const thanksRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (page.state === 'sent') thanksRef.current?.focus?.();
  }, [page.state]);

  if (page.state === 'loading') return <PublicShell loading />;
  if (page.state === 'unavailable') {
    return (
      <PublicShell>
        <div className="flex flex-col items-start gap-3" role="alert">
          <p className="text-sm">{tx('Die Seite konnte gerade nicht geladen werden.')}</p>
          <Button type="button" variant="outline" className="min-h-11" onClick={page.retry}>{tx('Erneut versuchen')}</Button>
        </div>
      </PublicShell>
    );
  }
  if (page.state === 'missing-link') {
    return (
      <PublicShell>
        <p className="text-sm" role="alert" data-public-link-invalid="">
          {tx('Dieser Link ist nicht mehr gültig. Bitte öffne den Link oder QR-Code, den du bekommen hast.')}
        </p>
      </PublicShell>
    );
  }

  const zeiten = page.lists.probestundenzeiten;
  const ferien = page.lists.ferien_und_feiertage;

  const blocks = (place: 'before' | 'after'): ReactNode =>
    e.displayBlocks.filter(b => b.place === place).map(b => (
      <CustomSlot key={b.contract.id} slot={`${SLUG}/${b.contract.id}`} contract={b.contract} fallback={null} />
    ));

  const ferienBox = ferien && ferien.records.length > 0 ? (
    <section className="flex flex-col gap-2 rounded-2xl border border-border bg-muted/40 p-4" data-page-list="ferien_und_feiertage">
      <h2 className="text-base font-semibold">{tx('Nicht verfügbar: Ferien und Feiertage')}</h2>
      <ul className="flex flex-col gap-1 text-sm">
        {ferien.records.map(r => (
          <li key={r.id} className="flex flex-wrap justify-between gap-2">
            <span>{ferien.text(r, 'bezeichnung')}</span>
            <span className="text-[var(--text-subtle)]">{formatDate(ferien.text(r, 'beginn'))} – {formatDate(ferien.text(r, 'ende'))}</span>
          </li>
        ))}
      </ul>
    </section>
  ) : null;

  const zeitenBox = zeiten && zeiten.records.length > 0 ? (
    <details className="rounded-2xl border border-border p-4 text-sm" data-page-list="probestundenzeiten">
      <summary className="min-h-11 cursor-pointer py-2 font-semibold">{tx('Feste Probestundenzeiten (30 Minuten)')}</summary>
      <ul className="mt-2 flex flex-col gap-1">
        {zeiten.records.map(r => (
          <li key={r.id} className="flex flex-wrap justify-between gap-2">
            <span>{zeiten.text(r, 'lehrkraft')}</span>
            <span className="text-[var(--text-subtle)]">{zeiten.text(r, 'wochentag')}, {zeiten.text(r, 'startzeit')}</span>
          </li>
        ))}
      </ul>
    </details>
  ) : null;

  let body: ReactNode;
  if (e.uncertain && page.state !== 'sent') {
    body = (
      <div className="flex flex-col items-start gap-3" role="alert">
        <p className="text-sm">{e.uncertain}</p>
        <Button type="button" variant="outline" className="min-h-11" onClick={page.retry}>{tx('Neu laden')}</Button>
      </div>
    );
  } else if (page.state === 'empty') {
    body = (
      <div className="flex flex-col items-start gap-3">
        <p className="text-sm text-muted-foreground">{tx('Gerade sind keine Probestunden buchbar. Schau später noch einmal vorbei.')}</p>
        <Button type="button" variant="outline" className="min-h-11" onClick={page.retry}>{tx('Neu laden')}</Button>
      </div>
    );
  } else if (page.state === 'sent') {
    body = (
      <SuccessCard focusRef={thanksRef} tabIndex={-1} className="outline-none" role="status"
        heading={tx('Danke — deine Probestunde ist gebucht.')}
        rows={e.sent.map(row => ({ key: row.key, label: row.label, value: row.value }))}
        actions={(
          <Button type="button" variant="outline" className="min-h-11" onClick={e.another} data-journey-again="">
            {tx('Weitere Probestunde buchen')}
          </Button>
        )}>
        {e.code ? (
          <p className="text-sm">{tx('Dein Kürzel')}: <span className="rounded-md bg-muted px-2 py-0.5 font-mono font-semibold tracking-widest">{e.code}</span></p>
        ) : null}
      </SuccessCard>
    );
  } else {
    const draw = (k: string): ReactNode => {
      if (!e.fields.includes(k)) return null;
      const fb = e.fieldBlock(k);
      const pk = e.pickOf(k);
      const kind = e.form.rules[k]?.kind;
      const wide = fb !== null || pk !== null || kind === 'textarea' || kind === 'lookup' || kind === 'bool' || k === 'termin';
      const drawn: ReactNode = pk ? (
        <Field form={e.form} name={k} className="sm:col-span-2">
          <ChoiceGroup id={pk.id} value={pk.value} onChange={pk.onChange} invalid={pk.invalid} options={pk.options} required={pk.required ?? true} />
          {pk.note ? <p className="mt-1 text-sm text-[var(--text-subtle)]">{pk.note}</p> : null}
        </Field>
      ) : (
        <Bound form={e.form} name={k} rows={4} className={wide ? 'sm:col-span-2' : undefined} />
      );
      return fb
        ? <div key={k} className="sm:col-span-2"><CustomSlot slot={`${SLUG}/${fb.id}`} contract={fb} fallback={drawn} /></div>
        : <div key={k} className={wide ? 'sm:col-span-2' : undefined}>{drawn}</div>;
    };
    const group = (title: string, keys: string[]): ReactNode => {
      const shown = keys.filter(k => e.fields.includes(k));
      if (shown.length === 0) return null;
      return (
        <section className="flex flex-col gap-3">
          <h2 className="text-base font-semibold">{title}</h2>
          <div className="grid gap-3 sm:grid-cols-2">{shown.map(draw)}</div>
        </section>
      );
    };
    const known = ['instrument', 'lehrkraft', 'termin', 'schueler_vorname', 'schueler_nachname', 'geburtsdatum', 'vorkenntnisse', 'bisher_gespielt', 'email', 'telefon', 'eb_vorname', 'eb_nachname', 'einverstaendnis'];
    const rest = e.fields.filter(k => !known.includes(k));
    body = (
      <div className="flex flex-col gap-6">
        {blocks('before')}
        <form onSubmit={ev => { void e.send(ev); }} noValidate className="flex flex-col gap-6" data-entry-state="form">
          {group(tx('1 · Instrument, Lehrkraft und Termin'), ['instrument', 'lehrkraft', 'termin'])}
          {group(tx('2 · Über den Schüler'), ['schueler_vorname', 'schueler_nachname', 'geburtsdatum', 'vorkenntnisse', 'bisher_gespielt'])}
          {group(tx('3 · Erziehungsberechtigte'), ['eb_vorname', 'eb_nachname', 'einverstaendnis'])}
          {group(tx('4 · So erreichen wir dich'), ['email', 'telefon'])}
          {rest.length > 0 ? group(tx('Weitere Angaben'), rest) : null}
          {e.tried ? <FieldErrorSummary forms={[e.form]} /> : null}
          {e.submit.offline ? (
            <p role="status" className="rounded-xl bg-muted px-3 py-2 text-sm">{tx('Keine Verbindung — deine Eingaben sind gesichert. Sobald das Netz wieder da ist, senden wir sie automatisch.')}</p>
          ) : e.submit.limited ? (
            <p role="status" className="rounded-xl bg-muted px-3 py-2 text-sm">{tx('Gerade sind viele gleichzeitig hier — wir senden gleich noch einmal.')}</p>
          ) : e.submit.error ? (
            <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">{e.submit.error.message}</p>
          ) : null}
          <div>
            <Button type="submit" disabled={e.submit.submitting} className="min-h-11 w-full sm:w-auto" data-journey-confirm="">
              {e.submit.submitting ? <IconLoader2 size={16} stroke={1.5} className="mr-2 animate-spin" aria-hidden="true" /> : <IconMusic size={16} stroke={1.5} className="mr-2" aria-hidden="true" />}
              {e.submit.submitting ? tx('Wird gesendet …') : tx('Probestunde buchen')}
            </Button>
          </div>
        </form>
        {ferienBox}
        {zeitenBox}
        {blocks('after')}
      </div>
    );
  }

  return (
    <PublicShell title={page.heading} description={page.lead || undefined}>
      {body}
    </PublicShell>
  );
}
