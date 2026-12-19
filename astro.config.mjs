import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://the54km.com',
  trailingSlash: 'ignore',
  // 아임웹의 상위 메뉴 주소 -> 실제 첫 페이지
  redirects: {
    '/iamnew_cd': '/AboutCheongdo',
    '/wannabepartofit': '/event',
    '/wannaknowmore': '/CheongdoNews',
    '/iwannalivecd': '/work',
    '/shop_cart': '/shop',
  },
});
