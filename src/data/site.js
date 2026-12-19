// 사이트 전체에서 쓰는 메뉴와 푸터 정보. 여기만 고치면 모든 페이지에 반영돼요.

export const SITE = {
  title: 'THE 54KM',
  description: '2025 고향올래 온스테이 사업 · 웰컴ON청도 / 청도를 경험하고, 연결되고, 살아가는 사람들을 위한 온라인 플랫폼',
  kakaoChat: 'https://pf.kakao.com/_aLrBX/chat',
  // 네이버 스마트스토어 주소가 정해지면 넣어 주세요.
  naverStore: '',
  // 행사 등록 신청 폼 주소 (Google Forms, Tally 등). 비워 두면 카카오 채널 문의로 안내해요.
  eventForm: '',
};

export const MENU = [
  {
    label: '0km→처음이에요',
    href: '/AboutCheongdo',
    children: [
      { label: '청도를 소개해요', href: '/AboutCheongdo' },
      { label: '54킬로미터 소개', href: '/54Kilometers' },
    ],
  },
  {
    label: '15km→참여할래요',
    href: '/event',
    children: [
      { label: '문화 / 행사', href: '/event' },
      { label: '교육 / 포럼', href: '/education' },
      { label: '행사 달력', href: '/ViewCalendar' },
      { label: '행사 등록 신청', href: '/Registerevent' },
    ],
  },
  {
    label: '30km→알아볼래요',
    href: '/CheongdoNews',
    children: [
      { label: '청도 살이 뉴스', href: '/CheongdoNews' },
      { label: '청도 살이 꿀팁', href: '/tips' },
      { label: '주민 추천 맛집', href: '/CheongdoEats' },
      { label: '청도 링크 모음', href: '/CheongdoLinks' },
      { label: '청도 오픈채팅방', href: '/OpenChats' },
    ],
  },
  {
    label: '54km→살아볼래요',
    href: '/work',
    children: [
      { label: '청도 일해보기', href: '/work' },
      { label: '청도 살아보기', href: '/Stay' },
      { label: '청도 체험후기', href: '/41' },
      { label: '청도 사람들', href: '/cd_people' },
    ],
  },
  { label: 'The 54 Km Shop', href: '/shop', children: [] },
];

export const FOOTER = {
  name: 'The 54 Kilometers',
  project: '2025 고향올래 온스테이 사업 · 웰컴ON청도',
  tagline: '청도를 경험하고, 연결되고, 살아가는 사람들을 위한 온라인 플랫폼',
  orgs: [
    ['사업 주관', '청도군, 사단법인 경북시민재단'],
    ['플랫폼 기획/운영', '청도지역관광협의체'],
  ],
  business: [
    ['상호명', '청도지역관광협의체'],
    ['대표자', '배정란'],
    ['사업장주소', '경북 청도군 청도읍 고수동4길 8 (고수리) 1층 소매점2'],
    ['연락처', '050219330460'],
    ['사업자등록번호', '408-82-92689'],
    ['통신판매업신고번호', '제2026-경북청도-0039호'],
    ['대표자 이메일', 'dmocd2026@gmail.com'],
  ],
};
