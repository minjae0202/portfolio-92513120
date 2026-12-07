import { connectDB } from "@/lib/mongodb";
import { CourseLogModel } from "@/models/CourseLog";

export type CourseLog = {
  id: string;
  week: number;
  title: string;
  date: string;
  summary: string;
  topics: string[];
  link: string;
};

export type CourseLogInput = Omit<CourseLog, "id">;

const REPO = "https://github.com/minjae0202/wss-2026-2";

// 강의 자료(01~07)와 실습 저장소 커밋 기록을 바탕으로 한 초기 데이터 — _id 고정으로 중복 시드 방지
export const seedCourseLogs: (CourseLogInput & { _id: string })[] = [
  {
    _id: "0000000000000000000000c1",
    week: 1,
    title: "강의 개요 — 풀스택 웹서비스와 소스코드 레벨 보안",
    date: "",
    summary: "한 학기 동안 하나의 프로젝트를 키워 가며 매주 보안 관점을 함께 다루는 강의 구성을 익혔습니다.",
    topics: ["React 19 · Next.js 16 · Tailwind v4 · MongoDB 스택", "GitHub Organization 레포와 Vercel로 과제 제출", "실제 보안 사고 사례"],
    link: "",
  },
  {
    _id: "0000000000000000000000c2",
    week: 2,
    title: "개발환경 구축",
    date: "",
    summary: "각 기술을 대안과 비교해 선택 이유를 이해하고 개발환경을 준비했습니다.",
    topics: ["Node.js · Git · VS Code 설치", "MongoDB Atlas 무료(M0) 클러스터 생성", "Auth.js v5 · Vercel 소개"],
    link: "",
  },
  {
    _id: "0000000000000000000000c3",
    week: 3,
    title: "Next.js 템플릿 프로젝트 구조",
    date: "",
    summary: "create-next-app 프로젝트 구조를 살펴보고 첫 배포까지 진행했습니다.",
    topics: ["Server Component vs Client Component", "Counter 컴포넌트", "파일 기반 라우팅", "GitHub push & Vercel 배포"],
    link: "",
  },
  {
    _id: "0000000000000000000000c4",
    week: 4,
    title: "Next.js 핵심 기능 심화",
    date: "",
    summary: "상품 목록·상세 예제로 Next.js의 데이터 처리 기능을 실습했습니다.",
    topics: ["동적 라우팅", "loading.tsx & Suspense", "Server Action 좋아요 버튼", "Route Handler"],
    link: "",
  },
  {
    _id: "0000000000000000000000c5",
    week: 5,
    title: "공지사항 게시판 — 코스 프로젝트 시작",
    date: "2026.09.23",
    summary: "학기 내내 키워 갈 공지사항 게시판을 시작하고 5주차까지의 코드를 정리했습니다.",
    topics: ["notices 데이터 모델", "목록·상세 페이지", "<form action> 글쓰기", "SiteHeader 공통 컴포넌트", "Git 브랜치 전략"],
    link: `${REPO}/commits/main`,
  },
  {
    _id: "0000000000000000000000c6",
    week: 6,
    title: "MongoDB 연동 & 실제 CRUD",
    date: "2026.10.01",
    summary: "메모리 데이터를 MongoDB Atlas로 바꾸고 조회수 필드를 추가했습니다.",
    topics: [".env.local 환경변수", "연결 캐싱 lib/mongodb.ts", "Mongoose 스키마", "error.tsx 보안 관점 에러 처리", "Vercel 환경변수"],
    link: `${REPO}/pull/1`,
  },
  {
    _id: "0000000000000000000000c7",
    week: 7,
    title: "인증(Authentication) 기초",
    date: "2026.10.13",
    summary: "Auth.js로 회원가입·로그인·로그아웃을 구현했습니다.",
    topics: ["인증 vs 인가", "bcrypt 비밀번호 해싱", "User 모델 & createUser", "AUTH_SECRET", "로그인 상태 표시"],
    link: `${REPO}/pull/2`,
  },
  {
    _id: "0000000000000000000000c8",
    week: 8,
    title: "중간 점검 — 개인 포트폴리오 발표",
    date: "2026.10.20",
    summary: "Next.js + MongoDB로 만든 개인 포트폴리오를 배포하고 발표했습니다.",
    topics: ["포트폴리오 배포", "실습 저장소·배포 주소 연결"],
    link: "https://github.com/minjae0202/portfolio-92513120",
  },
  {
    _id: "0000000000000000000000c9",
    week: 11,
    title: "주문 / 주문 내역 조회",
    date: "2026.11.10",
    summary: "실습 프로젝트에 주문과 주문 내역 조회 기능을 추가했습니다.",
    topics: ["주문 생성", "주문 내역 조회"],
    link: `${REPO}/commits/main`,
  },
];

type DocLike = Omit<CourseLog, "id"> & { _id: unknown };

function toLog(doc: DocLike): CourseLog {
  return {
    id: String(doc._id),
    week: doc.week,
    title: doc.title,
    date: doc.date ?? "",
    summary: doc.summary ?? "",
    topics: doc.topics ?? [],
    link: doc.link ?? "",
  };
}

async function seedIfEmpty() {
  if ((await CourseLogModel.estimatedDocumentCount()) > 0) return;
  try {
    await CourseLogModel.insertMany(seedCourseLogs, { ordered: false });
  } catch {
    // 다른 요청이 먼저 시드한 경우(중복 _id) — 무시
  }
}

export async function getCourseLogs(): Promise<CourseLog[]> {
  await connectDB();
  await seedIfEmpty();
  const docs = await CourseLogModel.find().sort({ week: 1, createdAt: 1 }).lean();
  return docs.map((d) => toLog(d as unknown as DocLike));
}

export async function getCourseLog(id: string): Promise<CourseLog | undefined> {
  await connectDB();
  try {
    const doc = await CourseLogModel.findById(id).lean();
    return doc ? toLog(doc as unknown as DocLike) : undefined;
  } catch {
    return undefined;
  }
}

export async function createCourseLog(input: CourseLogInput) {
  await connectDB();
  await CourseLogModel.create(input);
}

export async function updateCourseLog(id: string, input: CourseLogInput) {
  await connectDB();
  await CourseLogModel.findByIdAndUpdate(id, input, { runValidators: true });
}

export async function deleteCourseLog(id: string) {
  await connectDB();
  await CourseLogModel.findByIdAndDelete(id);
}
