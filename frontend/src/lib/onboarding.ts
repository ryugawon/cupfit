// 온보딩을 끝냈는지 브라우저에 기억해 둬요 (localStorage = 브라우저 안의 작은 저장 공간)
const KEY = "cupfit.onboarded";

export const isOnboarded = () => localStorage.getItem(KEY) === "1";
export const markOnboarded = () => localStorage.setItem(KEY, "1");
export const clearOnboarded = () => localStorage.removeItem(KEY);
