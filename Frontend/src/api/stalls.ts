import { apiRequest } from './client';
import type {
  ApiListSuccess,
  ApiSuccess,
  Stall,
  StallInput,
  StallQuery,
} from '../types';

export async function listStalls(
  query: StallQuery,
  signal?: AbortSignal,
): Promise<ApiListSuccess<Stall>> {
  return apiRequest<ApiListSuccess<Stall>>('/stalls', {
    query: {
      search: query.search,
      category: query.category,
      page: query.page,
      limit: query.limit,
    },
    signal,
  });
}

export async function getStall(id: number, signal?: AbortSignal): Promise<Stall> {
  const response = await apiRequest<ApiSuccess<Stall>>(`/stalls/${id}`, { signal });
  return response.data;
}

export async function createStall(input: StallInput): Promise<Stall> {
  const response = await apiRequest<ApiSuccess<Stall>>('/stalls', {
    method: 'POST',
    body: input,
  });

  return response.data;
}

export async function updateStall(id: number, input: StallInput): Promise<Stall> {
  const response = await apiRequest<ApiSuccess<Stall>>(`/stalls/${id}`, {
    method: 'PUT',
    body: input,
  });

  return response.data;
}

export async function deleteStall(id: number): Promise<Stall> {
  const response = await apiRequest<ApiSuccess<Stall>>(`/stalls/${id}`, {
    method: 'DELETE',
  });

  return response.data;
}
