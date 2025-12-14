// Use relative paths by default so Vite dev server proxy can forward requests to backend
const BASE = import.meta.env.VITE_API_BASE || "";

async function request(path: string, opts: RequestInit = {}) {
  const url = `${BASE}${path}`;
  try {
    console.debug(`[API] ${opts.method || 'GET'} ${url}`);
  } catch (e) { }
  const res = await fetch(url, opts);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || res.statusText);
  }
  return res.json().catch(() => ({}));
}

export async function listProjects() {
  return request('/projects');
}

export async function getProject(id: string) {
  return request(`/projects/${id}`);
}

export async function createProject(body: { name: string; sourceType: string; repoUrl?: string }) {
  return request('/projects', { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } });
}

export async function cloneProject(repoUrl: string, name?: string) {
  return request('/projects/clone', { method: 'POST', body: JSON.stringify({ repoUrl, name }), headers: { 'Content-Type': 'application/json' } });
}

export async function uploadZip(file: File) {
  const fd = new FormData();
  fd.append('file', file, file.name);
  const res = await fetch(`${BASE}/projects/upload`, { method: 'POST', body: fd });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function runAnalysis(projectId: string) {
  return request(`/projects/${projectId}/run-analysis`, { method: 'POST' });
}

export async function getFeedback(projectId: string) {
  return request(`/projects/${projectId}/feedback`);
}

export async function postTelemetry(event: any) {
  return request('/telemetry', { method: 'POST', body: JSON.stringify(event), headers: { 'Content-Type': 'application/json' } });
}

export default { listProjects, getProject, createProject, cloneProject, uploadZip, runAnalysis, getFeedback, postTelemetry };
