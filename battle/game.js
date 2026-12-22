(() => {
  const byId = id => document.getElementById(id);
  const controls = byId('controls');
  const history = byId('history');
  const analysis = byId('analysis');
  const intro = analysis.innerHTML;
  const turns = [];
  let round = 0;
  let game;

  function showTeam(id, team, label) {
    const active = team[0];
    const remaining = team.filter(robot => robot.hp).length;
    const panel = byId(id);
    panel.classList.toggle('out', !active.hp);
    panel.innerHTML = `
      <div class="readout">
        <div><b>${label}</b> · ${remaining} left</div>
        <strong>${active.name}</strong> <span>${active.type}</span>
        <div class="health"><i style="width: ${active.hp}%"></i></div>
        <b>${active.hp} HP</b>
      </div>
      <svg class="robot" viewBox="0 0 180 140" aria-hidden="true">
        <use href="battle/robots.svg#${active.name}"></use>
      </svg>`;
    return label + ' ' + active.name + ', ' + active.hp + ' HP.';
  }

  function showScores() {
    const { text, ranked, replacements, matchup } = turns[history.selectedIndex];
    function list(rows) {
      return '<ol>' + rows.map(({ move, score, reason }) => `
        <li><b>${move.name}<span>${score}</span></b>${reason}</li>`).join('') + '</ol>';
    }
    const tie = ranked[0].score === ranked[1]?.score;
    analysis.innerHTML = `<p>${matchup} ${tie ? 'The bot chose the first option tied for the highest score.' : 'The bot chose the highest score.'}</p>
      <h3>Bot’s pick · ${ranked[0].move.name}</h3>
      ${list(ranked)}
      ${replacements ? '<h3>Forced switch</h3>' + list(replacements) : ''}
      ${history.selectedIndex < turns.length - 1 ? '<p>' + text + '</p>' : ''}`;
  }

  function showControls() {
    const [active, ...bench] = game.you;
    const available = Battle.actions(game.you);
    controls.replaceChildren();
    if (game.result) {
      byId('next').textContent = game.result;
      byId('order').textContent = '';
      const again = document.createElement('button');
      again.className = 'button';
      again.textContent = 'Play again';
      again.onclick = () => {
        round++;
        restart();
      };
      controls.append(again);
      return;
    }
    byId('next').textContent = active.hp ? 'Your move' : 'Choose a replacement';
    byId('order').textContent = active.hp ? (game.turn % 2 ? 'You go first on ties' : 'Bot goes first on ties') : 'Free switch';

    function option(name, detail, type) {
      const button = document.createElement('button');
      button.className = 'option';
      button.dataset.type = type || '';
      button.disabled = !available.some(move => move.name === name);
      button.innerHTML = `<b>${name}</b><span>${detail}</span>`;
      button.onclick = () => {
        const previous = [...controls.children].indexOf(button);
        const matchup = 'The bot’s ' + game.bot[0].name + ' faced your ' + active.name + '.';
        const report = Battle.play(game, name);
        if (report.ranked) {
          turns.push({ ...report, matchup });
          history.add(new Option('Turn ' + report.turn));
          history.hidden = false;
          history.selectedIndex = turns.length - 1;
          showScores();
        }
        render(report.text, active === game.you[0] && active.hp ? previous : 0);
      };
      controls.append(button);
    }

    if (active.hp) {
      for (const move of available.filter(move => move.power)) {
        const damage = Battle.damage(move, active, game.bot[0]);
        option(move.name, (move.type || 'Fast') + ' · ' + damage + ' damage', move.type);
      }
      const gain = Math.min(40, 100 - active.hp);
      option('Repair', active.repaired ? 'Already used' : gain ? '+' + gain + ' HP · Once' : 'Full health');
    }
    for (const robot of bench) {
      option('Switch to ' + robot.name, robot.type + ' · ' + (robot.hp ? robot.hp + ' HP' : 'Out'), robot.type);
    }
  }

  function render(text, focusIndex) {
    const you = showTeam('you', game.you, 'You');
    const bot = showTeam('bot', game.bot, 'Bot');
    byId('turn').textContent = 'Turn ' + game.turn + ' / ' + Battle.limit;
    showControls();
    byId('report').innerHTML = text + `<span class="spoken"> ${you} ${bot} ${byId('next').textContent}</span>`;
    if (focusIndex !== undefined) {
      const next = controls.children[focusIndex];
      (next && !next.disabled ? next : controls.querySelector('button:enabled')).focus({ preventScroll: true });
    }
  }

  function restart() {
    game = Battle.start(round);
    turns.length = 0;
    history.replaceChildren();
    history.hidden = true;
    analysis.innerHTML = intro;
    render('Pick a move or switch robots. Knock out all three rivals to win.', 0);
  }

  byId('restart').onclick = restart;
  history.onchange = showScores;
  restart();
  document.querySelector('.battle').hidden = false;
})();
