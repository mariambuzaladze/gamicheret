import type { Action } from '../game/types';

const actions: Record<Action, string> = {
  excuse: 'უკაცრავად…',
  excuseLouder: 'უკაცრავად!!!',
  letMePass: 'გამატარებთ?',
  nod: 'კი, ბებო…',
  nudge: 'შეანჯღრიე',
  squeeze: 'გაძვერი',
  tug: 'გამოქაჩე!',
  pay: 'აჰა, ლარი',
  thanks: 'მადლობა!',
  door: 'კარი მიხურე',
};

/** Everything written on the screen and on the signs. Georgian is the source of truth. */
export const ka = {
  title: 'გამიჩერეთ!',
  subtitle: 'ერთი მარშრუტკის ამბავი',
  shout: 'გამიჩერეთ!',
  /** A louder shout has more of this letter in it. */
  shoutParts: ['გამიჩერ', 'ე', 'თ!'],
  hold: 'დააჭირე და გეჭიროს',
  tapFast: 'ბევრჯერ დააჭირე',
  actions,

  again: 'კიდევ ერთხელ',
  share: 'მეგობარს გაუგზავნე',
  shareText: 'მარშრუტკიდან ჩამოსვლა ვცადე. აი, რა მოხდა:',
  saved: 'სურათი შენახულია',
  noPictures: 'შენს ბრაუზერს 3D სურათის ჩვენება არ შეუძლია. სცადე სხვა ბრაუზერი.',

  doorSign: 'ნელა დახურეთ კარი',
  fareSign: '1 ლარი',
  noSmoking: 'ნუ ეწევით!',
  advert: 'ლაქ-საღებავები',
  stopSign: 'გაჩერება',
  taxi: 'ტაქსი',
  shops: ['აფთიაქი', 'ხინკალი', 'თონის პური', 'სალონი', 'ლომბარდი', 'ყვავილები', 'ხაჭაპური', 'მარკეტი'],
};
