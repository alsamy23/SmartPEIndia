/** Free PDF downloads for PE teachers (public/downloads/). No login needed. */
export interface FreeDownload {
  id: 'hpe-checklist' | 'record-file-sample' | 'khelo-score-sheet';
  title: string;
  description: string;
  href: string;
  meta: string;
}

export const FREE_DOWNLOADS: FreeDownload[] = [
  {
    id: 'hpe-checklist',
    title: 'CBSE HPE Strands 1-4 + SEWA Checklist (PDF)',
    description:
      'Term checklist for Games & Sports, Health & Fitness, SEWA log format and Health & Activity Card — keep inspection evidence ready.',
    href: '/downloads/smartpe-cbse-hpe-sewa-checklist.pdf',
    meta: 'Free PDF · 2 pages · Print & tick'
  },
  {
    id: 'record-file-sample',
    title: 'CBSE Class 12 PE Complete Practical File Sample (PDF)',
    description:
      'Complete sample practical file for Code 048: cover, certificate, index, fitness, yoga and game sample pages, viva questions and submission checklist. Write your own readings and words.',
    href: '/downloads/smartpe-class12-pe-record-file-sample.pdf',
    meta: 'Free PDF · 6 pages · Sample format'
  },
  {
    id: 'khelo-score-sheet',
    title: 'Khelo India Fitness Test Score Sheet (PDF)',
    description:
      'Printable blank sheet for 30 students: height, weight, BMI, sprint, 600m, sit & reach, curl-ups, push-ups, plate tapping and flamingo balance.',
    href: '/downloads/smartpe-khelo-india-score-sheet.pdf',
    meta: 'Free PDF · 1 page landscape · Ground use'
  }
];

export const freeDownloadsByIds = (ids: FreeDownload['id'][]): FreeDownload[] =>
  FREE_DOWNLOADS.filter((d) => ids.includes(d.id));
