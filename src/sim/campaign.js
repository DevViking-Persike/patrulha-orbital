import { LEVELS } from './levels.js';

export class Campaign {
  constructor(levels = LEVELS) {
    this.levels = levels;
    this.index = 0;
    this.banked = 0;
    this.status = 'ready';
  }

  get level() {
    return this.levels[this.index];
  }

  snapshot() {
    return { index: this.index, banked: this.banked, status: this.status };
  }

  rewind(mission, saved) {
    this.index = saved.index;
    this.banked = saved.banked;
    this.status = saved.status;
    mission.reset('ready', this.level);
  }

  begin(mission) {
    if (this.status === 'complete') {
      this.index = 0;
      this.banked = 0;
    }
    mission.reset('running', this.level);
    this.status = 'playing';
  }

  settle(mission) {
    if (this.status !== 'playing') return;
    if (mission.state === 'lost') {
      this.status = 'retry';
    } else if (mission.state === 'won') {
      this.banked += mission.score;
      if (this.index + 1 < this.levels.length) {
        this.index += 1;
        this.status = 'next';
      } else {
        this.status = 'complete';
      }
    }
  }

  total(mission) {
    return this.status === 'playing' ? this.banked + mission.score : this.banked;
  }

  restart(mission) {
    this.index = 0;
    this.banked = 0;
    this.status = 'ready';
    mission.reset('ready', this.levels[0]);
  }
}
