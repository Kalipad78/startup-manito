
import React, { useState, useEffect } from 'react';
import { Participant, GamePhase, GameConfig } from './types';
import { Input, TextArea } from './components/Input';
import { Button } from './components/Button';
import { ProfileCard } from './components/ProfileCard';
import { generateMissions } from './services/geminiService';
import { saveRoom, loadRoom, subscribeToRoom, updatePhase } from './services/firestoreService';
import eruda from 'eruda';

// -- Mock Icons --
const SparklesIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
    <path fillRule="evenodd" d="M9 4.5a.75.75 0 01.721.544l.813 2.846a3.75 3.75 0 002.576 2.576l2.846.813a.75.75 0 010 1.442l-2.846.813a3.75 3.75 0 00-2.576 2.576l-.813 2.846a.75.75 0 01-1.442 0l-.813-2.846a3.75 3.75 0 002.576-2.576l-2.846-.813a.75.75 0 010-1.442l2.846-.813a3.75 3.75 0 002.576-2.576l.813-2.846A.75.75 0 019 4.5zM6 20.25a.75.75 0 01.75.75v.008c0 .414-.336.75-.75.75h-.008a.75.75 0 01-.75-.75V21c0-.414.336-.75.75-.75H6z" clipRule="evenodd" />
  </svg>
);

const LockIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
    <path fillRule="evenodd" d="M12 1.5a5.25 5.25 0 00-5.25 5.25v3a3 3 0 00-3 3v6.75a3 3 0 003 3h10.5a3 3 0 003-3v-6.75a3 3 0 00-3-3v-3c0-2.9-2.35-5.25-5.25-5.25zm3.75 8.25v-3a3.75 3.75 0 10-7.5 0v3h7.5z" clipRule="evenodd" />
  </svg>
);

const HomeIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
    <path d="M11.47 3.84a.75.75 0 011.06 0l8.635 8.635a.75.75 0 11-1.06 1.06l-.31-.31V20.25a.75.75 0 01-.75.75H13.5V15a.75.75 0 00-.75-.75h-1.5a.75.75 0 00-.75.75v6h-5.5a.75.75 0 01-.75-.75V13.23l-.31.31a.75.75 0 11-1.06-1.06L11.47 3.84z" />
  </svg>
);

const RefreshIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
  </svg>
);


// Helper: Get Today's Date String in KST (YYYY-MM-DD)
const getTodayDateStringKST = () => {
    return new Date().toLocaleString("en-CA", { timeZone: "Asia/Seoul" }).split(',')[0];
};

// Helper: Generate UUID (fallback for older browsers)
const generateUUID = () => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

