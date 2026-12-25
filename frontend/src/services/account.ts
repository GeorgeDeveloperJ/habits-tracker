import apiClient from '../api/client';

export async function exportAccountCsv(): Promise<Blob> {
  const response = await apiClient.get<Blob>('/account/export', {
    responseType: 'blob',
  });
  return response.data;
}

export async function deleteAccount(password: string): Promise<void> {
  await apiClient.delete('/account', { data: { password } });
}
