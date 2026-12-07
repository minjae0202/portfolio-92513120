import { connectDB } from "@/lib/mongodb";
import { ProjectModel } from "@/models/Project";
import { ProjectViewModel } from "@/models/ProjectView";
import { seedProjects } from "@/lib/seed-data";

export const PROJECT_CATEGORIES = {
  course: "강의 실습",
  whitehat: "화이트햇 스쿨",
  team: "팀 프로젝트",
  personal: "개인",
} as const;

export type ProjectCategory = keyof typeof PROJECT_CATEGORIES;

export function isProjectCategory(value: unknown): value is ProjectCategory {
  return typeof value === "string" && value in PROJECT_CATEGORIES;
}

export type Project = {
  id: string;
  title: string;
  summary: string;
  description: string;
  period: string;
  techStack: string[];
  highlights: string[];
  images: string[];
  repoUrl: string;
  deployUrl: string;
  category: ProjectCategory;
  featured: boolean;
  order: number;
  views: number;
  createdAt: string;
};

export type ProjectInput = Omit<Project, "id" | "views" | "createdAt">;

type ProjectDocLike = Omit<Project, "id" | "createdAt" | "category"> & {
  _id: unknown;
  category?: string;
  isCourseProject?: boolean; // category 도입 전 문서 호환
  createdAt?: Date;
};

function toProject(doc: ProjectDocLike): Project {
  return {
    id: String(doc._id),
    title: doc.title,
    summary: doc.summary,
    description: doc.description ?? "",
    period: doc.period ?? "",
    techStack: doc.techStack ?? [],
    highlights: doc.highlights ?? [],
    images: doc.images ?? [],
    repoUrl: doc.repoUrl ?? "",
    deployUrl: doc.deployUrl ?? "",
    category: isProjectCategory(doc.category)
      ? doc.category
      : doc.isCourseProject
        ? "course"
        : "personal",
    featured: Boolean(doc.featured),
    order: doc.order ?? 0,
    views: doc.views ?? 0,
    createdAt: (doc.createdAt ?? new Date()).toISOString().slice(0, 10),
  };
}

async function seedIfEmpty() {
  const count = await ProjectModel.estimatedDocumentCount();
  if (count === 0) {
    try {
      await ProjectModel.insertMany(seedProjects, { ordered: false });
    } catch {
      // 다른 요청이 먼저 시드한 경우(중복 _id) — 무시
    }
  }
}

export async function getProjects(): Promise<Project[]> {
  await connectDB();
  await seedIfEmpty();
  const docs = await ProjectModel.find().sort({ order: 1, createdAt: -1 }).lean();
  return docs.map((doc) => toProject(doc as unknown as ProjectDocLike));
}

export async function getProject(id: string): Promise<Project | undefined> {
  await connectDB();
  try {
    const doc = await ProjectModel.findById(id).lean();
    return doc ? toProject(doc as unknown as ProjectDocLike) : undefined;
  } catch {
    return undefined; // ObjectId 형식이 아니면 '찾을 수 없음'으로 처리
  }
}

const VIEW_WINDOW_MS = 24 * 60 * 60 * 1000;

// 상세 페이지 조회 — 같은 방문자(visitorKey)는 24시간에 한 번만 조회수 +1 (새로고침 조작 방지)
export async function viewProject(id: string, visitorKey: string): Promise<Project | undefined> {
  await connectDB();
  try {
    if (!(await ProjectModel.exists({ _id: id }))) return undefined;

    let firstView = true;
    try {
      await ProjectViewModel.create({
        _id: `${id}:${visitorKey}`,
        expiresAt: new Date(Date.now() + VIEW_WINDOW_MS),
      });
    } catch (err) {
      if ((err as { code?: number }).code !== 11000) throw err;
      firstView = false; // 이미 기록이 있음 = 24시간 안에 본 방문자
    }

    const doc = firstView
      ? await ProjectModel.findByIdAndUpdate(id, { $inc: { views: 1 } }, { returnDocument: "after" }).lean()
      : await ProjectModel.findById(id).lean();
    return doc ? toProject(doc as unknown as ProjectDocLike) : undefined;
  } catch {
    return undefined; // ObjectId 형식이 아니면 '찾을 수 없음'으로 처리
  }
}

export async function createProject(input: ProjectInput): Promise<Project> {
  await connectDB();
  const doc = await ProjectModel.create(input);
  return toProject(doc.toObject() as ProjectDocLike);
}

export async function updateProject(id: string, input: ProjectInput): Promise<void> {
  await connectDB();
  await ProjectModel.findByIdAndUpdate(id, input, { runValidators: true });
}

export async function deleteProject(id: string): Promise<void> {
  await connectDB();
  await ProjectModel.findByIdAndDelete(id);
}