const App = () => {
  // State
  const [phase, setPhase] = useState<GamePhase>(GamePhase.LANDING);
  const [config, setConfig] = useState<GameConfig>({ roomName: '', roomPin: '', adminPassword: '' });
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [currentUser, setCurrentUser] = useState<Participant | null>(null);
  
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  
  // Registration Form State
  const [formName, setFormName] = useState('');
  const [formStartup, setFormStartup] = useState('');
  const [formRole, setFormRole] = useState('');
  const [formInterests, setFormInterests] = useState('');
  const [formCharacteristics, setFormCharacteristics] = useState('');
  const [formPin, setFormPin] = useState('');

  // Setup Form State
  const [setupRoomName, setSetupRoomName] = useState('');
  const [setupRoomPin, setSetupRoomPin] = useState('');
  const [setupAdminPw, setSetupAdminPw] = useState('');

  // Landing / Resume State
  const [landingMode, setLandingMode] = useState<'HOME' | 'RESUME' | 'FIND'>('HOME');
  const [resumeRoomName, setResumeRoomName] = useState('');
  const [resumePw, setResumePw] = useState('');
  const [resumeError, setResumeError] = useState(false);
  const [resumeErrorMsg, setResumeErrorMsg] = useState('');

  // Admin Auth Modal State
  const [isAdminAuthOpen, setIsAdminAuthOpen] = useState(false);
  const [adminAuthAction, setAdminAuthAction] = useState<'MATCH' | 'RESET' | 'VIEW_MATCHES' | null>(null);
  const [adminAuthInput, setAdminAuthInput] = useState('');
  const [adminAuthError, setAdminAuthError] = useState(false);
  const [showAdminMatches, setShowAdminMatches] = useState(false);

  // Login/Verification State
  const [selectedUserForLogin, setSelectedUserForLogin] = useState<Participant | null>(null);
  const [loginPinAttempt, setLoginPinAttempt] = useState('');
  const [loginError, setLoginError] = useState(false);

  // Dashboard AI State
  const [isLoadingAI, setIsLoadingAI] = useState(false);
  const [showSecret, setShowSecret] = useState(false);

  // Eruda Developer Console State
  const [isErudaUnlocked, setIsErudaUnlocked] = useState(false);
  const [logoClickCount, setLogoClickCount] = useState(0);

  // Mission Refresh State
  const [refreshingMissionId, setRefreshingMissionId] = useState<string | null>(null);

  // Initial Load
  useEffect(() => {
    const lastRoom = localStorage.getItem('manito_last_room_name');
    if (lastRoom) {
      setResumeRoomName(lastRoom);
    }
    setIsDataLoaded(true);
  }, []);

  // Realtime subscription to room data
  useEffect(() => {
    if (!config.roomName) return;

    console.log('Subscribing to room:', config.roomName);
    const unsubscribe = subscribeToRoom(config.roomName, (data) => {
      if (data) {
        console.log('Room data updated:', data);
        setPhase(data.phase);
        setParticipants(data.participants);
      }
    });

    return () => {
      console.log('Unsubscribing from room:', config.roomName);
      unsubscribe();
    };
  }, [config.roomName]);

  // Eruda Handler
  const handleLogoClick = () => {
    if (isErudaUnlocked) return;

    const newCount = logoClickCount + 1;
    setLogoClickCount(newCount);

    if (newCount >= 5) {
      const masterKey = prompt('🔓 시크릿 모드 발견! 마스터키를 입력하세요:');
      if (masterKey === 'rnrn5064') {
        eruda.init();
        setIsErudaUnlocked(true);
        alert('✅ 개발자 도구가 활성화되었습니다!');
      } else if (masterKey !== null) {
        alert('❌ 마스터키가 올바르지 않습니다.');
      }
      setLogoClickCount(0); // Reset counter
    }
  };

  // Mission Refresh Handler
  const handleRefreshMission = async (missionId: string) => {
    if (!currentUser || !currentUser.targetId) return;

    const me = participants.find(p => p.id === currentUser.id);
    const target = participants.find(p => p.id === currentUser.targetId);
    if (!me || !target) return;

    const mission = me.dailyMissions?.find(m => m.id === missionId);
    if (!mission) return;

    const currentRefreshCount = mission.refreshCount || 0;

    // Check if refresh count exceeds 3
    if (currentRefreshCount >= 3) {
      const password = prompt('새로고침 횟수를 초과했습니다. 관리자 비밀번호를 입력하세요:');
      if (password !== config.adminPassword) {
        alert('❌ 관리자 비밀번호가 올바르지 않습니다.');
        return;
      }
    }

    setRefreshingMissionId(missionId);
    try {
      // Find the index of the mission to replace
      const missionIndex = me.dailyMissions?.findIndex(m => m.id === missionId) ?? -1;
      if (missionIndex === -1) return;

      let newMission: typeof me.dailyMissions[number];
      let updatedSpareMissions = me.spareMissions || [];

      // Try to use spare missions first for instant refresh
      if (updatedSpareMissions.length > 0) {
        // Pick a random spare mission
        const randomIndex = Math.floor(Math.random() * updatedSpareMissions.length);
        newMission = updatedSpareMissions[randomIndex];

        // Remove the used spare mission
        updatedSpareMissions = updatedSpareMissions.filter((_, idx) => idx !== randomIndex);

        // If we're running low on spare missions (less than 2), generate more in background
        if (updatedSpareMissions.length < 2) {
          generateMissions(target).then(generated => {
            const newSpares = generated.daily.map((m, idx) => ({
              ...m,
              id: `${me.id}-spare-${Date.now()}-${idx}`,
              refreshCount: 0
            }));

            const user = participants.find(p => p.id === me.id);
            if (user) {
              const updated = {
                ...user,
                spareMissions: [...(user.spareMissions || []), ...newSpares]
              };
              setParticipants(prev => prev.map(p => p.id === me.id ? updated : p));
            }
          }).catch(console.error);
        }
      } else {
        // Fallback: generate new mission if no spares available
        const generated = await generateMissions(target);
        const randomIndex = Math.floor(Math.random() * generated.daily.length);
        newMission = generated.daily[randomIndex];
      }

      // Create updated mission with incremented refresh count and same ID
      const updatedMission = {
        ...newMission,
        id: missionId, // Keep the same ID
        refreshCount: currentRefreshCount + 1
      };

      // Update the missions array
      const updatedMissions = [...(me.dailyMissions || [])];
      updatedMissions[missionIndex] = updatedMission;

      const updatedUser = {
        ...me,
        dailyMissions: updatedMissions,
        spareMissions: updatedSpareMissions
      };

      setParticipants(prev => prev.map(p => p.id === me.id ? updatedUser : p));
      setCurrentUser(updatedUser);

    } catch (e) {
      console.error(e);
      alert('❌ 미션 새로고침 중 오류가 발생했습니다.');
    } finally {
      setRefreshingMissionId(null);
    }
  };

  // Save to Firestore whenever state changes (but skip if coming from subscription)
  useEffect(() => {
    if (config.roomName && isDataLoaded && participants.length >= 0) {
      const saveData = async () => {
        try {
          await saveRoom(config.roomName, {
            config,
            phase,
            participants,
            updatedAt: Date.now()
          });
        } catch (error) {
          console.error('Error saving room to Firestore:', error);
        }
      };

      // Debounce to avoid too many writes
      const timeoutId = setTimeout(saveData, 500);
      return () => clearTimeout(timeoutId);
    }
  }, [config, phase, participants, isDataLoaded]);

  // Handlers
  const goHome = () => {
    setPhase(GamePhase.LANDING);
    setLandingMode('HOME');
    setCurrentUser(null);
    setResumePw('');
    setResumeError(false);
    setResumeErrorMsg('');
    setConfig({ roomName: '', roomPin: '', adminPassword: '' });
  };

  const handleCreateRoom = async () => {
    if (!setupRoomName || !setupAdminPw || !setupRoomPin) return;
    if (setupAdminPw.length < 4 || setupRoomPin.length < 4) return;

    try {
      // Check if room exists in Firestore
      const existing = await loadRoom(setupRoomName);
      if (existing) {
        alert('이미 존재하는 방 이름입니다. 다른 이름을 사용해주세요.');
        return;
      }

      const newConfig: GameConfig = {
        roomName: setupRoomName,
        roomPin: setupRoomPin,
        adminPassword: setupAdminPw
      };

      // Save to Firestore
      await saveRoom(setupRoomName, {
        config: newConfig,
        phase: GamePhase.REGISTRATION,
        participants: [],
        updatedAt: Date.now()
      });

      setConfig(newConfig);
      setParticipants([]);
      setPhase(GamePhase.REGISTRATION);
      localStorage.setItem('manito_last_room_name', setupRoomName);
    } catch (error) {
      console.error('Error creating room:', error);
      alert('방 생성 중 오류가 발생했습니다.');
    }
  };

  const handleResumeRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resumeRoomName) return;
    joinRoom(resumeRoomName, resumePw);
  };

  const handleFindRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resumeRoomName) {
        setResumeError(true);
        setResumeErrorMsg('방 이름을 입력해주세요.');
        return;
    }
    joinRoom(resumeRoomName, resumePw);
  };

  const joinRoom = async (roomName: string, pin: string) => {
    try {
      const roomData = await loadRoom(roomName);

      if (roomData) {
        const roomConfig = roomData.config;

        if (roomConfig.roomPin === pin) {
           setConfig(roomConfig);
           setPhase(roomData.phase);
           setParticipants(roomData.participants || []);
           localStorage.setItem('manito_last_room_name', roomConfig.roomName);
           setResumeError(false);
        } else {
           setResumeError(true);
           setResumeErrorMsg('PIN 번호가 올바르지 않습니다.');
        }
      } else {
        setResumeError(true);
        setResumeErrorMsg('존재하지 않는 방입니다.');
      }
    } catch (error) {
      console.error("Error joining room:", error);
      setResumeError(true);
      setResumeErrorMsg('방 입장 중 오류가 발생했습니다.');
    }
  };

  const handleResetData = async () => {
    if (window.confirm('정말 방 데이터를 초기화하시겠습니까? 모든 참가자가 퇴장됩니다.')) {
      if (!config.roomName) return;

      try {
        await saveRoom(config.roomName, {
          config,
          phase: GamePhase.REGISTRATION,
          participants: [],
          updatedAt: Date.now()
        });
        setParticipants([]);
        setPhase(GamePhase.REGISTRATION);
        alert("데이터가 초기화되었습니다.");
      } catch (error) {
        console.error('Error resetting room:', error);
        alert('데이터 초기화 중 오류가 발생했습니다.');
      }
    }
  };

  const handleRegister = () => {
    console.log('등록 시도:', { formName, formStartup, formInterests, formPin: formPin.length });

    // 필수 필드 검증
    if (!formName) {
      alert('⚠️ 이름을 입력해주세요.');
      return;
    }
    if (!formStartup) {
      alert('⚠️ 스타트업/팀 이름을 입력해주세요.');
      return;
    }
    if (!formInterests) {
      alert('⚠️ 좋아하는 것을 입력해주세요.');
      return;
    }
    if (formPin.length < 4) {
      alert('⚠️ PIN 번호 4자리를 입력해주세요.');
      return;
    }

    const newId = generateUUID();
    const newParticipant: Participant = {
      id: newId,
      name: formName,
      startupName: formStartup,
      role: formRole || 'Founder',
      interests: formInterests,
      characteristics: formCharacteristics,
      pin: formPin,
    };

    console.log('새 참가자 생성:', newParticipant);
    console.log('현재 방:', config.roomName);

    setParticipants(prev => {
      const updated = [...prev, newParticipant];
      console.log('참가자 목록 업데이트:', updated.length, '참가자들:', updated.map(p => p.name));
      return updated;
    });

    // 등록 성공 피드백
    alert(`✅ ${formName}님이 등록되었습니다!`);

    setFormName('');
    setFormStartup('');
    setFormRole('');
    setFormInterests('');
    setFormCharacteristics('');
    setFormPin('');

    // 페이지를 맨 위로 스크롤
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteParticipant = (participantId: string) => {
    const participant = participants.find(p => p.id === participantId);
    if (!participant) return;

    if (window.confirm(`${participant.name}님을 참가자 목록에서 삭제하시겠습니까?`)) {
      setParticipants(prev => prev.filter(p => p.id !== participantId));
      alert(`✅ ${participant.name}님이 삭제되었습니다.`);
    }
  };

  // --- Admin Auth Handlers ---
  const openAdminAuth = (action: 'MATCH' | 'RESET' | 'VIEW_MATCHES') => {
    setAdminAuthAction(action);
    setAdminAuthInput('');
    setAdminAuthError(false);
    setIsAdminAuthOpen(true);
  };

  const closeAdminAuth = () => {
    setIsAdminAuthOpen(false);
    setAdminAuthAction(null);
  };

  const handleAdminAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (adminAuthInput === config.adminPassword) {
      if (adminAuthAction === 'MATCH') {
        if (participants.length < 2) {
            alert("최소 2명 이상의 참가자가 필요합니다!");
            closeAdminAuth();
            return;
        }

        const shuffled = [...participants].sort(() => Math.random() - 0.5);
        const updated = shuffled.map((p, index) => ({
            ...p,
            targetId: shuffled[(index + 1) % shuffled.length].id
        }));

        console.log('=== 매칭 완료 ===');
        updated.forEach(p => {
          const target = updated.find(t => t.id === p.targetId);
          console.log(`${p.name} → ${target?.name}`);
        });

        try {
          await saveRoom(config.roomName, {
            config,
            phase: GamePhase.MATCHED,
            participants: updated,
            updatedAt: Date.now()
          });
          setParticipants(updated);
          setPhase(GamePhase.MATCHED);
        } catch (error) {
          console.error('Error saving match:', error);
          alert('매칭 저장 중 오류가 발생했습니다.');
        }

      } else if (adminAuthAction === 'RESET') {
        await handleResetData();
      } else if (adminAuthAction === 'VIEW_MATCHES') {
        setShowAdminMatches(true);
      }
      closeAdminAuth();
    } else {
      setAdminAuthError(true);
    }
  };

  // Login Handlers
  const handleSelectUser = (participant: Participant) => {
    setSelectedUserForLogin(participant);
    setLoginPinAttempt('');
    setLoginError(false);
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserForLogin) return;

    if (loginPinAttempt === selectedUserForLogin.pin) {
      setCurrentUser(selectedUserForLogin);
      setSelectedUserForLogin(null);

      const hasMissions = selectedUserForLogin.dailyMissions && selectedUserForLogin.dailyMissions.length > 0;

      setShowSecret(!!hasMissions);

    } else {
      setLoginError(true);
      setLoginPinAttempt('');
    }
  };

  const handleLoadSuggestions = async () => {
    if (!currentUser || !currentUser.targetId) return;

    const me = participants.find(p => p.id === currentUser.id);
    const target = participants.find(p => p.id === currentUser.targetId);
    if (!target || !me) return;

    console.log('=== AI 추천 시작 ===');
    console.log('나:', me.name, '(ID:', me.id, ')');
    console.log('내 타겟:', target.name, '(ID:', target.id, ')');
    console.log('기존 미션 있음?', !!me.dailyMissions);

    setIsLoadingAI(true);
    try {
      const todayKST = getTodayDateStringKST();

      // 1. Mission Logic
      let daily = me.dailyMissions;
      let spare = me.spareMissions;
      let missionsNeedUpdate = false;

      const isNewDay = me.lastMissionDate !== todayKST;

      if (!daily || daily.length === 0 || isNewDay) {
         const generated = await generateMissions(target);
         // Add unique IDs and initialize refresh count for each mission
         daily = generated.daily.map((mission, index) => ({
           ...mission,
           id: `${me.id}-${todayKST}-${index}`,
           refreshCount: 0
         }));

         // Generate spare missions for quick refresh (use remaining missions as spares)
         // Generate more missions by calling the API again
         const spareGenerated = await generateMissions(target);
         spare = spareGenerated.daily.map((mission, index) => ({
           ...mission,
           id: `${me.id}-${todayKST}-spare-${index}`,
           refreshCount: 0
         }));

         missionsNeedUpdate = true;
      }

      // Update State (which saves to localStorage via effect)
      if (missionsNeedUpdate) {
        const updatedUser = {
           ...me,
           dailyMissions: daily,
           spareMissions: spare,
           lastMissionDate: todayKST
        };

        setParticipants(prev => prev.map(p => p.id === me.id ? updatedUser : p));

        // 현재 사용자 정보도 업데이트
        setCurrentUser(updatedUser);
      }

    } catch (e) {
      console.error(e);
      alert("AI 생성 중 오류가 발생했습니다.");
    } finally {
      setIsLoadingAI(false);
    }
  };


  // --- Components ---
  const AdminAuthModal = () => {
    if (!isAdminAuthOpen) return null;
    let title = "관리자 확인";
    let desc = "관리자 비밀번호를 입력하세요.";
    
    if (adminAuthAction === 'RESET') desc = "데이터 초기화를 위해 관리자 비밀번호를 입력하세요.";
    else if (adminAuthAction === 'MATCH') desc = "매칭을 시작하려면 관리자 비밀번호를 입력하세요.";
    else if (adminAuthAction === 'VIEW_MATCHES') desc = "매칭 결과를 보려면 관리자 비밀번호를 입력하세요.";

    return (
      <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-2xl animate-fade-in-up">
          <h3 className="text-xl font-bold text-slate-800 mb-2">{title}</h3>
          <p className="text-slate-500 mb-6">{desc}</p>
          <form onSubmit={handleAdminAuthSubmit}>
            <Input 
              label="" 
              autoFocus
              type="tel"
              maxLength={6}
              placeholder="관리자 PW (숫자)" 
              value={adminAuthInput}
              onChange={(e) => {
                setAdminAuthInput(e.target.value.replace(/[^0-9]/g, ''));
                setAdminAuthError(false);
              }}
              className={`text-center tracking-widest text-lg ${adminAuthError ? 'border-red-500 ring-2 ring-red-100' : ''}`}
            />
            {adminAuthError && <p className="text-red-500 text-sm mt-2 text-center">비밀번호가 일치하지 않습니다.</p>}
            
            <div className="flex gap-3 mt-6">
              <Button type="button" variant="secondary" onClick={closeAdminAuth}>
                취소
              </Button>
              <Button type="submit" variant={adminAuthAction === 'RESET' ? 'danger' : 'primary'}>
                {adminAuthAction === 'RESET' ? '초기화' : '확인'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  const AdminMatchesModal = () => {
    if (!showAdminMatches) return null;
    return (
      <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl w-full max-w-lg p-6 shadow-2xl animate-fade-in-up max-h-[80vh] flex flex-col">
          <div className="flex justify-between items-center mb-4">
             <h3 className="text-xl font-bold text-indigo-900 flex items-center gap-2">
               <LockIcon /> 관리자용 매칭 리스트
             </h3>
             <button onClick={() => setShowAdminMatches(false)} className="p-2 bg-slate-100 rounded-full hover:bg-slate-200">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5 text-slate-500">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
             </button>
          </div>
          
          <div className="overflow-y-auto flex-1 space-y-2 pr-2">
             {participants.map((p, i) => {
               const target = participants.find(t => t.id === p.targetId);
               return (
                 <div key={p.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="flex items-center gap-3">
                       <span className="w-6 h-6 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center text-xs font-bold">{i+1}</span>
                       <div>
                          <p className="font-bold text-slate-800">{p.name}</p>
                          <p className="text-xs text-slate-400">{p.startupName}</p>
                       </div>
                    </div>
                    
                    <div className="text-slate-300">
                       <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                       </svg>
                    </div>

                    <div className="text-right">
                        <p className="font-bold text-indigo-700">{target?.name || '?'}</p>
                        <p className="text-xs text-indigo-300">{target?.startupName || '-'}</p>
                    </div>
                 </div>
               );
             })}
          </div>
          
          <div className="mt-4 pt-4 border-t border-slate-100 text-center">
             <p className="text-xs text-red-500 font-medium">⚠️ 보안에 유의하세요. 캡처 금지!</p>
          </div>
        </div>
      </div>
    );
  };

  if (!isDataLoaded) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full" />
      </div>
    );
  }

  // --- Views ---

  // 0. Landing View
  if (phase === GamePhase.LANDING) {
    const hasSavedSession = !!resumeRoomName;

    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <button onClick={goHome} className="absolute top-6 left-6 hover:opacity-80 transition-opacity cursor-pointer">
          <img src="/ci-logo.png" alt="JDNC Logo" className="h-12 object-contain" />
        </button>
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 border border-slate-100 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-indigo-500 to-purple-500" />
          
          <div className="text-center mb-8 mt-4">
             <div
               className="inline-flex items-center justify-center w-20 h-20 mb-4 cursor-pointer select-none active:scale-95 transition-transform"
               onClick={handleLogoClick}
             >
                <img src="/logo-person.png" alt="Logo" className="w-full h-full object-contain" draggable="false" />
             </div>
            <h1 className="text-2xl font-extrabold text-slate-900 mb-2">더큰내일센터 Manito</h1>
            <p className="text-slate-500 text-sm">우리는 친구....? 사실 너 많이 좋아해! 우리 친구하자-!</p>
          </div>

          {/* MAIN MENU */}
          {landingMode === 'HOME' && (
            <div className="space-y-4 animate-fade-in-up">
                {hasSavedSession && (
                    <div className="bg-indigo-50 rounded-2xl p-5 border border-indigo-100 shadow-sm mb-6">
                        <p className="text-xs text-indigo-400 font-bold uppercase tracking-wider mb-2">최근 접속한 방</p>
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-xl font-bold text-indigo-900">{resumeRoomName}</h3>
                        </div>
                        <Button onClick={() => setLandingMode('RESUME')}>
                            입장하기
                        </Button>
                    </div>
                )}
                
                <div className="space-y-3">
                    <Button 
                        variant={hasSavedSession ? 'secondary' : 'primary'}
                        onClick={() => setPhase(GamePhase.SETUP)} 
                        className={hasSavedSession ? "border-slate-300" : "py-4 text-lg"}
                    >
                        {hasSavedSession ? '✨ 새로운 방 만들기' : '✨ 방 만들기'}
                    </Button>
                    <Button 
                        variant="secondary" 
                        onClick={() => {
                            setLandingMode('FIND');
                            setResumeError(false);
                            setResumePw('');
                            setResumeRoomName('');
                        }}
                        className="border-slate-300"
                    >
                        🔍 방 입장하기 (검색)
                    </Button>
                </div>
            </div>
          )}

          {/* RESUME FORM */}
          {landingMode === 'RESUME' && (
            <form onSubmit={handleResumeRoom} className="space-y-6 animate-fade-in-up">
               <div className="bg-indigo-50/50 p-4 rounded-xl border border-indigo-100 text-center">
                  <p className="text-xs text-indigo-400 font-bold uppercase tracking-wider mb-1">ENTER ROOM</p>
                  <p className="text-xl font-bold text-indigo-900">{resumeRoomName}</p>
               </div>

               <div>
                 <Input
                   label="방 입장 PIN"
                   type="text"
                   maxLength={8}
                   placeholder="abc12345"
                   autoFocus
                   value={resumePw}
                   onChange={e => {
                     setResumePw(e.target.value.replace(/[^a-zA-Z0-9]/g, '').toLowerCase());
                     setResumeError(false);
                   }}
                   className={`text-center tracking-wider text-lg font-bold ${resumeError ? 'border-red-500 ring-2 ring-red-100' : ''}`}
                 />
                 {resumeError && <p className="text-red-500 text-xs mt-2 text-center">{resumeErrorMsg || 'PIN 번호가 올바르지 않습니다.'}</p>}
               </div>

               <div className="flex gap-3">
                   <Button type="button" variant="secondary" onClick={() => setLandingMode('HOME')}>
                       뒤로가기
                   </Button>
                   <Button type="submit">
                       입장하기
                   </Button>
               </div>
            </form>
          )}

          {/* FIND FORM */}
          {landingMode === 'FIND' && (
             <form onSubmit={handleFindRoom} className="space-y-4 w-full animate-fade-in-up">
                <div className="bg-slate-50 p-4 rounded-xl text-center mb-2">
                    <p className="text-sm text-slate-600 font-medium">참여하려는 방 이름과<br/>PIN 번호를 입력해주세요.</p>
                </div>
                <div>
                    <Input
                        label="방 이름"
                        placeholder="예: 제주더큰내일센터"
                        value={resumeRoomName}
                        onChange={e => setResumeRoomName(e.target.value)}
                        className="mb-4"
                    />
                    <Input
                        label="방 입장 PIN"
                        type="text"
                        maxLength={8}
                        placeholder="abc12345"
                        value={resumePw}
                        onChange={e => {
                            setResumePw(e.target.value.replace(/[^a-zA-Z0-9]/g, '').toLowerCase());
                            setResumeError(false);
                        }}
                        className={`text-center tracking-wider text-lg font-bold ${resumeError ? 'border-red-500 ring-2 ring-red-100' : ''}`}
                    />
                    {resumeError && <p className="text-red-500 text-xs mt-2 text-center">{resumeErrorMsg}</p>}
                </div>

                <div className="flex gap-2 mt-4">
                    <Button variant="secondary" type="button" onClick={() => setLandingMode('HOME')}>
                        뒤로가기
                    </Button>
                    <Button type="submit">
                        입장하기
                    </Button>
                </div>
            </form>
          )}

        </div>
      </div>
    );
  }

  // 1. Setup View
  if (phase === GamePhase.SETUP) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 border border-slate-100">
          <div className="text-center mb-8">
             <div className="inline-flex items-center justify-center w-12 h-12 bg-indigo-100 rounded-full mb-4 text-indigo-600">
                <LockIcon />
             </div>
            <h1 className="text-2xl font-extrabold text-indigo-900 mb-2">Startup Manito 설정</h1>
            <p className="text-slate-500 text-sm">새로운 마니또 방을 생성합니다.</p>
          </div>
          
          <div className="space-y-4">
            <Input
              label="방 이름 (센터명/층수)"
              placeholder="예: 제주더큰내일센터"
              value={setupRoomName}
              onChange={e => setSetupRoomName(e.target.value)}
            />
            
            {/* Room PIN Input */}
            <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                <Input
                label="방 입장 PIN (참가자 공유용)"
                type="text"
                maxLength={8}
                placeholder="예: abc12345"
                value={setupRoomPin}
                onChange={e => setSetupRoomPin(e.target.value.replace(/[^a-zA-Z0-9]/g, '').toLowerCase())}
                className="text-center tracking-wider font-bold border-blue-200 focus:border-blue-400"
                />
                <p className="text-xs text-blue-500 mt-2 text-center">영문자+숫자 조합 4~8글자로 설정하세요. (참가자 공유용)</p>
            </div>

            {/* Admin Password Input */}
            <div className="bg-red-50 p-4 rounded-xl border border-red-100">
                <Input 
                label="관리자 비밀번호 (관리자 전용)" 
                type="tel"
                maxLength={6}
                placeholder="예: 0000" 
                value={setupAdminPw} 
                onChange={e => setSetupAdminPw(e.target.value.replace(/[^0-9]/g, ''))} 
                className="text-center tracking-widest font-bold border-red-200 focus:border-red-400"
                />
                <p className="text-xs text-red-500 mt-2 text-center">매칭 시작 및 결과 확인에 필요한 중요한 비밀번호입니다.</p>
            </div>
            
            <div className="flex gap-2">
                <Button variant="secondary" onClick={() => {
                    setPhase(GamePhase.LANDING);
                    setLandingMode('HOME');
                }}>
                    취소
                </Button>
                <Button onClick={handleCreateRoom} disabled={!setupRoomName || !setupAdminPw || !setupRoomPin || setupAdminPw.length < 4 || setupRoomPin.length < 4}>
                방 만들기
                </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. Registration View
  if (phase === GamePhase.REGISTRATION) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center p-4 pb-32">
        <div className="relative max-w-md w-full bg-white rounded-3xl shadow-xl p-8 border border-slate-100 my-8">
          <button
            onClick={goHome}
            className="absolute top-6 right-6 text-slate-300 hover:text-indigo-600 transition-colors"
            title="홈으로 이동"
          >
            <HomeIcon />
          </button>

          <div className="text-center mb-6">
            <h1 className="text-3xl font-extrabold text-indigo-900 mb-2">Startup Manito 🚀</h1>
            <p className="text-indigo-600 font-bold mb-1">{config.roomName}</p>
            <p className="text-slate-500 text-sm">참가자 프로필을 등록해주세요.</p>
          </div>

          <div className="space-y-4">
            <Input 
              label="이름 / 닉네임" 
              placeholder="예: 김스타" 
              value={formName} 
              onChange={e => setFormName(e.target.value)} 
            />
            <Input 
              label="스타트업/팀 이름" 
              placeholder="예: 넥스트 유니콘" 
              value={formStartup} 
              onChange={e => setFormStartup(e.target.value)} 
            />
            <Input 
              label="직책/역할" 
              placeholder="예: CEO, Designer" 
              value={formRole} 
              onChange={e => setFormRole(e.target.value)} 
            />
            
            <div className="bg-yellow-50 p-4 rounded-xl border border-yellow-100">
              <Input 
                label="내 PIN 번호 (4자리)" 
                type="tel"
                maxLength={4}
                placeholder="****" 
                value={formPin} 
                onChange={e => setFormPin(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))} 
                className="tracking-[0.5em] text-center font-bold text-lg"
              />
              <p className="text-xs text-yellow-700 mt-2 text-center">⚠️ 본인 확인용입니다. 꼭 기억해주세요!</p>
            </div>

            <TextArea 
              label="내가 좋아하는 것 (선물 힌트)" 
              placeholder="예: 커피, 기계식 키보드, SF 영화, 고양이..." 
              value={formInterests} 
              onChange={e => setFormInterests(e.target.value)} 
            />
            <TextArea 
              label="나의 특징 / TMI" 
              placeholder="예: 아침잠이 많음, 매운거 못먹음, 최근 투자유치 성공..." 
              value={formCharacteristics} 
              onChange={e => setFormCharacteristics(e.target.value)} 
            />

            <Button
              onClick={() => {
                console.log('버튼 클릭됨!');
                handleRegister();
              }}
            >
              참가 등록하기
            </Button>
          </div>

          {/* 참가자 목록 */}
          {participants.length > 0 && (
            <div className="mt-6 pt-6 border-t border-slate-100">
              <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-3">
                등록된 참가자 ({participants.length}명)
              </h2>
              <p className="text-xs text-slate-400 mb-3">💡 잘못 등록된 참가자를 클릭하면 삭제할 수 있습니다</p>
              <div className="flex flex-wrap gap-2">
                {participants.map(p => (
                  <button
                    key={p.id}
                    onClick={() => handleDeleteParticipant(p.id)}
                    className="group relative px-3 py-1 bg-indigo-50 text-indigo-600 rounded-full text-sm font-medium hover:bg-red-50 hover:text-red-600 transition-colors active:scale-95"
                  >
                    {p.name}
                    <span className="ml-1 opacity-0 group-hover:opacity-100 transition-opacity">×</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 관리자 버튼 - 하단 고정 (항상 표시) */}
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t border-slate-200 shadow-[0_-5px_20px_rgba(0,0,0,0.1)] z-50">
          <div className="max-w-md mx-auto">
            <div className="mb-2 text-center">
              <p className="text-sm font-bold text-indigo-900">등록된 참가자: {participants.length}명</p>
              {participants.length === 0 ? (
                <p className="text-xs text-red-500">⚠️ 참가자를 먼저 등록하세요</p>
              ) : (
                <p className="text-xs text-indigo-500">관리자는 로비로 이동하세요</p>
              )}
            </div>
            <Button
              variant="primary"
              onClick={() => setPhase(GamePhase.LOBBY)}
              disabled={participants.length === 0}
              className="w-full py-4 text-lg"
            >
              🎮 관리자: 로비로 이동 ({participants.length}명)
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // 3. Lobby View (Admin/Waiting)
  if (phase === GamePhase.LOBBY) {
    return (
      <div className="min-h-screen bg-slate-50 p-6 flex flex-col items-center pb-40">
        <div className="max-w-2xl w-full">
          <div className="flex justify-between items-center mb-8">
            <h1 className="text-2xl font-bold text-slate-800">대기실</h1>
            <div className="flex gap-2">
                <button 
                    onClick={goHome}
                    className="p-3 bg-white border border-slate-200 rounded-xl text-slate-400 hover:text-indigo-600 shadow-sm transition-colors"
                    title="홈으로 이동"
                >
                    <HomeIcon />
                </button>
                <Button variant="secondary" className="!w-auto" onClick={() => setPhase(GamePhase.REGISTRATION)}>
                뒤로가기
                </Button>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 mb-8">
            {participants.map(p => (
              <ProfileCard key={p.id} participant={p} isCompact />
            ))}
          </div>

          <div className="fixed bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-slate-50 via-slate-50 to-transparent flex justify-center z-50">
             <div className="max-w-md w-full space-y-3 pt-6">
                <Button onClick={() => openAdminAuth('MATCH')}>
                    마니또 매칭 시작하기 🎲
                </Button>
                <p className="text-center text-xs text-slate-400">
                    관리자 비밀번호가 필요합니다. (최소 2명)
                </p>
             </div>
          </div>
        </div>
        <AdminAuthModal />
      </div>
    );
  }

  // 4. Matched View (Game Active)
  if (phase === GamePhase.MATCHED && !currentUser) {
    return (
      <div className="min-h-screen bg-slate-50 p-6 flex flex-col items-center justify-center relative">
        <button 
            onClick={goHome}
            className="absolute top-6 right-6 p-3 bg-white border border-slate-200 rounded-full text-slate-400 hover:text-indigo-600 shadow-sm transition-colors z-10"
            title="홈으로 이동"
        >
            <HomeIcon />
        </button>

        <div className="max-w-md w-full text-center mt-12">
          <h1 className="text-2xl font-bold text-slate-800 mb-2">본인을 선택해주세요</h1>
          <p className="text-slate-500 mb-8">설정한 PIN 번호로 로그인합니다.</p>
          
          <div className="grid grid-cols-1 gap-3 max-h-[60vh] overflow-y-auto pr-2 pb-24">
            {participants.map(p => (
              <button
                key={p.id}
                onClick={() => handleSelectUser(p)}
                className="w-full text-left bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:border-indigo-500 hover:ring-1 hover:ring-indigo-500 transition-all flex items-center justify-between group"
              >
                <div>
                  <span className="font-bold text-slate-800 block">{p.name}</span>
                  <span className="text-xs text-slate-500">{p.startupName}</span>
                </div>
                <div className="bg-slate-50 p-2 rounded-full group-hover:bg-indigo-50 transition-colors">
                  <LockIcon />
                </div>
              </button>
            ))}
          </div>

          <div className="fixed bottom-0 left-0 right-0 p-6 bg-white border-t border-slate-200 shadow-[0_-5px_20px_rgba(0,0,0,0.05)] z-50">
             <div className="max-w-md mx-auto flex flex-col gap-3">
                 <Button variant="secondary" onClick={() => openAdminAuth('VIEW_MATCHES')} className="!py-2 text-sm">
                   관리자: 매칭 결과 확인 📋
                 </Button>
                 <button onClick={() => openAdminAuth('RESET')} className="text-xs text-red-400 underline hover:text-red-600 text-center py-1">
                   게임 리셋 (데이터 초기화)
                 </button>
             </div>
          </div>
        </div>

        {/* PIN Login Modal */}
        {selectedUserForLogin && (
          <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-2xl animate-fade-in-up">
              <h3 className="text-xl font-bold text-slate-800 mb-2">본인 확인</h3>
              <p className="text-slate-500 mb-6">{selectedUserForLogin.name}님의 PIN 번호를 입력하세요.</p>
              
              <form onSubmit={handlePinSubmit}>
                <Input 
                  label="" 
                  autoFocus
                  type="tel" 
                  maxLength={4}
                  placeholder="PIN" 
                  value={loginPinAttempt}
                  onChange={(e) => {
                    setLoginPinAttempt(e.target.value.replace(/[^0-9]/g, '').slice(0, 4));
                    setLoginError(false);
                  }}
                  className={`text-center text-2xl tracking-[0.5em] font-bold ${loginError ? 'border-red-500 ring-2 ring-red-100' : ''}`}
                />
                
                {loginError && <p className="text-red-500 text-sm mt-2 text-center">PIN 번호가 일치하지 않습니다.</p>}

                <div className="flex gap-3 mt-6">
                  <Button type="button" variant="secondary" onClick={() => {
                    setSelectedUserForLogin(null);
                    setLoginPinAttempt('');
                    setLoginError(false);
                  }}>
                    취소
                  </Button>
                  <Button type="submit" disabled={loginPinAttempt.length < 4}>
                    확인
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
        <AdminAuthModal />
        <AdminMatchesModal />
      </div>
    );
  }

  // 5. Dashboard View (Individual User)
  if (phase === GamePhase.MATCHED && currentUser) {
    const target = participants.find(p => p.id === currentUser.targetId);
    // Find the current user in the main list to get the persisted missions
    const me = participants.find(p => p.id === currentUser.id);
    const daily = me?.dailyMissions;

    const hasAnyContent = (daily && daily.length > 0);
    const hasMissingContent = !daily || daily.length === 0;

    return (
      <div className="min-h-screen bg-indigo-50/50 pb-20">
        {/* Header */}
        <header className="bg-white sticky top-0 z-50 border-b border-indigo-100 px-6 py-4 shadow-sm">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <button onClick={goHome} className="hover:opacity-80 transition-opacity cursor-pointer">
                <img src="/ci-logo.png" alt="JDNC Logo" className="h-10 object-contain" />
              </button>
              <div>
                <h2 className="text-lg font-bold text-slate-800">안녕하세요, {currentUser.name}님! 👋</h2>
                <p className="text-xs text-slate-500">Startup Manito: {config.roomName}</p>
              </div>
            </div>
            <button
              onClick={() => setCurrentUser(null)}
              className="text-sm font-medium text-slate-500 hover:text-indigo-600"
            >
              나가기
            </button>
          </div>
        </header>

        <main className="max-w-2xl mx-auto p-6 space-y-8">
          
          {/* Section 1: The Reveal */}
          <section>
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-3">나의 마니또 상대</h3>
            <div className={`transition-all duration-500 transform ${showSecret ? 'scale-100 opacity-100' : 'scale-100 opacity-100'}`}>
              {!showSecret ? (
                <button 
                  onClick={() => setShowSecret(true)}
                  className="w-full h-48 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-3xl flex flex-col items-center justify-center text-white shadow-lg shadow-indigo-200 hover:shadow-xl hover:scale-[1.02] transition-all cursor-pointer group"
                >
                  <span className="text-5xl mb-4 group-hover:scale-110 transition-transform">🎁</span>
                  <span className="font-bold text-xl">터치해서 확인하기</span>
                  <span className="text-indigo-200 text-sm mt-1">두근두근... 누구일까요?</span>
                </button>
              ) : target ? (
                <div className="animate-fade-in-up">
                    <ProfileCard participant={target} />

                    {/* Action Area for AI */}
                    {(hasMissingContent && !isLoadingAI) && (
                        <div className="mt-4">
                            <Button onClick={handleLoadSuggestions} className="bg-gradient-to-r from-indigo-600 to-purple-600 border-none">
                                <SparklesIcon />
                                Gemini AI로 미션 추천받기
                            </Button>
                        </div>
                    )}
                </div>
              ) : (
                <div className="p-4 bg-red-50 text-red-600 rounded-xl">Error: Target not found</div>
              )}
            </div>
          </section>

          {/* Section 2: AI Suggestions */}
          {isLoadingAI && (
             <div className="bg-white rounded-2xl p-8 text-center space-y-4 shadow-sm border border-slate-100">
                <div className="animate-spin w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full mx-auto" />
                <p className="text-slate-600 font-medium">
                   Gemini가 {target?.name}님을 위한 미션을 생성중입니다...
                </p>
                <div className="text-xs text-slate-400">
                   "{target?.interests}" 키워드를 바탕으로 생각하고 있어요.
                </div>
             </div>
          )}

          {!isLoadingAI && hasAnyContent && target && (
            <div className="animate-fade-in-up space-y-8">
                {/* Daily Missions */}
                {daily && daily.length > 0 && (
                <section>
                    <div className="flex items-center gap-2 mb-4">
                        <span className="bg-orange-100 text-orange-700 p-1.5 rounded-lg">
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                                <path fillRule="evenodd" d="M14.615 1.595a.75.75 0 01.359.852L12.982 9.75h7.268a.75.75 0 01.548 1.262l-10.5 11.25a.75.75 0 01-1.272-.71l1.992-7.302H3.75a.75.75 0 01-.548-1.262l10.5-11.25a.75.75 0 01.913-.143z" clipRule="evenodd" />
                            </svg>
                        </span>
                        <div className="flex-1">
                            <h3 className="text-lg font-bold text-slate-800">오늘의 비밀 미션 (Daily)</h3>
                            <p className="text-[10px] text-orange-400 font-medium flex items-center gap-1 mt-0.5">
                                <RefreshIcon /> 매일 밤 12시에 새로운 미션으로 바뀝니다!
                            </p>
                        </div>
                    </div>
                    <div className="space-y-3">
                        {daily.map((mission, idx) => {
                          const refreshCount = mission.refreshCount || 0;
                          const isRefreshing = refreshingMissionId === mission.id;
                          return (
                             <div key={mission.id} className="bg-orange-50/50 p-4 rounded-xl border border-orange-100 relative overflow-hidden">
                                <div className="absolute top-0 right-0 p-1 opacity-20 text-orange-500">
                                   <LockIcon />
                                </div>
                                <div className="flex gap-4 items-start">
                                  <div className="flex-shrink-0 w-6 h-6 rounded-full bg-orange-200 text-orange-700 flex items-center justify-center font-bold text-xs mt-0.5">
                                      {idx + 1}
                                  </div>
                                  <div className="flex-1">
                                      <h5 className="font-bold text-slate-800">{mission.title}</h5>
                                      <p className="text-sm text-slate-600 mt-1">{mission.description}</p>
                                  </div>
                                  <button
                                    onClick={() => handleRefreshMission(mission.id)}
                                    disabled={isRefreshing}
                                    className="flex-shrink-0 p-2 hover:bg-orange-100 rounded-lg transition-colors disabled:opacity-50 group"
                                    title={`새로고침 (${refreshCount}/3${refreshCount >= 3 ? ' - 관리자 권한 필요' : ''})`}
                                  >
                                    {isRefreshing ? (
                                      <div className="animate-spin w-4 h-4 border-2 border-orange-300 border-t-orange-600 rounded-full" />
                                    ) : (
                                      <RefreshIcon />
                                    )}
                                  </button>
                                </div>
                                {refreshCount > 0 && (
                                  <div className="mt-2 text-xs text-orange-500 text-right">
                                    새로고침 {refreshCount}회{refreshCount >= 3 && ' (관리자 권한 필요)'}
                                  </div>
                                )}
                             </div>
                          );
                        })}
                    </div>
                </section>
                )}
            </div>
          )}

        </main>
      </div>
    );
  }

  return null;
};

export default App;
