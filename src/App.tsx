/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  MapPin,
  Search,
  Users,
  Shield,
  Smile,
  CreditCard,
  ArrowRight,
  ArrowLeft,
  Send,
  MessageSquare,
  User,
  Plus,
  Lock,
  Compass,
  Check,
  X,
  RefreshCw,
  Sparkles,
  Info,
  Layers,
  Baby,
  Coins,
  Camera,
  Image
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Coordinate,
  LocationData,
  UserProfile,
  KaraokeRoom,
  Message,
  ChatSession,
  calculateDistance,
  formatDistance,
  VIRTUAL_SPOTS,
  INITIAL_USERS,
  INITIAL_ROOMS,
  INITIAL_SESSIONS
} from './types';

const CAMERA_PRESETS = [
  {
    name: '🪩 화려한 미러볼 미러링 샷',
    description: '레이저 조명이 현란한 노래타운 노래방 전경',
    url: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?q=80&w=600&auto=format&fit=crop',
  },
  {
    name: '🎤 골드 마이크 근접 열창 샷',
    description: '반짝반짝 빛나는 무선 마이크 에코 세팅 완료',
    url: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?q=80&w=600&auto=format&fit=crop',
  },
  {
    name: '💯 퍼펙트 스코어 100점 대화면 샷',
    description: '점수 화면에 뜬 기적의 100점 점수 인증',
    url: 'https://images.unsplash.com/photo-1518156677180-95a2893f3e9f?q=80&w=600&auto=format&fit=crop',
  },
  {
    name: '🥤 시원한 보너스 캔음료 샷',
    description: '목축임용 캔콜라와 이온음료 짠!',
    url: 'https://images.unsplash.com/photo-1527960656366-ee2a999e32e6?q=80&w=600&auto=format&fit=crop',
  },
  {
    name: '👥 실시간 코노 대기실 현황',
    description: '북적북적 핫스팟 코인노래방 웨이팅 현황',
    url: 'https://images.unsplash.com/photo-1506157786151-b8491531f063?q=80&w=600&auto=format&fit=crop',
  }
];

