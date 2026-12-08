import type { Probestunden, Lehrkraefte } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

export interface ProbestundenDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Probestunden;
  /** N:1-Ziel „Lehrkraefte": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  lehrkraefteList: Lehrkraefte[];
  /** Klick auf die Lehrkraefte-Relation → overlay.push auf dessen Detail. */
  onOpenLehrkraefte?: (record: Lehrkraefte) => void;
}

export function ProbestundenDetails({
  record,
  lehrkraefteList,
  onOpenLehrkraefte,
}: ProbestundenDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const lehrkraftTarget = lehrkraefteList.find(r => r.record_id === extractRecordId(record.fields.lehrkraft));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('probestunden', 'eb_nachname')} value={record.fields.eb_nachname} format="text" />
        <RecordField label={fieldLabel('probestunden', 'einverstaendnis')} value={record.fields.einverstaendnis} format="bool" />
        <RecordField label={fieldLabel('probestunden', 'stattgefunden')} value={record.fields.stattgefunden} format="bool" />
        <RecordField label={fieldLabel('probestunden', 'vertrag_gekommen')} value={record.fields.vertrag_gekommen} format="bool" />
        <RecordField label={fieldLabel('probestunden', 'instrument')} value={record.fields.instrument} format="pill" />
        <RecordField label={fieldLabel('probestunden', 'termin')} value={record.fields.termin} format="datetime" />
        <RecordField label={fieldLabel('probestunden', 'schueler_vorname')} value={record.fields.schueler_vorname} format="text" />
        <RecordField label={fieldLabel('probestunden', 'schueler_nachname')} value={record.fields.schueler_nachname} format="text" />
        <RecordField label={fieldLabel('probestunden', 'geburtsdatum')} value={record.fields.geburtsdatum} format="date" />
        <RecordField label={fieldLabel('probestunden', 'vorkenntnisse')} value={record.fields.vorkenntnisse} format="pill" />
        <RecordField label={fieldLabel('probestunden', 'bisher_gespielt')} value={record.fields.bisher_gespielt} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('probestunden', 'email')} value={record.fields.email} format="email" />
        <RecordField label={fieldLabel('probestunden', 'telefon')} value={record.fields.telefon} format="text" />
        <RecordField label={fieldLabel('probestunden', 'eb_vorname')} value={record.fields.eb_vorname} format="text" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={1}>
        <RecordRelation
          label={fieldLabel('probestunden', 'lehrkraft')}
          name={lehrkraftTarget ? (displayNameOf('lehrkraefte', lehrkraftTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[lehrkraftTarget?.fields.email].filter(Boolean).join(' · ') || undefined}
          onClick={lehrkraftTarget && onOpenLehrkraefte ? () => onOpenLehrkraefte!(lehrkraftTarget!) : undefined}
        />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.PROBESTUNDEN} recordId={record.record_id} readOnly={!perms.canWrite('probestunden')} />
    </>
  );
}
