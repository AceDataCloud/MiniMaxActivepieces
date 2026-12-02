const assert = require('node:assert/strict');
const test = require('node:test');
const { httpClient } = require('../dist/src/lib/secure-http.js');
const { submitVideoAction } = require('../dist/src/lib/actions/submit-video.js');
const { getMiniMaxTask } = require('../dist/src/lib/actions/get-task.js');
const { cases } = require('../scripts/ce-fixture-cases.json');
const auth = { secret_text: 'fixture-key' };
const actions = { submit_video: submitVideoAction, get_minimax_task: getMiniMaxTask };

for (const fixture of cases) {
  test(fixture.name, async () => {
    const original = httpClient.sendRequest;
    const requests = [];
    httpClient.sendRequest = async (request) => {
      requests.push(request);
      assert.ok(fixture.response);
      if (fixture.response.status >= 400)
        throw new Error(`Ace Data Cloud HTTP ${fixture.response.status}.`);
      return fixture.response;
    };
    try {
      const action = actions[fixture.action];
      const run = action.run({ auth, propsValue: fixture.input });
      if (fixture.error) await assert.rejects(run, new RegExp(fixture.error));
      else assert.deepEqual(await run, fixture.expected);
      assert.equal(requests.length, fixture.request ? 1 : 0);
      if (!fixture.request) return;
      const [request] = requests;
      assert.equal(request.url, `https://api.acedata.cloud${fixture.route}`);
      assert.equal(request.method, 'POST');
      assert.equal(request.headers.Authorization, 'Bearer fixture-key');
      assert.deepEqual(request.body, fixture.request);
    } finally {
      httpClient.sendRequest = original;
    }
  });
}

test('mapped input cannot override the fixed model or resolution', async () => {
  const original = httpClient.sendRequest;
  let requests = 0;
  httpClient.sendRequest = async () => {
    requests++;
    return { status: 200, body: {} };
  };
  try {
    const propsValue = { prompt: 'A piece of paper.', confirmed: true, model: 'Invalid' };
    await assert.rejects(submitVideoAction.run({ auth, propsValue }), /MiniMax H3 at 768P/);
    await assert.rejects(
      submitVideoAction.run({
        auth,
        propsValue: { ...propsValue, model: 'MiniMax-H3', resolution: '2K' }
      }),
      /MiniMax H3 at 768P/
    );
    assert.equal(requests, 0);
  } finally {
    httpClient.sendRequest = original;
  }
});

test('reads the documented VideoTask content URL directly', async () => {
  const original = httpClient.sendRequest;
  httpClient.sendRequest = async () => ({
    status: 200,
    body: {
      task: {
        id: 'public-task-id',
        model: 'MiniMax-H3',
        status: 'succeeded',
        task_type: 'video_generation',
        modality: 'video',
        content: { url: 'https://example.com/public.mp4' }
      }
    }
  });
  try {
    const result = await getMiniMaxTask.run({ auth, propsValue: { taskId: 'public-task-id' } });
    assert.deepEqual(result, {
      taskId: 'public-task-id',
      traceId: '',
      status: 'succeeded',
      videoUrl: 'https://example.com/public.mp4'
    });
  } finally {
    httpClient.sendRequest = original;
  }
});
