import {
  collection,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  onSnapshot,
  Unsubscribe
} from 'firebase/firestore';
import { db } from './firebase';
import { GameConfig, Participant, GamePhase } from '../types';

export interface RoomData {
  config: GameConfig;
  phase: GamePhase;
  participants: Participant[];
  updatedAt: number;
}

// 방 데이터 저장
export const saveRoom = async (roomName: string, data: RoomData): Promise<void> => {
  try {
    const roomRef = doc(db, 'rooms', roomName);
    await setDoc(roomRef, {
      ...data,
      updatedAt: Date.now()
    });
  } catch (error) {
    console.error('Error saving room:', error);
    throw error;
  }
};

// 방 데이터 불러오기
export const loadRoom = async (roomName: string): Promise<RoomData | null> => {
  try {
    const roomRef = doc(db, 'rooms', roomName);
    const roomSnap = await getDoc(roomRef);

    if (roomSnap.exists()) {
      return roomSnap.data() as RoomData;
    }
    return null;
  } catch (error) {
    console.error('Error loading room:', error);
    throw error;
  }
};

// 방 데이터 실시간 구독
export const subscribeToRoom = (
  roomName: string,
  callback: (data: RoomData | null) => void
): Unsubscribe => {
  const roomRef = doc(db, 'rooms', roomName);

  return onSnapshot(roomRef, (snapshot) => {
    if (snapshot.exists()) {
      callback(snapshot.data() as RoomData);
    } else {
      callback(null);
    }
  }, (error) => {
    console.error('Error subscribing to room:', error);
    callback(null);
  });
};

// 참가자 추가
export const addParticipant = async (
  roomName: string,
  participant: Participant
): Promise<void> => {
  try {
    const roomData = await loadRoom(roomName);
    if (!roomData) throw new Error('Room not found');

    const updatedParticipants = [...roomData.participants, participant];
    await updateDoc(doc(db, 'rooms', roomName), {
      participants: updatedParticipants,
      updatedAt: Date.now()
    });
  } catch (error) {
    console.error('Error adding participant:', error);
    throw error;
  }
};

// 참가자 삭제
export const deleteParticipant = async (
  roomName: string,
  participantId: string
): Promise<void> => {
  try {
    const roomData = await loadRoom(roomName);
    if (!roomData) throw new Error('Room not found');

    const updatedParticipants = roomData.participants.filter(p => p.id !== participantId);
    await updateDoc(doc(db, 'rooms', roomName), {
      participants: updatedParticipants,
      updatedAt: Date.now()
    });
  } catch (error) {
    console.error('Error deleting participant:', error);
    throw error;
  }
};

// 참가자 업데이트
export const updateParticipant = async (
  roomName: string,
  participantId: string,
  updates: Partial<Participant>
): Promise<void> => {
  try {
    const roomData = await loadRoom(roomName);
    if (!roomData) throw new Error('Room not found');

    const updatedParticipants = roomData.participants.map(p =>
      p.id === participantId ? { ...p, ...updates } : p
    );

    await updateDoc(doc(db, 'rooms', roomName), {
      participants: updatedParticipants,
      updatedAt: Date.now()
    });
  } catch (error) {
    console.error('Error updating participant:', error);
    throw error;
  }
};

// 게임 페이즈 업데이트
export const updatePhase = async (
  roomName: string,
  phase: GamePhase
): Promise<void> => {
  try {
    await updateDoc(doc(db, 'rooms', roomName), {
      phase,
      updatedAt: Date.now()
    });
  } catch (error) {
    console.error('Error updating phase:', error);
    throw error;
  }
};