export default function App() {
  // --- Persistent LocalStorage State ---
  const [users, setUsers] = useState<UserProfile[]>(() => {
    const saved = localStorage.getItem('coplay_users');
    return saved ? JSON.parse(saved) : INITIAL_USERS;
  });

  const [currentUserId, setCurrentUserId] = useState<string>(() => {
    const saved = localStorage.getItem('coplay_current_user_id');
    return saved && INITIAL_USERS.some(u => u.id === saved) ? saved : 'user_minsoo';
  });

  const [rooms, setRooms] = useState<KaraokeRoom[]>(() => {
    const saved = localStorage.getItem('coplay_rooms');
    return saved ? JSON.parse(saved) : INITIAL_ROOMS;
  });

  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    const saved = localStorage.getItem('coplay_sessions');
    return saved ? JSON.parse(saved) : INITIAL_SESSIONS;
  });

  // --- Active Application States ---
  const [activeTab, setActiveTab] = useState<number>(0); // 0: 친구구함, 1: 대화방, 2: 마이페이지
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [searchKeyword, setSearchKeyword] = useState<string>('');
  const [karaokeFilter, setKaraokeFilter] = useState<string>('전체'); // '전체' | '코인노래방' | '노래타운'

  // --- Modal & Alert States ---
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [genderWarningLimit, setGenderWarningLimit] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'info' | 'success' | 'warn' } | null>(null);
  const [showCameraModal, setShowCameraModal] = useState<boolean>(false);
  const [selectedPreviewImage, setSelectedPreviewImage] = useState<string | null>(null);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // --- Typing Indicator state for chatbot ---
  const [isTyping, setIsTyping] = useState<string | null>(null); // sessionId of partner typing

  // --- Chat inputs state ---
  const [chatInputValue, setChatInputValue] = useState<string>('');

  // --- New Room Form State ---
  const [newRoomForm, setNewRoomForm] = useState({
    title: '',
    description: '',
    karaokeType: '코인노래방' as '코인노래방' | '노래타운',
    capacity: 2,
    gender: '성별무관' as '성별무관' | '남자만' | '여자만',
    ageRange: '연령무관' as '10대' | '20대' | '30대' | '연령무관',
    paymentMethod: '1/N 정산 🧾' as '내가 쏜다! 💸' | '1/N 정산 🧾',
  });

  // Ref for scrolling chat to bottom
  const chatEndRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Save changes to LocalStorage whenever state changes
  useEffect(() => {
    localStorage.setItem('coplay_users', JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    localStorage.setItem('coplay_current_user_id', currentUserId);
  }, [currentUserId]);

  useEffect(() => {
    localStorage.setItem('coplay_rooms', JSON.stringify(rooms));
  }, [rooms]);

  useEffect(() => {
    localStorage.setItem('coplay_sessions', JSON.stringify(sessions));
  }, [sessions]);

  // Scroll chat window to bottom
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeSessionId, sessions, isTyping]);

  // Manage Camera media stream
  useEffect(() => {
    let activeStream: MediaStream | null = null;

    if (showCameraModal) {
      navigator.mediaDevices
        .getUserMedia({ video: { facingMode: 'user' } })
        .then(stream => {
          activeStream = stream;
          setCameraStream(stream);
          setCameraError(null);
          setTimeout(() => {
            if (videoRef.current) {
              videoRef.current.srcObject = stream;
            }
          }, 100);
        })
        .catch(err => {
          console.warn("Camera load failed, using high-fidelity simulators instead:", err);
          setCameraError("보안 프레임 정책 또는 카메라 장치가 없어 시뮬레이션 필터 샷 선택으로 자동 전환되었습니다.");
        });
    }

    return () => {
      if (activeStream) {
        activeStream.getTracks().forEach(track => track.stop());
      }
      setCameraStream(null);
    };
  }, [showCameraModal]);

  // Toast Helper
  const triggerToast = (text: string, type: 'info' | 'success' | 'warn' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  // Get current active user object safely
  const currentUser = users.find(u => u.id === currentUserId) || users[0];

  // Reset Database to defaults
  const handleResetDatabase = () => {
    if (window.confirm('정말 전체 매칭 기록 및 설정을 초기 기본 데이터로 재설정하시겠습니까?')) {
      localStorage.removeItem('coplay_users');
      localStorage.removeItem('coplay_current_user_id');
      localStorage.removeItem('coplay_rooms');
      localStorage.removeItem('coplay_sessions');
      setUsers(INITIAL_USERS);
      setCurrentUserId('user_minsoo');
      setRooms(INITIAL_ROOMS);
      setSessions(INITIAL_SESSIONS);
      setActiveTab(0);
      setActiveSessionId(null);
      triggerToast('💿 데이터베이스 초기화 완료!', 'info');
    }
  };

  // User switching logic
  const handleSwitchUser = (userId: string) => {
    setCurrentUserId(userId);
    setActiveSessionId(null);
    const u = users.find(x => x.id === userId);
    if (u) {
      triggerToast(`⚡ ${u.name} 계정으로 전격 전환되었습니다!`, 'success');
    }
  };

  // Satellite GPS Sync Simulation
  const handleGpsSync = () => {
    triggerToast('🛰️ 위성 GPS 정보 수신 완료! 정밀 검색 기준이 동기화되었습니다.', 'info');
  };

  // Gender Constraint Checks and Chat Initiation
  const handleStartChatWithRoom = (room: KaraokeRoom) => {
    const isGenderRestricted =
      (room.gender === '남자만' && currentUser.gender !== '남자') ||
      (room.gender === '여자만' && currentUser.gender !== '여자');

    if (isGenderRestricted) {
      setGenderWarningLimit(room.gender);
      return;
    }

    const sessionId = `session_${room.hostId}_${currentUser.id}_${room.id}`;
    const exists = sessions.find(s => s.id === sessionId);

    if (!exists) {
      const hostUser = users.find(u => u.id === room.hostId) || {
        id: room.hostId,
        name: room.hostName,
        avatar: room.hostAvatar,
        gender: room.gender === '남자만' ? '남자' : '여자',
        ageRange: room.ageRange,
        musicPreferences: [],
        intro: 'CO-PLAY 동네 노래메이트',
        location: currentUser.location,
      };

      const newSession: ChatSession = {
        id: sessionId,
        roomId: room.id,
        roomTitle: room.title,
        partnerId: room.hostId,
        partnerName: room.hostName,
        partnerAvatar: room.hostAvatar,
        partnerIntro: hostUser.intro || '안녕하세요! 같이 즐겁게 코노 불러요~',
        messages: [],
        unreadCount: 0,
        lastTimestamp: new Date().toISOString(),
      };

      setSessions(prev => [newSession, ...prev]);
      setActiveSessionId(sessionId);
      setActiveTab(1);
      triggerToast('💬 새로운 1:1 대화방이 시작되었습니다!', 'success');
    } else {
      // Clear unread count on entry
      setSessions(prev =>
        prev.map(s => (s.id === sessionId ? { ...s, unreadCount: 0 } : s))
      );
      setActiveSessionId(sessionId);
      setActiveTab(1);
    }
  };

  // Simulated Chatbot Automatic Responses based on keywords
  const triggerSimulatedReply = (sessionId: string, userText: string, hasImage?: boolean) => {
    setIsTyping(sessionId);

    // Dynamic timeout based on message length (1.5s to 2.5s)
    const replyDelay = Math.max(1200, Math.min(2500, userText.length * 100));

    setTimeout(() => {
      setSessions(prev => {
        const sessionIndex = prev.findIndex(s => s.id === sessionId);
        if (sessionIndex === -1) return prev;

        const session = prev[sessionIndex];
        let replyText = '좋아요! 시간과 장소 자세히 맞춰봐요 🎤 바로 출발할까요?';

        if (hasImage) {
          replyText = `우와! 📸 보내주신 실시간 인증 사진 대박이네요! 노래방 조명 분위기 완전 핫하고 신나 보여요 🤩 저도 마침 준비 거의 다 끝났습니다. 금방 거기로 갈게요!!`;
        } else {
          const text = userText.toLowerCase();
          if (text.includes('어디') || text.includes('장소') || text.includes('위치') || text.includes('코노')) {
            replyText = `저는 ${session.partnerName}입니다! 이 근처 사거리에 있는 부스 노래방 시설이 완전 깔끔하고 음향도 좋더라고요. 거기로 가실래요? 📍`;
          } else if (text.includes('시간') || text.includes('몇시') || text.includes('언제')) {
            replyText = '저는 지금 바로도 출발 가능하고, 오늘 저녁 7~8시쯤 퇴근하고 가볍게 달리는 것도 완전 괜찮습니다! 언제가 편하신가요? 🕒';
          } else if (text.includes('곡') || text.includes('노래') || text.includes('장르') || text.includes('가수') || text.includes('애창')) {
            replyText = '저는 요즘 신나는 테크노 댄스곡이나 레트로 가요 자주 불러요! 지르는 락 발라드 듀엣도 완전 자신있습니다 🎙️ 편하게 선곡하세요!';
          } else if (text.includes('쏜다') || text.includes('정산') || text.includes('돈') || text.includes('계산')) {
            replyText = '정산은 깔끔하게 더치페이(1/N)하거나 가볍게 마실 음료수 내기 한판 코노 점수 대결로 정해보는 건 어떨까요? 💸';
          }
        }

        const newMsg: Message = {
          id: `sim_${Date.now()}`,
          senderId: session.partnerId,
          text: replyText,
          timestamp: new Date().toISOString(),
        };

        const updatedMessages = [...session.messages, newMsg];

        const updatedSessions = [...prev];
        updatedSessions[sessionIndex] = {
          ...session,
          messages: updatedMessages,
          lastTimestamp: new Date().toISOString(),
          unreadCount: activeSessionId === sessionId ? 0 : session.unreadCount + 1,
        };

        return updatedSessions;
      });

      setIsTyping(null);
    }, replyDelay);
  };

  // Send message action
  const handleSendMessage = (text: string, imageUrl?: string) => {
    if (!text.trim() && !imageUrl && !activeSessionId) return;

    const newMsg: Message = {
      id: `user_${Date.now()}`,
      senderId: currentUserId,
      text: text,
      imageUrl: imageUrl,
      timestamp: new Date().toISOString(),
    };

    setSessions(prev =>
      prev.map(s => {
        if (s.id === activeSessionId) {
          return {
            ...s,
            messages: [...s.messages, newMsg],
            lastTimestamp: new Date().toISOString(),
          };
        }
        return s;
      })
    );

    setChatInputValue('');
    triggerSimulatedReply(activeSessionId, text, !!imageUrl);
  };

  // Capture photo using canvas
  const handleCapturePhoto = () => {
    if (videoRef.current && cameraStream) {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg');
        // Send image message immediately!
        handleSendMessage('📸 즉석 카메라 인증 샷 전송!', dataUrl);
        setShowCameraModal(false);
        triggerToast('📸 실시간 노래방 인증 샷이 전송되었습니다!', 'success');
      }
    }
  };

  // Send selected simulation scene filter photo
  const handleSendPresetPhoto = (url: string, name: string) => {
    handleSendMessage(`📸 즉석 노래방 인증 샷: [${name}]`, url);
    setShowCameraModal(false);
    triggerToast('✨ 노래방 시뮬레이션 필터 샷이 전송되었습니다!', 'success');
  };

  // Quick helper for profile edits
  const handleUpdateProfile = (updates: Partial<UserProfile>) => {
    setUsers(prev =>
      prev.map(u => (u.id === currentUserId ? { ...u, ...updates } : u))
    );
  };

  // Quick helper for creating a new room
  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomForm.title.trim() || !newRoomForm.description.trim()) {
      alert('제목과 상세 정보를 모두 입력해 주세요.');
      return;
    }

    const newRoom: KaraokeRoom = {
      id: `room_${Date.now()}`,
      title: newRoomForm.title,
      description: newRoomForm.description,
      hostId: currentUser.id,
      hostName: currentUser.name,
      hostAvatar: currentUser.avatar,
      karaokeType: newRoomForm.karaokeType,
      capacity: newRoomForm.capacity,
      gender: newRoomForm.gender,
      ageRange: newRoomForm.ageRange,
      paymentMethod: newRoomForm.paymentMethod,
      coordinate: currentUser.location.coordinate,
    };

    setRooms(prev => [newRoom, ...prev]);
    setShowCreateModal(false);
    setNewRoomForm({
      title: '',
      description: '',
      karaokeType: '코인노래방',
      capacity: 2,
      gender: '성별무관',
      ageRange: '연령무관',
      paymentMethod: '1/N 정산 🧾',
    });
    triggerToast('✨ 내 주변 실시간 노래메이트 구함글이 게시되었습니다!', 'success');
  };

  // Filter and Sort rooms dynamically by Haversine Distance
  const filteredRooms = rooms
    .filter(room => {
      const matchesKeyword =
        room.title.toLowerCase().includes(searchKeyword.toLowerCase()) ||
        room.description.toLowerCase().includes(searchKeyword.toLowerCase()) ||
        room.hostName.toLowerCase().includes(searchKeyword.toLowerCase());

      const matchesType = karaokeFilter === '전체' || room.karaokeType === karaokeFilter;

      return matchesKeyword && matchesType;
    })
    .sort((a, b) => {
      const distA = calculateDistance(currentUser.location.coordinate, a.coordinate);
      const distB = calculateDistance(currentUser.location.coordinate, b.coordinate);
      return distA - distB;
    });

  // Calculate global unread count
  const totalUnreadCount = sessions.reduce((acc, s) => acc + s.unreadCount, 0);

  return (
    <div className="min-h-screen bg-[#070514] text-slate-100 font-sans antialiased overflow-x-hidden">
      {/* BACKGROUND EFFECTS */}
      <div className="absolute top-0 left-0 w-full h-[600px] bg-gradient-to-b from-[#25103f]/30 via-transparent to-transparent pointer-events-none" />
      <div className="absolute top-1/4 left-1/10 w-[400px] h-[400px] bg-indigo-500/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute top-1/2 right-1/10 w-[400px] h-[400px] bg-rose-500/10 rounded-full blur-[120px] pointer-events-none" />

      {/* GLOBAL HEADER (Desktop layout wrapper) */}
      <div className="max-w-7xl mx-auto px-4 py-6 md:py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 relative z-10">
        
        {/* LEFT COLUMN: INTERACTIVE CONTROL PANEL & SIMULATION METRICS (Desktop Only) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-slate-900/80 backdrop-blur-xl border border-white/10 rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-yellow-400/20 rounded-lg border border-yellow-400/40">
                <Sparkles className="w-5 h-5 text-[#ffe600]" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white tracking-tight">테스트 & 시뮬레이터 센터</h2>
                <p className="text-xs text-slate-400">실시간 조건 매칭 변경 테스트용 제어반</p>
              </div>
            </div>

            <div className="text-xs text-slate-300 leading-relaxed mb-5 bg-white/5 p-3 rounded-lg border border-white/5">
              💡 <span className="font-semibold text-[#08d9d1]">성별 제한 매칭 테스트 방법:</span>
              <br />
              현재 회원의 성별과 다른 방(예: 남자인데 "여자만" 전용 방)의 <b>1:1 대화하기</b>를 클릭하면 
              매칭 제한 락 엔진 경고가 뜹니다! 아래 <b>시뮬레이션 프로필 변경</b> 버튼을 통해 성별과 위치를 바꾸어 직접 확인해보세요.
            </div>

            {/* PERSONA SWITCHER */}
            <div className="space-y-3">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                👥 시뮬레이션 활성 사용자 변경
              </label>
              <div className="grid grid-cols-1 gap-2">
                {users.map(u => {
                  const isActive = u.id === currentUserId;
                  return (
                    <button
                      key={u.id}
                      onClick={() => handleSwitchUser(u.id)}
                      className={`flex items-center justify-between p-3 rounded-xl border text-left transition-all ${
                        isActive
                          ? 'bg-yellow-400/15 border-[#ffe600] text-white shadow-lg'
                          : 'bg-white/5 border-white/5 text-slate-300 hover:bg-white/10 hover:border-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{u.avatar}</span>
                        <div>
                          <div className="text-sm font-bold flex items-center gap-1.5">
                            {u.name}
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-medium ${
                              u.gender === '남자' ? 'bg-blue-500/20 text-blue-300' : 'bg-pink-500/20 text-pink-300'
                            }`}>
                              {u.gender} • {u.ageRange}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 truncate max-w-[200px]">
                            {u.intro}
                          </div>
                        </div>
                      </div>
                      {isActive && <Check className="w-4 h-4 text-[#ffe600] flex-shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="h-px bg-white/10 my-5" />

            {/* EXTRA ACTION CONTROLS */}
            <div className="space-y-3">
              <button
                onClick={handleGpsSync}
                className="w-full py-2.5 px-4 bg-gradient-to-r from-cyan-500/20 to-blue-500/20 hover:from-cyan-500/30 hover:to-blue-500/30 border border-[#08d9d1]/40 rounded-xl text-xs font-bold text-[#08d9d1] flex items-center justify-center gap-2 transition-all active:scale-95"
              >
                <Compass className="w-4 h-4 animate-spin-slow" />
                위성 GPS 좌표 동기화 (Haversine 리소팅)
              </button>

              <button
                onClick={handleResetDatabase}
                className="w-full py-2.5 px-4 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 rounded-xl text-xs font-bold text-red-400 flex items-center justify-center gap-2 transition-all active:scale-95"
              >
                <RefreshCw className="w-4 h-4" />
                테스트 데이터베이스 완전 초기화
              </button>
            </div>
          </div>

          {/* APP FEATURES INFO PANEL */}
          <div className="bg-slate-900/60 backdrop-blur-md border border-white/5 rounded-2xl p-6 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Info className="w-4 h-4 text-[#08d9d1]" />
              CO-PLAY 서비스 핵심 스펙
            </h3>
            <ul className="space-y-2.5 text-xs text-slate-400">
              <li className="flex items-start gap-2">
                <span className="text-[#ffe600] font-bold">✓</span>
                <span><b>실시간 1:1 대화방 개설</b>: 모집자와 즉시 대화하여 번개 약속 조율이 가능합니다.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#ffe600] font-bold">✓</span>
                <span><b>성별 조건 강제 필터</b>: 남성/여성 매칭 제한이 기입된 방은 안전을 위하여 진입이 자동 차단됩니다.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#ffe600] font-bold">✓</span>
                <span><b>자동 챗 시뮬레이터</b>: 메세지를 입력하거나 빠른 조율 칩을 누르면 챗봇이 정교한 대답을 전송합니다.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#ffe600] font-bold">✓</span>
                <span><b>정밀 좌표 정렬</b>: 가상 주거지 변경에 맞추어 노래방들과의 실거리(m/km)가 정밀하게 실시간 재소팅됩니다.</span>
              </li>
            </ul>
          </div>
        </div>

        {/* RIGHT COLUMN: HIGH-FIDELITY MOBILE DEVICE PREVIEW (The Main Frame) */}
        <div className="lg:col-span-8 flex justify-center items-start">
          <div className="w-full max-w-[450px] bg-[#0f0c29] border-4 border-slate-800 rounded-[40px] shadow-[0_0_50px_rgba(0,0,0,0.8),_0_0_30px_rgba(255,46,99,0.15)] overflow-hidden flex flex-col relative aspect-[9/19] min-h-[780px]">
            
            {/* DEVICE STATUS BAR */}
            <div className="bg-[#0f0c29] text-[10px] text-slate-400 px-6 py-2.5 flex justify-between items-center select-none border-b border-white/5 relative z-30">
              <span className="font-bold font-display tracking-tight text-white flex items-center gap-1">
                CO-PLAY LTE
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              </span>
              <div className="w-32 h-4.5 bg-black rounded-full absolute left-1/2 -translate-x-1/2 flex items-center justify-center">
                <div className="w-3 h-3 bg-slate-900 rounded-full border border-slate-800" />
              </div>
              <span className="font-mono text-slate-300 font-medium">AM 11:30</span>
            </div>

            {/* STICKY APPLICATION TOP BRAND HEADER */}
            {!(activeTab === 1 && activeSessionId !== null) && (
              <div className="bg-gradient-to-r from-[#0f0c29] to-[#2d0b5a] px-5 py-4 border-b border-white/10 flex items-center justify-between relative z-20">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 bg-[#ffe600] rounded-xl flex items-center justify-center shadow-[0_2px_10px_rgba(255,230,0,0.4)]">
                    <span className="text-xl">🎙️</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[15px] font-black tracking-tight text-white">노래친구</span>
                      <span className="text-[9px] bg-yellow-400/20 text-[#ffe600] px-1.5 py-0.5 rounded font-black border border-yellow-400/30">
                        CO-PLAY
                      </span>
                    </div>
                    <span className="text-[9px] text-slate-400 block mt-0.5">실시간 내 동네 코노 매칭 서비스</span>
                  </div>
                </div>

                {/* ACTIVE PROFILE PILL IN APP */}
                <button
                  onClick={() => setActiveTab(2)}
                  className="flex items-center gap-1.5 bg-white/5 hover:bg-white/10 border border-white/10 px-2.5 py-1.5 rounded-full transition-all text-left"
                >
                  <span className="text-xs">{currentUser.avatar}</span>
                  <div className="hidden min-[360px]:block">
                    <div className="text-[9px] font-black text-white leading-tight truncate max-w-[50px]">
                      {currentUser.name}
                    </div>
                    <div className="text-[8px] text-[#08d9d1] font-bold">
                      {currentUser.location.address.split(' ')[1]}
                    </div>
                  </div>
                </button>
              </div>
            )}

            {/* MOBILE INTERACTIVE VIEWS BODY */}
            <div className="flex-1 overflow-y-auto bg-[#0a071e] pb-24 relative">
              <AnimatePresence mode="wait">
                {activeTab === 0 && (
                  <motion.div
                    key="tab-matching"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.15 }}
                    className="p-4 space-y-4"
                  >
                    {/* GPS LOCATION BANNER */}
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#ffe600]" />
                          <span className="text-[10px] font-bold text-[#ffe600] uppercase tracking-wider">
                            실시간 내 주거지 기준
                          </span>
                        </div>
                        <button
                          onClick={handleGpsSync}
                          className="text-[9px] bg-yellow-400/20 text-[#ffe600] font-black px-2 py-1 rounded-lg border border-yellow-400/30 hover:bg-yellow-400/30 active:scale-95 transition-all"
                        >
                          GPS 갱신 🛰️
                        </button>
                      </div>
                      <div>
                        <div className="text-sm font-extrabold text-white flex items-center gap-1">
                          📍 {currentUser.location.address}
                        </div>
                        <span className="text-[9px] text-slate-400 block mt-1">
                          설정된 좌표를 기점으로 근방 노래친구 구함글을 자동 소팅합니다.
                        </span>
                      </div>
                    </div>

                    {/* SEARCH INPUT */}
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="방 제목, 장르, 닉네임 검색..."
                        value={searchKeyword}
                        onChange={(e) => setSearchKeyword(e.target.value)}
                        className="w-full bg-white/5 hover:bg-white/8 focus:bg-white/10 border border-white/10 focus:border-yellow-400/40 rounded-xl py-2.5 pl-9 pr-4 text-xs text-white placeholder-slate-500 outline-none transition-all"
                      />
                      {searchKeyword && (
                        <button
                          onClick={() => setSearchKeyword('')}
                          className="w-5 h-5 absolute right-2.5 top-1/2 -translate-y-1/2 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-xs text-white"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    {/* CATEGORY FILTER CHIPS */}
                    <div className="flex items-center gap-2">
                      {['전체', '코인노래방', '노래타운'].map(filter => {
                        const isSelected = karaokeFilter === filter;
                        const label = filter === '전체' ? '🌐 전체' : filter === '코인노래방' ? '🪙 코노만' : '🍸 노래타운';
                        return (
                          <button
                            key={filter}
                            onClick={() => setKaraokeFilter(filter)}
                            className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all ${
                              isSelected
                                ? 'bg-[#ffe600] border-transparent text-[#0f0c29] shadow-lg shadow-yellow-400/20'
                                : 'bg-white/5 border-white/5 text-slate-300 hover:bg-white/8'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>

                    {/* TITLE BAR */}
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 px-1">
                      <span>실시간 모임 검색 ({filteredRooms.length}개)</span>
                      <span>거리순 정렬</span>
                    </div>

                    {/* MOUNTING AVAILABLE LIST */}
                    {filteredRooms.length === 0 ? (
                      <div className="text-center py-12 bg-white/2 border border-white/5 rounded-2xl p-4 text-slate-400">
                        <Users className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                        <p className="text-xs">내 주변에 게시된 구함방이 없습니다.</p>
                        <p className="text-[10px] text-slate-500 mt-1">
                          마이페이지에서 가상 동네 위치를 변경해 보세요!
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {filteredRooms.map(room => {
                          const dist = calculateDistance(currentUser.location.coordinate, room.coordinate);
                          const isHost = room.hostId === currentUserId;
                          
                          // Gender Constraint Logic
                          const isGenderRestricted =
                            (room.gender === '남자만' && currentUser.gender !== '남자') ||
                            (room.gender === '여자만' && currentUser.gender !== '여자');

                          return (
                            <div
                              key={room.id}
                              className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3 relative overflow-hidden group"
                            >
                              {/* HOST PROFILE BAR */}
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <div className="w-8 h-8 bg-white/10 rounded-full flex items-center justify-center border border-white/10">
                                    <span className="text-lg">{room.hostAvatar}</span>
                                  </div>
                                  <div>
                                    <div className="flex items-center gap-1.5">
                                      <span className="text-xs font-bold text-white leading-none">
                                        {room.hostName}
                                      </span>
                                      {isHost && (
                                        <span className="text-[8px] bg-cyan-400/20 text-[#08d9d1] font-bold border border-cyan-400/30 px-1.5 py-0.5 rounded">
                                          내 구함방
                                        </span>
                                      )}
                                    </div>
                                    <span className="text-[9px] text-slate-400 block mt-0.5">
                                      {room.karaokeType} • {room.paymentMethod.replace(' 내가 쏜다! 💸', '쏜다!').replace(' 1/N 정산 🧾', '1/N')}
                                    </span>
                                  </div>
                                </div>

                                {/* 거리 태그 */}
                                <div className="bg-[#08d9d1] text-[#0f0c29] text-[9px] font-black px-2 py-0.5 rounded-full">
                                  {formatDistance(dist)}
                                </div>
                              </div>

                              {/* ROOM DETAILS */}
                              <div className="space-y-1">
                                <h4 className="text-xs font-black text-white leading-normal tracking-tight group-hover:text-[#ffe600] transition-colors">
                                  {room.title}
                                </h4>
                                <p className="text-[11px] text-slate-300 leading-normal line-clamp-2">
                                  {room.description}
                                </p>
                              </div>

                              {/* GRID MATRIX SPECIFICATIONS */}
                              <div className="grid grid-cols-2 gap-1.5 bg-black/30 p-2.5 rounded-xl border border-white/5">
                                <div className="flex items-center gap-1.5 text-[10px] text-slate-300">
                                  <Users className="w-3 h-3 text-[#08d9d1]" />
                                  <span>모집: <b>{room.capacity}명</b></span>
                                </div>
                                <div className="flex items-center gap-1.5 text-[10px] text-slate-300">
                                  <Shield className="w-3 h-3 text-[#ff2e63]" />
                                  <span className="truncate">
                                    성별: <b className={room.gender === '남자만' ? 'text-blue-400' : room.gender === '여자만' ? 'text-pink-400' : 'text-slate-200'}>{room.gender}</b>
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5 text-[10px] text-slate-300">
                                  <Baby className="w-3 h-3 text-purple-400" />
                                  <span>연령: <b>{room.ageRange}</b></span>
                                </div>
                                <div className="flex items-center gap-1.5 text-[10px] text-slate-300">
                                  <Coins className="w-3 h-3 text-amber-400" />
                                  <span className="truncate"><b>{room.paymentMethod}</b></span>
                                </div>
                              </div>

                              {/* ACTIONS */}
                              {isHost ? (
                                <div className="text-center text-[10px] text-slate-400 italic py-1 border-t border-white/5 mt-1">
                                  다른 사용자가 대화를 개설하면 실시간 알림이 울립니다.
                                </div>
                              ) : isGenderRestricted ? (
                                <button
                                  onClick={() => handleStartChatWithRoom(room)}
                                  className="w-full py-2.5 bg-white/2 hover:bg-white/5 border border-white/5 rounded-xl text-[11px] font-bold text-slate-500 flex items-center justify-center gap-1"
                                >
                                  대화 제한됨 ({room.gender} 전용) 🔒
                                </button>
                              ) : (
                                <button
                                  onClick={() => handleStartChatWithRoom(room)}
                                  className="w-full py-2.5 bg-[#ff2e63] hover:bg-[#ff2e63]/90 active:scale-[0.98] rounded-xl text-[11px] font-black text-white flex items-center justify-center gap-1 shadow-lg shadow-pink-500/20 transition-all glow-pink"
                                >
                                  <span>1:1 대화로 약속 잡기</span>
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </motion.div>
                )}

                {/* TAB 2: ACTIVE CHATS OR CONVERSATIONS LIST */}
                {activeTab === 1 && (
                  <motion.div
                    key="tab-chat"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.15 }}
                    className="flex flex-col h-full"
                  >
                    {!activeSessionId ? (
                      // CHAT LIST
                      <div className="p-4 space-y-3">
                        <h3 className="text-xs font-bold text-slate-400 px-1 mb-2 uppercase tracking-wider">
                          활성 번개 대화 목록 ({sessions.length})
                        </h3>

                        {sessions.length === 0 ? (
                          <div className="text-center py-20 bg-white/2 border border-white/5 rounded-2xl p-4 text-slate-400">
                            <MessageSquare className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                            <p className="text-xs">진행 중인 1:1 조율 대화가 없습니다.</p>
                            <p className="text-[10px] text-slate-500 mt-1">
                              '친구구함'에서 마음에 드는 코노 친구에게 대화를 걸어보세요!
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {sessions.map(session => {
                              const lastMsgObj = session.messages[session.messages.length - 1];
                              const lastMsgText = lastMsgObj ? lastMsgObj.text : '새로운 약속 대화방이 열렸습니다.';
                              const lastTimeText = lastMsgObj
                                ? new Date(lastMsgObj.timestamp).toLocaleTimeString('ko-KR', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })
                                : '';

                              return (
                                <button
                                  key={session.id}
                                  onClick={() => {
                                    setSessions(prev =>
                                      prev.map(s => (s.id === session.id ? { ...s, unreadCount: 0 } : s))
                                    );
                                    setActiveSessionId(session.id);
                                  }}
                                  className="w-full bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl p-4 text-left flex items-start gap-3 transition-all active:scale-[0.99]"
                                >
                                  <div className="relative flex-shrink-0">
                                    <div className="w-11 h-11 bg-white/10 rounded-full flex items-center justify-center border border-white/10 text-2xl">
                                      {session.partnerAvatar}
                                    </div>
                                    <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-[#0a071e] rounded-full" />
                                  </div>

                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between">
                                      <span className="text-xs font-bold text-white truncate">
                                        {session.partnerName}
                                      </span>
                                      <span className="text-[8px] text-slate-500 font-medium">
                                        {lastTimeText}
                                      </span>
                                    </div>

                                    <div className="text-[9px] font-bold text-[#ff2e63] truncate mt-0.5">
                                      📍 {session.roomTitle}
                                    </div>

                                    <p className="text-[11px] text-slate-300 truncate mt-1">
                                      {lastMsgText}
                                    </p>
                                  </div>

                                  {session.unreadCount > 0 && (
                                    <div className="bg-[#ff2e63] text-white text-[9px] font-black w-4.5 h-4.5 rounded-full flex items-center justify-center flex-shrink-0 self-center">
                                      {session.unreadCount}
                                    </div>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    ) : (
                      // ACTIVE CHAT SCREEN
                      <div className="flex flex-col h-full bg-[#0a071e] min-h-[660px]">
                        {/* CHAT SESSION HEADER */}
                        {(() => {
                          const session = sessions.find(s => s.id === activeSessionId)!;
                          if (!session) return null;

                          return (
                            <>
                              <div className="bg-[#15123a] px-3 py-3 border-b border-white/10 flex items-center gap-2 select-none relative z-10">
                                <button
                                  onClick={() => setActiveSessionId(null)}
                                  className="p-1.5 bg-white/5 hover:bg-white/10 text-white rounded-lg transition-all"
                                >
                                  <ArrowLeft className="w-4 h-4" />
                                </button>

                                <div className="w-9 h-9 bg-white/10 rounded-full flex items-center justify-center text-xl border border-white/10">
                                  {session.partnerAvatar}
                                </div>

                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-bold text-white truncate leading-none">
                                      {session.partnerName}
                                    </span>
                                    <span className="inline-flex items-center gap-1 text-[8px] bg-green-500/20 text-green-400 px-1 rounded border border-green-500/30">
                                      온라인
                                    </span>
                                  </div>
                                  <span className="text-[9px] text-slate-400 truncate block mt-0.5">
                                    {session.partnerIntro}
                                  </span>
                                </div>
                              </div>

                              {/* LINKED ROOM BADGE */}
                              <div className="bg-white/3 px-4 py-2 border-b border-white/5 flex items-center gap-1.5 text-[10px] text-slate-300">
                                <span className="text-[#ff2e63] font-bold flex-shrink-0">[모집방 연계]</span>
                                <span className="truncate font-semibold text-white">{session.roomTitle}</span>
                              </div>

                              {/* MESSAGES CONSOLE */}
                              <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[350px]">
                                {session.messages.length === 0 ? (
                                  <div className="text-center py-10 text-slate-500 text-xs leading-relaxed space-y-1">
                                    <p>🤝 매칭 약속을 위한 대화방이 활성화되었습니다.</p>
                                    <p className="text-[10px]">인사를 나누고 가실 노래방 위치와 시간을 확인해보세요!</p>
                                  </div>
                               ) : (
                                  session.messages.map(msg => {
                                    const isMe = msg.senderId === currentUserId;
                                    const timeText = new Date(msg.timestamp).toLocaleTimeString('ko-KR', {
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    });

                                    return (
                                      <div
                                        key={msg.id}
                                        className={`flex items-end gap-1.5 ${isMe ? 'justify-end' : 'justify-start'}`}
                                      >
                                        {!isMe && (
                                          <div className="w-6 h-6 bg-white/10 rounded-full flex items-center justify-center text-xs border border-white/10 self-start mt-0.5">
                                            {session.partnerAvatar}
                                          </div>
                                        )}

                                        <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} max-w-[230px] gap-1.5`}>
                                          {msg.imageUrl && (
                                            <div 
                                              onClick={() => setSelectedPreviewImage(msg.imageUrl || null)}
                                              className="relative rounded-2xl overflow-hidden border border-white/10 shadow-lg cursor-pointer max-w-full group/img bg-slate-950"
                                            >
                                              <img
                                                src={msg.imageUrl}
                                                alt="Shared capture"
                                                className="object-cover max-h-[160px] w-full rounded-2xl group-hover/img:scale-105 transition-transform duration-300"
                                                referrerPolicy="no-referrer"
                                              />
                                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/img:opacity-100 flex items-center justify-center transition-opacity text-white text-[10px] font-bold">
                                                🔍 크게 보기
                                              </div>
                                            </div>
                                          )}
                                          {msg.text && (
                                            <div
                                              className={`px-3 py-2 rounded-2xl text-xs leading-relaxed break-words ${
                                                isMe
                                                  ? 'bg-[#ff2e63] text-white rounded-tr-none font-bold shadow-md shadow-pink-500/10'
                                                  : 'bg-white/8 text-white rounded-tl-none border border-white/5'
                                              }`}
                                            >
                                              {msg.text}
                                            </div>
                                          )}
                                        </div>

                                        <span className="text-[8px] text-slate-500 font-medium pb-0.5">
                                          {timeText}
                                        </span>
                                      </div>
                                    );
                                  })
                                )}

                                {/* Typing indicator bubble */}
                                {isTyping === session.id && (
                                  <div className="flex items-center gap-1.5">
                                    <div className="w-6 h-6 bg-white/10 rounded-full flex items-center justify-center text-xs border border-white/10">
                                      {session.partnerAvatar}
                                    </div>
                                    <div className="bg-white/5 border border-white/5 px-3 py-2 rounded-2xl rounded-tl-none text-[10px] text-slate-400 flex items-center gap-1">
                                      <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" />
                                      <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0.2s]" />
                                      <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0.4s]" />
                                      <span className="ml-1">작성 중...</span>
                                    </div>
                                  </div>
                                )}

                                <div ref={chatEndRef} />
                              </div>

                              {/* QUICK CONTEXT SUGGESTIONS CHIPS */}
                              <div className="bg-slate-950/80 border-t border-b border-white/5 py-1.5 overflow-x-auto whitespace-nowrap flex items-center gap-2 px-3 scrollbar-none">
                                <span className="text-[8px] font-black text-slate-500 uppercase flex-shrink-0">
                                  ⚡ 빠른 조율:
                                </span>
                                {[
                                  { label: '📍 장소 물어보기', msg: '혹시 가시려는 노래방 상세 위치가 어디인가요?' },
                                  { label: '🕒 시간 제안하기', msg: '오늘 혹시 몇 시쯤 만나서 출발하나요?' },
                                  { label: '🎙️ 애창장르 묻기', msg: '어떤 아티스트나 노래 부르시는 거 좋아하시나요?' },
                                  { label: '💸 정산방법 제안', msg: '정산은 1/N로 깔끔하게 카카오송금 할까요?' }
                                ].map((chip, idx) => (
                                  <button
                                    key={idx}
                                    onClick={() => handleSendMessage(chip.msg)}
                                    className="bg-white/5 hover:bg-white/10 border border-white/5 rounded-lg px-2.5 py-1 text-[10px] font-bold text-slate-300 transition-all cursor-pointer flex-shrink-0"
                                  >
                                    {chip.label}
                                  </button>
                                ))}
                              </div>

                              {/* MAIN CONSOLE INPUT BAR */}
                              <div className="p-3 bg-[#0f0c29] border-t border-white/10 flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setShowCameraModal(true);
                                    setCameraError(null);
                                  }}
                                  className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#2d0b5a] to-pink-500/20 hover:to-pink-500/30 border border-pink-500/30 flex items-center justify-center text-pink-400 active:scale-95 transition-all cursor-pointer shadow-[0_2px_8px_rgba(255,46,99,0.15)]"
                                  title="즉석 사진 공유하기"
                                >
                                  <Camera className="w-5 h-5 animate-pulse" />
                                </button>
                                <input
                                  type="text"
                                  placeholder="메시지를 입력하세요..."
                                  value={chatInputValue}
                                  onChange={(e) => setChatInputValue(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      handleSendMessage(chatInputValue);
                                    }
                                  }}
                                  className="flex-1 bg-white/5 border border-white/10 focus:border-[#08d9d1]/40 rounded-xl px-4 py-2 text-xs text-white placeholder-slate-500 outline-none outline-0"
                                />
                                <button
                                  onClick={() => handleSendMessage(chatInputValue)}
                                  disabled={!chatInputValue.trim()}
                                  className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                                    chatInputValue.trim()
                                      ? 'bg-[#08d9d1] text-[#0f0c29] active:scale-95'
                                      : 'bg-white/5 text-slate-600'
                                  }`}
                                >
                                  <Send className="w-4 h-4" />
                                </button>
                              </div>
                            </>
                          );
                        })()}
                      </div>
                    )}
                  </motion.div>
                )}

                {/* TAB 3: USER SETTINGS & PROFILE PORT */}
                {activeTab === 2 && (
                  <motion.div
                    key="tab-profile"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.15 }}
                    className="p-4 space-y-4"
                  >
                    <div className="flex items-center gap-2 text-white">
                      <User className="w-4 h-4 text-[#ffe600]" />
                      <h3 className="text-xs font-bold uppercase tracking-wider">나의 프로필 카드 편집</h3>
                    </div>

                    <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-4">
                      {/* EMOJI AVATAR SELECTOR */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-400 uppercase block">
                          프로필 아바타 (아이콘 선택)
                        </label>
                        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                          {['🤠', '💅', '🐯', '🐱', '🎧', '🎤', '🔥', '🦄'].map(emoji => {
                            const isSelected = currentUser.avatar === emoji;
                            return (
                              <button
                                key={emoji}
                                onClick={() => handleUpdateProfile({ avatar: emoji })}
                                className={`text-xl p-2 rounded-xl transition-all ${
                                  isSelected
                                    ? 'bg-purple-500/20 border-2 border-[#ffe600] text-white scale-110'
                                    : 'bg-white/3 border border-white/5 hover:bg-white/8'
                                }`}
                              >
                                {emoji}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* NAME INPUT */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-400 uppercase block">
                          회원 닉네임
                        </label>
                        <input
                          type="text"
                          value={currentUser.name}
                          onChange={(e) => handleUpdateProfile({ name: e.target.value })}
                          className="w-full bg-white/3 border border-white/5 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#08d9d1]/40"
                        />
                      </div>

                      {/* GENDER TRIGGER (Crucial for restriction testing!) */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-400 uppercase block">
                          성별 설정 (남성 전용 / 여성 전용 방 매칭 테스트용)
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          {(['남자', '여자'] as const).map(g => {
                            const isSelected = currentUser.gender === g;
                            return (
                              <button
                                key={g}
                                onClick={() => handleUpdateProfile({ gender: g })}
                                className={`py-2 px-4 rounded-xl text-xs font-bold border transition-all ${
                                  isSelected
                                    ? g === '남자'
                                      ? 'bg-blue-500/20 border-blue-400 text-blue-300'
                                      : 'bg-pink-500/20 border-pink-400 text-pink-300'
                                    : 'bg-white/3 border-white/5 text-slate-400 hover:bg-white/8'
                                }`}
                              >
                                {g}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* MUSIC GENRES */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-400 uppercase block">
                          나의 코노 주력 장르 (중복 선택)
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {['발라드', '락/메탈', '아이돌 댄스', '인디/알앤비', 'J-Pop', '트로트', '힙합/랩'].map(genre => {
                            const isSelected = currentUser.musicPreferences.includes(genre);
                            return (
                              <button
                                key={genre}
                                onClick={() => {
                                  const current = [...currentUser.musicPreferences];
                                  const index = current.indexOf(genre);
                                  if (index > -1) {
                                    current.splice(index, 1);
                                  } else {
                                    current.push(genre);
                                  }
                                  handleUpdateProfile({ musicPreferences: current });
                                }}
                                className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold border transition-all ${
                                  isSelected
                                    ? 'bg-cyan-500/20 border-[#08d9d1] text-[#08d9d1]'
                                    : 'bg-white/2 border-white/5 text-slate-400 hover:bg-white/5'
                                }`}
                              >
                                {genre}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* INTRO BIO */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-400 uppercase block">
                          한 줄 자기소개 (모집방 대화시 전달됨)
                        </label>
                        <input
                          type="text"
                          value={currentUser.intro}
                          onChange={(e) => handleUpdateProfile({ intro: e.target.value })}
                          className="w-full bg-white/3 border border-white/5 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#08d9d1]/40"
                        />
                      </div>

                      {/* SAVE FEEDBACK */}
                      <button
                        onClick={() => triggerToast('💾 마이프로필 설정이 안전하게 실시간 저장되었습니다!', 'success')}
                        className="w-full py-2.5 bg-[#ffe600] text-[#0f0c29] text-xs font-black rounded-xl transition-all active:scale-[0.98]"
                      >
                        프로필 저장하기
                      </button>
                    </div>

                    {/* VIRTUAL LOCALITY SETTER */}
                    <div className="flex items-center gap-2 text-white mt-4">
                      <Compass className="w-4 h-4 text-[#08d9d1]" />
                      <h3 className="text-xs font-bold uppercase tracking-wider">가상 동네 이동 (정밀 핫스팟)</h3>
                    </div>

                    <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3">
                      <p className="text-[10px] text-slate-400 leading-relaxed">
                        모바일 GPS 접근이 제한된 환경에서도 번화가 핫스팟 가상 이동 시뮬레이션을 통해, 
                        해당 지역 방들과의 정밀 거리 계산(Haversine)을 즉시 실시간 확인 가능합니다.
                      </p>

                      <div className="grid grid-cols-1 gap-2">
                        {VIRTUAL_SPOTS.map(spot => {
                          const isSelected = currentUser.location.address === spot.address;
                          return (
                            <button
                              key={spot.address}
                              onClick={() => {
                                handleUpdateProfile({ location: spot });
                                triggerToast(`📍 ${spot.address.replace('서울 ', '')} 지역으로 가상 이동하였습니다!`, 'info');
                              }}
                              className={`p-3 rounded-xl border text-left transition-all ${
                                isSelected
                                  ? 'bg-[#08d9d1]/10 border-[#08d9d1] text-white'
                                  : 'bg-white/2 border-white/5 text-slate-300 hover:bg-white/5'
                              }`}
                            >
                              <div className="text-xs font-bold flex items-center gap-1.5">
                                <span className={isSelected ? 'text-[#08d9d1]' : 'text-slate-400'}>
                                  📍
                                </span>
                                {spot.address}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* FLOATING ACTION NEON BUTTON (FAB - Create Room) */}
            {activeTab === 0 && (
              <button
                onClick={() => setShowCreateModal(true)}
                className="absolute bottom-20 right-5 w-14 h-14 bg-[#ffe600] text-[#0f0c29] rounded-full flex items-center justify-center shadow-[0_4px_20px_rgba(255,230,0,0.4)] active:scale-90 transition-all cursor-pointer z-20 hover:scale-105"
              >
                <Plus className="w-7 h-7 font-black" />
              </button>
            )}

            {/* APPLICATION SYSTEM NAVIGATION BAR */}
            <div className="absolute bottom-0 left-0 right-0 h-16 bg-[#0f0c29]/95 backdrop-blur-md border-t border-white/10 flex items-center justify-around z-20">
              <button
                onClick={() => {
                  setActiveTab(0);
                  setActiveSessionId(null);
                }}
                className={`flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${
                  activeTab === 0 ? 'text-[#ffe600]' : 'text-slate-500 hover:text-slate-400'
                }`}
              >
                <Users className="w-5 h-5" />
                <span className="text-[9px] font-bold">친구구함</span>
              </button>

              <button
                onClick={() => {
                  setActiveTab(1);
                  setActiveSessionId(null);
                }}
                className={`flex-1 flex flex-col items-center justify-center gap-1 transition-colors relative ${
                  activeTab === 1 ? 'text-[#08d9d1]' : 'text-slate-500 hover:text-slate-400'
                }`}
              >
                <div className="relative">
                  <MessageSquare className="w-5 h-5" />
                  {totalUnreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-2 h-2 bg-[#ff2e63] rounded-full animate-pulse" />
                  )}
                </div>
                <span className="text-[9px] font-bold">대화방</span>
              </button>

              <button
                onClick={() => {
                  setActiveTab(2);
                  setActiveSessionId(null);
                }}
                className={`flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${
                  activeTab === 2 ? 'text-purple-400' : 'text-slate-500 hover:text-slate-400'
                }`}
              >
                <User className="w-5 h-5" />
                <span className="text-[9px] font-bold">마이페이지</span>
              </button>
            </div>

            {/* REAL-TIME TOAST OVERLAY PANEL */}
            <AnimatePresence>
              {toastMessage && (
                <motion.div
                  initial={{ opacity: 0, y: 50 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 50 }}
                  className="absolute bottom-20 left-4 right-4 z-50 pointer-events-none"
                >
                  <div className={`p-3 rounded-xl border text-center text-xs font-bold text-white shadow-xl ${
                    toastMessage.type === 'info'
                      ? 'bg-blue-600/90 border-blue-400/50'
                      : toastMessage.type === 'warn'
                      ? 'bg-[#ff2e63]/90 border-pink-400/50'
                      : 'bg-green-600/90 border-green-400/50'
                  }`}>
                    {toastMessage.text}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* APP MODAL: CREATE MATCHING ROOM FORM */}
            <AnimatePresence>
              {showCreateModal && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-black/80 backdrop-blur-sm z-40 flex items-end justify-center"
                >
                  <motion.div
                    initial={{ y: '100%' }}
                    animate={{ y: 0 }}
                    exit={{ y: '100%' }}
                    transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                    className="w-full bg-[#15123a] border-t-2 border-[#ffe600] rounded-t-[30px] p-5 space-y-4 max-h-[90%] overflow-y-auto select-none"
                  >
                    <div className="flex items-center justify-between border-b border-white/5 pb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">🎙️</span>
                        <h3 className="text-sm font-black text-white">동네 노래방 친구 구하기</h3>
                      </div>
                      <button
                        onClick={() => setShowCreateModal(false)}
                        className="p-1.5 hover:bg-white/10 rounded-full text-slate-400 hover:text-white transition-colors"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    <form onSubmit={handleCreateRoom} className="space-y-3.5 pb-6 text-xs text-slate-300">
                      {/* FORM TITLE */}
                      <div className="space-y-1">
                        <label className="font-bold text-slate-400">구함방 제목</label>
                        <input
                          type="text"
                          required
                          placeholder="예) 홍대 코노 듀엣하실 분 구해요"
                          value={newRoomForm.title}
                          onChange={(e) => setNewRoomForm(prev => ({ ...prev, title: e.target.value }))}
                          className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-[#ffe600]/40"
                        />
                      </div>

                      {/* FORM DESCRIPTION */}
                      <div className="space-y-1">
                        <label className="font-bold text-slate-400">약속 및 모집 상세 정보</label>
                        <textarea
                          required
                          rows={2}
                          placeholder="현재 위치와 원하는 아티스트, 정산 정보 등을 상세히 적어주시면 매칭이 훨씬 빠릅니다."
                          value={newRoomForm.description}
                          onChange={(e) => setNewRoomForm(prev => ({ ...prev, description: e.target.value }))}
                          className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-[#ffe600]/40 resize-none"
                        />
                      </div>

                      {/* KARAOKE TYPE */}
                      <div className="space-y-1">
                        <label className="font-bold text-slate-400 block mb-1">노래방 형태</label>
                        <div className="grid grid-cols-2 gap-2">
                          {(['코인노래방', '노래타운'] as const).map(type => (
                            <button
                              key={type}
                              type="button"
                              onClick={() => setNewRoomForm(prev => ({ ...prev, karaokeType: type }))}
                              className={`py-2 px-3 rounded-xl font-bold border transition-all ${
                                newRoomForm.karaokeType === type
                                  ? 'bg-[#ffe600] border-transparent text-[#0f0c29]'
                                  : 'bg-white/3 border-white/5 text-slate-400 hover:bg-white/5'
                              }`}
                            >
                              {type === '코인노래방' ? '🪙 코인노래방' : '🍸 노래타운'}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* PARAMETERS SUB-GRID (CAPACITY, GENDER LIMIT) */}
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="font-bold text-slate-400">최대 모집 인원</label>
                          <select
                            value={newRoomForm.capacity}
                            onChange={(e) => setNewRoomForm(prev => ({ ...prev, capacity: Number(e.target.value) }))}
                            className="w-full bg-[#15123a] border border-white/10 rounded-xl px-3 py-2 text-white outline-none"
                          >
                            {[2, 3, 4, 5, 6].map(n => (
                              <option key={n} value={n}>{n}명</option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-1">
                          <label className="font-bold text-slate-400">성별 제한 설정</label>
                          <select
                            value={newRoomForm.gender}
                            onChange={(e) => setNewRoomForm(prev => ({ ...prev, gender: e.target.value as any }))}
                            className="w-full bg-[#15123a] border border-white/10 rounded-xl px-3 py-2 text-white outline-none"
                          >
                            <option value="성별무관">성별무관</option>
                            <option value="남자만">남자만</option>
                            <option value="여자만">여자만</option>
                          </select>
                        </div>
                      </div>

                      {/* AGE LIMITS & SETTLEMENT */}
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="font-bold text-slate-400">선호 연령대</label>
                          <select
                            value={newRoomForm.ageRange}
                            onChange={(e) => setNewRoomForm(prev => ({ ...prev, ageRange: e.target.value as any }))}
                            className="w-full bg-[#15123a] border border-white/10 rounded-xl px-3 py-2 text-white outline-none"
                          >
                            <option value="연령무관">연령무관</option>
                            <option value="10대">10대</option>
                            <option value="20대">20대</option>
                            <option value="30대">30대</option>
                          </select>
                        </div>

                        <div className="space-y-1">
                          <label className="font-bold text-slate-400">정산 방식</label>
                          <select
                            value={newRoomForm.paymentMethod}
                            onChange={(e) => setNewRoomForm(prev => ({ ...prev, paymentMethod: e.target.value as any }))}
                            className="w-full bg-[#15123a] border border-white/10 rounded-xl px-3 py-2 text-white outline-none"
                          >
                            <option value="1/N 정산 🧾">1/N 정산 🧾</option>
                            <option value="내가 쏜다! 💸">내가 쏜다! 💸</option>
                          </select>
                        </div>
                      </div>

                      {/* SUBMIT BUTTON */}
                      <button
                        type="submit"
                        className="w-full py-3 bg-[#ffe600] text-[#0f0c29] rounded-xl font-black text-sm transition-all active:scale-[0.98] mt-3"
                      >
                        내 주변에 즉시 올리기 🎙️
                      </button>
                    </form>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* APP MODAL: GENDER RESTRICTION WARNING */}
            <AnimatePresence>
              {genderWarningLimit && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-black/85 backdrop-blur-sm z-50 flex items-center justify-center p-6"
                >
                  <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.9, opacity: 0 }}
                    className="w-full max-w-[320px] bg-[#15123a] border-2 border-[#ff2e63] rounded-2xl p-5 text-center space-y-4 shadow-2xl select-none"
                  >
                    <div className="w-12 h-12 bg-pink-500/10 text-[#ff2e63] rounded-full flex items-center justify-center mx-auto border border-pink-500/20">
                      <Lock className="w-6 h-6" />
                    </div>

                    <div className="space-y-1.5">
                      <h4 className="text-white font-extrabold text-sm">노래메이트 매칭 제한 안내</h4>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        해당 매칭글은 호스트가 <b>[{genderWarningLimit}]</b> 전용으로 설정한 안전 구함방입니다.
                        <br />
                        <br />
                        현재 회원님은 <b>[{currentUser.name} • {currentUser.gender}]</b> 계정으로 접속 중이시므로 
                        성별 제한 규칙에 의해 대화방 생성이 보류됩니다.
                      </p>
                    </div>

                    <div className="bg-white/5 p-2.5 rounded-lg border border-white/5 text-[10px] text-slate-300">
                      💡 테스트 제어반에서 여성 유저(코노매니아서연) 등으로 계정을 교체하면 대화 진입이 가능합니다!
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          setGenderWarningLimit(null);
                          // Auto switch to gender needed
                          const neededGender = genderWarningLimit === '남자만' ? '남자' : '여자';
                          const alternative = users.find(u => u.gender === neededGender);
                          if (alternative) {
                            handleSwitchUser(alternative.id);
                          }
                        }}
                        className="flex-1 py-2 bg-[#08d9d1] hover:bg-[#08d9d1]/90 text-[#0f0c29] text-[10px] font-black rounded-lg transition-all"
                      >
                        자격 계정으로 자동 교체
                      </button>
                      <button
                        onClick={() => setGenderWarningLimit(null)}
                        className="flex-1 py-2 bg-white/10 hover:bg-white/20 text-white text-[10px] font-bold rounded-lg transition-all"
                      >
                        닫기
                      </button>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* APP MODAL: CAMERA CAPTURE & SCENE SIMULATOR */}
            <AnimatePresence>
              {showCameraModal && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-black/90 backdrop-blur-sm z-50 flex flex-col justify-end"
                >
                  <motion.div
                    initial={{ y: '100%' }}
                    animate={{ y: 0 }}
                    exit={{ y: '100%' }}
                    transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                    className="bg-[#120f30] border-t border-white/10 rounded-t-[30px] p-5 space-y-4 max-h-[85%] overflow-y-auto"
                  >
                    {/* Header */}
                    <div className="flex items-center justify-between border-b border-white/5 pb-3">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 bg-pink-500/20 text-pink-400 rounded-lg animate-pulse">
                          <Camera className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-white font-extrabold text-sm leading-none">즉석 인증 사진 촬영 & 공유 📸</h4>
                          <span className="text-[10px] text-slate-400 mt-1 block">현재 내 모습이나 노래방 분위기를 친구와 공유하세요!</span>
                        </div>
                      </div>
                      <button
                        onClick={() => setShowCameraModal(false)}
                        className="p-1 hover:bg-white/10 rounded-full text-slate-400 hover:text-white transition-colors"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    {/* Camera Video Area */}
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        📹 실시간 웹캠 비디오
                      </label>
                      {cameraStream ? (
                        <div className="relative rounded-2xl overflow-hidden border-2 border-[#08d9d1] shadow-[0_0_15px_rgba(8,217,209,0.2)] bg-black">
                          <video
                            ref={videoRef}
                            autoPlay
                            playsInline
                            className="w-full h-[200px] object-cover scale-x-[-1]"
                          />
                          <div className="absolute top-2 left-2 bg-black/60 px-2 py-0.5 rounded text-[8px] font-black text-[#08d9d1] uppercase tracking-widest flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                            LIVE FEED
                          </div>
                        </div>
                      ) : (
                        <div className="h-[140px] bg-white/3 border border-dashed border-white/10 rounded-2xl p-4 flex flex-col items-center justify-center text-center space-y-2">
                          <span className="text-2xl animate-bounce">🎙️</span>
                          <p className="text-[11px] text-slate-300 font-bold leading-tight">
                            기기 실시간 카메라 검색 중...
                          </p>
                          <p className="text-[9px] text-slate-500 leading-normal max-w-[280px]">
                            보안 iframe 정책 등으로 기기 카메라가 차단된 경우, 아래 실시간 <b>코노 분위기 시뮬레이터</b>를 클릭하여 완벽히 테스트해보세요!
                          </p>
                        </div>
                      )}

                      {cameraStream && (
                        <button
                          onClick={handleCapturePhoto}
                          className="w-full py-3 bg-[#08d9d1] hover:bg-[#08d9d1]/90 text-[#0f0c29] font-black text-xs rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg active:scale-[0.98]"
                        >
                          <Camera className="w-4 h-4" />
                          찰칵! 즉석 사진 촬영하여 전송
                        </button>
                      )}
                    </div>

                    {/* Divider */}
                    <div className="flex items-center gap-3 py-1">
                      <div className="h-px bg-white/10 flex-1" />
                      <span className="text-[9px] font-black text-slate-500 tracking-wider">또는 시뮬레이터 필터 사용</span>
                      <div className="h-px bg-white/10 flex-1" />
                    </div>

                    {/* Presets List */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                          ⚡ 노래방 분위기 추천 인증 필터 샷
                        </label>
                        <span className="text-[8px] text-[#ff2e63] bg-pink-500/10 px-1.5 py-0.5 rounded border border-pink-500/20 font-bold">인기 가득🔥</span>
                      </div>

                      <div className="grid grid-cols-1 gap-2 max-h-[220px] overflow-y-auto pr-1">
                        {CAMERA_PRESETS.map((preset, idx) => (
                          <button
                            key={idx}
                            onClick={() => handleSendPresetPhoto(preset.url, preset.name)}
                            className="w-full bg-white/3 hover:bg-white/8 border border-white/5 hover:border-pink-500/30 rounded-xl p-2.5 text-left flex items-center gap-3 transition-all active:scale-[0.99] group cursor-pointer"
                          >
                            <img
                              src={preset.url}
                              alt={preset.name}
                              className="w-12 h-12 rounded-lg object-cover flex-shrink-0 border border-white/10"
                              referrerPolicy="no-referrer"
                            />
                            <div className="min-w-0 flex-1">
                              <h5 className="text-xs font-bold text-white group-hover:text-pink-400 transition-colors truncate">
                                {preset.name}
                              </h5>
                              <p className="text-[10px] text-slate-400 truncate mt-0.5">
                                {preset.description}
                              </p>
                            </div>
                            <span className="text-[10px] bg-pink-500/20 text-pink-300 px-2.5 py-1 rounded-lg border border-pink-500/30 font-bold flex-shrink-0 text-center opacity-0 group-hover:opacity-100 transition-opacity">
                              전송 📤
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Footer Close */}
                    <button
                      onClick={() => setShowCameraModal(false)}
                      className="w-full py-2.5 bg-white/5 hover:bg-white/10 text-white font-bold text-xs rounded-xl border border-white/10 transition-all active:scale-95 text-center mt-2 cursor-pointer"
                    >
                      취소하고 돌아가기
                    </button>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* LIGHTBOX / FULLSCREEN IMAGE PREVIEW */}
            <AnimatePresence>
              {selectedPreviewImage && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-black/95 backdrop-blur-md z-50 flex flex-col items-center justify-center p-4"
                  onClick={() => setSelectedPreviewImage(null)}
                >
                  <button
                    onClick={() => setSelectedPreviewImage(null)}
                    className="absolute top-4 right-4 p-2 bg-white/10 rounded-full text-white hover:bg-white/20 transition-all cursor-pointer z-50"
                  >
                    <X className="w-5 h-5" />
                  </button>
                  <img
                    src={selectedPreviewImage}
                    alt="Expanded Shared photo"
                    className="max-w-full max-h-[70vh] rounded-2xl object-contain border border-white/10 shadow-2xl"
                    referrerPolicy="no-referrer"
                    onClick={(e) => e.stopPropagation()}
                  />
                  <p className="text-[10px] text-slate-400 mt-4 text-center">
                    화면 아무 곳이나 누르면 창이 닫힙니다.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

          </div>
        </div>

      </div>
    </div>
  );
}
