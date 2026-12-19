// 게시판 설정. 아임웹의 게시판 모양(카드형/목록형, 한 줄 개수, 한 페이지 글 수)을 그대로 옮겼어요.
//   title:   src/assets/titles/ 안의 제목 이미지 이름 (없으면 heading 글자만 표시)
//   layout:  'cards' (사진 카드) 또는 'table' (글 목록)
//   cols:    카드 한 줄 개수
//   ratio:   카드 사진 비율
//   align:   카드 제목 정렬

export const BOARDS = {
  event: {
    name: '문화 / 행사',
    title: 'events', titleMobile: 'events-m',
    layout: 'cards', cols: 3, perPage: 12, ratio: '5 / 7', align: 'center',
  },
  education: {
    name: '교육 / 포럼',
    title: 'events', titleMobile: 'events-m',
    layout: 'cards', cols: 3, perPage: 12, ratio: '5 / 7', align: 'center',
  },
  CheongdoNews: {
    name: '청도 살이 뉴스',
    title: 'news', titleMobile: 'news-m', heading: '청도살이 뉴스',
    layout: 'table', perPage: 10, showCategory: true,
  },
  tips: {
    name: '청도 살이 꿀팁',
    bar: '청도 살이 꿀팁',
    layout: 'cards', cols: 3, perPage: 12, ratio: '4 / 5', align: 'left',
  },
  CheongdoEats: {
    name: '주민 추천 맛집',
    title: 'eats', heading: '주민 추천 맛집',
    layout: 'cards', cols: 4, perPage: 8, ratio: '4 / 3', align: 'left',
  },
  work: {
    name: '청도 일해보기',
    title: 'work',
    layout: 'table', perPage: 10,
  },
  Stay: {
    name: '청도 살아보기',
    title: 'stay',
    layout: 'cards', cols: 3, perPage: 12, ratio: '4 / 5', align: 'left',
  },
  41: {
    name: '청도 체험후기',
    bar: '청도 체험후기',
    layout: 'cards', cols: 3, perPage: 12, ratio: '4 / 5', align: 'left',
  },
  cd_people: {
    name: '청도 사람들',
    title: 'people', bar: '청도사람들',
    layout: 'cards', cols: 3, perPage: 3, ratio: '4 / 5', align: 'left',
  },
};

export const BOARD_SLUGS = Object.keys(BOARDS);
