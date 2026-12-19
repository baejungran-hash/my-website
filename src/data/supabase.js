// Supabase 연결 정보
// 둘 다 "공개용" 값이라 저장소에 넣어도 안전해요. (회원 정보는 데이터베이스 보안 규칙(RLS)이 지켜요)
// 대시보드 > Project Settings > API 에서 Project URL 과 anon(public) 키를 복사해 넣으세요.
export const SUPABASE_URL = import.meta.env.PUBLIC_SUPABASE_URL || 'https://neowfmxdyhvrbmbjsers.supabase.co';
export const SUPABASE_ANON_KEY = import.meta.env.PUBLIC_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5lb3dmbXhkeWh2cmJtYmpzZXJzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc2Mzc0OTMsImV4cCI6MjExMzIxMzQ5M30.c1L-UtHSP7eX4zyl4rm1QFK4RpdJhg10zaGe0ntTugg';
export const SUPABASE_READY = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

// 회원가입 선택지
export const REGIONS = ['청도군', '대구', '경북 (청도 외)', '부산 · 울산 · 경남', '서울 · 경기', '그 외 지역'];
export const INTERESTS = ['문화 · 행사', '교육 · 포럼', '일자리 · 창업', '청도 살아보기 · 귀촌', '맛집 · 여행', '지역 소식'];
export const GENDERS = ['여성', '남성', '선택 안 함'];
export const ROLES = { member: '일반 회원', staff: '운영진', admin: '관리자' };
