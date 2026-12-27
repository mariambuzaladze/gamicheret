import type { Chat } from './chatter';

/** What people on board talk about. To add a conversation, just add it to this list. */
export const chats: readonly Chat[] = [
  {
    lines: [
      { who: 'grandma', text: 'შვილო, საით მიგყავარ? ეს დიდუბე არ არის!' },
      { who: 'driver', text: 'დეიდა, დიდუბიდან მოვდივართ!' },
    ],
  },
  {
    lines: [
      { who: 'neighbour', text: 'ნელა, შვილო, კარტოფილი კი არ მიგაქვს!' },
      { who: 'driver', text: 'კარტოფილი არ წუწუნებს, დეიდა!' },
    ],
  },
  {
    lines: [
      { who: 'grandma', text: 'წინა გაჩერებაზე რატომ არ გააჩერე?' },
      { who: 'driver', text: 'არავინ დაიძახა!' },
      { who: 'grandma', text: 'თვალით განიშნე, შვილო!' },
    ],
  },
  {
    lines: [
      { who: 'neighbour', text: 'ფანჯარა დახურეთ, ორპირი ქარია!' },
      { who: 'crowd', text: 'ბებო, ოცდაათი გრადუსია!' },
    ],
  },
  {
    lines: [
      { who: 'crowd', text: 'ფული გადააწოდეთ წინ, რა!' },
      { who: 'neighbour', text: 'ხურდა არ დაგავიწყდეს, შვილო, დავითვალე!' },
    ],
  },
  {
    lines: [
      { who: 'driver', text: 'ალო! კი, ძმაო, ორ წუთში მანდ ვარ!' },
      { who: 'crowd', text: 'ნახევარი საათია, ორ წუთში მანდაა…' },
    ],
  },
  {
    lines: [
      { who: 'grandma', text: 'შვილო, დაოჯახებული ხარ?' },
      { who: 'neighbour', text: 'დაანებე თავი, ქალო, ხალხი ჩადის!' },
    ],
  },
  {
    lines: [
      { who: 'driver', text: 'უკან გაიწიეთ, ადგილი ბევრია!' },
      { who: 'crowd', text: 'სად, ძმაო, სახურავზე?' },
    ],
  },
  {
    lines: [
      { who: 'neighbour', text: 'ეს ვაგზალზე მიდის?' },
      { who: 'driver', text: 'აწერია!' },
      { who: 'neighbour', text: 'ვიცი, რომ აწერია. მიდის?' },
    ],
  },
  {
    lines: [
      { who: 'grandma', text: 'კაცო, აქ მარჯვნივ უნდა შეგეხვია!' },
      { who: 'driver', text: 'ქალბატონო, საჭესთან ხომ არ დაჯდებით?' },
      { who: 'grandma', text: 'დავჯდებოდი, წელი რომ არ მტკიოდეს!' },
    ],
  },
  {
    lines: [
      { who: 'neighbour', text: 'კონდიციონერი ჩართეთ, რა!' },
      { who: 'driver', text: 'ჩართულია. ფანჯარა ჰქვია.' },
    ],
  },
];
