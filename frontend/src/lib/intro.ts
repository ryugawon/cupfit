// 시작 화면(01)을 '이번 방문'에 이미 지나갔는지 기억해요.
//
// - 메모리에만 기억해서, 새로고침하거나 사이트를 다시 열면 지워져요 → 항상 01부터 시작
// - 01을 한 번 지나가면 같은 방문 중에는 다시 나오지 않아요
// - 온보딩 완료 여부는 01 '다음에 어디로 갈지'만 정해요 (01을 건너뛰는 데 쓰지 않아요)
import { isOnboarded } from "./onboarding";

let seen = false;

export const isIntroSeen = () => seen;
export const markIntroSeen = () => { seen = true; };
/** 테스트용: 새로고침한 것처럼 처음 상태로 */
export const resetIntro = () => { seen = false; };

/** 01 다음 화면: 온보딩을 끝낸 사람 → /home, 아직이면 → /onboarding/menu */
export const pathAfterIntro = () => (isOnboarded() ? "/home" : "/onboarding/menu");
