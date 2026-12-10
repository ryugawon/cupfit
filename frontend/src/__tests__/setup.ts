import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach } from "vitest";
import { markIntroSeen } from "../lib/intro";

// 기본: 이번 방문에 시작 화면(01)을 이미 지난 상태로 각 화면을 테스트해요.
// 새로고침(01부터) 동작은 resetIntro() 를 불러서 따로 테스트해요.
beforeEach(() => markIntroSeen());
afterEach(() => cleanup());
