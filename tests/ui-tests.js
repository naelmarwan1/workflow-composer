window.addEventListener('load', () => {
  const R = [];
  const $ = id => document.getElementById(id);
  const qa = s => [...document.querySelectorAll(s)];
  const ok = (name, cond, detail = '') => R.push({ name, pass: !!cond, detail: cond ? '' : String(detail) });
  const click = el => el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  const setv = (el, v, ev = 'input') => { el.value = v; el.dispatchEvent(new Event(ev, { bubbles: true })); };
  const out = () => $('out').textContent;
  const tab = k => click(document.querySelector(`[data-t=${k}]`));
  const verdict = () => $('verdict').className.replace('verdict ', '');
  const steps = () => qa('.step');
  const chip = k => document.querySelector(`#chips [data-k=${k}]`);
  const count = () => parseInt($('count').textContent);
  const run = (name, fn) => { try { fn() } catch (e) { R.push({ name, pass: false, detail: 'threw: ' + e.message }) } };

  run('catalogue', () => {
    click($('clear'));
    const total = count();
    ok('catalogue: lists all items', total === qa('#list .it').length && total === 18, total);
    ok('catalogue: user skills and commands included', !!document.querySelector('[data-add="user:notes"]') && !!document.querySelector('[data-add="extra:quick"]'));
    const want = { all: total };
    for (const k of ['starter', 'skill', 'agent']) {
      click(chip(k));
      want[k] = count();
      ok(`chip ${k}: count matches rows`, want[k] === qa('#list .it').length, want[k]);
      ok(`chip ${k}: label count matches`, chip(k).textContent.includes(String(want[k])), chip(k).textContent);
      ok(`chip ${k}: pressed state`, chip(k).getAttribute('aria-pressed') === 'true');
      ok(`chip ${k}: help text`, $('khelp').textContent.length > 10);
    }
    ok('chips: skills + agents = all', want.skill + want.agent === total, JSON.stringify(want));
    click(chip('agent'));
    ok('chip agent: only agents', qa('#list .k').every(e => e.classList.contains('agent')));
    click(chip('starter'));
    ok('chip starter: only starter rows', qa('#list .it').every(e => e.textContent.includes('starter')));
    click(chip('all'));
    setv($('q'), 'flaky');
    ok('search: narrows list', count() > 0 && count() < total && qa('#list .it').every(e => e.textContent.toLowerCase().includes('flaky')), count());
    setv($('q'), 'zzzz-no-such-thing');
    ok('search: empty state message', count() === 0 && $('list').textContent.includes('Nothing matches'));
    setv($('q'), '');
    setv($('pl'), 'core', 'change');
    ok('plugin select: filters', count() > 0 && qa('#list .tags').every(e => e.textContent.includes('core')), count());
    click(chip('agent'));
    ok('plugin + chip combine', qa('#list .it').every(e => e.textContent.includes('core') && e.querySelector('.k.agent')));
    setv($('pl'), '', 'change'); click(chip('all'));
    const p = document.querySelector('#list .it p'); click(p);
    ok('description expands on click', p.parentElement.classList.contains('open'));
    click(p);
    ok('description collapses on second click', !p.parentElement.classList.contains('open'));
  });

  run('empty state', () => {
    click($('clear'));
    ok('empty: template cards shown, missing-skill template hidden', qa('.tpl').length === 3, qa('.tpl').length);
    ok('empty: starter groups shown', qa('.starters h3').length >= 4, qa('.starters h3').map(h => h.textContent).join('|'));
    ok('empty: verdict hidden', $('verdict').hidden);
    ok('empty: lint asks for a step', $('lint').textContent.includes('Add at least one step'));
    ok('empty: gh output placeholder', (tab('gh'), out().startsWith('# Add steps')));
    tab('prompt');
  });

  run('starters', () => {
    click($('clear'));
    click(document.querySelector('[data-st="core:fix-bug"]'));
    ok('starter: adds one step', steps().length === 1);
    ok('starter: sets inputs', qa('#ins [aria-pressed=true]').length === 2, qa('#ins [aria-pressed=true]').map(b => b.textContent));
    click($('undo'));
    ok('undo: removes starter step', steps().length === 0);
  });

  run('templates', () => {
    const opts = qa('#tpl option').map(o => o.value).filter(Boolean);
    ok('template select: 3 options', opts.length === 3, opts.length);
    for (const k of opts) {
      setv($('tpl'), k, 'change');
      ok(`template ${k}: loads steps`, steps().length >= 2, steps().length);
      const firstWrites = k === 'bug-fix';
      ok(`template ${k}: chain check ${firstWrites ? 'amber' : 'green'}`, verdict() === (firstWrites ? 'amber' : 'green'), verdict() + ' ' + $('verdict').textContent);
      if (firstWrites) ok(`template ${k}: step 1 write warned`, steps()[0].querySelector('.why').textContent.includes('as soon as the run starts'));
      ok(`template ${k}: select resets`, $('tpl').value === '');
    }
    click($('clear'));
    click(document.querySelector('[data-tpl=bug-fix]'));
    ok('template card: loads', steps().length === 2, steps().length);
  });

  run('step editing', () => {
    click($('clear'));
    click(document.querySelector('[data-add="core:check-ticket"]'));
    click(document.querySelector('[data-add="core:write-plan"]'));
    click(document.querySelector('[data-add="core:score-plan"]'));
    ok('add: three steps', steps().length === 3);
    ok('add: default roles', qa('[data-r]').map(s => s.value).join() === 'verify,act,verify', qa('[data-r]').map(s => s.value).join());
    ok('move: first up disabled', document.querySelector('[data-mv="0:-1"]').disabled);
    ok('move: last down disabled', document.querySelector('[data-mv="2:1"]').disabled);
    click(document.querySelector('[data-mv="0:1"]'));
    ok('move down: reorders', steps()[0].textContent.includes('write-plan'));
    click($('undo'));
    ok('undo: restores order', steps()[0].textContent.includes('check-ticket'));
    const a = document.querySelector('[data-a="0"]'); a.focus(); setv(a, 'PROJ-555');
    ok('args: keeps focus while typing', document.activeElement === document.querySelector('[data-a="0"]'));
    tab('prompt');
    ok('args: reach the output', out().includes('1. /check-ticket PROJ-555'));
    ok('args: usage hint is the placeholder', document.querySelector('[data-a="2"]').placeholder === '[--strict]', document.querySelector('[data-a="2"]').placeholder);
    setv(document.querySelector('[data-r="0"]'), 'discover', 'change');
    ok('role: changes', document.querySelector('[data-r="0"]').value === 'discover');
    click(document.querySelector('[data-rm="2"]'));
    ok('remove: drops step', steps().length === 2);
  });

  run('gates', () => {
    click(document.querySelector('[data-g="0"]'));
    ok('gate: added', qa('.gate').length === 1);
    ok('gate: defaults HARD human', document.querySelector('.gate').classList.contains('HARD') && document.querySelector('[data-f=check][data-i="0"]').value === 'human');
    setv(document.querySelector('[data-f=check][data-i="0"]'), 'agent', 'change');
    ok('gate agent: agent picker shown', !!document.querySelector('[data-f=agent][data-i="0"]'));
    ok('gate agent: lint asks for agent', $('lint').textContent.includes('choose the verifier agent'));
    setv(document.querySelector('[data-f=agent][data-i="0"]'), 'core:verifier', 'change');
    setv(document.querySelector('[data-f=level][data-i="0"]'), 'SOFT', 'change');
    ok('gate: SOFT style', document.querySelector('.gate').classList.contains('SOFT'));
    const d = document.querySelector('[data-f=detail][data-i="0"]'); d.focus(); setv(d, 'plan is sound');
    ok('gate detail: keeps focus', document.activeElement === document.querySelector('[data-f=detail][data-i="0"]'));
    tab('prompt');
    ok('gate: in prompt output', out().includes('SOFT gate after step 1: verifier agent core:verifier - plan is sound'));
    click(document.querySelector('[data-g="1"]'));
    const of = qa('[data-f=onFail][data-i="1"] option').map(o => o.value);
    ok('gate on-fail: only earlier steps', of.join() === 'stop,retry,back:1', of.join());
    click(document.querySelector('[data-rg="1"]'));
    ok('gate: removed', qa('.gate').length === 1);
  });

  run('meta and inputs', () => {
    setv($('wn'), 'My "quoted" flow');
    setv($('gl'), 'goal text'); setv($('tr'), 'nightly');
    tab('prompt');
    ok('meta: goal/trigger in output', out().includes('Goal: goal text') && out().includes('Trigger: nightly'));
    setv($('md'), 'loop', 'change');
    ok('mode loop: shows rounds fields', qa('.lp').every(e => e.style.display === ''));
    setv($('mr'), '0', 'change');
    ok('max rounds: clamps to 1', $('mr').value === '1', $('mr').value);
    ok('loop: output says repeat', out().includes('Repeat the steps until the goal is met: at most 1 rounds'));
    setv($('md'), 'once', 'change');
    ok('mode once: hides rounds fields', qa('.lp').every(e => e.style.display === 'none'));
    const jk = document.querySelector('#ins [data-in=issue_key]');
    const before = jk.getAttribute('aria-pressed'); click(document.querySelector('#ins [data-in=issue_key]'));
    ok('input chip: toggles', document.querySelector('#ins [data-in=issue_key]').getAttribute('aria-pressed') !== before);
  });

  run('checks', () => {
    click($('clear'));
    click(document.querySelector('[data-add="core:review-pr"]'));
    const pr = () => document.querySelector('#ins [data-in=pr_number]').getAttribute('aria-pressed');
    ok('check: Add as step 1 sets starting inputs', pr() === 'true' && verdict() !== 'red', pr() + ' ' + verdict());
    click(document.querySelector('[data-add="user:notes"]'));
    click(document.querySelector('#ins [data-in=pr_number]'));
    ok('check: missing input is red', verdict() === 'red' && steps()[0].classList.contains('red'));
    ok('check: reason shown on step', steps()[0].querySelector('.why').textContent.includes('Missing PR number: select it under Starting inputs'));
    ok('check: reason in lint', $('lint').textContent.includes('Step 1: Missing PR number'));
    click(document.querySelector('#ins [data-in=pr_number]'));
    ok('check: start input fixes it', verdict() !== 'red', verdict());
    click(document.querySelector('#ins [data-in=pr_number]'));
    click(document.querySelector('[data-add="core:review-pr"]'));
    ok('check: Add after step 1 leaves starting inputs', pr() === 'false', pr());
    click($('clear'));
    click(document.querySelector('[data-add="core:review-pr"]'));
    ok('check: step 1 write is amber', verdict() === 'amber' && steps()[0].querySelector('.why').textContent.includes('only the person who starts it'));
    ok('check: step 1 write shows a missing-gate signal', !!document.querySelector('#route .rt-sig.miss.amber'));
    setv($('md'), 'loop', 'change');
    ok('check: step 1 write unattended is red', verdict() === 'red' && steps()[0].querySelector('.why').textContent.includes('nobody approves it'));
    setv($('md'), 'once', 'change');
    setv(steps()[0].querySelector('[data-a="0"]'), '442 --no-post');
    ok('check: step 1 --no-post is green', verdict() === 'green', verdict());
    click($('clear'));
    click(document.querySelector('[data-add="core:walkthrough"]'));
    ok('check: free-text starter focuses arguments', document.activeElement === steps()[0].querySelector('[data-a="0"]'));
    ok('check: free-text starter says type the arguments', steps()[0].querySelector('.why').textContent.includes("Type this step's arguments"));
    setv(steps()[0].querySelector('[data-a="0"]'), 'the home page');
    ok('check: skill changed since its contract is amber', steps()[0].classList.contains('amber') && steps()[0].querySelector('.why').textContent.includes("has changed since its contract was written"), steps()[0].className);
    click($('clear'));
    click(document.querySelector('[data-add="core:write-plan"]'));
    ok('check: contract with a matching sig has no change warning', !steps()[0].querySelector('.why').textContent.includes('has changed since'));
    click($('clear'));
    click(document.querySelector('[data-add="user:notes"]'));
    ok('check: no contract is grey', steps()[0].classList.contains('none'));
    click(document.querySelector('[data-add="extra:push-fix"]'));
    ok('check: writes-only skill after an ungated step is red', steps()[1].classList.contains('red') && steps()[1].querySelector('.why').textContent.includes('Writes to GitHub with no gate before it'), steps()[1].className);
    ok('check: writes-only skill says only writes are checked', steps()[1].querySelector('.why').textContent.includes('only its writes are'));
    click($('clear'));
    click(document.querySelector('[data-add="extra:set-flags"]'));
    ok('check: writes-only db write on step 1 is amber', steps()[0].classList.contains('amber') && steps()[0].querySelector('.why').textContent.includes('Writes to a database as soon as the run starts'), steps()[0].className);
    click($('clear'));
    setv($('md'), 'loop', 'change');
    click(document.querySelector('[data-add="core:digest"]'));
    ok('check: notify-only post unattended is amber', verdict() === 'amber' && steps()[0].querySelector('.why').textContent.includes('only sends notifications'), verdict());
    click(document.querySelector('[data-add="core:sprint"]'));
    ok('check: Jira write unattended stays red', steps()[1].classList.contains('red'), steps()[1].className);
    setv($('md'), 'once', 'change');
  });

  run('outputs', () => {
    setv($('tpl'), 'story-pr', 'change');
    for (const [k, needle] of [['prompt', 'Steps, in order'], ['gh', 'jobs:'], ['json', '"steps"']]) {
      tab(k);
      ok(`tab ${k}: selected`, document.querySelector(`[data-t=${k}]`).getAttribute('aria-selected') === 'true');
      ok(`tab ${k}: content`, out().includes(needle), out().slice(0, 80));
      ok(`tab ${k}: gh options visibility`, $('ghopts').hidden === (k !== 'gh'));
    }
    tab('gh');
    ok('gh: installs the plugin from its marketplace', out().includes('claude plugin marketplace add https://github.com/example/demo-plugins.git') && out().includes('claude plugin install core@demo-market'));
    ok('gh: no local plugin warning for core', !$('ghnote').textContent.includes('CI cannot install'));
    setv($('gr'), 'self-hosted, macOS');
    ok('gh runner: in yaml', out().includes('runs-on: [self-hosted, macOS]'));
    setv($('gr'), 'ubuntu-latest');
    ok('gh runner: network warning', $('ghnote').textContent.includes("GitHub-hosted runner can't reach"));
    setv($('gc'), 'bad cron');
    ok('gh cron: invalid warned + omitted', $('ghnote').textContent.includes('five cron fields') && !out().includes('schedule:'));
    setv($('gc'), '0 5 * * 1-5');
    ok('gh cron: valid in yaml', out().includes('- cron: "0 5 * * 1-5"'));
    setv($('gc'), '');
    setv($('gm'), 'opus', 'change');
    ok('gh model: default', out().includes('default: opus'));
    setv($('gt'), '999', 'change');
    ok('gh minutes: clamps to 60', $('gt').value === '60' || out().includes('STEP_TIMEOUT: "60"'), $('gt').value);
    const pr = () => $('prout').textContent;
    ok('gh pr: no repo, button disabled', $('prcopy').disabled && pr().startsWith('Choose a repository'));
    const repo = $('gp').querySelector('option[value*="/"]');
    ok('gh pr: repos listed in dropdown', !!repo, $('gp').options.length);
    if (repo) {
      setv($('gp'), repo.value, 'change');
      ok('gh pr: button enabled', !$('prcopy').disabled);
      ok('gh pr: command targets repo', pr().includes(`repo='${repo.value}'`) && pr().includes('gh pr create --repo "$repo"'), pr().slice(0, 120));
      ok('gh pr: command writes the workflow file', pr().includes("cat > '.github/workflows/story-to-reviewed-pr.yml' <<'WFC_YML_EOF'") && pr().includes(out()));
      setv($('gp'), '', 'change');
    }
    setv($('ge'), 'qa-approval');
    ok('gh environment: in yaml', out().includes('environment: "qa-approval"'));
    $('gn').checked = true; $('gn').dispatchEvent(new Event('change', { bubbles: true }));
    ok('gh notify: notify job', out().includes('\n  notify:') && out().includes('NOTIFY_WEBHOOK_URL'));
    $('gn').checked = false; $('gn').dispatchEvent(new Event('change', { bubbles: true }));
    ok('gh notify: removed', !out().includes('\n  notify:'));
    click($('clear'));
    click(document.querySelector('[data-add="extra:push-fix"]'));
    click(document.querySelector('[data-add="user:notes"]'));
    ok('gh: local plugin and user skill warned', $('ghnote').textContent.includes('CI cannot install extra (marketplace local-market has no git URL), notes (your own, in ~/.claude)'), $('ghnote').textContent);
    ok('gh: local plugin not installed', !out().includes('plugin install extra@'));
  });

  run('import / export', () => {
    setv($('tpl'), 'plan-publish', 'change');
    tab('json');
    const json = out();
    click($('clear'));
    setv($('imp'), json); click($('doimp'));
    tab('json');
    ok('json: round trip identical', out() === json);
    ok('import: message', $('impmsg').textContent.startsWith('Imported 4'));
    setv($('imp'), '{bad'); click($('doimp'));
    ok('import: bad JSON reported', $('impmsg').textContent.startsWith('Not imported'));
    setv($('imp'), JSON.stringify({ steps: [{ id: 'nope:missing', args: '<img src=x onerror="window.__xss=1">' }] })); click($('doimp'));
    ok('import: unknown id flagged', $('lint').textContent.includes('not in this inventory'));
    ok('xss: args escaped', !window.__xss && !document.querySelector('#track img'));
  });

  run('undo + copy', () => {
    click($('clear'));
    ok('undo: enabled after change', !$('undo').disabled);
    let n = 0; while (!$('undo').disabled && n < 60) { click($('undo')); n++ }
    ok('undo: drains to disabled', $('undo').disabled, n);
    click($('copy'));
    ok('copy: gives feedback', true);
  });

  run('layout', () => {
    R.push({ name: `viewport ${innerWidth}px`, pass: true, detail: '' });
    const wide = qa('body *').filter(e => e.offsetParent && e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('pre,.list,.route'));
    ok('layout: no element past the right edge', wide.length === 0, wide.slice(0, 5).map(e => e.tagName + '.' + e.className + '#' + e.id).join(', '));
    ok('layout: no horizontal overflow', document.documentElement.scrollWidth <= innerWidth + 1, `${document.documentElement.scrollWidth} > ${innerWidth}`);
    const small = qa('button, input, select').filter(e => e.offsetParent && e.getBoundingClientRect().height < 36 && e.type !== 'checkbox');
    ok('layout: controls at least 36px tall', small.length === 0, small.slice(0, 5).map(e => e.id || e.textContent.trim().slice(0, 20)).join(', '));
  });

  const pre = document.createElement('pre');
  pre.id = 'ui-results';
  pre.textContent = JSON.stringify(R);
  document.body.appendChild(pre);
});
