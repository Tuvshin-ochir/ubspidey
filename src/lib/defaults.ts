import type { Content } from './types';

/** First-run content. Everything here can be changed in /admin. */
export const DEFAULT_CONTENT: Content = {
  hero: {
    kicker: '@ubspidey · Улаанбаатар',
    line1: 'Нөхөрсөг хөрш',
    line2: 'Хүн-Аалз',
    tagline: 'Be the reason to smile.',
    intro: 'Төрсөн өдөр, хүүхдийн баяр, брэндийн арга хэмжээ, зураг авалт — хотын дээвэр дээрээс таны баярт дүүжлэн очно.',
    cta: 'Захиалга өгөх',
  },
  marquee: ['Be the reason to smile', 'Нөхөрсөг хөрш', 'Улаанбаатар', 'Төрсөн өдөр', 'Арга хэмжээ', 'Зураг авалт'],
  about: {
    title: 'Маскны цаана',
    body: 'Улаанбаатарын гудамж, худалдааны төв, хүүхдийн баяр бүрт нэг л зорилготой очдог — хэн нэгнийг инээмсэглүүлэх.\n\nХүүхдүүдтэй тоглож, зургаа авахуулж, гэнэтийн уулзалтаар өдрийг нь өнгөтэй болгоно. Таны арга хэмжээнд ч мөн адил.',
    quote: 'Хүч чадал гэдэг бусдыг инээлгэх чадвар.',
  },
  stats: [
    { id: 's1', value: '7987', label: 'Instagram дагагч' },
    { id: 's2', value: '2', label: 'Хамтарсан брэнд' },
    { id: 's3', value: '∞', label: 'Инээмсэглэл' },
  ],
  services: {
    title: 'Юу хийдэг вэ?',
    intro: 'Арга хэмжээ бүрийг тань тохируулж бэлдэнэ. Үнэ, цагийг захиалгын үед тохиролцоно.',
    items: [
      { id: 'v1', icon: 'cake', title: 'Төрсөн өдрийн гэнэтийн бэлэг', text: 'Хүүхдийн төрсөн өдөрт гэнэт гарч ирж, тоглоом, зураг, инээд авчирна.', price: 'Үнэ тохиролцоно' },
      { id: 'v2', icon: 'school', title: 'Цэцэрлэг, сургуулийн баяр', text: 'Шинэ жил, хүүхдийн баяр, спорт өдөрлөгт урам зориг, баяр баясгалан нэмнэ.', price: 'Үнэ тохиролцоно' },
      { id: 'v3', icon: 'star', title: 'Брэнд, төвийн арга хэмжээ', text: 'Нээлт, урамшуулал, тоглоомын төвийн өдөрлөгт хүмүүсийн анхаарлыг татна.', price: 'Үнэ тохиролцоно' },
      { id: 'v4', icon: 'camera', title: 'Зураг авалт ба контент', text: 'Reels, TikTok, сурталчилгааны зураг авалтад дүрээрээ хамтран ажиллана.', price: 'Үнэ тохиролцоно' },
    ],
  },
  gallery: { title: 'Агшнууд', intro: 'Хотын дээвэр, гудамж, баяр дээрээс.' },
  collabs: {
    title: 'Хамтран ажилласан',
    items: [
      { id: 'c1', name: 'Skywing Center', handle: '@skywingcenter', url: 'https://www.instagram.com/skywingcenter/', note: '2026.11' },
      { id: 'c2', name: 'Tribe Mongolia', handle: '@tribe.mongolia', url: 'https://www.instagram.com/tribe.mongolia/', note: '2026.11' },
    ],
  },
  booking: {
    title: 'Баярт тань очъё',
    intro: 'Огноо, газар, ямар арга хэмжээ болохыг үлдээгээрэй — эргээд холбогдоно.',
    success: 'Хүсэлт тань сүлжээнд орлоо! Удахгүй холбогдоно.',
  },
  contact: {
    email: 'ubspidey@gmail.com',
    phone: '',
    location: 'Улаанбаатар',
    socials: [
      { id: 'o1', label: 'Instagram', url: 'https://www.instagram.com/ubspidey/' },
      { id: 'o2', label: 'Threads', url: 'https://www.threads.com/@ubspidey' },
      { id: 'o3', label: 'TikTok', url: 'https://www.tiktok.com/@ubspiderman' },
    ],
  },
  seo: {
    title: 'UB Spidey — Нөхөрсөг хөрш Хүн-Аалз',
    description: 'Улаанбаатарын нөхөрсөг хөрш Хүн-Аалз. Төрсөн өдөр, арга хэмжээ, зураг авалтад захиалаарай. Be the reason to smile.',
  },
};
