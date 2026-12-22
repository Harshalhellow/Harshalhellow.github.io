// Both sides use the same three robots. The active robot is always first.
const Battle = (() => {
  const robots = [
    { name: 'Kiln', type: 'Fire', attack: 'Heat ray' },
    { name: 'Rill', type: 'Water', attack: 'Jet spray' },
    { name: 'Fern', type: 'Grass', attack: 'Thorn burst' }
  ];
  const strongAgainst = { Fire: 'Grass', Grass: 'Water', Water: 'Fire' };
  const limit = 20;

  function team(lead) {
    return robots.map((_, i) => ({ ...robots[(i + lead) % 3], hp: 100, repaired: false }));
  }

  function start(round = 0) {
    return { you: team(round % 3), bot: team((2 + 2 * round) % 3), turn: 1, result: '' };
  }

  function multiplier(type, target) {
    if (!type) return 1;
    return strongAgainst[type] === target.type ? 2 : 0.5;
  }

  function actions([active, ...bench]) {
    const choices = [];
    if (active.hp) {
      const cover = robots.find(robot => strongAgainst[robot.type] === active.type);
      choices.push(
        { name: active.attack, type: active.type, power: 72, priority: 0 },
        { name: cover.attack, type: cover.type, power: 54, priority: 0 },
        { name: 'Quick jab', power: 48, priority: 1 }
      );
      if (!active.repaired && active.hp < 100) choices.push({ name: 'Repair', heal: 40, priority: 0 });
    }
    bench.forEach((robot, i) => {
      if (robot.hp) choices.push({ name: 'Switch to ' + robot.name, slot: i + 1, priority: 2 });
    });
    return choices;
  }

  function power(move, active, target) {
    const bonus = move.type === active.type ? 1.5 : 1;
    return move.power * bonus * multiplier(move.type, target);
  }

  // Port of src/agents/heuristic_agent.py for these legal actions. Attacks
  // always land, robots have one type and there are no entry hazards.
  function score(move, team, target) {
    const active = team[0];
    const reasons = [];
    let value;
    if (move.slot) {
      const candidate = team[move.slot];
      const current = multiplier(target.type, active);
      const next = multiplier(target.type, candidate);
      value = 3 + 2 * candidate.hp / 100 + 4 * (current - next);
      reasons.push(candidate.hp + ' HP', 'incoming ' + target.type + ' ×' + current + ' → ×' + next);
      if (next >= current && current <= 1) {
        value -= 2;
        reasons.push('unneeded switch −2');
      }
    } else if (move.heal) {
      value = active.hp >= 95 ? -2 : 5 + 5 * (1 - active.hp / 100);
      reasons.push(active.hp + ' HP', active.hp >= 95 ? 'near full health' : 'more valuable at low HP');
    } else {
      value = 4 + power(move, active, target) / 30;
      reasons.push(move.power + ' power');
      if (move.type === active.type) reasons.push('same type ×1.5');
      if (move.type) reasons.push(move.type + ' ×' + multiplier(move.type, target));
      if (target.hp <= 25) {
        value += 1.5;
        reasons.push('low target HP +1.5');
      }
      if (move.priority) {
        value += 0.75;
        reasons.push('priority +0.75');
      }
    }
    return { move, score: Number(value.toFixed(3)), reason: reasons.join(' · ') };
  }

  function rank(team, target) {
    return actions(team).map(move => score(move, team, target)).sort((a, b) => b.score - a.score);
  }

  // Damage, turn order and the time limit are specific to this mini game.
  function damage(move, active, target) {
    return Math.round(power(move, active, target) / 2.4);
  }

  function perform(team, opponent, move, actor) {
    const active = team[0];
    if (move.slot) {
      [team[0], team[move.slot]] = [team[move.slot], active];
      return actor + ' switched to ' + team[0].name + '.';
    }
    if (move.heal) {
      const gain = Math.min(100 - active.hp, move.heal);
      active.hp += gain;
      active.repaired = true;
      return actor + ' repaired ' + active.name + ' for ' + gain + ' HP.';
    }
    const target = opponent[0];
    const hit = Math.min(target.hp, damage(move, active, target));
    target.hp -= hit;
    return actor + ' used ' + move.name + ' (−' + hit + ' HP)' + (target.hp ? '.' : ' and knocked out ' + target.name + '.');
  }

  // A forced replacement costs no turn. The bot picks its action against
  // the visible player before either side moves, even when the player swaps.
  function play(state, name) {
    const { you, bot, turn } = state;
    const move = actions(you).find(option => option.name === name);
    if (state.result || !move) throw new Error('Illegal action');
    if (!you[0].hp) return { text: perform(you, bot, move, 'You') };

    const ranked = rank(bot, you[0]);
    const choice = ranked[0].move;
    const first = move.priority === choice.priority ? turn % 2 : move.priority > choice.priority;
    const order = [[you, bot, move, 'You'], [bot, you, choice, 'Bot']];
    if (!first) order.reverse();
    const events = [perform(...order[0])];
    if (you[0].hp && bot[0].hp) events.push(perform(...order[1]));

    const total = team => team.reduce((sum, robot) => sum + robot.hp, 0);
    const left = total(you);
    const right = total(bot);
    let replacements;
    if (!left || !right || turn === limit) {
      state.result = left > right ? 'You win!' : left < right ? 'Bot wins' : 'Draw';
      if (left && right) events.push('Time limit. Team HP ' + left + ' to ' + right + '.');
    } else {
      if (!bot[0].hp) {
        replacements = rank(bot, you[0]);
        events.push(perform(bot, you, replacements[0].move, 'Bot'));
      }
      state.turn++;
    }
    return { text: events.join(' '), ranked, replacements, turn };
  }

  return { start, actions, damage, rank, play, limit };
})();

if (typeof module !== 'undefined') module.exports = Battle;
