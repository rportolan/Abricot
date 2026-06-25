// ─── Auth ────────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

// ─── Projects ────────────────────────────────────────────────────────────────

export type ProjectRole = "ADMIN" | "CONTRIBUTOR";

export interface Project {
  id: string;
  name: string;
  description: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
  owner?: User;
  members?: ProjectMember[];
  tasks?: Task[];
  _count?: { tasks: number };
  userRole?: ProjectRole;
}

export interface ProjectMember {
  id: string;
  userId: string;
  projectId: string;
  role: ProjectRole;
  joinedAt: string;
  user?: User;
}

// ─── Tasks ───────────────────────────────────────────────────────────────────

export type TaskStatus = "TODO" | "IN_PROGRESS" | "DONE";
export type TaskPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export const STATUS_LABELS: Record<TaskStatus, string> = {
  TODO: "À faire",
  IN_PROGRESS: "En cours",
  DONE: "Terminée",
};

export const STATUS_COLORS: Record<TaskStatus, string> = {
  TODO: "bg-red-100 text-red-600",
  IN_PROGRESS: "bg-orange-100 text-orange-600",
  DONE: "bg-green-100 text-green-600",
};

export interface TaskAssignee {
  id: string;        // ID de la ligne join (TaskAssignee)
  assignedAt: string;
  user: {
    id: string;
    email: string;
    name: string;
  };
}

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  projectId: string;
  creatorId: string;
  createdAt: string;
  updatedAt: string;
  project?: Project;
  creator?: User;
  assignees?: TaskAssignee[];
  comments?: Comment[];
  _count?: { comments: number };
}

// ─── Comments ────────────────────────────────────────────────────────────────

export interface Comment {
  id: string;
  content: string;
  taskId: string;
  authorId: string;
  createdAt: string;
  updatedAt: string;
  author?: User;
}

// ─── API responses ───────────────────────────────────────────────────────────

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
  error?: { field: string; message: string }[];
}

// ─── Dashboard ───────────────────────────────────────────────────────────────

export interface DashboardTask extends Task {
  project: Project;
}

export interface ProjectWithTasks extends Project {
  tasks: Task[];
}
