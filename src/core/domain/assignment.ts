export interface AssignmentResponse {
  id: string;
  teacher: { id: string; username: string };
  lab: { id: number; name: string };
  assignedAt: string;
  assignedBy: { id: string; username: string };
  status: 'active' | 'removed';
  removedAt: string | null;
  removedBy: { id: string; username: string } | null;
}

export interface AssignmentFilter {
  teacherId?: string;
  labId?: number;
  status?: 'active' | 'removed' | 'all';
}

export interface CreateAssignmentInput { labId: number; teacherId: string; }
