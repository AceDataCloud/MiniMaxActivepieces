import { httpClient } from './secure-http';

const endpoint = 'https://api.acedata.cloud/minimax';
const model = 'MiniMax-H3';
const resolution = '768P';
export const ratios = ['adaptive', '21:9', '16:9', '4:3', '1:1', '3:4', '9:16'];
const pending = new Set([
  'pending',
  'queued',
  'processing',
  'running',
  'in_progress',
  'submitted',
  'accepted',
  'waiting'
]);
const failed = new Set(['failed', 'failure', 'error', 'cancelled', 'canceled', 'rejected']);
const completed = new Set(['succeeded', 'success', 'complete', 'completed', 'finished']);

function object(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

function responseObject(value: unknown) {
  if (typeof value !== 'string') return object(value);
  try {
    return object(JSON.parse(value));
  } catch {
    return undefined;
  }
}

function text(value: unknown) {
  return typeof value === 'string' ? value : '';
}

function isHttpsUrl(value: unknown): value is string {
  if (typeof value !== 'string' || !URL.canParse(value)) return false;
  const url = new URL(value);
  return url.protocol === 'https:' && !url.username && !url.password;
}

async function post(path: 'videos' | 'tasks', body: Record<string, unknown>, apiKey: string) {
  const key = typeof apiKey === 'string' ? apiKey.trim() : '';
  if (!key || /^Bearer\s/i.test(key))
    throw new Error('Enter the application API key without the Bearer prefix.');
  const response = await httpClient.sendRequest<unknown>({
    method: 'POST',
    url: `${endpoint}/${path}`,
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body
  });
  return object(response.body);
}

export async function submitVideo(input: Record<string, unknown>, apiKey: string) {
  const prompt = text(input.prompt).trim();
  const duration = input.duration ?? 4;
  const ratio = input.ratio ?? '16:9';
  if (!prompt || prompt.length > 7000)
    throw new Error('Enter a video prompt of up to 7000 characters.');
  if (
    typeof duration !== 'number' ||
    !Number.isInteger(duration) ||
    duration < 4 ||
    duration > 15
  ) {
    throw new Error('Enter a whole duration from 4 to 15 seconds.');
  }
  if (typeof ratio !== 'string' || !ratios.includes(ratio))
    throw new Error('Choose a supported aspect ratio.');
  if (
    (input.model !== undefined && input.model !== model) ||
    (input.resolution !== undefined && input.resolution !== resolution)
  ) {
    throw new Error('This action uses MiniMax H3 at 768P.');
  }
  if (input.confirmed !== true)
    throw new Error('Confirm the billable generation before submitting a MiniMax task.');
  const body = await post(
    'videos',
    {
      model,
      resolution,
      content: [{ type: 'text', text: prompt }],
      duration,
      ratio,
      async: true
    },
    apiKey
  );
  const taskId = text(body?.task_id) || text(object(body?.task)?.id);
  if (
    !taskId ||
    taskId.trim() !== taskId ||
    taskId.length > 128 ||
    body?.success === false ||
    body?.error
  ) {
    throw new Error(
      'MiniMax did not return a usable original task ID. Check the original application request before trying again.'
    );
  }
  return { taskId, traceId: text(body?.trace_id) };
}

export async function retrieveTask(taskIdValue: unknown, apiKey: string) {
  const taskId = text(taskIdValue).trim();
  if (!taskId || taskId.length > 128) throw new Error('Enter the original MiniMax task ID.');
  const envelope = await post('tasks', { action: 'retrieve', id: taskId }, apiKey);
  const task = object(envelope?.task) ?? envelope;
  if (!task || (text(task.id) || text(task.task_id)) !== taskId)
    throw new Error('MiniMax did not return the requested original task ID.');
  const response = 'response' in task ? responseObject(task.response) : task;
  const responseId = text(response?.task_id);
  if (responseId && responseId !== taskId) throw new Error('MiniMax returned a different task ID.');
  const outerState = (text(task.status) || text(task.state)).toLowerCase();
  const workerTask = object(response?.task);
  const innerState = (
    text(response?.status) ||
    text(response?.state) ||
    text(workerTask?.status)
  ).toLowerCase();
  const output = {
    taskId,
    traceId: text(task.trace_id) || text(response?.trace_id),
    videoUrl: null as string | null
  };
  if (pending.has(outerState)) return { ...output, status: 'pending' };
  if (
    failed.has(outerState) ||
    failed.has(innerState) ||
    task.success === false ||
    response?.success === false ||
    task.error ||
    response?.error
  ) {
    return { ...output, status: 'failed' };
  }
  if (task.finished_at === null || pending.has(innerState)) return { ...output, status: 'pending' };
  if (!task.finished_at && !completed.has(outerState) && !completed.has(innerState))
    return { ...output, status: 'pending' };
  const data = response?.data;
  const candidates = [
    object(task.content)?.url,
    object(workerTask?.content)?.url,
    response?.video_url,
    object(data)?.video_url
  ];
  if (Array.isArray(data)) {
    for (const item of data) candidates.push(object(item)?.video_url);
  }
  const videoUrl = candidates.find(isHttpsUrl);
  if (!videoUrl) throw new Error('The completed MiniMax task has no playable HTTPS video.');
  return { ...output, status: 'succeeded', videoUrl };
}
