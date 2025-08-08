import React, { useMemo, useState } from "react";

// Calculateur de temps supplémentaire (Québec – CNESST)
// Hypothèses principales (peuvent être ajustées):
// - Seuil TS (heures sup.) par défaut: 40 h/semaine (LNT – CNESST)
// - Majoration: 1,5x du taux horaire
// - Les heures fériées NON travaillées ne comptent pas comme heures travaillées pour déclencher les heures sup.
// - Option pour secteurs avec seuils différents (ex.: vêtement 39h, gardiennage 44h, etc.)
// - Possibilité de compenser en temps (banque) au lieu de payer (toujours à 1,5x)
// - Ce composant n’est pas un avis juridique; certaines catégories d’emplois sont exclues.

export default function OvertimeCalculatorQC() {
  const [hourlyRate, setHourlyRate] = useState(25);
  const [hoursWorked, setHoursWorked] = useState(42);
  const [holidayHoursWorked, setHolidayHoursWorked] = useState(0); // heures TRAVAILLÉES durant un jour férié
  const [holidayHoursNotWorkedPaid, setHolidayHoursNotWorkedPaid] = useState(0); // heures PAYÉES fériées non travaillées (exclues du calcul TS)
  const [threshold, setThreshold] = useState(40);
  const [payInCash, setPayInCash] = useState(true); // sinon banque de repos 1,5x
  const [includePremiums, setIncludePremiums] = useState(false); // primes horaires (nuit, fin de semaine) ne sont pas majorées pour TS
  const [hourlyPremium, setHourlyPremium] = useState(0);

  const results = useMemo(() => {
    // Heures admissibles pour le décompte des TS: heures TRAVAILLÉES réelles
    // On exclut les heures fériées NON travaillées mais payées (holidayHoursNotWorkedPaid)
    const workedForTS = Math.max(0, hoursWorked); // on part des heures réellement travaillées

    // Seuil spécifique au secteur/entente
    const overtimeHours = Math.max(0, workedForTS - threshold);

    const regularHours = Math.max(0, Math.min(workedForTS, threshold));

    // Rémunération régulière (taux de base + primes horaires non majorées si on choisit de les inclure à l’affichage)
    const baseRegularPay = regularHours * hourlyRate;
    const premiumsRegularPay = includePremiums ? regularHours * hourlyPremium : 0;

    // Rémunération des heures supplémentaires: 1,5x taux HORAIRE de base (CNESST)
    const overtimeRate = hourlyRate * 1.5;
    const overtimePay = overtimeHours * overtimeRate;

    // Les primes horaires (nuit/week-end) ne sont pas majorées, mais restent payables au taux normal
    const premiumsOvertimePay = includePremiums ? overtimeHours * hourlyPremium : 0;

    const totalPayCash = baseRegularPay + premiumsRegularPay + overtimePay + premiumsOvertimePay;

    // Option « banque de temps »: on calcule plutôt les heures à créditer
    const bankedHours = overtimeHours * 1.5; // repos compensateur majoré

    // Informations contextuelles
    const notes: string[] = [];
    if (holidayHoursNotWorkedPaid > 0) {
      notes.push(
        "Les heures fériées non travaillées mais payées ne déclenchent pas de TS. Elles ne sont pas comptées comme heures travaillées."
      );
    }
    if (!payInCash) {
      notes.push(
        "Mode repos compensateur sélectionné : les heures sup. sont créditées à 1,5x au lieu d’être payées."
      );
    }

    return {
      workedForTS,
      regularHours,
      overtimeHours,
      overtimeRate,
      totalPayCash,
      bankedHours,
      premiumsRegularPay,
      premiumsOvertimePay,
      notes,
    };
  }, [hourlyRate, hoursWorked, holidayHoursNotWorkedPaid, threshold, includePremiums, hourlyPremium, payInCash]);

  return (
    <div className="min-h-screen w-full bg-gray-50 flex items-start justify-center p-6">
      <div className="w-full max-w-4xl bg-white rounded-2xl shadow p-6">
        <h1 className="text-2xl font-bold mb-1">Calculateur de temps supplémentaire – Québec</h1>
        <p className="text-sm text-gray-600 mb-6">
          Basé sur un seuil hebdomadaire (par défaut 40 h) et une majoration de 50% du taux horaire (taux et demi).
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div className="space-y-2">
            <label className="block text-sm font-medium">Taux horaire ($/h)</label>
            <input type="number" className="w-full border rounded-xl p-2" value={hourlyRate}
              onChange={(e) => setHourlyRate(Number(e.target.value) || 0)} min={0} step={0.01} />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium">Heures travaillées (semaine)</label>
            <input type="number" className="w-full border rounded-xl p-2" value={hoursWorked}
              onChange={(e) => setHoursWorked(Number(e.target.value) || 0)} min={0} step={0.25} />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium">Seuil heures sup. (h)</label>
            <input type="number" className="w-full border rounded-xl p-2" value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value) || 0)} min={0} step={1} />
            <p className="text-xs text-gray-500">Ex.: général 40 | vêtement 39 | gardiennage 44 | forêt/scierie 47 | endroit isolé/Baie-James 55</p>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium">Primes horaires ($/h) – nuit/week-end (non majorées)</label>
            <input type="number" className="w-full border rounded-xl p-2" value={hourlyPremium}
              onChange={(e) => setHourlyPremium(Number(e.target.value) || 0)} min={0} step={0.01} />
            <div className="flex items-center gap-2 mt-1">
              <input id="inclu-premiums" type="checkbox" className="h-4 w-4" checked={includePremiums}
                onChange={(e) => setIncludePremiums(e.target.checked)} />
              <label htmlFor="inclu-premiums" className="text-sm">Inclure les primes horaires au récapitulatif</label>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium">Heures fériées TRAVAILLÉES (incluses dans les heures ci-dessus)</label>
            <input type="number" className="w-full border rounded-xl p-2" value={holidayHoursWorked}
              onChange={(e) => setHolidayHoursWorked(Number(e.target.value) || 0)} min={0} step={0.25} />
            <p className="text-xs text-gray-500">Ces heures comptent comme travaillées et peuvent déclencher des TS.</p>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium">Heures fériées NON travaillées mais payées</label>
            <input type="number" className="w-full border rounded-xl p-2" value={holidayHoursNotWorkedPaid}
              onChange={(e) => setHolidayHoursNotWorkedPaid(Number(e.target.value) || 0)} min={0} step={0.25} />
            <p className="text-xs text-gray-500">Ne déclenchent pas de TS; exclues du décompte des heures travaillées.</p>
          </div>
        </div>

        <div className="mb-4">
          <div className="flex items-center gap-3">
            <label className="text-sm font-medium">Mode de compensation :</label>
            <button onClick={() => setPayInCash(true)} className={`px-3 py-1 rounded-full border ${payInCash ? "bg-gray-900 text-white" : "bg-white"}`}>Payer ($)</button>
            <button onClick={() => setPayInCash(false)} className={`px-3 py-1 rounded-full border ${!payInCash ? "bg-gray-900 text-white" : "bg-white"}`}>Banque (repos 1,5x)</button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <InfoCard title="Heures régulières" value={`${results.regularHours.toFixed(2)} h`} subtitle={`à ${hourlyRate.toFixed(2)} $/h`} />
          <InfoCard title="Heures supplémentaires" value={`${results.overtimeHours.toFixed(2)} h`} subtitle={`à ${(results.overtimeRate).toFixed(2)} $/h (1,5x)`} />
          {payInCash ? (
            <InfoCard title="Total à payer (estimé)" value={`${results.totalPayCash.toFixed(2)} $`} subtitle={`${includePremiums ? "inclut" : "exclut"} primes horaires`} />
          ) : (
            <InfoCard title="Heures à créditer (banque)" value={`${results.bankedHours.toFixed(2)} h`} subtitle="repos compensateur majoré" />
          )}
        </div>

        {results.notes.length > 0 && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-sm text-blue-900 mb-6">
            <ul className="list-disc pl-5">
              {results.notes.map((n, i) => (<li key={i}>{n}</li>))}
            </ul>
          </div>
        )}

        <Details hourlyRate={hourlyRate} includePremiums={includePremiums} hourlyPremium={hourlyPremium} />

        <footer className="mt-8 text-xs text-gray-500">
          <p>⚠️ Cet outil fournit une estimation indicative selon la LNT (Québec). Certaines catégories d’emploi, conventions ou décrets ont des règles différentes. Pour un cas particulier, validez avec la CNESST ou un conseiller RH/juridique.</p>
        </footer>
      </div>
    </div>
  );
}

