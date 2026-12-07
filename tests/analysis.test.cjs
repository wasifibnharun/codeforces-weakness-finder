const assert = require('node:assert/strict');
const test = require('node:test');
const { loadApp } = require('./load-app.cjs');

const names = [
  'analyzeSubmissions', 'recommendProblems', 'renderRadarChart', 'renderWeakTagsList',
  'renderShareCard', 'renderRecommendations', 'getTargetRatingRange'
];
const { app } = loadApp(names);
const submission = (index, id, verdict, tags = ['dp'], rating = 1200) => ({
  id, verdict, problem: { contestId: 101, index, rating, tags }
});
const problem = (i, r, t = ['dp'], s = 12) => ({ c: 101, i, n: i, r, t, s });
const value = (object) => JSON.parse(JSON.stringify(object));

test('eventual completion and the judged failure history diverge correctly', () => {
  const history = ['A', 'B', 'C', 'D', 'E'].flatMap((index, i) => {
    const firstId = i * 10;
    return [
      submission(index, firstId + 5, 'WRONG_ANSWER'),
      submission(index, firstId + 4, 'OK'),
      submission(index, firstId + 2, 'WRONG_ANSWER'),
      submission(index, firstId + 1, 'TIME_LIMIT_EXCEEDED'),
      submission(index, firstId + 1, 'TIME_LIMIT_EXCEEDED'),
      submission(index, firstId + 3, 'OK', ['dp', 'dp'])
    ];
  });
  const result = app.analyzeSubmissions(history);
  const dp = result.practiceTags[0];
  assert.equal(result.totalSolved, 5);
  assert.equal(result.totalAttemptedUnsolved, 0);
  assert.equal(result.totalSolvedAfterFailures, 5);
  assert.equal(result.totalFailuresBeforeAcceptance, 10);
  assert.equal(dp.judged, 5);
  assert.equal(dp.completionRate, 1);
  assert.equal(dp.failureRate, 1);
  assert.equal(dp.failuresBeforeAcceptance, 10);
});

test('post-acceptance failures, duplicate accepts, and judge-side verdicts do not create a practice focus', () => {
  const verdicts = ['TESTING', 'SKIPPED', 'SUBMITTED', 'FAILED', 'CRASHED', 'INPUT_PREPARATION_CRASHED', undefined];
  const result = app.analyzeSubmissions([
    ...verdicts.map((verdict, i) => submission('ignored-' + i, i, verdict)),
    ...['A', 'B', 'C', 'D', 'E'].flatMap((index, i) => [
      submission(index, 30 + i, 'WRONG_ANSWER'),
      submission(index, 20 + i, 'OK'),
      submission(index, 20 + i, 'OK')
    ])
  ]);
  assert.equal(result.totalSolved, 5);
  assert.equal(result.totalAttemptedUnsolved, 0);
  assert.equal(result.exploredTags[0].failureRate, 0);
  assert.equal(result.exploredTags[0].judged, 5);
  assert.equal(result.practiceTags.length, 0);
});

test('the analysis retains unrated solves and reconciles a submission-level contest ID', () => {
  const result = app.analyzeSubmissions([
    submission('A', 3, 'OK', ['dp'], null),
    { id: 2, verdict: 'WRONG_ANSWER', contestId: 101, problem: { index: 'A', tags: ['dp'] } },
    submission('B', 1, 'WRONG_ANSWER', ['dp', '*special'])
  ]);
  assert.equal(result.totalSolved, 1);
  assert.equal(result.unratedSolvedCount, 1);
  assert.equal(result.totalAttemptedUnsolved, 1);
  assert.equal(result.totalSolvedAfterFailures, 1);
  assert.equal(Object.values(result.difficultyCounts).reduce((a, b) => a + b), 0);
  assert.equal(result.unexploredTags[0].withFailures, 2);
  assert.equal(result.unexploredTags.length, 1);
});

test('the radar, practice list, and share use the same judged-problem denominator', () => {
  const { app, charts, element } = loadApp(names);
  const history = ['A', 'B', 'C', 'D', 'E'].map((index, i) =>
    submission(index, i + 1, i < 2 ? 'WRONG_ANSWER' : 'OK', ['dp', 'graphs', 'math'])
  );
  history.push(submission('F', 8, 'WRONG_ANSWER', ['strings']));
  const result = app.analyzeSubmissions(history);
  assert.deepEqual(Array.from(result.radarTags, (tag) => tag.tag), ['dp', 'graphs', 'math']);
  assert.equal(result.unexploredTags[0].tag, 'strings');
  app.renderRadarChart(result.radarTags);
  app.renderWeakTagsList(result);
  app.renderShareCard({ rating: 1300 }, result);
  assert.deepEqual(Array.from(charts[0].config.data.datasets[0].data), [40, 40, 40]);
  assert.match(element('weakTagsList').innerHTML, /2\/5 problems/);
  assert.match(element('weakTagsList').innerHTML, /3\/5 eventually solved/);
  assert.match(element('shareText').textContent, /2\/5 judged problems.*Eventually solved: 3\/5/);
});

test('sparse data produces a clear empty state and generic recommendations', () => {
  const { app, charts, element } = loadApp(names);
  const result = app.analyzeSubmissions([submission('A', 1, 'WRONG_ANSWER')]);
  app.renderRadarChart(result.radarTags);
  app.renderWeakTagsList(result);
  app.renderShareCard({}, result);
  assert.equal(charts.length, 0);
  assert.match(element('radarEmpty').textContent, /five|5 judged problems/);
  assert.match(element('weakTagsList').innerHTML, /5 distinct judged problems/);
  assert.match(element('shareText').textContent, /No practice focus/);
  const generic = app.recommendProblems([problem('B', 900)], result.solvedKeys, result.practiceTags);
  assert.deepEqual(value(generic.range), { min: 800, max: 1000 });
  app.renderRecommendations(generic);
  assert.match(element('recommendationNote').textContent, /General practice based on rating/);
  assert.equal(generic.recommendations[0].targetTag, null);
});

test('recommendations prefer the advertised window and mark all out-of-range cards', () => {
  const { app, element } = loadApp(names);
  const result = app.recommendProblems([
    problem('solved', 1400), problem('special', 1400, ['dp', '*special']),
    problem('generic', 1400, ['math']), problem('targeted', 1500),
    problem('targeted', 1500), problem('outside', 1600), problem('farther', 1700)
  ], new Set(['101-solved']), [{ tag: 'dp' }], 1300);
  assert.deepEqual(value(result.range), { min: 1400, max: 1500 });
  assert.deepEqual(value(result.recommendations.map(({ i, targetTag, outsideTarget }) => [i, targetTag, outsideTarget])), [
    ['targeted', 'dp', false], ['generic', null, false], ['outside', 'dp', true]
  ]);
  app.renderRecommendations(result);
  assert.match(element('recommendationNote').textContent, /wider picks are marked/);
  assert.match(element('problemsGrid').innerHTML, /Practice focus: dp · Outside target/);
  assert.match(element('problemsGrid').innerHTML, /General practice/);
});
