/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Coordinate {
  latitude: number;
  longitude: number;
}

export interface LocationData {
  address: string;
  coordinate: Coordinate;
}

export interface UserProfile {
  id: string;
  name: string;
  avatar: string; // Emoji character or icon
  gender: '남자' | '여자';
  ageRange: string;
  musicPreferences: string[];
  intro: string;
  location: LocationData;
}

export interface KaraokeRoom {
  id: string;
  title: string;
  description: string;
  hostId: string;
  hostName: string;
  hostAvatar: string;
  karaokeType: '코인노래방' | '노래타운';
  capacity: number;
  gender: '성별무관' | '남자만' | '여자만';
  ageRange: '10대' | '20대' | '30대' | '연령무관';
  paymentMethod: '내가 쏜다! 💸' | '1/N 정산 🧾';
  coordinate: Coordinate;
}

export interface Message {
  id: string;
  senderId: string;
  text: string;
  imageUrl?: string; // Optional captured camera photo URL
  timestamp: string; // ISO string
}

export interface ChatSession {
  id: string;
  roomId: string;
  roomTitle: string;
  partnerId: string;
  partnerName: string;
  partnerAvatar: string;
  partnerIntro: string;
  messages: Message[];
  unreadCount: number;
  lastTimestamp: string; // ISO string
}

// Haversine Distance Formula in Meters
export function calculateDistance(c1: Coordinate, c2: Coordinate): number {
  const R = 6371000; // meters
  const dLat = ((c2.latitude - c1.latitude) * Math.PI) / 180;
  const dLon = ((c2.longitude - c1.longitude) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((c1.latitude * Math.PI) / 180) *
      Math.cos((c2.latitude * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function formatDistance(meters: number): string {
  if (meters < 100) {
    return '바로 근처';
  } else if (meters < 1000) {
    return `${Math.round(meters)}m`;
  } else {
    return `${(meters / 1000).toFixed(1)}km`;
  }
}

// PRE-DEFINED NEIGHBORHOOD HOTSPOTS
export const VIRTUAL_SPOTS: LocationData[] = [
  {
    address: '서울 강남역 11번출구 먹자골목',
    coordinate: { latitude: 37.4981, longitude: 127.0276 },
  },
  {
    address: '서울 신촌 연세로 명물거리',
    coordinate: { latitude: 37.5598, longitude: 126.936 },
  },
  {
    address: '서울 홍대입구역 9번출구 걷고싶은거리',
    coordinate: { latitude: 37.5568, longitude: 126.9238 },
  },
  {
    address: '서울 건대입구역 맛의거리',
    coordinate: { latitude: 37.5404, longitude: 127.0692 },
  },
];

// INITIAL SAMPLE DATASETS
export const INITIAL_USERS: UserProfile[] = [
  {
    id: 'user_minsoo',
    name: '음유시인민수',
    avatar: '🤠',
    gender: '남자',
    ageRange: '20대',
    musicPreferences: ['발라드', '락/메탈', '정통힙합'],
    intro: '노래방가서 버즈, SG워너비 고음 지르는거 환장합니다! 같이가요~',
    location: VIRTUAL_SPOTS[0],
  },
  {
    id: 'user_seoyeon',
    name: '코노매니아서연',
    avatar: '💅',
    gender: '여자',
    ageRange: '20대',
    musicPreferences: ['아이돌 댄스', '인디/알앤비', 'J-Pop'],
    intro: '다비치 노래나 아이브 신곡 듀엣 같이 하실 여성분 급구합니당 💖',
    location: VIRTUAL_SPOTS[0],
  },
  {
    id: 'user_gundam',
    name: '건대호랑이',
    avatar: '🐯',
    gender: '남자',
    ageRange: '30대',
    musicPreferences: ['8090 가요', '발라드', '락/메탈'],
    intro: '건대 근처에서 맥주한잔 가볍게 하고 노래타운 갈 매너 인원 구해요.',
    location: VIRTUAL_SPOTS[3],
  },
];

export const INITIAL_ROOMS: KaraokeRoom[] = [
  {
    id: 'room_1',
    title: '강남 악쓰는 코노 고음 배틀하실 분! (버즈 지옥의 2키업)',
    description:
      '현재 강남역 메가박스 뒤쪽 코노 앞입니다. 1시간 지르고 각자 더치페이 깔끔하게 해요! 성별 상관없이 재미있게 노실 분 환영!!',
    hostId: 'user_minsoo',
    hostName: '음유시인민수',
    hostAvatar: '🤠',
    karaokeType: '코인노래방',
    capacity: 3,
    gender: '성별무관',
    ageRange: '20대',
    paymentMethod: '1/N 정산 🧾',
    coordinate: { latitude: 37.4984, longitude: 127.027 },
  },
  {
    id: 'room_2',
    title: '다비치/아이유 고음 듀엣하실 여자분 구해요! (수다 가능)',
    description:
      '강남역 11번 출구 코인노래방에서 가볍게 노래하고 맛있는거 먹으러 가요!! 여성 전용 방입니다 💖',
    hostId: 'user_seoyeon',
    hostName: '코노매니아서연',
    hostAvatar: '💅',
    karaokeType: '코인노래방',
    capacity: 2,
    gender: '여자만',
    ageRange: '20대',
    paymentMethod: '1/N 정산 🧾',
    coordinate: { latitude: 37.4975, longitude: 127.0282 },
  },
  {
    id: 'room_3',
    title: '🍸 건대 노래타운 맥주 시원하게 쏘실분 혹은 더치페이',
    description:
      '30대 직장인 위주로 편안하게 즐기는 자리입니다. 임재범, 신성우 노래 주로 부르며 맥주 한잔 곁들여서 스트레스 날려요!',
    hostId: 'user_gundam',
    hostName: '건대호랑이',
    hostAvatar: '🐯',
    karaokeType: '노래타운',
    capacity: 4,
    gender: '남자만',
    ageRange: '30대',
    paymentMethod: '내가 쏜다! 💸',
    coordinate: { latitude: 37.5408, longitude: 127.0699 },
  },
];

export const INITIAL_SESSIONS: ChatSession[] = [
  {
    id: 'session_user_gundam_user_minsoo_room_3',
    roomId: 'room_3',
    roomTitle: '🍸 건대 노래타운 맥주 시원하게 쏘실분 혹은 더치페이',
    partnerId: 'user_gundam',
    partnerName: '건대호랑이',
    partnerAvatar: '🐯',
    partnerIntro: '건대 근처에서 맥주한잔 가볍게 하고 노래타운 갈 매너 인원 구해요.',
    messages: [
      {
        id: 'm1',
        senderId: 'user_gundam',
        text: '안녕하세요! 건대 노래타운 건으로 메시지 보냈습니다 ㅎㅎ',
        timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
      },
      {
        id: 'm2',
        senderId: 'user_minsoo',
        text: '아 넵 건대 사시나요? 저도 건대 갈 수 있습니다!',
        timestamp: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
      },
      {
        id: 'm3',
        senderId: 'user_gundam',
        text: '네! 건대 맛의거리 근처 사는데 혹시 오늘 저녁에 시간 괜찮으신지 여쭙고 싶어요~',
        timestamp: new Date(Date.now() - 24 * 60 * 1000).toISOString(),
      },
    ],
    unreadCount: 1,
    lastTimestamp: new Date(Date.now() - 24 * 60 * 1000).toISOString(),
  },
];
