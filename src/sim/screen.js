export function clockText(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const minutes = String(Math.floor(total / 60)).padStart(2, '0');
  return `${minutes}:${String(total % 60).padStart(2, '0')}`;
}

export function missionLabel(level) {
  return `MISSÃO ${String(level.number).padStart(2, '0')}`;
}

function levelEyebrow(level) {
  return `${missionLabel(level)} ◆ ${level.name.toUpperCase()}`;
}

function opening(campaign) {
  return {
    eyebrow: levelEyebrow(campaign.level),
    title: null,
    description: null,
    action: 'Iniciar missão',
  };
}

function paused(campaign) {
  return {
    eyebrow: levelEyebrow(campaign.level),
    title: 'Pausado',
    description: 'Pressione Esc ou continue quando estiver pronto.',
    action: 'Continuar',
  };
}

function next(campaign) {
  const done = campaign.levels[campaign.index - 1];
  return {
    eyebrow: `${missionLabel(done)} CONCLUÍDA`,
    title: 'Setor livre',
    description: `Pontuação: ${campaign.banked}. Próximo setor: ${campaign.level.name}.`,
    action: 'Próxima fase',
  };
}

function retry(campaign) {
  return {
    eyebrow: `${missionLabel(campaign.level)} INTERROMPIDA`,
    title: 'Escudo esgotado',
    description: `Pontuação da campanha: ${campaign.banked}. Tente o setor de novo.`,
    action: 'Repetir fase',
  };
}

function complete(campaign) {
  return {
    eyebrow: 'TRÊS SETORES LIVRES',
    title: 'Campanha concluída',
    description: `Pontuação final: ${campaign.banked}.`,
    action: 'Jogar de novo',
  };
}

const BY_STATUS = { next, retry, complete };

export function screenModel(campaign, mission) {
  const build = BY_STATUS[campaign.status];
  if (build) return build(campaign);
  return mission.state === 'paused' ? paused(campaign) : opening(campaign);
}

const PANEL_LINES = {
  next: 'Setor livre',
  retry: 'Escudo esgotado',
  complete: 'Campanha concluída',
};
const STATE_LINES = { running: 'Atravesse o setor', paused: 'Pausado' };
const TRIGGER_HINTS = {
  next: 'Gatilho para a próxima fase',
  retry: 'Gatilho para repetir a fase',
  complete: 'Gatilho para jogar de novo',
};
const FLIGHT_HINTS = {
  screen: 'C · alternar cabine / externa',
  vr: 'Analógico · mover   Gatilho · atirar   A · câmera',
  ar: 'Analógico · mover   Gatilho · atirar',
};

function panelLine(campaign, mission) {
  return PANEL_LINES[campaign.status] ?? STATE_LINES[mission.state] ?? 'Treino de voo';
}

function panelHint(campaign, mode) {
  const trigger = TRIGGER_HINTS[campaign.status];
  if (!trigger) return FLIGHT_HINTS[mode];
  return mode === 'screen' ? 'Volte ao menu para continuar' : trigger;
}

export function panelModel(campaign, mission, mode) {
  return {
    title: `PATRULHA ORBITAL ◆ ${mission.level.name.toUpperCase()}`,
    line: panelLine(campaign, mission),
    hint: panelHint(campaign, mode),
    score: campaign.total(mission),
    countdown: Math.max(0, Math.ceil(mission.duration - mission.elapsed)),
  };
}
