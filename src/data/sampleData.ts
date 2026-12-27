import { PaperEntry } from '../types';
import { calculateScienceTotalPercent } from '../utils/scoring';

function makeScienceEntry(
  id: string,
  subject: 'physics' | 'chemistry',
  paperType: 'past_paper' | 'model_class',
  date: string,
  mcqScore: number,
  essayScore: number,
  opts: {
    year?: number;
    teacherName?: string;
    paperTitle?: string;
    classCenter?: string;
    rank?: string;
    timeTakenMinutes?: number;
    notes?: string;
  }
): PaperEntry {
  const totalPercent = calculateScienceTotalPercent({
    mcqScore,
    mcqMax: 50,
    essayScore,
    essayMax: 100,
  })!;
  return {
    id,
    subject,
    paperType,
    date,
    mcqScore,
    mcqMax: 50,
    essayScore,
    essayMax: 100,
    totalPercent,
    createdAt: new Date(date).getTime(),
    ...opts,
  };
}

function makeMathEntry(
  id: string,
  mathSection: 'pure' | 'applied',
  paperType: 'past_paper' | 'model_class',
  date: string,
  totalMarks: number,
  opts: {
    year?: number;
    teacherName?: string;
    paperTitle?: string;
    classCenter?: string;
    rank?: string;
    timeTakenMinutes?: number;
    notes?: string;
  }
): PaperEntry {
  return {
    id,
    subject: 'combined_maths',
    mathSection,
    paperType,
    date,
    totalMarks,
    totalPercent: totalMarks,
    createdAt: new Date(date).getTime(),
    ...opts,
  };
}

export const SAMPLE_ENTRIES: PaperEntry[] = [
  // Combined Mathematics (4 entries: 2 Pure + 2 Applied)
  makeMathEntry('smp_mp_1', 'pure', 'past_paper', '2026-10-15', 70, {
    year: 2020,
    classCenter: 'Self Practice (Home)',
    timeTakenMinutes: 175,
    notes: 'Trigonometric identities proof ran long; clean integration by parts.',
  }),
  makeMathEntry('smp_ma_1', 'applied', 'past_paper', '2026-10-16', 58, {
    year: 2020,
    classCenter: 'Self Practice (Home)',
    timeTakenMinutes: 180,
    notes: 'Relative velocity vector triangle drawn backwards. Statics friction direction error.',
  }),
  makeMathEntry('smp_mp_2', 'pure', 'model_class', '2026-11-22', 82, {
    teacherName: 'Ruwan Darshana Sir',
    paperTitle: 'Pure Revision 06',
    classCenter: 'Rotary, Nugegoda',
    rank: 'Class 19 / 540',
    timeTakenMinutes: 165,
    notes: 'Complex numbers Argand diagram loci accurate; check induction base case wording.',
  }),
  makeMathEntry('smp_ma_2', 'applied', 'model_class', '2026-12-16', 72, {
    teacherName: 'Asela Ranasinghe Sir',
    paperTitle: 'Mock Paper 03 · Applied',
    classCenter: 'Online Live Class',
    rank: 'Class 24 / 490',
    timeTakenMinutes: 172,
    notes: 'Circular motion and SHM solid; probability tree conditional question needs review.',
  }),

  // Physics (3 entries: Cyan/Blue accent)
  makeScienceEntry('smp_ph_1', 'physics', 'past_paper', '2026-10-20', 36, 60, {
    year: 2019,
    classCenter: 'Self Practice (Home)',
    timeTakenMinutes: 295,
    notes: 'Lost marks on rotational motion derivation and oscilloscope graph reading.',
  }),
  makeScienceEntry('smp_ph_2', 'physics', 'model_class', '2026-11-19', 41, 68, {
    teacherName: 'Amith Pussella Sir',
    paperTitle: 'Paper 04 · Fields & Electronics',
    classCenter: 'Sasip Institute, Nugegoda',
    rank: 'Class 29 / 690',
    timeTakenMinutes: 290,
    notes: 'Op-amp feedback circuit question took too long; review Kirchhoff loop setup.',
  }),
  makeScienceEntry('smp_ph_3', 'physics', 'model_class', '2026-12-21', 45, 76, {
    teacherName: 'Anushka Indunil Sir',
    paperTitle: 'Final Revision Paper 02',
    classCenter: 'SyZyGy, Nugegoda',
    rank: 'Class 14 / 520',
    timeTakenMinutes: 275,
    notes: 'Solid overall run. Review photoelectric stopping potential unit conversions.',
  }),

  // Chemistry (3 entries: Amber/Gold accent)
  makeScienceEntry('smp_ch_1', 'chemistry', 'past_paper', '2026-10-28', 32, 48, {
    year: 2019,
    classCenter: 'Self Practice (Home)',
    timeTakenMinutes: 305,
    notes: 'Organic conversion chain missed reagent for nitrile reduction. Equilibrium ICE-table slip.',
  }),
  makeScienceEntry('smp_ch_2', 'chemistry', 'model_class', '2026-11-26', 36, 56, {
    teacherName: 'Charitha Dissanayake Sir',
    paperTitle: 'Paper 07 · Physical & Inorganic',
    classCenter: 'SyZyGy, Nugegoda',
    rank: 'Class 42 / 610',
    timeTakenMinutes: 295,
    notes: 'Buffer pH calculation error. Review d-block complex colours and flame tests.',
  }),
  makeScienceEntry('smp_ch_3', 'chemistry', 'past_paper', '2026-12-11', 39, 62, {
    year: 2024,
    classCenter: 'Self Practice (Home)',
    timeTakenMinutes: 285,
    notes: 'Good accuracy on redox titrations. Need sharper Hess cycle sign tracking.',
  }),
];
