import { defineConfig } from 'astro/config';

// 테스트 배포(GitHub Pages)는 https://<계정>.github.io/my-website/ 아래에서 열려요.
// 그때만 BASE_PATH=/my-website 로 빌드하고, 실제 도메인(Vercel)에서는 비워 둬요.
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  site: process.env.SITE_URL || 'https://the54km.com',
  base,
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
