// 브라우저에서 쓰는 회원 기능 (회원가입·로그인·관리자 페이지 스크립트에서 import)
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_READY } from '../data/supabase.js';

export const supabase = SUPABASE_READY ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

// 사이트가 하위 경로(/my-website/)에서 열릴 때도 맞는 주소
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export const url = (path) => BASE + path;

// 헤더 메뉴가 빨리 그려지도록 역할을 기억해 둬요 (실제 권한은 서버 RLS가 확인)
const ROLE_KEY = 'the54km-role';
export const rememberRole = (role) => (role ? localStorage.setItem(ROLE_KEY, role) : localStorage.removeItem(ROLE_KEY));

export async function getSession() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export async function getMyProfile() {
  const session = await getSession();
  if (!session) return null;
  const { data, error } = await supabase.from('profiles').select('*').eq('id', session.user.id).single();
  if (error) throw error;
  rememberRole(data.role);
  return data;
}

// 로그인하지 않았으면 로그인 페이지로 보내고, 돌아올 주소를 남겨요
export async function requireLogin() {
  const session = await getSession();
  if (!session) {
    location.replace(url('/login') + '?next=' + encodeURIComponent(location.pathname + location.search));
    return null;
  }
  return session;
}

export async function signOut() {
  await supabase?.auth.signOut();
  rememberRole(null);
  location.href = url('/');
}

// Supabase 영어 오류를 알아듣기 쉬운 한국어로
export function koError(e) {
  const m = (e && (e.message || e.error_description || String(e))) || '';
  if (/Invalid login credentials/i.test(m)) return '이메일 또는 비밀번호가 맞지 않아요.';
  if (/Email not confirmed/i.test(m)) return '이메일 인증이 아직 안 됐어요. 받은 메일함에서 인증 링크를 눌러 주세요.';
  if (/already registered|already been registered/i.test(m)) return '이미 가입된 이메일이에요.';
  if (/Password should be at least/i.test(m)) return '비밀번호는 8자 이상으로 정해 주세요.';
  if (/rate limit|too many/i.test(m)) return '요청이 너무 많아요. 잠시 뒤에 다시 해 주세요.';
  if (/network|fetch/i.test(m)) return '네트워크 연결을 확인해 주세요.';
  return m || '알 수 없는 오류가 났어요.';
}

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
