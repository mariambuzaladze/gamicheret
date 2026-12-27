import type { Outcome } from '../game/types';

type Options = readonly [string, ...string[]];

/** The last joke. It has to work as a picture somebody gets from a friend. */
export const endings = {
  perfect: [
    'ჩამოხვედი. ფიზიკურად — კი. ფსიქოლოგიურად — ჯერ არა.',
    'გაგიჩერა, გაგატარეს და კარიც ნელა მიხურე. ამას არავინ დაგიჯერებს.',
    'ჩამოხვედი ცოცხალი. ბებია უკვე შენს ქორწილს გეგმავს.',
  ],
  slammed: [
    'კარი მიაჯახუნე. მძღოლი შენს სახეს შვილიშვილებს მოუყვება.',
    'მარშრუტკამ ოცი წელი გაძლო. შენს კარის მიხურვას — ვერა.',
  ],
  early: [
    'სთხოვე და გაგიჩერა. სად — ეგ შენი პრობლემაა.',
    'სახლამდე ოცი წუთი ფეხით. სამაგიეროდ, იყვირე.',
  ],
  late: [
    'გაჩერება უკან დარჩა. ღირსება — მარშრუტკაში.',
    'ერთი გაჩერებით მეტი იმგზავრე. ფასი იგივეა, სირცხვილი — მეტი.',
  ],
  carriedOff: [
    'კარამდე ორი მეტრი იყო. ახლა აქ ცხოვრობ.',
    'მძღოლმა გაგიჩერა, მაგრამ შენ ხალხი ვერ დატოვე.',
  ],
  missed: [
    '„გამიჩერეთ“ გულში თქვი. მძღოლმა ვერ გაიგო.',
    'მიდიხარ ბოლო გაჩერებამდე. ბებიამ უკვე იცის, ვისი ხარ.',
  ],
  whispered: [
    'ისე ჩუმად თქვი „გამიჩერეთ“, რომ ბოდიშივით გამოვიდა.',
  ],
} satisfies Record<string, Options>;

export type EndingKind = keyof typeof endings;

/** `whispered` is true if the player shouted, but never loudly enough. */
export function endingOf({ stopped, exit, slammed }: Outcome, whispered: boolean): EndingKind {
  if (stopped === 'missed') return whispered ? 'whispered' : 'missed';
  if (exit !== 'out') return 'carriedOff';
  if (stopped === 'early') return 'early';
  if (stopped === 'late') return 'late';
  return slammed ? 'slammed' : 'perfect';
}