function InfoCard({ title, value, subtitle }: { title: string; value: string; subtitle?: string }) {
  return (
    <div className="rounded-2xl border p-4 shadow-sm">
      <div className="text-sm text-gray-600">{title}</div>
      <div className="text-2xl font-semibold">{value}</div>
      {subtitle && <div className="text-xs text-gray-500">{subtitle}</div>}
    </div>
  );
}

function Details({ hourlyRate, includePremiums, hourlyPremium }: { hourlyRate: number; includePremiums: boolean; hourlyPremium: number; }) {
  return (
    <div className="space-y-3">
      <h2 className="text-lg font-semibold">Rappels réglementaires (résumé)</h2>
      <ul className="list-disc pl-5 text-sm text-gray-700 space-y-1">
        <li>Déclenchement des heures supplémentaires à partir du seuil hebdomadaire (généralement 40 h).</li>
        <li>Majoration minimale: <strong>50%</strong> (taux et demi) sur le <strong>taux horaire de base</strong>.</li>
        <li>Les <strong>heures fériées non travaillées mais payées</strong> ne sont pas comptées comme heures travaillées pour déclencher des TS.</li>
        <li>Possibilité de remplacer le paiement par un <strong>repos compensateur</strong> équivalent (1,5x), si l’employeur y consent.</li>
        <li>Des <strong>seuils particuliers</strong> existent dans certains secteurs ou selon décret/entente (ex.: vêtement 39 h, gardiennage 44 h, etc.).</li>
        <li>Les <strong>primes horaires</strong> (p. ex. prime de nuit) ne sont pas majorées pour les TS (elles se paient au taux normal).</li>
      </ul>
    </div>
  );
}
