// Dati presi dalla "Scheda Dave" del 26/11/26

export const DEFAULT_MAXES = {
  bw: 66, // peso corporeo (kg)
  trazioni: 35, // 1RM zavorra (kg)
  panca: 60,
  squat: 40,
  finger: 30, // Finger deadlift 8''
}

export const LIFT_NAMES = {
  trazioni: 'Trazioni (zavorra)',
  panca: 'Panca',
  squat: 'Squat',
  finger: "Finger Deadlift (8'')",
}

export const PERCENTAGES = [30, 40, 50, 60, 70, 80, 85, 90, 100]

// Calcolo del carico a partire dalla % del massimale.
// Trazioni: (BW + 1RM) x % - BW = peso zavorra (negativo = assistenza)
export function calcLoad(lift, pct, maxes) {
  const p = pct / 100
  if (lift === 'trazioni') {
    return Math.round(((maxes.bw + maxes.trazioni) * p - maxes.bw) * 10) / 10
  }
  return Math.round(maxes[lift] * p * 10) / 10
}

export const WORKOUTS = [
  {
    id: 's1',
    name: 'Scheda 1',
    sections: [
      {
        title: 'Specific Warm up',
        exercises: [
          { id: 'elastici-ie', name: 'Elastici Intra/Extra', sets: 3, reps: '10', setRest: "30''-40''", load: 'Elastico' },
          { id: 'abd-add-scap', name: 'Abd/Add Scapolari', sets: 3, reps: '10', setRest: "30''-40''", load: 'Elastico' },
          { id: 'kneel-pulldown', name: 'Kneeling straight arm pull down', sets: 3, reps: '10', setRest: "30''-40''", load: 'Elastico alto' },
          { id: 'scap-pullup', name: 'Scapular pull up', sets: 3, reps: '5', setRest: "30''-40''", load: 'BW' },
        ],
      },
      {
        title: 'Work out',
        exercises: [
          { id: 'australian', name: 'Australian Pull Up', sets: 3, reps: '6', setRest: "1,5'", load: 'TRX' },
          { id: 'trazioni', name: 'Trazioni', sets: 3, reps: '3', setRest: "2,5'", load: '85% BW', calc: { lift: 'trazioni', pct: [85] } },
          { id: 'panca-incl', name: 'Panca inclinata manubri', sets: 3, reps: '6', setRest: "1,5'", load: '40%', calc: { lift: 'panca', pct: [40] } },
          { id: 'panca', name: 'Panca', sets: 3, reps: '3', setRest: "2,5'", load: '75/80%', calc: { lift: 'panca', pct: [75, 80] } },
          {
            id: 'addome',
            name: 'Addome',
            sets: 2,
            setLabel: 'Ciclo',
            reps: "20''W - 10''R",
            setRest: "1,5'",
            load: '',
            sub: [
              'Leg rise sbarra',
              'Front tuck',
              'Leg rise Obliquo',
              'Leg rise iso',
              'Barchetta',
              'Side Plank dx',
              'Side Plank sx',
              'Plank Man - Tocco spalla - Super man',
            ],
          },
          { id: 'boulder', name: 'Boulder media/alta intensità', sets: 1, setLabel: 'Fatto', reps: 'Liberi', setRest: '', load: '' },
          { id: 'squat-panca', name: 'Squat con panca', sets: 3, reps: '5', setRest: "2'", load: '35 kg' },
        ],
      },
    ],
  },
  {
    id: 's2',
    name: 'Scheda 2',
    sections: [
      {
        title: 'Specific Warm up',
        exercises: [
          { id: 'elastici-ie', name: 'Elastici Intra/Extra', sets: 3, reps: '10', setRest: "30''-40''", load: 'Elastico' },
          { id: 'abd-add-scap', name: 'Abd/Add Scapolari', sets: 3, reps: '10', setRest: "30''-40''", load: 'Elastico' },
          { id: 'depr-scap', name: 'Depressioni scapolari in quadrupedia', sets: 3, reps: '8', setRest: "1'", load: 'Elastico' },
          { id: 'scap-pushup', name: 'Scapular push up', sets: 3, reps: '5', setRest: "1,5'", load: 'BW' },
        ],
      },
      {
        title: 'Work out',
        exercises: [
          { id: 'piegamenti', name: 'Piegamenti', sets: 3, reps: '5', setRest: "1,5'", load: 'BW' },
          { id: 'piegamenti-abd', name: 'Piegamenti con abd scapole', sets: 3, reps: '5', setRest: "1,5'", load: 'BW' },
          { id: 'australian', name: 'Australian Pull Up', sets: 3, reps: '6', setRest: "2,5'", load: 'TRX' },
          { id: 'trazioni', name: 'Trazioni', sets: 3, reps: '3', setRest: "1'", load: 'BW' },
          {
            id: 'trazioni-iso',
            name: 'Trazioni Iso',
            sets: 3,
            reps: '3',
            repRest: "5'' Full, 90°, 120°",
            setRest: "2'",
            load: '60%',
            calc: { lift: 'trazioni', pct: [60] },
          },
          { id: 'rematori', name: 'Rematori', sets: 3, reps: '6', setRest: "1,5'", load: '' },
          {
            id: 'finger-dl',
            name: 'Finger Deadlift',
            sets: 3,
            setLabel: 'Ciclo',
            reps: '4 Round',
            repRest: "6''W - 4''R",
            setRest: "2'",
            load: '80%',
            calc: { lift: 'finger', pct: [80] },
          },
          { id: 'circuiti', name: 'Circuiti / 4x4 / Corda', sets: 1, setLabel: 'Fatto', reps: '', setRest: '', load: '' },
        ],
      },
    ],
  },
]

// "30''-40''" -> 40s, "1,5'" -> 90s, "2'" -> 120s
export function restSeconds(str) {
  if (!str) return 0
  const parts = str.split('-').map((s) => s.trim())
  const last = parts[parts.length - 1]
  const num = parseFloat(last.replace(',', '.'))
  if (Number.isNaN(num)) return 0
  if (last.includes("''") || last.includes('"')) return Math.round(num)
  return Math.round(num * 60)
}
