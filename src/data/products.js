// The 54 Km Shop 상품. 결제는 네이버 스마트스토어에서 해요.
// storeUrl: 상품별 스마트스토어 주소. 비워 두면 site.js의 naverStore(스토어 첫 화면)로 연결돼요.
import postcard from '../assets/pages/shop/postcard.webp';
import magnet from '../assets/pages/shop/magnet.webp';
import keyring from '../assets/pages/shop/keyring.webp';

export const PRODUCTS = [
  { name: '청도 엽서 6종 (택1)', price: 1000, image: postcard, storeUrl: '' },
  { name: '청도 마그넷 5종 (택1)', price: 3800, image: magnet, storeUrl: '' },
  { name: '청도 키링 6종 (택1)', price: 3800, image: keyring, storeUrl: '', badge: 'BEST' },
];
