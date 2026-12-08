import type { Lehrkraefte, Probestundenzeiten, Probestunden } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf, displayPart } from '@/lib/journey/rules';

export interface LehrkraefteDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Lehrkraefte;
  /** 1:N „Probestundenzeiten" (lehrkraft): VOLLE Liste — der Block filtert auf diesen Record. */
  probestundenzeitenList: Probestundenzeiten[];
  /** Zeilen-Klick → overlay.push auf das Probestundenzeiten-Detail (nie der Edit-Dialog). */
  onOpenProbestundenzeiten: (record: Probestundenzeiten) => void;
  /** Kontextuelles „+": öffnet den Probestundenzeiten-Dialog mit diesem Record vorgesetzt. */
  onAddProbestundenzeiten?: () => void;
  /** 1:N „Probestunden" (lehrkraft): VOLLE Liste — der Block filtert auf diesen Record. */
  probestundenList: Probestunden[];
  /** Zeilen-Klick → overlay.push auf das Probestunden-Detail (nie der Edit-Dialog). */
  onOpenProbestunden: (record: Probestunden) => void;
  /** Kontextuelles „+": öffnet den Probestunden-Dialog mit diesem Record vorgesetzt. */
  onAddProbestunden?: () => void;
}

export function LehrkraefteDetails({
  record,
  probestundenzeitenList,
  onOpenProbestundenzeiten,
  onAddProbestundenzeiten,
  probestundenList,
  onOpenProbestunden,
  onAddProbestunden,
}: LehrkraefteDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('lehrkraefte', 'vorname')} value={record.fields.vorname} format="text" />
        <RecordField label={fieldLabel('lehrkraefte', 'nachname')} value={record.fields.nachname} format="text" />
        <RecordField label={fieldLabel('lehrkraefte', 'email')} value={record.fields.email} format="email" />
        <RecordField label={fieldLabel('lehrkraefte', 'instrumente')} value={Array.isArray(record.fields.instrumente) ? record.fields.instrumente.map((v: unknown) => (v && typeof v === 'object' && 'label' in v) ? (v as {label: unknown}).label : v).join(', ') : null} format="text" />
        <RecordField label={fieldLabel('lehrkraefte', 'aktiv')} value={record.fields.aktiv} format="bool" />
      </RecordSection>

      <SatelliteSection
        title={appLabel('probestundenzeiten')}
        items={probestundenzeitenList.filter(r => extractRecordId(r.fields.lehrkraft) === record.record_id)}
        map={r => ({ name: displayNameOf('probestundenzeiten', r.fields as Record<string, unknown>) || appLabel('probestundenzeiten'), meta: undefined })}
        onOpen={onOpenProbestundenzeiten}
        onAdd={onAddProbestundenzeiten}
        getKey={r => r.record_id}
      />

      <SatelliteSection
        title={appLabel('probestunden')}
        items={probestundenList.filter(r => extractRecordId(r.fields.lehrkraft) === record.record_id)}
        map={r => ({ name: displayNameOf('probestunden', r.fields as Record<string, unknown>) || appLabel('probestunden'), meta: displayPart(r.fields.termin) })}
        onOpen={onOpenProbestunden}
        onAdd={onAddProbestunden}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.LEHRKRAEFTE} recordId={record.record_id} readOnly={!perms.canWrite('lehrkraefte')} />
    </>
  );
}
