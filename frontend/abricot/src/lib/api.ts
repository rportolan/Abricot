import api from "./axios";
import type {
  ApiResponse,
  AuthResponse,
  User,
  Project,
  Task,
  Comment,
  DashboardTask,
  ProjectWithTasks,
} from "@/types";

// ─── Auth ────────────────────────────────────────────────────────────────────

export const authApi = {
  login: (email: string, password: string) =>
    api.post<ApiResponse<AuthResponse>>("/auth/login", { email, password }),

  register: (name: string, email: string, password: string) =>
    api.post<ApiResponse<AuthResponse>>("/auth/register", { name, email, password }),

  getProfile: () => api.get<ApiResponse<{ user: User }>>("/auth/profile"),

  updateProfile: (data: Partial<Pick<User, "name" | "email">>) =>
    api.put<ApiResponse<{ user: User }>>("/auth/profile", data),

  changePassword: (currentPassword: string, newPassword: string) =>
    api.put<ApiResponse<void>>("/auth/password", { currentPassword, newPassword }),
};

// ─── Users ───────────────────────────────────────────────────────────────────

export const usersApi = {
  // API returns { users: [...] }
  // Backend expects ?query= (not ?q=)
  search: (query: string) =>
    api.get<ApiResponse<{ users: User[] }>>(`/users/search?query=${encodeURIComponent(query)}`),
};

// ─── Projects ────────────────────────────────────────────────────────────────

export const projectsApi = {
  // API returns { projects: [...] }
  getAll: () => api.get<ApiResponse<{ projects: Project[] }>>("/projects"),

  // API returns { project: {...} }
  getOne: (id: string) => api.get<ApiResponse<{ project: Project }>>(`/projects/${id}`),

  // API returns { project: {...} }
  create: (data: { name: string; description: string; contributorIds?: string[] }) =>
    api.post<ApiResponse<{ project: Project }>>("/projects", data),

  // API returns { project: {...} }
  update: (id: string, data: { name?: string; description?: string }) =>
    api.put<ApiResponse<{ project: Project }>>(`/projects/${id}`, data),

  delete: (id: string) => api.delete<ApiResponse<void>>(`/projects/${id}`),

  addContributor: (projectId: string, email: string) =>
    api.post<ApiResponse<void>>(`/projects/${projectId}/contributors`, { email }),

  removeContributor: (projectId: string, userId: string) =>
    api.delete<ApiResponse<void>>(`/projects/${projectId}/contributors/${userId}`),
};

// ─── Tasks ───────────────────────────────────────────────────────────────────

export const tasksApi = {
  // API returns { tasks: [...] }
  getAll: (projectId: string) =>
    api.get<ApiResponse<{ tasks: Task[] }>>(`/projects/${projectId}/tasks`),

  // API returns { task: {...} }
  getOne: (projectId: string, taskId: string) =>
    api.get<ApiResponse<{ task: Task }>>(`/projects/${projectId}/tasks/${taskId}`),

  // API returns { task: {...} }
  create: (
    projectId: string,
    data: {
      title: string;
      description?: string;
      dueDate?: string;
      assigneeIds?: string[];
      status?: string;
    }
  ) => api.post<ApiResponse<{ task: Task }>>(`/projects/${projectId}/tasks`, data),

  // API returns { task: {...} }
  update: (
    projectId: string,
    taskId: string,
    data: {
      title?: string;
      description?: string;
      dueDate?: string;
      assigneeIds?: string[];
      status?: string;
    }
  ) => api.put<ApiResponse<{ task: Task }>>(`/projects/${projectId}/tasks/${taskId}`, data),

  delete: (projectId: string, taskId: string) =>
    api.delete<ApiResponse<void>>(`/projects/${projectId}/tasks/${taskId}`),
};

// ─── Comments ────────────────────────────────────────────────────────────────

export const commentsApi = {
  // API returns { comments: [...] }
  getAll: (projectId: string, taskId: string) =>
    api.get<ApiResponse<{ comments: Comment[] }>>(
      `/projects/${projectId}/tasks/${taskId}/comments`
    ),

  // API returns { comment: {...} }
  create: (projectId: string, taskId: string, content: string) =>
    api.post<ApiResponse<{ comment: Comment }>>(
      `/projects/${projectId}/tasks/${taskId}/comments`,
      { content }
    ),

  delete: (projectId: string, taskId: string, commentId: string) =>
    api.delete<ApiResponse<void>>(
      `/projects/${projectId}/tasks/${taskId}/comments/${commentId}`
    ),
};

// ─── Dashboard ───────────────────────────────────────────────────────────────

export const dashboardApi = {
  // API returns { tasks: [...] }
  getAssignedTasks: () =>
    api.get<ApiResponse<{ tasks: DashboardTask[] }>>("/dashboard/assigned-tasks"),

  // API returns { projects: [...] }
  getProjectsWithTasks: () =>
    api.get<ApiResponse<{ projects: ProjectWithTasks[] }>>("/dashboard/projects-with-tasks"),
};
