/// <reference types="vite/client" />
import { GoogleGenAI, Type } from "@google/genai";
import { Participant, GiftSuggestion, MissionSuggestion, HiddenMission } from "../types";

// .env.local 파일에서 VITE_GEMINI_API_KEY 환경변수로 API 키를 설정하세요
const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY as string;

const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

// Using gemini-2.5-flash for fast, responsive text generation
const MODEL_NAME = 'gemini-2.5-flash';

export const generateGiftSuggestions = async (target: Participant): Promise<GiftSuggestion[]> => {
  try {
    // 랜덤 시드로 다양성 확보
    const randomSeed = Math.floor(Math.random() * 10000);
    const giftCategories = ['간식/음료', '문구/사무용품', '생활용품', '뷰티/케어', '취미용품'];
    const randomCategory = giftCategories[Math.floor(Math.random() * giftCategories.length)];

    const prompt = `
      당신은 스타트업 커뮤니티 매니저이자 마니또 게임 조력자입니다.
      참가자를 위한 **편의점(CU, GS25, 세븐일레븐 등)에서 쉽게 구할 수 있는** 센스 있는 선물 3가지를 추천해주세요.
      가격대는 10,000원 이하의 부담 없는 것으로 해주세요.

      [타겟 프로필]
      - 이름: ${target.name}
      - 역할: ${target.role}
      - 팀명: ${target.startupName}
      - 관심사: ${target.interests}
      - 특징/TMI: ${target.characteristics}

      [추천 카테고리 힌트]: ${randomCategory} 위주로 생각해보세요.
      [요구사항]:
      - 이 타겟만을 위한 독특하고 개인화된 선물을 추천하세요
      - 타겟의 관심사와 특징을 적극 반영하세요
      - 뻔하지 않은 창의적인 아이템을 선택하세요
      - 랜덤 ID: ${randomSeed} (다양성 확보용)

      선물은 업무 중 당 충전이 되거나, 소소한 기쁨을 줄 수 있는 실용적인 것이어야 합니다.
      반드시 유효한 JSON 배열 형식으로 반환하세요.
    `;

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING, description: "선물 이름 (예: 페레로로쉐 3구)" },
              reason: { type: Type.STRING, description: "추천 이유 (친근한 말투로)" },
              estimatedPrice: { type: Type.STRING, description: "예상 가격 (예: 3,000원)" },
            },
            required: ["name", "reason", "estimatedPrice"],
          },
        },
      },
    });

    if (response.text) {
      return JSON.parse(response.text) as GiftSuggestion[];
    }
    return [];
  } catch (error) {
    console.error("Error generating gifts:", error);
    return [
      { name: "편의점 커피 교환권", reason: "가장 무난하고 실패 없는 창업가의 필수품입니다.", estimatedPrice: "3,000원" }
    ];
  }
};

export interface MissionResponse {
  daily: MissionSuggestion[];
  hidden: HiddenMission;
}

export const generateMissions = async (target: Participant): Promise<MissionResponse> => {
  try {
    // 랜덤 시드로 다양성 확보
    const randomSeed = Math.floor(Math.random() * 10000);

    // 30명 이상의 인원을 위해 미션 테마를 랜덤으로 섞어서 다양성 확보
    const themes = [
      "몰래 챙겨주기 (간식, 비품 채워주기)",
      "익명으로 칭찬/응원하기 (포스트잇, 슬랙 메시지)",
      "환경 조성 (책상 정리 도와주기, 좋은 향기)",
      "미스터리/추리 (자신의 정체에 대한 힌트 남기기)",
      "유머/재미 (피식 웃게 만드는 장난)",
      "건강 챙기기 (물 떠다주기, 비타민)",
      "서프라이즈 (예상치 못한 선물/이벤트)",
      "추억 만들기 (함께하는 순간 포착)",
      "응원/격려 (힘든 순간에 위로)",
      "소소한 행복 (일상의 작은 기쁨)"
    ];

    // 여러 테마를 섞어서 더욱 독특한 조합 생성
    const shuffled = [...themes].sort(() => Math.random() - 0.5);
    const selectedThemes = shuffled.slice(0, 2).join(' + ');

    const prompt = `
      스타트업 코워킹 스페이스에서 진행되는 마니또 게임 미션을 생성해주세요.
      두 가지 종류의 미션이 필요합니다.

      [타겟 정보]
      - 이름: ${target.name}
      - 역할: ${target.role}
      - 팀명: ${target.startupName}
      - 관심사: ${target.interests}
      - 특징: ${target.characteristics}

      1. **데일리 미션 (2개)**:
         - 테마 조합: ${selectedThemes}
         - 난이도: 쉬움/보통. 오늘 하루 동안 가볍게 수행할 수 있는 것.
         - 타겟의 특징과 관심사를 고려하여 개인화된 미션을 만드세요
         - **미션에 타겟의 실제 이름 "${target.name}"을 포함하세요**
         - 다른 참가자들과 겹치지 않는 독특한 미션을 생성하세요

      2. **히든 미션 (1개)**:
         - 난이도: **어려움 (Hard)**. 게임 기간 내내 비밀리에 수행해야 하는 큰 미션.
         - 타겟의 개성을 반영한 창의적인 미션을 만드세요
         - **반드시 타겟의 실제 이름 "${target.name}"을 미션 설명에 사용하세요**
         - 인증 방식 결정:
           - 말이 필요한 미션(예: 칭찬 듣기, 특정 단어 말하게 하기)이면 type을 'AUDIO'로 설정.
           - 행동/물체가 필요한 미션(예: 몰래 사진찍기, 특정 물건 배치)이면 type을 'PHOTO'로 설정.

      [중요]:
      - 랜덤 ID ${randomSeed}를 참고하여 매번 다른 미션을 생성하세요
      - 타겟의 실제 이름은 "${target.name}"입니다. 이 이름을 꼭 사용하세요!
      - "민준", "철수", "영희" 같은 예시 이름을 사용하지 마세요

      JSON 형식으로 반환하세요.
    `;

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            daily: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                }
              }
            },
            hidden: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING, description: "비장한 느낌의 히든 미션 제목" },
                description: { type: Type.STRING, description: "구체적이고 난이도 높은 미션 내용" },
                type: { type: Type.STRING, enum: ["PHOTO", "AUDIO"] },
                isCompleted: { type: Type.BOOLEAN, description: "Always false initially" },
              },
              required: ["title", "description", "type"]
            }
          }
        },
      },
    });

    if (response.text) {
      const data = JSON.parse(response.text);
      return {
        daily: data.daily,
        hidden: { ...data.hidden, isCompleted: false }
      };
    }
    
    throw new Error("No response text");
  } catch (error) {
    console.error("Error generating missions:", error);
    return {
      daily: [
        {
          id: `fallback-${Date.now()}-0`,
          title: "익명 응원 쪽지 남기기",
          description: "책상 위에 '오늘도 화이팅!'이라고 쓴 포스트잇 몰래 붙여두기",
          refreshCount: 0
        },
        {
          id: `fallback-${Date.now()}-1`,
          title: "물 챙겨주기",
          description: "타겟의 책상에 물 한 잔 몰래 가져다 놓기",
          refreshCount: 0
        }
      ],
      hidden: {
        title: "그림자 응원",
        description: "타겟이 모르게 책상을 정리해주고 인증샷 남기기",
        type: 'PHOTO',
        isCompleted: false
      }
    };
  }
};
