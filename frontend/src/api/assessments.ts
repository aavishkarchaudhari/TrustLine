/**
 * Assessment API — typed fetch wrapper + React Query hooks.
 * Centralized under src/api/ as per architectural guidelines.
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "./client";
import type {
  AssessmentCreateRequest,
  AssessmentResponse,
  AssessmentListItem,
  VerificationCreate,
  ReassessmentResponse,
  EmergencyEscalationRequest,
  EmergencyEscalationResponse,
} from "../types";

export const assessmentApi = {
  list: (limit = 50, skip = 0) => apiClient.listAssessments(limit, skip),
  get: (id: string) => apiClient.getAssessment(id),
  create: (payload: AssessmentCreateRequest) => apiClient.createAssessment(payload),
  createAudio: (formData: FormData) => apiClient.createAssessmentAudio(formData),
  delete: (id: string) => apiClient.deleteAssessment(id),
  recordVerification: async (id: string, payload: VerificationCreate): Promise<ReassessmentResponse> => {
    // Phase 7 backend endpoint POST /assessments/:id/verification
    return apiClient.request<ReassessmentResponse>(`/assessments/${id}/verification`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  escalate: async (id: string, payload: EmergencyEscalationRequest): Promise<EmergencyEscalationResponse> => {
    return apiClient.request<EmergencyEscalationResponse>(`/assessments/${id}/escalate`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};

export const ASSESSMENT_KEYS = {
  all: ["assessments"] as const,
  lists: () => [...ASSESSMENT_KEYS.all, "list"] as const,
  list: (limit: number, skip: number) => [...ASSESSMENT_KEYS.lists(), { limit, skip }] as const,
  details: () => [...ASSESSMENT_KEYS.all, "detail"] as const,
  detail: (id: string) => [...ASSESSMENT_KEYS.details(), id] as const,
};

export function useAssessments(limit = 50, skip = 0) {
  return useQuery<AssessmentListItem[]>({
    queryKey: ASSESSMENT_KEYS.list(limit, skip),
    queryFn: () => assessmentApi.list(limit, skip),
  });
}

export function useAssessment(id: string | undefined) {
  return useQuery<AssessmentResponse>({
    queryKey: ASSESSMENT_KEYS.detail(id || ""),
    queryFn: () => assessmentApi.get(id!),
    enabled: Boolean(id),
  });
}

export function useCreateAssessment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: AssessmentCreateRequest) => assessmentApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ASSESSMENT_KEYS.all });
    },
  });
}

export function useCreateAssessmentAudio() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (formData: FormData) => assessmentApi.createAudio(formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ASSESSMENT_KEYS.all });
    },
  });
}

export function useDeleteAssessment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => assessmentApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ASSESSMENT_KEYS.all });
    },
  });
}
