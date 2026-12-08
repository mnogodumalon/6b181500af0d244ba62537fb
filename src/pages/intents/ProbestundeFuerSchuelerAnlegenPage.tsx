/**
 * Probestunde für Schüler anlegen — 3-Schritt-Wizard.
 * Steps: 1) Instrument wählen → 2) Lehrkraft wählen (aktiv, unterrichtet das Instrument) → 3) Prüfen & anlegen.
 * Reads: lehrkraefte (via flow hook). Writes: probestunden (nur `lehrkraft` laut Schreibliste).
 * Composes: IntentWizardShell, ChoiceGroup, EntitySelectStep, StepNav, SummaryStep, SuccessStep.
 * Hinweis: Termin, Schülerangaben und Erziehungsberechtigte gehören laut Plan anderen Abläufen/Werkzeugen
 * und werden hier bewusst nicht geschrieben.
 */
import { useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { ChoiceGroup } from '@/components/blocks/ChoiceGroup';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText, fieldLookups, optionsOf } from '@/lib/journey';
import { useProbestundeFuerSchuelerAnlegenFlow } from '@/lib/journey/flows/ProbestundeFuerSchuelerAnlegen';
import { tx } from '@/i18n';

export default function ProbestundeFuerSchuelerAnlegenPage() {
  const [step, setStep] = useState(1);
  const [instrument, setInstrument] = useState<string | null>(null);

  const flow = useProbestundeFuerSchuelerAnlegenFlow({
    steps: { lehrkraft: 2 },
    items: {
      lehrkraft: r => ({
        id: r.id,
        title: `${fieldText(r, 'vorname')} ${fieldText(r, 'nachname')}`.trim(),
        subtitle: fieldLookups(r, 'instrumente').map(l => l.label).join(', '),
      }),
    },
    where: {
      lehrkraft: r => !instrument || fieldLookups(r, 'instrumente').some(l => l.key === instrument),
    },
  });

  const options = optionsOf('probestunden', 'instrument');

  return (
    <IntentWizardShell
      title={tx('Probestunde anlegen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Eine kostenlose Probestunde für einen Schüler buchen.'),
        needs: [tx('Instrument'), tx('Lehrkraft')],
      }}
    >
      <WizardStep label={tx('Instrument')} description={tx('Welches Instrument möchte der Schüler ausprobieren?')}>
        <div className="space-y-4">
          <ChoiceGroup
            id="probestunde-instrument"
            value={instrument}
            onChange={key => setInstrument(key)}
            options={options}
            required
            invalid={false}
          />
          <StepNav
            onNext={() => (instrument ? true : tx('Bitte ein Instrument wählen.'))}
            nextStepLabel={tx('Lehrkraft')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Lehrkraft')} description={tx('Aktive Lehrkräfte, die dieses Instrument unterrichten.')}>
        {instrument ? (
          <div className="space-y-4">
            <EntitySelectStep
              {...flow.picks.lehrkraft.select}
              {...flow.pick('lehrkraft')}
              searchPlaceholder={tx('Name suchen …')}
              emptyText={tx('Keine aktive Lehrkraft unterrichtet dieses Instrument.')}
            />
            <StepNav
              onBack={() => setStep(1)}
              onNext={() => flow.validateStep(2)}
              nextStepLabel={tx('Prüfen')}
            />
          </div>
        ) : (
          <StepNav onBack={() => setStep(1)} nextDisabled>
            {tx('Dieser Schritt braucht die Auswahl aus Schritt 1.')}
          </StepNav>
        )}
      </WizardStep>

      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            items={[{ key: 'instrument', label: tx('Instrument'), value: options.find(o => o.key === instrument)?.label ?? '—' }]}
            whatHappensNext={tx('Die Probestunde wird für die gewählte Lehrkraft angelegt.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          next={[{ label: tx('Zum Dashboard'), href: '#/' }]}
        />
      )}
    </IntentWizardShell>
  );
}
