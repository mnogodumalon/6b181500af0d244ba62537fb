import { useMemo, useState } from 'react';
import { format, parseISO, isValid } from 'date-fns';
import { IconCalendarPlus, IconBeach, IconClockPlus, IconMusic } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import type { EnrichedProbestunden } from '@/types/enriched';
import { LivingAppsService, extractRecordId } from '@/services/livingAppsService';
import { Button } from '@/components/ui/button';
import { DashboardGrid } from '@/components/DashboardGrid';
import { WorkList } from '@/components/WorkList';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { ResourceTimeline, type ResourceEvent, type ResourceGroup, type ResourceTone } from '@/components/widgets/ResourceTimeline';
import { useClock, gruss, namen, undoToast } from '@/lib/polish';
import { countOf } from '@/config/plan';
import { appLabel, dateFnsLocale, tx } from '@/i18n';

type Step = 'stattgefunden' | 'vertrag_gekommen';

const FLOW_HREF = '#/intents/probestunde-fuer-schueler-anlegen';

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { lehrkraefte, setProbestunden, fetchAll } = data;
  const clock = useClock();
  const [filter, setFilter] = useState<'all' | 'upcoming'>('all');

  const when = (p: { fields: { termin?: string } }): Date | null => {
    const d = p.fields.termin ? parseISO(p.fields.termin) : null;
    return d && isValid(d) ? d : null;
  };
  const isPast = (p: { fields: { termin?: string } }) => {
    const d = when(p);
    return !!d && d <= clock;
  };

  // The one write path: hero-less lists, overlay footer — optimistic + Undo.
  const mark = async (id: string, field: Step) => {
    setProbestunden(prev => prev.map(p => p.record_id === id ? { ...p, fields: { ...p.fields, [field]: true } } : p));
    try {
      await LivingAppsService.updateProbestundenEntry(id, { [field]: true });
      undoToast(field === 'stattgefunden' ? tx('Als stattgefunden markiert') : tx('Vertrag vermerkt'), async () => {
        setProbestunden(prev => prev.map(p => p.record_id === id ? { ...p, fields: { ...p.fields, [field]: false } } : p));
        try { await LivingAppsService.updateProbestundenEntry(id, { [field]: false }); } catch { fetchAll(); }
      });
    } catch {
      fetchAll();
    }
  };

  const nextStep = (p: EnrichedProbestunden): Step | null => {
    if (!p.fields.stattgefunden && isPast(p)) return 'stattgefunden';
    if (p.fields.stattgefunden && !p.fields.vertrag_gekommen) return 'vertrag_gekommen';
    return null;
  };

  const crud = useEntityCrud(data, {
    footer: top => {
      if (top.type !== 'probestunden') return undefined;
      const step = nextStep(top.record);
      if (!step) return undefined;
      return {
        label: step === 'stattgefunden' ? tx('Hat stattgefunden') : tx('Vertrag ist zustande gekommen'),
        onClick: () => { void mark(top.record.record_id, step); },
      };
    },
  });
  const enrichedProbestunden = crud.enriched.probestunden;

  const byTime = (a: EnrichedProbestunden, b: EnrichedProbestunden) => (a.fields.termin ?? '').localeCompare(b.fields.termin ?? '');
  const kid = (p: EnrichedProbestunden) => `${p.fields.schueler_vorname ?? ''} ${p.fields.schueler_nachname ?? ''}`.trim();
  const stamp = (p: EnrichedProbestunden) => {
    const d = when(p);
    return d ? format(d, 'EEE dd.MM. HH:mm', { locale: dateFnsLocale() }) : '';
  };
  const open = (id: string) => {
    const r = enrichedProbestunden.find(p => p.record_id === id);
    if (r) crud.probestunden.openDetail(r);
  };

  const unmarked = useMemo(
    () => enrichedProbestunden.filter(p => !p.fields.stattgefunden && isPast(p)).sort(byTime),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [enrichedProbestunden, clock],
  );
  const upcoming = useMemo(
    () => enrichedProbestunden.filter(p => !p.fields.stattgefunden && !isPast(p)).sort(byTime),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [enrichedProbestunden, clock],
  );
  const awaitingContract = useMemo(
    () => enrichedProbestunden.filter(p => p.fields.stattgefunden && !p.fields.vertrag_gekommen).sort(byTime),
    [enrichedProbestunden],
  );
  const held = enrichedProbestunden.filter(p => p.fields.stattgefunden).length;
  const contracts = enrichedProbestunden.filter(p => p.fields.vertrag_gekommen).length;

  const groups = useMemo<ResourceGroup[]>(
    () => lehrkraefte
      .filter(l => l.fields.aktiv !== false || enrichedProbestunden.some(p => extractRecordId(p.fields.lehrkraft) === l.record_id))
      .map(l => ({ key: l.record_id, label: `${l.fields.vorname ?? ''} ${l.fields.nachname ?? ''}`.trim() }))
      .sort((a, b) => (a.label ?? '').localeCompare(b.label ?? '')),
    [lehrkraefte, enrichedProbestunden],
  );

  const events = useMemo<ResourceEvent[]>(() => {
    const src = filter === 'upcoming' ? upcoming : enrichedProbestunden;
    return src.flatMap(p => {
      const d = when(p);
      if (!d || !p.fields.termin) return [];
      let tone: ResourceTone = 'default';
      if (p.fields.vertrag_gekommen) tone = 'success';
      else if (p.fields.stattgefunden) tone = 'primary';
      else if (d <= clock) tone = 'warning';
      return [{
        id: `probestunde:${p.record_id}`,
        start: p.fields.termin.slice(0, 16),
        title: kid(p) || tx('Probestunde'),
        subtitle: `${format(d, 'HH:mm')} · ${p.fields.instrument?.label ?? ''}`,
        tone,
        group: extractRecordId(p.fields.lehrkraft) ?? '',
      }];
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, upcoming, enrichedProbestunden, clock]);

  const next3 = upcoming.slice(0, 2).map(p => kid(p).split(' ')[0] ?? '');
  const context = enrichedProbestunden.length === 0
    ? tx('Noch keine Probestunden gebucht — sobald jemand online bucht, erscheint sie hier.')
    : unmarked.length > 0
      ? tx`Bei ${namen(unmarked.map(p => kid(p)))} fehlt noch die Markierung, ob die Probestunde stattfand.`
      : upcoming.length > 0
        ? tx`Als Nächstes kommen ${namen(next3)} zur Probestunde.`
        : awaitingContract.length > 0
          ? tx`Bei ${namen(awaitingContract.map(p => kid(p)))} ist noch offen, ob ein Vertrag zustande kam.`
          : tx('Alles markiert — keine offenen Probestunden.');

  const nextOpen = upcoming[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{gruss(clock)}</h1>
          <p className="text-sm text-muted-foreground">{context}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm">
            <a href={FLOW_HREF}><IconCalendarPlus size={16} className="shrink-0" /><span>{tx('Probestunde anlegen')}</span></a>
          </Button>
          {crud.probestundenzeiten.canWrite && (
            <Button size="sm" variant="outline" onClick={() => crud.probestundenzeiten.openCreate({})}>
              <IconClockPlus size={16} className="shrink-0" /><span>{tx('Zeit pflegen')}</span>
            </Button>
          )}
          {crud.ferienUndFeiertage.canWrite && (
            <Button size="sm" variant="outline" onClick={() => crud.ferienUndFeiertage.openCreate({})}>
              <IconBeach size={16} className="shrink-0" /><span>{tx('Ferien eintragen')}</span>
            </Button>
          )}
        </div>
      </div>

      <DashboardGrid
        variant="wide"
        kpis={
          <StatStrip>
            <StatStripItem
              title={tx('Anstehend')}
              value={upcoming.length}
              icon={<IconMusic size={18} className="text-muted-foreground" />}
              onClick={() => setFilter(f => (f === 'upcoming' ? 'all' : 'upcoming'))}
              active={filter === 'upcoming'}
            />
            <StatStripItem
              title={tx('Vertrag nach Probestunde')}
              value={held === 0 ? tx('noch offen') : `${contracts} / ${held}`}
              tone={contracts > 0 ? 'success' : 'default'}
            />
          </StatStrip>
        }
        primary={
          <ResourceTimeline
            axis="day"
            groups={groups}
            events={events}
            locale={dateFnsLocale()}
            onEventClick={ev => open(ev.id.split(':')[1] ?? '')}
            onEmptyClick={crud.probestunden.canWrite ? (date, group) => {
              crud.probestunden.openCreate({ termin: format(date, "yyyy-MM-dd'T'09:00"), lehrkraft: group });
            } : undefined}
          />
        }
        aside={
          <>
            <WorkList
              title={tx('Vergangen, noch nicht markiert')}
              items={unmarked.map(p => ({
                id: p.record_id,
                title: kid(p),
                secondLine: <><span className="font-medium text-amber-600">{stamp(p)}</span><span className="text-muted-foreground"> · {p.lehrkraftName} · {p.fields.instrument?.label}</span></>,
                action: { label: tx('✓ Stattgefunden'), onClick: () => { void mark(p.record_id, 'stattgefunden'); } },
              }))}
              onItemClick={open}
              empty={{ text: nextOpen ? tx`Alles markiert — nächste Probestunde: ${kid(nextOpen)}, ${stamp(nextOpen)}` : tx('Alles markiert.') }}
            />
            <WorkList
              title={tx('Stattgefunden — Vertrag offen')}
              items={awaitingContract.map(p => ({
                id: p.record_id,
                title: kid(p),
                secondLine: <span className="text-muted-foreground">{stamp(p)} · {p.lehrkraftName}</span>,
                action: { label: tx('✓ Vertrag'), onClick: () => { void mark(p.record_id, 'vertrag_gekommen'); } },
              }))}
              onItemClick={open}
              empty={{ text: tx('Keine offenen Vertragsentscheidungen.') }}
            />
            <WorkList
              title={tx`Anstehend: ${countOf('probestunden', upcoming.length, appLabel('probestunden'))}`}
              items={upcoming.map(p => ({
                id: p.record_id,
                title: kid(p),
                secondLine: <span className="text-muted-foreground">{stamp(p)} · {p.lehrkraftName} · {p.fields.instrument?.label}</span>,
              }))}
              onItemClick={open}
              empty={{ text: tx('Keine anstehenden Probestunden.'), action: { label: tx('Probestunde anlegen'), onClick: () => { window.location.hash = FLOW_HREF.slice(1); } } }}
            />
          </>
        }
      />
      {crud.surfaces}
    </div>
  );
}
